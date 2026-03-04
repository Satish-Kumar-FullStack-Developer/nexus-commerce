import express from 'express';
import Joi from 'joi';
import paymentController from '../controllers/PaymentController.js';
import { validateRequest } from '../../../../shared/validation.js';
import { authenticateToken, authorize } from '../../../../shared/auth.js';

const router = express.Router();

// Validation schemas
const processPaymentSchema = Joi.object({
  orderId: Joi.string().uuid().required(),
  amount: Joi.number().positive().required(),
  currency: Joi.string().default('USD'),
  paymentMethod: Joi.string()
    .valid('credit_card', 'debit_card', 'wallet')
    .required(),
  cardToken: Joi.string().required(), // In production, use Stripe/PayPal tokens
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
