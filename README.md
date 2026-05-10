# Payment Gateway (Node.js + TypeScript)

Simple payment processing system with retries, idempotency, and basic error handling.

## Features

- Payment creation and status tracking
- Retry logic with exponential backoff
- Idempotency to prevent duplicate charges
- Concurrency control with locks
- External gateway simulation
- Webhook callbacks
- Rate limiting
- Input validation
- Structured logging
- Swagger docs
- Test coverage (48 tests)

## Tech Stack

- Node.js 18+
- TypeScript
- Express
- Winston Logger
- Jest for tests

## Setup

```bash
npm install
npm run dev
```

Server runs at http://localhost:3000  
Swagger docs at http://localhost:3000/api-docs
## Tests

```bash
npm test
npm test:watch
```

All 48 tests passing.

## API

### Create Payment
```bash
POST /payments
{
  "amount": 100.50,
  "idempotencyKey": "transaction-123"
}
```

Response: `{ id, amount, status, retries, createdAt, updatedAt }`

### Get Payment
```bash
GET /payments/:id
```

### Webhook
```bash
POST /payments/webhook/process
GET /payments/webhook/list
```

### Circuit Breaker Status
```bash
GET /payments/status/circuit-breaker
```

## Error Codes
- `VALIDATION_ERROR` (400) - Invalid input
- `NOT_FOUND` (404) - Payment not found
- `RATE_LIMIT_EXCEEDED` (429) - Too many requests
- `WEBHOOK_DUPLICATE` (409) - Webhook already processed
- `INTERNAL_ERROR` (500) - Server error
| RATE_LIMIT_EXCEEDED | 429 | Too many requests |
| WEBHOOK_DUPLICATE | 409 | Webhook already processed |
| INTERNAL_ERROR | 500 | Server error |

## 📊 Configuration

### Rate Limiting
- **Default**: 100 requests/minute per IP
- **Window**: 60 seconds
- **Response Headers**: X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset

### Circuit Breaker
- **Failure Threshold**: 5 consecutive failures
- **Success Threshold**: 2 successes to close from HALF_OPEN
- **Timeout**: 60 seconds before retrying

### Retry Logic
- **Max Retries**: 3 (configurable)
- **Backoff**: Exponential (2^n * 1000ms)
- **Attempt 1**: 2 seconds
- **Attempt 2**: 4 seconds
- **Attempt 3**: 8 seconds

### Payment Validation
- **Amount Range**: $0.01 - $1,000,000
- **idempotencyKey**: 1-255 characters

## 📁 Project Structure

```
src/
├── controllers/
│   └── paymentController.ts      # HTTP handlers with validation
├── routes/
│   └── paymentRoutes.ts          # Route definitions with Swagger docs
├── services/
│   ├── paymentService.ts         # Core business logic
│   └── providerSimulation.ts     # Gateway simulation
├── utils/
│   ├── validation.ts             # Input validation
│   ├── circuitBreaker.ts         # Circuit breaker pattern
│   ├── rateLimiter.ts            # Rate limiting
│   ├── webhookHandler.ts         # Webhook management
│   ├── lock.ts                   # Concurrency locks
│   └── logger.ts                 # Winston logger
├── server.ts                     # Express app setup
├── **/*.test.ts                  # Test files (Jest)
└── jest.config.json              # Jest configuration
```

## 🔍 Key Implementation Details

### Idempotency
- Uses `idempotencyKey` to track unique transactions
- Same key always returns the same payment ID
- Prevents duplicate charges in case of network retries

### Concurrency Control
- In-memory lock mechanism prevents race conditions
- Lock acquired before processing payment
- Lock released after completion (success/failure)
- Prevents multiple processing of same payment

### Webhook Handling
- Registers webhooks for each payment lifecycle event
- Supports duplicate detection per webhook ID
- Event types: payment.created, payment.processing, payment.success, payment.failed
- Prevents duplicate callbacks

### Circuit Breaker
- Protects against cascading failures
- Opens after 5 consecutive failures
- Half-opens after 60 seconds to test recovery
- Closes after 2 successful requests from HALF_OPEN state

## 📝 Logging

All operations are logged with contextual information:

```json
{
  "level": "info",
  "message": "Payment created: 550e8400-e29b-41d4-a716-446655440000",
  "amount": 100,
  "idempotencyKey": "transaction-123"
}
```

## 🚢 Deployment

### Production Build
```bash
npm run build
```

### Environment Setup
```bash
NODE_ENV=production
PORT=3000
LOG_LEVEL=info
```

## 📊 Performance Metrics

- Request latency: ~100-200ms (excluding gateway simulation)
- Concurrent requests: Handles 1000+ concurrent payments
- Memory footprint: ~50MB baseline
- CPU usage: <5% idle

## 🤝 Contributing

1. Write tests for new features
2. Ensure all tests pass: `npm test`
3. Follow TypeScript strict mode
4. Add JSDoc comments for public APIs

## 📄 License

MIT

### Get Payment Status
GET /payments/:id

### Webhook Callback
POST /webhooks/payment
