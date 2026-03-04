# NexusCommerce Development Guidelines

## Code Quality Standards

### Naming Conventions
- **Files**: kebab-case (e.g., `auth-controller.js`)
- **Classes**: PascalCase (e.g., `AuthService`)
- **Functions/Variables**: camelCase (e.g., `getUserById`)
- **Constants**: UPPER_SNAKE_CASE (e.g., `MAX_RETRIES`)

### File Organization
Each service should follow this structure:
```
service/
├── src/
│   ├── models/        - Data models and database schemas
│   ├── controllers/   - Request handlers
│   ├── services/      - Business logic
│   ├── routes/        - Route definitions
│   ├── middleware/    - Custom middleware (if needed)
│   └── index.js       - App initialization
├── tests/             - Unit and integration tests
└── package.json
```

### Code Style
- Use ES6+ features
- Use async/await instead of callbacks
- Single quotes for strings
- 2-space indentation
- Max line length: 100 characters
- Always handle errors with try-catch or .catch()

### Error Handling
```javascript
// ✅ Good
try {
  const result = await operation();
  return result;
} catch (error) {
  logger.error('Operation failed:', error.message);
  throw new ApiError('Operation failed', 400, 'OPERATION_FAILED');
}

// ❌ Bad
const result = await operation();
return result;
```

### Logging
```javascript
// ✅ Use structured logging
logger.info('User created', { userId: user.id, email: user.email });
logger.error('Database error', { code: error.code });

// ❌ Avoid
console.log('User created: ' + user.id);
```

## API Design Principles

### Response Format
All endpoints should return:
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { /* response data */ },
  "pagination": { /* if applicable */ }
}
```

### Error Response Format
```json
{
  "success": false,
  "code": "ERROR_CODE",
  "message": "Human-readable error message"
}
```

### Status Codes
- `200` - OK
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `429` - Too Many Requests
- `500` - Internal Server Error
- `503` - Service Unavailable

## Service Communication

### Within Services
Use the shared utilities:
```javascript
import { publishEvent } from '../../../shared/rabbitmq.js';
import { cacheSet, cacheGet } from '../../../shared/redis.js';
import { authenticateToken } from '../../../shared/auth.js';
```

### Event Publishing
```javascript
await publishEvent('exchange', 'routing.key', {
  orderId: order.id,
  userId: order.userId,
  timestamp: new Date(),
});
```

### Event Subscription
```javascript
await subscribeToEvent('exchange', 'queue-name', 'routing.key', async (message) => {
  // Handle message
  logger.info('Message received:', message);
});
```

## Testing Guidelines

### Unit Tests
```javascript
describe('AuthService', () => {
  describe('register', () => {
    it('should register a new user', async () => {
      const user = await authService.register({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User'
      });
      
      expect(user).toHaveProperty('id');
      expect(user.email).toBe('test@example.com');
    });
  });
});
```

### Integration Tests
- Test service-to-service communication
- Mock external dependencies
- Use test fixtures and factories

## Deployment Checklist

- [ ] All tests passing
- [ ] Code linting passes
- [ ] No console.log statements
- [ ] Error handling in place
- [ ] Environment variables configured
- [ ] Docker builds successfully
- [ ] Health checks implemented
- [ ] Rate limiting configured
- [ ] Authentication/authorization verified
- [ ] Logging configured properly

## Security Checklist

- [ ] Passwords hashed with bcrypt
- [ ] JWTs have expiration
- [ ] Input validation with Joi
- [ ] SQL injection prevention (if using DB)
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Secrets not in code or logs
- [ ] HTTPS enforced in production
- [ ] Headers secured (HPP, XSS, etc.)

## Performance Best Practices

1. **Caching**
   - Cache frequently accessed data
   - Implement cache invalidation
   - Use appropriate TTLs

2. **Database Queries**
   - Use pagination
   - Index frequently queried fields
   - Avoid N+1 queries

3. **Asynchronous Processing**
   - Use async/await
   - Queue long-running tasks
   - Implement retry logic

4. **Resource Management**
   - Close database connections
   - Limit concurrent connections
   - Monitor memory usage

## Monitoring and Debugging

### Health Checks
```bash
curl http://localhost:5000/health
```

### Logs
```bash
# View logs in Docker
docker-compose logs -f auth-service
```

### Debugging
```javascript
// Add debug flag to see detailed logs
NODE_ENV=debug npm run start
```

## Git Commit Messages

```
feat: Add user authentication
fix: Resolve payment processing issue
docs: Update API documentation
style: Format code with ESLint
refactor: Improve error handling
test: Add integration tests
chore: Update dependencies
```

## API Documentation

Each endpoint should have:
- Clear description
- Request/response examples
- Error codes
- Required permissions
- Rate limiting info

## Production Deployment

1. Set all environment variables
2. Use production database
3. Enable HTTPS
4. Set up monitoring and alerting
5. Configure backups
6. Set up auto-scaling
7. Implement circuit breakers
8. Enable distributed tracing
9. Set up log aggregation
10. Configure CDN for static assets
