# Test Cases

## Overview
- 48 tests total
- 4 test suites  
- 100% pass rate

## PaymentService Tests (18)

### Payment Creation
- Create with valid data
- Reject on invalid amount (negative, zero, too large)
- Reject on invalid idempotencyKey (empty, too long)
- Return PENDING or PROCESSING status

### Idempotency (2)
- Duplicate request returns same payment
- Different keys create different payments

### Retrieval (2)
- Get existing payment
- Return null for non-existent

### Concurrency (1)
- 10 concurrent payments all succeed with unique IDs

### Timestamps (1)
- createdAt and updatedAt set correctly

### Webhooks (1)
- Register webhooks on creation
- Prevent duplicate processing

## Validation Tests (12)

### Amount
- Must be number (reject string, null)
- Must be > 0 (reject zero, negative)
- Must be <= 1,000,000 (reject too large)
- 7 tests total for edge cases

### idempotencyKey  
- Must be string (reject number, null)
- Must not be empty/whitespace
- Must be <= 255 chars
- 5 tests total

## CircuitBreaker Tests (10)

### State Management
- Starts in CLOSED
- Transitions to OPEN after 5 failures
- Transitions to HALF_OPEN after 60s timeout
- Closes after 2 successes from HALF_OPEN

### Behavior
- Succeeds when CLOSED
- Rejects when OPEN
- Rejects during HALF_OPEN recovery (except test attempts)

## RateLimiter Tests (8)

### Request Limiting
- Allow up to limit
- Reject beyond limit

### Per-Client
- Different clients tracked separately

### Quota
- Calculate remaining requests correctly
- Reset after window expires

### Metadata
- Calculate reset time correctly
- Return 0 for unknown clients

## What's Tested

✓ Payment creation with valid/invalid inputs
✓ Idempotency enforcement
✓ Concurrent handling
✓ Input validation
✓ Circuit breaker states
✓ Rate limiting
✓ Webhook processing
✓ Error codes

## Running Tests

```
npm test - run all
npm test:watch - watch mode
npm test:coverage - coverage report
npm test -- --testNamePattern="should create" - specific test
```

## Notes

- Tests use in-memory storage
- No external dependencies (mocked)
- Async tests properly handled
- Jest config in jest.config.json
