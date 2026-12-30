const express = require('express');
const adminDashboardController = require('../controllers/admin-dashboard.controller');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(authenticateToken, authorizeRoles(ROLES.SUPER_ADMIN));

router.get('/', adminDashboardController.getDashboard);

router.get('/recent-enquiries', adminDashboardController.getRecentEnquiries);

router.get('/recent-requests', adminDashboardController.getRecentRequests);

router.get('/attention', adminDashboardController.getAttentionItems);

router.get('/audit-logs', adminDashboardController.getAuditLogs);

module.exports = router;
