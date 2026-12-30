const { prisma } = require('../config/database');
const emailService = require('./email.service');
const { AppError } = require('../middleware/error.middleware');
const { HTTP_STATUS, ERROR_CODES } = require('../utils/constants');
const socketService = require('./socket.service');
const env = require('../config/env');

const getSuperAdminUserId = async () => {
  const admin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN', isActive: true },
    select: { id: true, email: true },
  });
  return admin;
};

const createNotification = async ({
  userId,
  type,
  channel = 'EMAIL',
  title,
  message,
  referenceId = null,
  referenceType = null,
  emailData = null,
}) => {
  try {
    if (!userId) return null;

    if (referenceId && type) {
      const recentDup = await prisma.notification.findFirst({
        where: {
          userId,
          type,
          referenceId,
          createdAt: { gt: new Date(Date.now() - 60 * 1000) },
        },
      });

      if (recentDup) {
        return recentDup;
      }
    }

    const notification = await prisma.notification.create({
      data: {
        userId,
        type,
        channel,
        title,
        message,
        referenceId,
        referenceType,
        status: 'PENDING',
      },
    });

    socketService.emitToUser(notification.userId, 'notification:new', {
      notificationId: notification.id,
      recipientId: notification.userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      referenceId: notification.referenceId,
      referenceType: notification.referenceType,
      timestamp: new Date().toISOString(),
    });

    if (channel === 'EMAIL' || emailData) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true },
      });

      const recipientEmail = user?.email || emailData?.to;

      if (recipientEmail) {
        let dispatchRes = { success: false, error: 'Unrecognized notification type' };

        if (type === 'PASSWORD_RESET' && emailData?.resetUrl) {
          dispatchRes = await emailService.sendPasswordResetEmail({
            to: recipientEmail,
            userName: user?.name,
            resetUrl: emailData.resetUrl,
          });
        } else if (type === 'ACCOUNT_CREATED') {
          dispatchRes = await emailService.sendAccountCreatedEmail({
            to: recipientEmail,
            userName: user?.name,
          });
        } else if (type === 'ENQUIRY_CREATED') {
          dispatchRes = await emailService.sendEnquiryCreatedEmail({
            to: recipientEmail,
            userName: user?.name,
            enquirySubject: emailData?.subject || title,
            message: emailData?.message || message,
          });
        } else if (type === 'ENQUIRY_RESPONDED') {
          dispatchRes = await emailService.sendEnquiryResponseEmail({
            to: recipientEmail,
            userName: user?.name,
            enquirySubject: emailData?.subject || title,
            adminResponse: emailData?.adminResponse || message,
          });
        } else if (type === 'REQUEST_CREATED') {
          dispatchRes = await emailService.sendRequestCreatedEmail({
            to: recipientEmail,
            userName: user?.name,
            requestSubject: emailData?.subject || title,
            itemName: emailData?.itemName,
            quantity: emailData?.quantity,
            price: emailData?.price,
          });
        } else if (['REQUEST_CONFIRMED', 'REQUEST_PROCESSING', 'REQUEST_COMPLETED', 'REQUEST_CANCELLED'].includes(type)) {
          dispatchRes = await emailService.sendRequestStatusEmail({
            to: recipientEmail,
            userName: user?.name,
            requestSubject: emailData?.subject || title,
            itemName: emailData?.itemName,
            newStatus: emailData?.newStatus || type.replace('REQUEST_', ''),
            adminNotes: emailData?.adminNotes,
          });
        } else {
          dispatchRes = await emailService.sendEmail({
            to: recipientEmail,
            subject: title,
            html: `<p>${message}</p>`,
            text: message,
          });
        }

        if (dispatchRes.success) {
          return await prisma.notification.update({
            where: { id: notification.id },
            data: {
              status: 'SENT',
              sentAt: new Date(),
            },
          });
        } else {
          return await prisma.notification.update({
            where: { id: notification.id },
            data: {
              status: 'FAILED',
              failureReason: dispatchRes.error || 'Email dispatch failed',
            },
          });
        }
      }
    }

    return notification;
  } catch (err) {
    console.error('⚠️ [NOTIFICATION SERVICE ERROR]:', err.message);
    return null;
  }
};

const getUserNotifications = async (userId, { page = 1, limit = 10 }) => {
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      skip,
      take: limitNum,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.count({ where: { userId } }),
  ]);

  return {
    notifications,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    },
  };
};

const getUnreadCount = async (userId) => {
  const count = await prisma.notification.count({
    where: {
      userId,
      readAt: null,
      status: { not: 'READ' },
    },
  });

  return { count };
};

const markAsRead = async (notificationId, userId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.userId !== userId) {
    throw new AppError(
      'Notification not found',
      HTTP_STATUS.NOT_FOUND,
      ERROR_CODES.NOT_FOUND
    );
  }

  if (notification.readAt || notification.status === 'READ') {
    return { notification };
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: {
      readAt: new Date(),
      status: 'READ',
    },
  });

  return { notification: updated };
};

const retryFailedNotification = async (notificationId) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
    include: { user: { select: { name: true, email: true } } },
  });

  if (!notification) {
    throw new AppError('Notification not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND);
  }

  if (!notification.user?.email) {
    throw new AppError('Target user has no valid email address', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.BAD_REQUEST);
  }

  const dispatchRes = await emailService.sendEmail({
    to: notification.user.email,
    subject: notification.title,
    html: `<p>${notification.message}</p>`,
    text: notification.message,
  });

  if (dispatchRes.success) {
    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: 'SENT',
        sentAt: new Date(),
        failureReason: null,
      },
    });
    return { notification: updated, message: 'Notification retried successfully' };
  } else {
    const updated = await prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: 'FAILED',
        failureReason: dispatchRes.error || 'Retry delivery failed',
      },
    });
    return { notification: updated, message: 'Notification retry failed' };
  }
};

module.exports = {
  getSuperAdminUserId,
  createNotification,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  retryFailedNotification,
};
