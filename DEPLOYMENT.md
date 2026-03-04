# NexusCommerce - Deployment Guide

## Prerequisites

- Docker & Docker Compose installed
- Node.js 18+ (for local development)
- Git
- GitHub account (for CI/CD)

## Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/your-repo/NexusCommerce.git
cd NexusCommerce
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env with your configuration
```

### 4. Start Services with Docker Compose
```bash
docker-compose up -d
```

This starts:
- RabbitMQ (amqp://localhost:5672, UI: http://localhost:15672)
- Redis (redis://localhost:6379)
- Auth Service (http://localhost:3001)
- Product Service (http://localhost:3002)
- Order Service (http://localhost:3003)
- Payment Service (http://localhost:3004)
- API Gateway (http://localhost:5000)

### 5. Verify Services
```bash
# Check API Gateway health
curl http://localhost:5000/health

# Check individual services
curl http://localhost:3001/health  # Auth
curl http://localhost:3002/health  # Product
curl http://localhost:3003/health  # Order
curl http://localhost:3004/health  # Payment
```

## Local Development (Without Docker)

### 1. Prerequisites
- RabbitMQ running locally (or use Docker for RabbitMQ only)
- Redis running locally (or use Docker for Redis only)

```bash
# Start RabbitMQ and Redis with Docker
docker run -d -p 5672:5672 -p 15672:15672 rabbitmq:3.12-management-alpine
docker run -d -p 6379:6379 redis:7-alpine
```

### 2. Update .env
```env
RABBITMQ_URL=amqp://guest:guest@localhost:5672
REDIS_HOST=localhost
```

### 3. Start Services
In separate terminals:
```bash
# Terminal 1
npm run auth

# Terminal 2
npm run product

# Terminal 3
npm run order

# Terminal 4
npm run payment

# Terminal 5
npm run gateway
```

Or with auto-reload:
```bash
npm run dev
```

## Production Deployment

### Option 1: Docker Compose (Single Server)

1. **Build Images**
```bash
docker-compose build
```

2. **Deploy**
```bash
docker-compose -f docker-compose.yml up -d
```

3. **Set Production Environment Variables**
```env
NODE_ENV=production
JWT_SECRET=your_production_secret_key
RABBITMQ_URL=amqp://user:password@rabbitmq-host:5672
REDIS_HOST=redis-host
REDIS_PASSWORD=your_redis_password
LOG_LEVEL=warn
```

4. **Configure Reverse Proxy (Nginx)**
```nginx
upstream api_gateway {
  server localhost:5000;
}

