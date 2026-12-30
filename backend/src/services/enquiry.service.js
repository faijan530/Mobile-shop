const { prisma } = require('../config/database');
const { parsePagination } = require('../utils/pagination');
const AppError = require('../middleware/error.middleware').AppError;
const { HTTP_STATUS, ERROR_CODES, ROLES } = require('../utils/constants');
const notificationService = require('./notification.service');

const formatEnquiry = (enquiry) => {
  return {
    id: enquiry.id,
    customerId: enquiry.customerId,
    customer: enquiry.customer
      ? {
          id: enquiry.customer.id,
          name: enquiry.customer.name,
          email: enquiry.customer.email,
          mobileNumber: enquiry.customer.mobileNumber,
        }
      : undefined,
    mobileId: enquiry.mobileId,
    mobile: enquiry.mobile
      ? {
          id: enquiry.mobile.id,
          name: enquiry.mobile.name,
          modelNumber: enquiry.mobile.modelNumber,
          price: enquiry.mobile.price,
          sellingPrice: enquiry.mobile.sellingPrice,
        }
      : undefined,
    partId: enquiry.partId,
    part: enquiry.part
      ? {
          id: enquiry.part.id,
          name: enquiry.part.name,
          partNumber: enquiry.part.partNumber,
          price: enquiry.part.price,
        }
      : undefined,
    subject: enquiry.subject,
    message: enquiry.message,
    status: enquiry.status,
    adminResponse: enquiry.adminResponse,
    respondedAt: enquiry.respondedAt,
    respondedBy: enquiry.respondedBy,
    createdAt: enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
  };
};

const createEnquiry = async (data, customerId) => {
  const { subject, message, mobileId, partId } = data;

  if (mobileId) {
    const mobile = await prisma.mobile.findUnique({ where: { id: mobileId } });
    if (!mobile) {
      throw new AppError('Referenced mobile model not found', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.MOBILE_NOT_FOUND);
    }
  }

  if (partId) {
    const part = await prisma.part.findUnique({ where: { id: partId } });
    if (!part) {
      throw new AppError('Referenced spare part not found', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.PART_NOT_FOUND);
    }
  }

  const enquiry = await prisma.enquiry.create({
    data: {
      customerId,
      subject,
      message,
      mobileId: mobileId || null,
      partId: partId || null,
      status: 'NEW',
    },
    include: {
      customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
      mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
      part: { select: { id: true, name: true, partNumber: true, price: true } },
    },
  });

  notificationService.createNotification({
    userId: customerId,
    type: 'ENQUIRY_CREATED',
    channel: 'EMAIL',
    title: `Enquiry Received: "${subject}"`,
    message: `Your enquiry regarding "${subject}" has been received.`,
    referenceId: enquiry.id,
    referenceType: 'ENQUIRY',
    emailData: { subject, message },
  }).catch((err) => console.error('⚠️ [ASYNC BACKGROUND ERROR]:', err?.message || err));

  notificationService.getSuperAdminUserId().then((admin) => {
    if (admin) {
      notificationService.createNotification({
        userId: admin.id,
        type: 'ENQUIRY_CREATED',
        channel: 'SYSTEM',
        title: 'New Customer Enquiry Received',
        message: `New enquiry from ${enquiry.customer?.name || 'Customer'}: "${subject}"`,
        referenceId: enquiry.id,
        referenceType: 'ENQUIRY',
      }).catch((err) => console.error('⚠️ [ASYNC BACKGROUND ERROR]:', err?.message || err));
    }
  }).catch((err) => console.error('⚠️ [ASYNC BACKGROUND ERROR]:', err?.message || err));

  return formatEnquiry(enquiry);
};

const getCustomerEnquiries = async (customerId, query = {}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);

  const where = {
    customerId,
  };

  if (query.status) {
    where.status = query.status;
  }

  const [total, enquiries] = await prisma.$transaction([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
        mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
        part: { select: { id: true, name: true, partNumber: true, price: true } },
      },
    }),
  ]);

  return {
    enquiries: enquiries.map(formatEnquiry),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const getEnquiryById = async (enquiryId, user) => {
  const enquiry = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    include: {
      customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
      mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
      part: { select: { id: true, name: true, partNumber: true, price: true } },
    },
  });

  if (!enquiry) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  if (user.role !== ROLES.SUPER_ADMIN && enquiry.customerId !== user.userId) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  return formatEnquiry(enquiry);
};

const cancelEnquiry = async (enquiryId, customerId) => {
  const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId } });

  if (!enquiry) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  if (enquiry.customerId !== customerId) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  if (enquiry.status === 'RESOLVED') {
    throw new AppError('Cannot cancel a resolved enquiry', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_RESOLVED);
  }

  if (enquiry.status === 'CANCELLED') {
    throw new AppError('Enquiry is already cancelled', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_CANCELLED);
  }

  if (!['NEW', 'IN_PROGRESS'].includes(enquiry.status)) {
    throw new AppError(`Cannot cancel enquiry in '${enquiry.status}' status`, HTTP_STATUS.BAD_REQUEST, ERROR_CODES.INVALID_STATUS_TRANSITION);
  }

  const updated = await prisma.enquiry.update({
    where: { id: enquiryId },
    data: { status: 'CANCELLED' },
    include: {
      customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
      mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
      part: { select: { id: true, name: true, partNumber: true, price: true } },
    },
  });

  return formatEnquiry(updated);
};

