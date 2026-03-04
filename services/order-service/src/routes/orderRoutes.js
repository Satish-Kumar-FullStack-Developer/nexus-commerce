import express from 'express';
import Joi from 'joi';
import orderController from '../controllers/OrderController.js';
import { validateRequest } from '../../../../shared/validation.js';
import { authenticateToken, authorize } from '../../../../shared/auth.js';
import { ORDER_STATUS } from '../models/Order.js';

const router = express.Router();

// Validation schemas
const createOrderSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.string().required(),
        quantity: Joi.number().positive().required(),
        price: Joi.number().positive().required(),
      })
    )
    .required(),
  totalAmount: Joi.number().positive().required(),
  shippingAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zipCode: Joi.string().required(),
    country: Joi.string().required(),
  }).required(),
  paymentMethod: Joi.string().valid('credit_card', 'debit_card', 'wallet').required(),
});

const updateStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...Object.values(ORDER_STATUS))
    .required(),
});

// Protected routes - all require authentication
router.use(authenticateToken);

// User routes
router.post('/', validateRequest(createOrderSchema), orderController.createOrder);
router.get('/my-orders', orderController.getUserOrders);
router.get('/:id', orderController.getOrder);
router.post('/:id/cancel', orderController.cancelOrder);

// Admin routes
router.get('/', authorize('admin'), orderController.getAllOrders);
router.put(
  '/:id/status',
  authorize('admin'),
  validateRequest(updateStatusSchema),
  orderController.updateOrderStatus
);

export default router;
