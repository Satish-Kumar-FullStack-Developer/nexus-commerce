import authService from '../services/AuthService.js';
import { ApiError } from '../../../../shared/errorHandler.js';
import logger from '../../../../shared/logger.js';

export class AuthController {
  /**
   * Register user
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async register(req, res, next) {
    try {
      const user = await authService.register(req.validatedData);
      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: user,
      });
    } catch (error) {
      logger.error('Registration error:', error.message);
      next(new ApiError(error.message, 400, 'REGISTRATION_FAILED'));
    }
  }

  /**
   * Login user
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async login(req, res, next) {
    try {
      const result = await authService.login(req.validatedData);
      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: result,
      });
    } catch (error) {
      logger.error('Login error:', error.message);
      next(new ApiError(error.message, 401, 'LOGIN_FAILED'));
    }
  }

  /**
   * Validate token
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async validateToken(req, res, next) {
    try {
      const token = req.headers.authorization?.split(' ')[1];
      if (!token) {
        throw new Error('Token not provided');
      }

      const decoded = await authService.validateToken(token);
      res.status(200).json({
        success: true,
        message: 'Token is valid',
        data: decoded,
      });
    } catch (error) {
      logger.error('Token validation error:', error.message);
      next(new ApiError('Invalid token', 401, 'TOKEN_INVALID'));
    }
  }

  /**
   * Get user profile
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async getProfile(req, res, next) {
    try {
      const user = await authService.getUserById(req.user.id);
      res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      logger.error('Get profile error:', error.message);
      next(new ApiError(error.message, 404, 'USER_NOT_FOUND'));
    }
  }

  /**
   * Update profile
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async updateProfile(req, res, next) {
    try {
      const user = await authService.updateProfile(req.user.id, req.validatedData);
      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: user,
      });
    } catch (error) {
      logger.error('Update profile error:', error.message);
      next(new ApiError(error.message, 400, 'UPDATE_FAILED'));
    }
  }

  /**
   * Change password
   * @param {Object} req - Express request
   * @param {Object} res - Express response
   */
  async changePassword(req, res, next) {
    try {
      await authService.changePassword(
        req.user.id,
        req.validatedData.oldPassword,
        req.validatedData.newPassword
      );
      res.status(200).json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error) {
      logger.error('Change password error:', error.message);
      next(new ApiError(error.message, 400, 'PASSWORD_CHANGE_FAILED'));
    }
  }
}

export default new AuthController();
