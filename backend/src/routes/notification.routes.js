const express = require('express');
const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  retryFailedNotification,
} = require('../controllers/notification.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { validate } = require('../middleware/validation.middleware');
const {
  getNotificationsQuerySchema,
  notificationIdParamSchema,
} = require('../validators/notification.validator');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticateToken);

router.get('/', validate(getNotificationsQuerySchema, 'query'), getNotifications);

router.get('/unread-count', getUnreadCount);

router.patch('/:id/read', validate(notificationIdParamSchema, 'params'), markAsRead);

router.post('/admin/notifications/:id/retry', authorizeRoles(ROLES.SUPER_ADMIN), validate(notificationIdParamSchema, 'params'), retryFailedNotification);

module.exports = router;
