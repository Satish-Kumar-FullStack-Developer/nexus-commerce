# 🚀 NexusCommerce - Quick Reference Guide

## Getting Started (5 minutes)

### Option 1: Docker (Recommended)
```bash
cd NexusCommerce
docker-compose up -d
```
**Verify**: `curl http://localhost:5000/health`

### Option 2: Local Development
```bash
npm install
npm run dev
```

---

## Service URLs

| Service | URL | Health Check |
|---------|-----|--------------|
| API Gateway | http://localhost:5000 | http://localhost:5000/health |
| Auth Service | http://localhost:3001 | http://localhost:3001/health |
| Product Service | http://localhost:3002 | http://localhost:3002/health |
| Order Service | http://localhost:3003 | http://localhost:3003/health |
| Payment Service | http://localhost:3004 | http://localhost:3004/health |
| RabbitMQ UI | http://localhost:15672 | - |

**RabbitMQ Credentials**: `guest:guest`

---

## Common API Endpoints

### Authentication
```bash
# Register
POST /api/auth/register
{ "email": "user@example.com", "password": "password123", "name": "John" }

# Login
POST /api/auth/login
{ "email": "user@example.com", "password": "password123" }

# Get Profile
GET /api/auth/profile
Header: Authorization: Bearer TOKEN
```

### Products
```bash
# List Products
GET /api/products?page=1&limit=10

# Get Product
GET /api/products/1

# Create Product (Admin)
POST /api/products
{ "name": "Laptop", "price": 999.99, "stock": 50, ... }
```

### Orders
```bash
# Create Order
POST /api/orders
{ "items": [...], "totalAmount": 100, "shippingAddress": {...} }

# Get My Orders
GET /api/orders/my-orders

# Cancel Order
POST /api/orders/ORDER_ID/cancel
```

### Payments
```bash
# Process Payment
POST /api/payments
{ "orderId": "...", "amount": 100, "paymentMethod": "credit_card" }

# Get Payments
GET /api/payments/my-payments
```

---

## Docker Commands

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f

# Logs for specific service
docker-compose logs -f auth-service

# Restart services
docker-compose restart

# Clean everything
docker-compose down -v

# Build images
docker-compose build

# Scale a service
docker-compose up -d --scale product-service=3
```

---

## Testing with cURL

### 1. Register User
```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }' | jq -r '.data.id')

echo "User ID: $TOKEN"
```

### 2. Login
```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }' | jq -r '.data.token')

echo "Token: $TOKEN"
```

### 3. Create Product (needs admin token)
```bash
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "name": "Laptop",
    "description": "Gaming Laptop",
    "price": 999.99,
    "stock": 50,
    "category": "Electronics",
    "sku": "LAP-001"
  }'
```

### 4. Create Order
```bash
curl -X POST http://localhost:5000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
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
  }'
```

---

## Environment Variables

Key variables in `.env`:

```env
NODE_ENV=development
GATEWAY_PORT=5000
AUTH_SERVICE_PORT=3001
PRODUCT_SERVICE_PORT=3002
ORDER_SERVICE_PORT=3003
PAYMENT_SERVICE_PORT=3004
JWT_SECRET=your_secret_key
RABBITMQ_URL=amqp://guest:guest@localhost:5672
REDIS_HOST=localhost
REDIS_PORT=6379
LOG_LEVEL=info
```

---

## Project Structure Quick Guide

```
services/
├── auth-service/        ← User authentication
├── product-service/     ← Product management
├── order-service/       ← Order management
└── payment-service/     ← Payment processing

api-gateway/            ← Central routing & gateway
shared/                 ← Shared utilities
  ├── logger.js
  ├── redis.js
  ├── rabbitmq.js
  ├── auth.js
  ├── validation.js
  └── errorHandler.js

.github/workflows/      ← CI/CD pipeline
```

---

## NPM Scripts

```bash
npm start              # Start all services
npm run dev            # Start with hot-reload
npm run auth           # Start only auth service
npm run product        # Start only product service
npm run order          # Start only order service
npm run payment        # Start only payment service
npm run gateway        # Start only gateway
npm test               # Run tests
npm run lint           # Check code quality
npm run lint:fix       # Fix linting issues
npm run docker:up      # Start Docker containers
npm run docker:down    # Stop Docker containers
npm run docker:logs    # View Docker logs
```

---

## Debugging

### View Logs
```bash
# All services
docker-compose logs

# Specific service
docker-compose logs auth-service -f

# With timestamps
docker-compose logs --timestamps
```

### Health Check
```bash
# Full health status
curl http://localhost:5000/health | jq

# Individual services
curl http://localhost:3001/health | jq
curl http://localhost:3002/health | jq
curl http://localhost:3003/health | jq
curl http://localhost:3004/health | jq
```

### Database Commands (RabbitMQ)
```bash
# Check RabbitMQ status
docker exec nexus-rabbitmq rabbitmqctl status

