# Architecture Notes

## High Level Overview

```
Client Request
    ↓
Rate Limiter
    ↓
Input Validation
    ↓
Idempotency Check
    ↓
Create Payment (PENDING)
    ↓
Async Processing
    ├─ Acquire Lock
    ├─ Call Gateway (Circuit Breaker)
    ├─ Retry on Failure (max 3)
    ├─ Register Webhooks
    └─ Release Lock
    ↓
Return Response
```

## Core Components

### PaymentService
- Manages payment lifecycle
- Handles idempotency 
- Integrates locks, webhooks, circuit breaker
- Tracks payment state

### CircuitBreaker
- Prevents cascading failures
- States: CLOSED → OPEN → HALF_OPEN → CLOSED
- Failure threshold: 5
- Success threshold: 2 
- Timeout: 60 seconds

### RateLimiter
- Sliding window algorithm
- Limit: 100 req/min per IP
- Tracks per-client quota

### WebhookHandler
- Event tracking (created, processing, success, failed)
- Duplicate prevention
- Unique ID per webhook: `{paymentId}-{eventType}-{timestamp}`

### Lock
- In-memory implementation
- Prevents concurrent processing of same payment
- Key format: `payment:{paymentId}`

## Data Flow

1. **Payment Creation**
   - Validate amount and idempotency key
   - Check if duplicate request
   - Create payment in PENDING state
   - Return immediately
   - Start async processing

2. **Payment Processing**
   - Acquire lock
   - Call external gateway
   - On success → mark SUCCESS
   - On failure → retry with backoff
   - After max retries → mark FAILED
   - Register webhook events
   - Release lock

3. **Idempotency**
   - Map: idempotencyKey → paymentId
   - Same key always returns same payment
   - Prevents duplicate charges

4. **Concurrency**
   - Lock prevents parallel processing
   - Multiple requests for different payments work concurrently
   - Same payment ID gets serialized

## Payment States

```
PENDING
  ↓ (async processing starts)
PROCESSING
  ↓ (gateway responds)
SUCCESS or FAILED
```

On failure, can retry (max 3 times) before marking FAILED.

## Error Codes

- 400 VALIDATION_ERROR - bad input
- 404 NOT_FOUND - payment doesn't exist
- 429 RATE_LIMIT_EXCEEDED - too many requests
- 409 WEBHOOK_DUPLICATE - webhook already processed
- 500 INTERNAL_ERROR - server error

## Testing

48 tests covering:
- Payment creation and validation
- Idempotency
- Concurrency handling
- Circuit breaker state transitions
- Rate limiting
- Webhook processing
- Error cases

Tests in: `src/**/*.test.ts`

## Configuration

Rate limit: 100 req/min per IP
Max retries: 3
Retry backoff: 2^n seconds
Circuit breaker: 5 failures → opens
Circuit breaker: 60 second timeout before retry
Amount range: 0.01 - 1,000,000
idempotencyKey: 1-255 chars

## Limitations (In-Memory)

- No persistence (data lost on restart)
- Locks are not distributed
- Not suitable for multi-instance deployment
- Good for development/testing

## Production Improvements

- PostgreSQL for persistence
- Redis for distributed locks
- Message queue for webhooks
- Real external payment gateway
- OpenTelemetry for observability
