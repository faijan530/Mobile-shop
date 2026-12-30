const express = require('express');
const { getHealthStatus, getDatabaseHealth } = require('../controllers/health.controller');
const authRoutes = require('./auth.routes');
const userRoutes = require('./user.routes');
const adminUserRoutes = require('./admin.user.routes');
const brandRoutes = require('./brand.routes');
const mobileRoutes = require('./mobile.routes');
const partCategoryRoutes = require('./partCategory.routes');
const partRoutes = require('./part.routes');
const inventoryRoutes = require('./inventory.routes');
const catalogRoutes = require('./catalog.routes');
const enquiryRoutes = require('./enquiry.routes');
const adminEnquiryRoutes = require('./admin.enquiry.routes');
const requestRoutes = require('./request.routes');
const adminRequestRoutes = require('./admin.request.routes');
const adminDashboardRoutes = require('./admin-dashboard.routes');
const notificationRoutes = require('./notification.routes');

const router = express.Router();

router.get('/health', getHealthStatus);

router.get('/health/database', getDatabaseHealth);

router.use('/auth', authRoutes);

router.use('/users', userRoutes);

router.use('/admin/users', adminUserRoutes);

router.use('/brands', brandRoutes);
router.use('/mobiles', mobileRoutes);

router.use('/part-categories', partCategoryRoutes);
router.use('/parts', partRoutes);
router.use('/inventory', inventoryRoutes);

router.use('/', catalogRoutes);

router.use('/enquiries', enquiryRoutes);
router.use('/admin/enquiries', adminEnquiryRoutes);

router.use('/requests', requestRoutes);
router.use('/admin/requests', adminRequestRoutes);

router.use('/admin/dashboard', adminDashboardRoutes);

const adminDashboardController = require('../controllers/admin-dashboard.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { ROLES } = require('../utils/constants');
router.get('/admin/audit-logs', authenticateToken, authorizeRoles(ROLES.SUPER_ADMIN), adminDashboardController.getAuditLogs);

router.use('/notifications', notificationRoutes);

module.exports = router;
