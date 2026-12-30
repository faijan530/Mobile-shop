const express = require('express');
const authController = require('../controllers/auth.controller');
const userController = require('../controllers/user.controller');
const { validate } = require('../middleware/validation.middleware');
const { authenticateToken } = require('../middleware/auth.middleware');
const { registerSchema, loginSchema } = require('../validators/auth.validator');
const { forgotPasswordSchema, resetPasswordSchema } = require('../validators/user.validator');

const { createRateLimiter } = require('../middleware/rate-limit.middleware');

const router = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: 'Too many authentication attempts. Please try again after 15 minutes.',
});

router.post('/register', validate(registerSchema), authController.register);

router.post('/login', authRateLimiter, validate(loginSchema), authController.login);

router.post('/logout', userController.logout);

router.post('/forgot-password', authRateLimiter, validate(forgotPasswordSchema), userController.forgotPassword);

router.post('/reset-password', authRateLimiter, validate(resetPasswordSchema), userController.resetPassword);

router.get('/me', authenticateToken, authController.getProfile);

module.exports = router;
