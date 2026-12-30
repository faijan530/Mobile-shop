const notificationService = require('../services/notification.service');
const { sendSuccess, sendPaginated } = require('../utils/response');
const { HTTP_STATUS } = require('../utils/constants');

const getNotifications = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { notifications, pagination } = await notificationService.getUserNotifications(userId, req.query);
    return sendPaginated(res, 'Notifications fetched successfully', notifications, pagination, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const getUnreadCount = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { count } = await notificationService.getUnreadCount(userId);
    return sendSuccess(res, 'Unread notification count fetched successfully', { count }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const markAsRead = async (req, res, next) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { notification } = await notificationService.markAsRead(id, userId);
    return sendSuccess(res, 'Notification marked as read successfully', { notification }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

const retryFailedNotification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notification, message } = await notificationService.retryFailedNotification(id);
    return sendSuccess(res, message, { notification }, HTTP_STATUS.OK);
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  retryFailedNotification,
};
