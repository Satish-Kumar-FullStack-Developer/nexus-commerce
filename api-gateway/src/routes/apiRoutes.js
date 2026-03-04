import express from 'express';
import { proxyRequest } from '../middleware/proxy.js';
import { authenticateToken } from '../../../shared/auth.js';

const router = express.Router();

const SERVICE_URLS = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  product: process.env.PRODUCT_SERVICE_URL || 'http://localhost:3002',
  order: process.env.ORDER_SERVICE_URL || 'http://localhost:3003',
  payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3004',
};

// ==================== Auth Routes ====================
router.post('/auth/register', (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/register');
});

router.post('/auth/login', (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/login');
});

router.post('/auth/validate', (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/validate');
});

router.get('/auth/profile', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/profile');
});

router.put('/auth/profile', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/profile');
});

router.post('/auth/change-password', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.auth, '/api/auth/change-password');
});

// ==================== Product Routes ====================
router.get('/products', (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products${query ? '?' + query : ''}`);
});

router.get('/products/:id', (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/${req.params.id}`);
});

router.get('/products/category/:category', (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/category/${req.params.category}`);
});

router.post('/products', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, '/api/products');
});

router.put('/products/:id', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/${req.params.id}`);
});

router.delete('/products/:id', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/${req.params.id}`);
});

router.post('/products/:id/decrease-stock', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/${req.params.id}/decrease-stock`);
});

router.post('/products/:id/increase-stock', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.product, `/api/products/${req.params.id}/increase-stock`);
});

// ==================== Order Routes ====================
router.post('/orders', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.order, '/api/orders');
});

router.get('/orders/my-orders', authenticateToken, (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  proxyRequest(req, res, SERVICE_URLS.order, `/api/orders/my-orders${query ? '?' + query : ''}`);
});

router.get('/orders/:id', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.order, `/api/orders/${req.params.id}`);
});

router.post('/orders/:id/cancel', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.order, `/api/orders/${req.params.id}/cancel`);
});

router.put('/orders/:id/status', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.order, `/api/orders/${req.params.id}/status`);
});

router.get('/orders', authenticateToken, (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  proxyRequest(req, res, SERVICE_URLS.order, `/api/orders${query ? '?' + query : ''}`);
});

// ==================== Payment Routes ====================
router.post('/payments', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.payment, '/api/payments');
});

router.get('/payments/my-payments', authenticateToken, (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  proxyRequest(req, res, SERVICE_URLS.payment, `/api/payments/my-payments${query ? '?' + query : ''}`);
});

router.get('/payments/:id', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.payment, `/api/payments/${req.params.id}`);
});

router.get('/payments/order/:orderId', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.payment, `/api/payments/order/${req.params.orderId}`);
});

router.post('/payments/:id/refund', authenticateToken, (req, res) => {
  proxyRequest(req, res, SERVICE_URLS.payment, `/api/payments/${req.params.id}/refund`);
});

router.get('/payments', authenticateToken, (req, res) => {
  const query = new URLSearchParams(req.query).toString();
  proxyRequest(req, res, SERVICE_URLS.payment, `/api/payments${query ? '?' + query : ''}`);
});

export default router;
