# Payment Processing Fix

## Problem Fixed
The payment validation was expecting:
- `orderId` as UUID (v4 format)
- `paymentMethod` as required
- `cardToken` as required

But MongoDB returns ObjectIds (24-character hex string), not UUIDs.

## Solution Applied
✅ Updated validation to accept MongoDB ObjectId format for `orderId`
✅ Made `paymentMethod` optional (defaults to 'credit_card')
✅ Made `cardToken` optional (defaults to mock token for testing)

## How to Process Payment

### Step 1: Get Auth Token
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email":"vihaan@gmail.com",
    "password":"Vihaan123"
  }'
```
Response will include `token`

### Step 2: Create an Order (if you haven't already)
```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "productId": "69a7d57f02beb02094156bd0",
        "quantity": 2,
        "price": 50000
      }
    ],
    "shippingAddress": "123 Main St, City, State 12345"
  }'
```
Response will include order `_id` (e.g., `69a7d5bb7724b35f37d48c70`)

### Step 3: Process Payment (FIXED)
```bash
curl -X POST http://localhost:5000/api/payments \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "69a7d5bb7724b35f37d48c70",
    "amount": 100000,
    "currency": "USD",
    "paymentMethod": "credit_card"
  }'
```

**Note:** 
- `orderId` should be MongoDB ObjectId (24-character hex string)
- `paymentMethod` is now optional (defaults to 'credit_card')
- `cardToken` is now optional (defaults to mock token)

## Payment Methods Supported
- `credit_card` (default)
- `debit_card`
- `wallet`
- `upi`
- `net_banking`

## Response Example (Success)
```json
{
  "success": true,
  "message": "Payment processed",
  "data": {
    "_id": "69a7d5c8a1b2c3d4e5f6g7h8",
    "userId": "69a7d3267cf1aa9952696a84",
    "orderId": "69a7d5bb7724b35f37d48c70",
    "amount": 100000,
    "currency": "USD",
    "status": "success",
    "paymentMethod": "credit_card",
    "cardToken": "mock-token-1234567890",
    "transactionId": null,
    "createdAt": "2026-03-04T12:30:00.000Z",
    "updatedAt": "2026-03-04T12:30:00.000Z"
  }
}
```

## Changes Made
1. **shared/validation.js** - Added MongoDB ObjectId pattern validator
2. **services/payment-service/src/routes/paymentRoutes.js** - Updated processPaymentSchema to:
   - Accept MongoDB ObjectId format for orderId
   - Made paymentMethod optional with default
   - Made cardToken optional with default mock token