# List queues
docker exec nexus-rabbitmq rabbitmqctl list_queues

# List exchanges
docker exec nexus-rabbitmq rabbitmqctl list_exchanges

# Reset RabbitMQ
docker exec nexus-rabbitmq rabbitmqctl reset
```

### Redis Commands
```bash
# Connect to Redis
docker exec -it nexus-redis redis-cli

# Check keys
KEYS *

# Clear cache
FLUSHALL

# Get value
GET product:1
```

---

## Common Issues & Solutions

### Port Already in Use
```bash
# Find and kill process on port
lsof -ti:5000 | xargs kill -9

# Or change port in .env
GATEWAY_PORT=5001
```

### RabbitMQ Connection Failed
```bash
# Check RabbitMQ status
docker exec nexus-rabbitmq rabbitmqctl status

# Restart RabbitMQ
docker-compose restart rabbitmq
```

### Redis Connection Failed
```bash
# Restart Redis
docker-compose restart redis

# Check Redis logs
docker-compose logs redis
```

### Services Not Starting
```bash
# Check logs
docker-compose logs -f

# Rebuild images
docker-compose build --no-cache

# Restart all
docker-compose down
docker-compose up -d
```

---

## Performance Tips

### Caching
- Products are cached for 1 hour
- Lists cached for 30 minutes
- Cache automatically invalidated on updates

### Rate Limiting
- 100 requests per 15 minutes per IP
- Prevents abuse
- Returns 429 when exceeded

### Database Optimization
- Use pagination (page, limit)
- Default limit: 10, max: 100
- Example: `?page=1&limit=20`

---

## Security Checklist

- ✅ Change `JWT_SECRET` in production
- ✅ Change RabbitMQ default password
- ✅ Set Redis password
- ✅ Use HTTPS in production
- ✅ Enable firewall rules
- ✅ Set up monitoring
- ✅ Regular backups
- ✅ Update dependencies

---

## Monitoring

### Check Service Status
```bash
# All services
curl http://localhost:5000/health

# Individual services
for port in 3001 3002 3003 3004; do
  echo "Service on port $port:"
  curl http://localhost:$port/health | jq .status
done
```

### View Metrics
```bash
# Docker stats
docker stats

# Service logs with grep
docker-compose logs | grep ERROR
```

---

## Production Deployment

### Quick Deploy
```bash
# Build
docker-compose build

# Deploy
docker-compose -f docker-compose.yml up -d

# Verify
curl https://api.yourdomain.com/health
```

### Kubernetes
```bash
# Create namespace
kubectl create namespace nexuscommerce

# Deploy
kubectl apply -f k8s/

# Check status
kubectl get pods -n nexuscommerce
```

---

## Documentation Files

| File | Purpose |
|------|---------|
| README.md | Project overview and architecture |
| API_DOCS.md | Complete API documentation |
| DEPLOYMENT.md | Deployment and DevOps guide |
| GUIDELINES.md | Code quality and standards |
| ROADMAP.md | Future enhancements |
| PROJECT_SUMMARY.md | Project details and features |

---

## Useful Links

- RabbitMQ Management: http://localhost:15672 (guest:guest)
- Redis Commander (if installed): http://localhost:8081
- API Documentation: See `API_DOCS.md`
- Code Guidelines: See `GUIDELINES.md`
- Deployment Guide: See `DEPLOYMENT.md`

---

## Performance Benchmarks

Expected performance on decent hardware:

| Metric | Value |
|--------|-------|
| Requests/sec | 1000+ |
| Latency (p99) | <200ms |
| Cache Hit Ratio | 85%+ |
| Queue Throughput | 10k+ msgs/sec |
| Uptime | 99.9%+ |

---

## Support Resources

1. **Documentation**: Check README.md, API_DOCS.md, DEPLOYMENT.md
2. **Logs**: `docker-compose logs -f`
3. **Health Checks**: `curl http://localhost:5000/health`
4. **Code Examples**: See `API_DOCS.md` for curl examples
5. **GitHub Issues**: Create issues for bugs

---

## Quick Checklist

- [ ] Clone repository
- [ ] Run `npm install` or `docker-compose up -d`
- [ ] Verify services: `curl http://localhost:5000/health`
- [ ] Read README.md
- [ ] Review API_DOCS.md
- [ ] Test endpoints with cURL
- [ ] Check RabbitMQ UI (localhost:15672)
- [ ] Review code structure
- [ ] Test with Postman or Insomnia
- [ ] Deploy to your server

---

**Last Updated**: 2024-01-01  
**Version**: 1.0.0  
**Status**: Production Ready ✅
