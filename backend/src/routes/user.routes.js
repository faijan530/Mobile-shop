const express = require('express');
const userController = require('../controllers/user.controller');
const { validate } = require('../middleware/validation.middleware');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { ROLES } = require('../utils/constants');
const {
  changePasswordSchema,
  updateProfileSchema,
  adminUpdateUserSchema,
  adminUpdateStatusSchema,
} = require('../validators/user.validator');

const router = express.Router();

router.get('/profile', authenticateToken, userController.getProfile);

router.patch('/profile', authenticateToken, validate(updateProfileSchema), userController.updateProfile);

router.patch('/change-password', authenticateToken, validate(changePasswordSchema), userController.changePassword);

router.get('/export-data', authenticateToken, userController.exportUserData);

router.post('/withdraw-consent', authenticateToken, userController.withdrawConsent);

router.post('/request-erasure', authenticateToken, userController.requestDataErasure);

module.exports = router;
