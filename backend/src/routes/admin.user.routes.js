const express = require('express');
const userController = require('../controllers/user.controller');
const { validate } = require('../middleware/validation.middleware');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { ROLES } = require('../utils/constants');
const {
  adminUpdateUserSchema,
  adminUpdateStatusSchema,
} = require('../validators/user.validator');

const router = express.Router();

router.use(authenticateToken, authorizeRoles(ROLES.SUPER_ADMIN));

router.get('/', userController.getAdminUsers);

router.get('/:id', userController.getAdminUserById);

router.patch('/:id', validate(adminUpdateUserSchema), userController.adminUpdateUser);

router.patch('/:id/status', validate(adminUpdateStatusSchema), userController.adminUpdateUserStatus);

module.exports = router;
