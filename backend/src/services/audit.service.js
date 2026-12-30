const { prisma } = require('../config/database');

const sanitizeAuditData = (data) => {
  if (!data || typeof data !== 'object') return data;

  const sensitiveKeys = [
    'password',
    'passwordHash',
    'resetToken',
    'resetTokenHash',
    'token',
    'jwtSecret',
    'authorization',
  ];

  const sanitized = { ...data };
  for (const key of Object.keys(sanitized)) {
    if (sensitiveKeys.includes(key.toLowerCase())) {
      delete sanitized[key];
    }
  }

  return sanitized;
};

const createAuditLog = async ({
  userId = null,
  action,
  entityType = null,
  entityId = null,
  oldValue = null,
  newValue = null,
  ipAddress = null,
  userAgent = null,
}) => {
  try {
    const cleanOldValue = oldValue ? sanitizeAuditData(oldValue) : null;
    const cleanNewValue = newValue ? sanitizeAuditData(newValue) : null;

    return await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        oldValue: cleanOldValue,
        newValue: cleanNewValue,
        ipAddress,
        userAgent,
      },
    });
  } catch (error) {
    console.error('⚠️ [AuditLog Error]: Failed to create audit log entry:', error.message);
    return null;
  }
};

const getAuditLogs = async (query = {}) => {
  const { page = 1, limit = 20, userId, action, entityType } = query;
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 20;
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (userId) where.userId = userId;
  if (action) where.action = action;
  if (entityType) where.entityType = entityType;

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

module.exports = {
  createAuditLog,
  getAuditLogs,
};
