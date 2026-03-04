# NexusCommerce API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

## Response Format
All responses follow this structure:
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* Response data */ }
}
```

---

## 🔐 Auth Service

### Register User
```
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123",
  "name": "John Doe"
}

Response:
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "role": "user",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securePassword123"
}

Response:
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": { /* user object */ }
  }
}
```

### Validate Token
```
POST /auth/validate
Authorization: Bearer TOKEN

Response:
{
  "success": true,
  "message": "Token is valid",
  "data": {
    "id": "uuid",
    "email": "user@example.com",
    "role": "user"
  }
}
```

### Get Profile
```
GET /auth/profile
Authorization: Bearer TOKEN

Response:
{
  "success": true,
  "data": { /* full user object */ }
}
```

### Update Profile
```
PUT /auth/profile
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

### Change Password
```
POST /auth/change-password
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "oldPassword": "oldPassword123",
  "newPassword": "newPassword456"
}
```

---

## 📦 Product Service

### List Products
```
GET /products?page=1&limit=10

Response:
{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Laptop",
      "description": "High-performance laptop",
      "price": 999.99,
      "stock": 50,
      "category": "Electronics",
      "sku": "LAP-001",
      "createdAt": "2024-01-01T00:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### Get Product
```
GET /products/:id

Response:
{
  "success": true,
  "data": { /* product object */ }
}
```

### Get Products by Category
```
GET /products/category/Electronics
```

### Create Product (Admin Only)
```
POST /products
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "name": "Laptop",
  "description": "High-performance laptop",
  "price": 999.99,
  "stock": 50,
  "category": "Electronics",
  "sku": "LAP-001"
}
```

### Update Product (Admin Only)
```
PUT /products/:id
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "price": 899.99,
  "stock": 45
}
```

### Delete Product (Admin Only)
```
DELETE /products/:id
Authorization: Bearer ADMIN_TOKEN
```

### Decrease Stock
```
POST /products/:id/decrease-stock
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "quantity": 5
}
```

### Increase Stock (Admin Only)
```
POST /products/:id/increase-stock
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "quantity": 10
}
```

---

## 📋 Order Service

### Create Order
```
POST /orders
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "items": [
    {
      "productId": "1",
      "quantity": 2,
      "price": 999.99
    }
  ],
  "totalAmount": 1999.98,
  "shippingAddress": {
    "street": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "country": "USA"
  },
  "paymentMethod": "credit_card"
}

Response:
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "items": [...],
    "totalAmount": 1999.98,
    "status": "pending",
    "shippingAddress": {...},
    "paymentMethod": "credit_card",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### Get User Orders
```
GET /orders/my-orders?page=1&limit=10
Authorization: Bearer TOKEN

Response:
{
  "success": true,
  "data": [/* orders array */],
  "pagination": { /* pagination info */ }
}
```

### Get Order Details
```
GET /orders/:id
Authorization: Bearer TOKEN

Response:
{
  "success": true,
  "data": { /* order object */ }
}
```

### Get All Orders (Admin Only)
```
GET /orders?page=1&limit=10
Authorization: Bearer ADMIN_TOKEN
```

### Update Order Status (Admin Only)
```
PUT /orders/:id/status
Authorization: Bearer ADMIN_TOKEN
Content-Type: application/json

{
  "status": "confirmed"
}

Valid statuses: pending, confirmed, processing, shipped, delivered, cancelled, failed
```

### Cancel Order
```
POST /orders/:id/cancel
Authorization: Bearer TOKEN

Note: Can only cancel pending orders
```

---

## 💳 Payment Service

### Process Payment
```
POST /payments
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "orderId": "uuid",
  "amount": 1999.98,
  "currency": "USD",
  "paymentMethod": "credit_card",
  "cardToken": "tok_visa"
}

Response:
{
  "success": true,
  "message": "Payment processed",
  "data": {
    "id": "uuid",
    "orderId": "uuid",
    "userId": "uuid",
    "amount": 1999.98,
    "currency": "USD",
    "status": "success",
    "paymentMethod": "credit_card",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### Get User Payments
```
GET /payments/my-payments?page=1&limit=10
Authorization: Bearer TOKEN
```

### Get Payment Details
```
GET /payments/:id
Authorization: Bearer TOKEN
```

### Get Payment by Order
```
GET /payments/order/:orderId
Authorization: Bearer TOKEN
```

### Refund Payment
```
POST /payments/:id/refund
Authorization: Bearer TOKEN
Content-Type: application/json

{
  "amount": 999.99  // Optional, full refund if not provided
}

Response:
{
  "success": true,
  "message": "Payment refunded successfully",
  "data": {
    "id": "uuid",
    "status": "refunded",
    "refundAmount": 1999.98,
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

### Get All Payments (Admin Only)
```
GET /payments?page=1&limit=10
Authorization: Bearer ADMIN_TOKEN
```

---

## 🏥 Health Checks

### API Gateway Health
```
GET /health

Response:
{
  "status": "up",
  "service": "api-gateway",
  "services": {
    "auth": true,
    "product": true,
    "order": true,
    "payment": true
  },
  "timestamp": "2024-01-01T00:00:00Z"
}
```

### Individual Service Health
```
GET http://localhost:3001/health  (Auth)
GET http://localhost:3002/health  (Product)
GET http://localhost:3003/health  (Order)
GET http://localhost:3004/health  (Payment)
```

---

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "\"email\" must be a valid email"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "code": "UNAUTHORIZED",
  "message": "Access token required"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "code": "FORBIDDEN",
  "message": "Insufficient permissions"
}
```

### 404 Not Found
```json
{
  "success": false,
  "code": "NOT_FOUND",
  "message": "Resource not found"
}
```

### 429 Too Many Requests
```json
{
  "success": false,
  "code": "TOO_MANY_REQUESTS",
  "message": "Too many requests, please try again later"
}
```

### 503 Service Unavailable
```json
{
  "success": false,
  "code": "SERVICE_UNAVAILABLE",
  "message": "Service temporarily unavailable"
}
```

---

## Rate Limiting

- **Limit**: 100 requests per 15 minutes per IP
- **Headers**:
  - `X-RateLimit-Limit`: Maximum requests allowed
  - `X-RateLimit-Remaining`: Requests remaining
  - `X-RateLimit-Reset`: Time when limit resets

---

## Pagination

List endpoints support pagination:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

Example:
```
GET /products?page=2&limit=20
```

---

## Sorting & Filtering

Future enhancements will support:
- Sorting: `?sort=name&order=asc`
- Filtering: `?category=Electronics&minPrice=500&maxPrice=1000`

---

## Webhooks (Coming Soon)

Services will emit webhooks for:
- `order.created`
- `order.updated`
- `payment.completed`
- `payment.failed`
- `shipment.updated`

---

## Testing the API

### Using cURL
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Using Postman
1. Import the API collection from `postman_collection.json`
2. Set the `{{base_url}}` variable to `http://localhost:5000/api`
3. Set the `{{token}}` variable after login

### Using Insomnia
Similar to Postman, import the collection and configure environment variables.

---

## WebSocket API (Coming Soon)

Real-time updates will be available via WebSocket:
```
ws://localhost:5000/ws
```

Messages:
```json
{
  "type": "order.updated",
  "data": { /* order data */ }
}
```

---

## Changelog

### v1.0.0 (2024-01-01)
- Initial release
- Auth, Product, Order, and Payment services
- RabbitMQ event streaming
- Redis caching
- API Gateway
- Docker support
- CI/CD pipeline

### Future Versions
- Database integration
- WebSocket real-time updates
- GraphQL API
- Advanced caching
- Kubernetes support