const getAdminEnquiries = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query.page, query.limit);
  const search = query.search?.trim();

  const where = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.mobileId) {
    where.mobileId = query.mobileId;
  }

  if (query.partId) {
    where.partId = query.partId;
  }

  if (query.customerId) {
    where.customerId = query.customerId;
  }

  if (search) {
    where.OR = [
      { subject: { contains: search, mode: 'insensitive' } },
      { message: { contains: search, mode: 'insensitive' } },
      { customer: { name: { contains: search, mode: 'insensitive' } } },
      { customer: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  let orderBy = { createdAt: 'desc' };
  if (query.sort === 'oldest' || query.sortOrder?.toLowerCase() === 'asc') {
    orderBy = { createdAt: 'asc' };
  }

  const [total, enquiries] = await prisma.$transaction([
    prisma.enquiry.count({ where }),
    prisma.enquiry.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
        mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
        part: { select: { id: true, name: true, partNumber: true, price: true } },
      },
    }),
  ]);

  return {
    enquiries: enquiries.map(formatEnquiry),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
};

const respondToEnquiry = async (enquiryId, responseText, adminId) => {
  const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId } });

  if (!enquiry) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  if (enquiry.status === 'RESOLVED') {
    throw new AppError('Cannot respond to a resolved enquiry', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_RESOLVED);
  }

  if (enquiry.status === 'CANCELLED') {
    throw new AppError('Cannot respond to a cancelled enquiry', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_CANCELLED);
  }

  const updated = await prisma.enquiry.update({
    where: { id: enquiryId },
    data: {
      adminResponse: responseText.trim(),
      respondedBy: adminId,
      respondedAt: new Date(),
      status: 'RESPONDED',
    },
    include: {
      customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
      mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
      part: { select: { id: true, name: true, partNumber: true, price: true } },
    },
  });

  notificationService.createNotification({
    userId: updated.customerId,
    type: 'ENQUIRY_RESPONDED',
    channel: 'EMAIL',
    title: `Response to Enquiry: "${updated.subject}"`,
    message: responseText.trim(),
    referenceId: updated.id,
    referenceType: 'ENQUIRY',
    emailData: { subject: updated.subject, adminResponse: responseText.trim() },
  }).catch((err) => console.error('⚠️ [ASYNC BACKGROUND ERROR]:', err?.message || err));

  return formatEnquiry(updated);
};

const updateEnquiryStatus = async (enquiryId, newStatus) => {
  const enquiry = await prisma.enquiry.findUnique({ where: { id: enquiryId } });

  if (!enquiry) {
    throw new AppError('Enquiry not found', HTTP_STATUS.NOT_FOUND, ERROR_CODES.ENQUIRY_NOT_FOUND);
  }

  const currentStatus = enquiry.status;

  if (currentStatus === newStatus) {
    return formatEnquiry(enquiry);
  }

  if (currentStatus === 'RESOLVED') {
    throw new AppError('Cannot modify status of a resolved enquiry', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_RESOLVED);
  }

  if (currentStatus === 'CANCELLED') {
    throw new AppError('Cannot modify status of a cancelled enquiry', HTTP_STATUS.BAD_REQUEST, ERROR_CODES.ENQUIRY_ALREADY_CANCELLED);
  }

  const allowedTransitions = {
    NEW: ['IN_PROGRESS', 'CANCELLED'],
    IN_PROGRESS: ['RESPONDED', 'CANCELLED'],
    RESPONDED: ['RESOLVED', 'IN_PROGRESS'],
  };

  const validNextStates = allowedTransitions[currentStatus] || [];
  if (!validNextStates.includes(newStatus)) {
    throw new AppError(
      `Invalid status transition from '${currentStatus}' to '${newStatus}'`,
      HTTP_STATUS.BAD_REQUEST,
      ERROR_CODES.INVALID_STATUS_TRANSITION
    );
  }

  const updated = await prisma.enquiry.update({
    where: { id: enquiryId },
    data: { status: newStatus },
    include: {
      customer: { select: { id: true, name: true, email: true, mobileNumber: true } },
      mobile: { select: { id: true, name: true, modelNumber: true, price: true, sellingPrice: true } },
      part: { select: { id: true, name: true, partNumber: true, price: true } },
    },
  });

  return formatEnquiry(updated);
};

module.exports = {
  createEnquiry,
  getCustomerEnquiries,
  getEnquiryById,
  cancelEnquiry,
  getAdminEnquiries,
  respondToEnquiry,
  updateEnquiryStatus,
};
