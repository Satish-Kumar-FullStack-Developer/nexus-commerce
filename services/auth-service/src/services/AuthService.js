import bcryptjs from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { generateToken, verifyToken } from '../../../../shared/auth.js';
import User from '../models/User.js';
import logger from '../../../../shared/logger.js';

export class AuthService {
  /**
   * Register a new user
   * @param {Object} userData - User registration data
   * @returns {Object} - Registered user object (without password)
   */
  async register(userData) {
    const { email, password, name } = userData;

    // Check if user already exists
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Hash password
    const hashedPassword = await bcryptjs.hash(password, 10);

    // Create user
    const user = await User.create({
      email,
      password: hashedPassword,
      name,
      role: 'user',
    });

    logger.info(`New user registered: ${email}`);

    // Return user without password
    return this.sanitizeUser(user);
  }

  /**
   * Login user
   * @param {Object} credentials - User login credentials
   * @returns {Object} - Token and user object
   */
  async login(credentials) {
    const { email, password } = credentials;

    // Find user
    const user = await User.findByEmail(email);
    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await bcryptjs.compare(password, user.password);
    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate token
    const token = generateToken(
      {
        id: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_EXPIRY || '24h'
    );

    logger.info(`User logged in: ${email}`);

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Validate token
   * @param {String} token - JWT token
   * @returns {Object} - Decoded token data
   */
  async validateToken(token) {
    return verifyToken(token);
  }

  /**
   * Get user by ID
   * @param {String} userId - User ID
   * @returns {Object} - User object
   */
  async getUserById(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }
    return this.sanitizeUser(user);
  }

  /**
   * Update user profile
   * @param {String} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Object} - Updated user object
   */
  async updateProfile(userId, updateData) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    const updatedUser = await User.update(userId, updateData);

    logger.info(`User profile updated: ${userId}`);
    return this.sanitizeUser(updatedUser);
  }

  /**
   * Change password
   * @param {String} userId - User ID
   * @param {String} oldPassword - Current password
   * @param {String} newPassword - New password
   * @returns {Boolean} - Success status
   */
  async changePassword(userId, oldPassword, newPassword) {
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Verify old password
    const isPasswordValid = await bcryptjs.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcryptjs.hash(newPassword, 10);

    await User.update(userId, {
      password: hashedPassword,
    });

    logger.info(`Password changed for user: ${userId}`);
    return true;
  }

  /**
   * Remove sensitive data from user object
   * @param {Object} user - User object
   * @returns {Object} - Sanitized user object
   */
  sanitizeUser(user) {
    const { password, ...sanitized } = user;
    return sanitized;
  }
}

export default new AuthService();
