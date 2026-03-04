import express from 'express';
import Joi from 'joi';
import authController from '../controllers/AuthController.js';
import { validateRequest } from '../../../../shared/validation.js';
import { authenticateToken } from '../../../../shared/auth.js';

const router = express.Router();

// Validation schemas
const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  name: Joi.string().required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const updateProfileSchema = Joi.object({
  name: Joi.string(),
  email: Joi.string().email(),
});

const changePasswordSchema = Joi.object({
  oldPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required(),
});

// Public routes
router.post('/register', validateRequest(registerSchema), authController.register);
router.post('/login', validateRequest(loginSchema), authController.login);
router.post('/validate', authController.validateToken);

// Protected routes
router.get('/profile', authenticateToken, authController.getProfile);
router.put(
  '/profile',
  authenticateToken,
  validateRequest(updateProfileSchema),
  authController.updateProfile
);
router.post(
  '/change-password',
  authenticateToken,
  validateRequest(changePasswordSchema),
  authController.changePassword
);

export default router;
