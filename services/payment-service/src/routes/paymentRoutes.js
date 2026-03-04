import express from 'express';
import Joi from 'joi';
import paymentController from '../controllers/PaymentController.js';
import { validateRequest } from '../../../../shared/validation.js';
import { authenticateToken, authorize } from '../../../../shared/auth.js';

const router = express.Router();

// Validation schemas
const processPaymentSchema = Joi.object({
  orderId: Joi.string()
    .pattern(/^[0-9a-fA-F]{24}$/)
    .required()
    .messages({
      'string.pattern.base': 'orderId must be a valid MongoDB ObjectId',
    }),
  amount: Joi.number().positive().required(),
  currency: Joi.string().default('USD'),
  paymentMethod: Joi.string()
    .valid('credit_card', 'debit_card', 'wallet', 'upi', 'net_banking'),
  method: Joi.string() // Accept "method" as alternative to "paymentMethod"
    .valid('credit_card', 'debit_card', 'wallet', 'upi', 'net_banking'),
  cardToken: Joi.string(),
  cardDetails: Joi.object({
    number: Joi.string(),
    expiry: Joi.string(),
    cvv: Joi.string(),
  }),
  transactionId: Joi.string(),
}).custom((value) => {
  // Use method if paymentMethod is not provided
  if (value.method && !value.paymentMethod) {
    value.paymentMethod = value.method;
  }
  // Set default paymentMethod if neither is provided
  if (!value.paymentMethod) {
    value.paymentMethod = 'credit_card';
  }
  // Generate mock token if not provided
  if (!value.cardToken) {
    value.cardToken = `mock-token-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  // Set default currency
  if (!value.currency) {
    value.currency = 'USD';
  }
  delete value.method;
  return value;
});

const refundSchema = Joi.object({
  amount: Joi.number().positive(),
});

// All routes require authentication
router.use(authenticateToken);

// User routes
router.post('/', validateRequest(processPaymentSchema), paymentController.processPayment);
router.get('/my-payments', paymentController.getUserPayments);
router.get('/:id', paymentController.getPayment);
router.get('/order/:orderId', paymentController.getPaymentByOrderId);
router.post('/:id/refund', validateRequest(refundSchema), paymentController.refundPayment);

// Admin routes
router.get('/', authorize('admin'), paymentController.getAllPayments);

export default router;
