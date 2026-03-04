import express from 'express';
import Joi from 'joi';
import productController from '../controllers/ProductController.js';
import { validateRequest } from '../../../../shared/validation.js';
import { authenticateToken, authorize } from '../../../../shared/auth.js';

const router = express.Router();

// Validation schemas
const createProductSchema = Joi.object({
  name: Joi.string().required(),
  description: Joi.string().required(),
  price: Joi.number().positive().required(),
  stock: Joi.number().integer().min(0).required(),
  category: Joi.string().required(),
  sku: Joi.string().required(),
});

const updateProductSchema = Joi.object({
  name: Joi.string(),
  description: Joi.string(),
  price: Joi.number().positive(),
  stock: Joi.number().integer().min(0),
  category: Joi.string(),
  sku: Joi.string(),
});

const stockUpdateSchema = Joi.object({
  quantity: Joi.number().positive().required(),
});

// Public routes
router.get('/', productController.getAllProducts);
router.get('/:id', productController.getProduct);
router.get('/category/:category', productController.getProductsByCategory);

// Admin routes (protected)
router.post(
  '/',
  authenticateToken,
  validateRequest(createProductSchema),
  productController.createProduct
);

router.put(
  '/:id',
  authenticateToken,
  authorize('admin'),
  validateRequest(updateProductSchema),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticateToken,
  authorize('admin'),
  productController.deleteProduct
);

// Stock management routes
router.post(
  '/:id/decrease-stock',
  authenticateToken,
  validateRequest(stockUpdateSchema),
  productController.decreaseStock
);

router.post(
  '/:id/increase-stock',
  authenticateToken,
  authorize('admin'),
  validateRequest(stockUpdateSchema),
  productController.increaseStock
);

export default router;