server {
  listen 443 ssl http2;
  server_name api.yourdomain.com;

  ssl_certificate /path/to/cert.pem;
  ssl_certificate_key /path/to/key.pem;

  location / {
    proxy_pass http://api_gateway;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    
    # WebSocket support (if needed)
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

### Option 2: Kubernetes Deployment

1. **Prerequisites**
```bash
kubectl cluster-info  # Verify cluster access
```

2. **Create Namespace**
```bash
kubectl create namespace nexuscommerce
```

3. **Create ConfigMap for Environment Variables**
```bash
kubectl create configmap nexus-config \
  --from-env-file=.env \
  -n nexuscommerce
```

4. **Create Secrets for Sensitive Data**
```bash
kubectl create secret generic nexus-secrets \
  --from-literal=jwt-secret="your-secret-key" \
  --from-literal=db-password="password" \
  -n nexuscommerce
```

5. **Deploy Services**
```bash
# Apply Kubernetes manifests (create them in k8s/ directory)
kubectl apply -f k8s/
```

6. **Check Deployment Status**
```bash
kubectl get pods -n nexuscommerce
kubectl get svc -n nexuscommerce
```

### Option 3: Cloud Platforms

#### AWS ECS/Fargate
1. Push images to ECR
2. Create task definitions
3. Create ECS services
4. Configure ALB for routing
5. Set up auto-scaling policies

#### Google Cloud Run
```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT_ID/nexuscommerce

# Deploy
gcloud run deploy nexuscommerce \
  --image gcr.io/PROJECT_ID/nexuscommerce \
  --platform managed \
  --region us-central1
```

#### Azure Container Instances
```bash
az container create \
  --resource-group myResourceGroup \
  --name nexuscommerce \
  --image nexuscommerce:latest \
  --ports 5000 \
  --environment-variables NODE_ENV=production
```

## Monitoring & Maintenance

### Health Checks
```bash
# API Gateway health
curl https://api.yourdomain.com/health

# Service logs
docker-compose logs -f auth-service
```

### Scaling
```bash
# Scale service (Docker Compose)
docker-compose up -d --scale product-service=3

# Scale service (Kubernetes)
kubectl scale deployment product-service --replicas=3 -n nexuscommerce
```

### Backup
```bash
# Backup RabbitMQ messages
docker exec nexus-rabbitmq rabbitmqctl export_definitions /backup/definitions.json

# Backup Redis
docker exec nexus-redis redis-cli BGSAVE
```

### Updates
```bash
# Rebuild images
docker-compose build --no-cache

# Apply updates (no downtime)
docker-compose up -d
```

## Performance Tuning

### RabbitMQ
```env
RABBITMQ_DEFAULT_USER=admin
RABBITMQ_DEFAULT_PASS=securepassword
```

### Redis
```bash
# Persistence
appendonly yes
appendfsync everysec

# Memory management
maxmemory 2gb
maxmemory-policy allkeys-lru
```

### Node.js
```env
NODE_ENV=production
NODE_OPTIONS=--max-old-space-size=2048
```

## Troubleshooting

### Service Not Starting
```bash
# Check logs
docker-compose logs service-name

# Check port availability
netstat -tuln | grep 3001
```

### RabbitMQ Connection Issues
```bash
# Test RabbitMQ connection
docker exec nexus-rabbitmq rabbitmqctl status

# Reset RabbitMQ
docker exec nexus-rabbitmq rabbitmqctl reset
```

### Redis Connection Issues
```bash
# Test Redis connection
docker exec nexus-redis redis-cli ping

# Clear Redis cache
docker exec nexus-redis redis-cli FLUSHALL
```

### High Memory Usage
```bash
# Check memory usage
docker stats

# Restart services
docker-compose restart
```

## Security Checklist

- [ ] Change default RabbitMQ credentials
- [ ] Change default Redis password (if used)
- [ ] Set strong JWT secret
- [ ] Enable HTTPS/TLS
- [ ] Configure firewall rules
- [ ] Set up rate limiting
- [ ] Enable CORS properly
- [ ] Use secrets management (Vault, AWS Secrets Manager)
- [ ] Regular security patches
- [ ] Monitor logs for suspicious activity
- [ ] Set up DDoS protection (CloudFlare, AWS Shield)
- [ ] Enable authentication for services
- [ ] Encrypt data in transit
- [ ] Encrypt sensitive data at rest

## Cost Optimization

### Docker Compose
- Use cheaper VPS providers
- Right-size instances based on load
- Use reserved instances for stable workloads

### Kubernetes
- Use spot instances for non-critical services
- Set resource limits and requests
- Implement auto-scaling policies
- Use managed services for databases

### General
- Cache aggressively
- Optimize database queries
- Use CDN for static assets
- Monitor and remove unused resources

## Disaster Recovery

### Backup Strategy
```bash
# Daily backups
0 2 * * * docker-compose exec -T redis redis-cli BGSAVE

# RabbitMQ message backup
0 3 * * * docker exec nexus-rabbitmq rabbitmqctl export_definitions /backup/definitions.json
```

### Restore Procedure
```bash
# Restore from backup
docker-compose down -v
docker-compose up -d
# Restore data from backups
```

## Monitoring Setup

### Prometheus (Optional)
```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'nexuscommerce'
    static_configs:
      - targets: ['localhost:3001', 'localhost:3002', 'localhost:3003', 'localhost:3004', 'localhost:5000']
```

### Grafana Dashboards
- Service uptime
- Request latency
- Error rates
- Cache hit ratios
- Queue depths

## CI/CD Integration

### GitHub Actions
- Auto-run tests on push
- Build and push Docker images
- Deploy to production
- Run security scans

Configuration in `.github/workflows/ci-cd.yml`

## Rollback Procedure

```bash
# Rollback to previous version
git revert <commit-hash>
docker-compose build
docker-compose up -d

# Or use image tags
docker tag nexuscommerce:latest nexuscommerce:v1.0.0-backup
docker pull nexuscommerce:v1.0.0  # Previous version
docker-compose up -d
```

## Support & Resources

- Documentation: `README.md`, `API_DOCS.md`
- Issue Tracking: GitHub Issues
- Monitoring: Check logs and health endpoints
- Community: GitHub Discussions

---

**For production deployments, always test changes in staging first!**
