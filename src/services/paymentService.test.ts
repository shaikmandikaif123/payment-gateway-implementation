import { PaymentService, PaymentStatus } from "../services/paymentService";
import { ValidationError } from "../utils/validation";

describe("PaymentService", () => {
  let paymentService: PaymentService;

  beforeEach(() => {
    paymentService = new PaymentService(3);
  });

  describe("Payment Creation", () => {
    it("should create a payment with valid data", async () => {
      const result = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "test-key-1",
      });

      expect(result).toHaveProperty("id");
      expect(result.amount).toBe(100);
      // Status will be PENDING initially, though may transition to PROCESSING immediately
      expect([PaymentStatus.PENDING, PaymentStatus.PROCESSING]).toContain(result.status);
      expect(result.retries).toBe(0);
    });

    it("should throw validation error for missing amount", async () => {
      await expect(
        paymentService.createPayment({
          idempotencyKey: "test-key-2",
        })
      ).rejects.toThrow(ValidationError);
    });

    it("should throw validation error for negative amount", async () => {
      await expect(
        paymentService.createPayment({
          amount: -50,
          idempotencyKey: "test-key-3",
        })
      ).rejects.toThrow("Amount must be greater than 0");
    });

    it("should throw validation error for amount exceeding limit", async () => {
      await expect(
        paymentService.createPayment({
          amount: 2000000,
          idempotencyKey: "test-key-4",
        })
      ).rejects.toThrow("Amount exceeds maximum limit");
    });

    it("should throw validation error for missing idempotencyKey", async () => {
      await expect(
        paymentService.createPayment({
          amount: 100,
        })
      ).rejects.toThrow("idempotencyKey is required");
    });

    it("should throw validation error for empty idempotencyKey", async () => {
      await expect(
        paymentService.createPayment({
          amount: 100,
          idempotencyKey: "   ",
        })
      ).rejects.toThrow("idempotencyKey cannot be empty");
    });

    it("should throw validation error for idempotencyKey exceeding length", async () => {
      const longKey = "a".repeat(256);
      await expect(
        paymentService.createPayment({
          amount: 100,
          idempotencyKey: longKey,
        })
      ).rejects.toThrow("idempotencyKey cannot exceed 255 characters");
    });
  });

  describe("Idempotency", () => {
    it("should return same payment for duplicate idempotencyKey", async () => {
      const idempotencyKey = "idempotent-test-1";

      const payment1 = await paymentService.createPayment({
        amount: 100,
        idempotencyKey,
      });

      // Wait a bit to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 100));

      const payment2 = await paymentService.createPayment({
        amount: 200, // Different amount, but should be ignored
        idempotencyKey,
      });

      expect(payment1.id).toBe(payment2.id);
      expect(payment1.amount).toBe(100);
      expect(payment2.amount).toBe(100);
    });

    it("should create different payments for different idempotencyKeys", async () => {
      const payment1 = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "key-1",
      });

      const payment2 = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "key-2",
      });

      expect(payment1.id).not.toBe(payment2.id);
    });
  });

  describe("Payment Retrieval", () => {
    it("should retrieve an existing payment", async () => {
      const created = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "retrieve-test-1",
      });

      const retrieved = await paymentService.getPayment(created.id);

      expect(retrieved).not.toBeNull();
      expect(retrieved?.id).toBe(created.id);
      expect(retrieved?.amount).toBe(100);
    });

    it("should return null for non-existent payment", async () => {
      const retrieved = await paymentService.getPayment(
        "550e8400-e29b-41d4-a716-446655440000"
      );
      expect(retrieved).toBeNull();
    });
  });

  describe("Concurrency Control", () => {
    it("should handle concurrent payment creation", async () => {
      const promises = [];

      for (let i = 0; i < 10; i++) {
        promises.push(
          paymentService.createPayment({
            amount: 100,
            idempotencyKey: `concurrent-${i}`,
          })
        );
      }

      const results = await Promise.all(promises);

      // All should be created
      expect(results).toHaveLength(10);

      // All should have unique IDs
      const ids = results.map((r) => r.id);
      const uniqueIds = new Set(ids);
      expect(uniqueIds.size).toBe(10);
    });
  });

  describe("Timestamps", () => {
    it("should set correct timestamps on creation", async () => {
      const before = Date.now();

      const payment = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "timestamp-test",
      });

      const after = Date.now();

      expect(payment.createdAt).toBeGreaterThanOrEqual(before);
      expect(payment.createdAt).toBeLessThanOrEqual(after);
      expect(payment.updatedAt).toBeGreaterThanOrEqual(before);
      expect(payment.updatedAt).toBeLessThanOrEqual(after);
    });
  });

  describe("Webhook Handler", () => {
    it("should register webhooks", async () => {
      const payment = await paymentService.createPayment({
        amount: 100,
        idempotencyKey: "webhook-test",
      });

      const webhookHandler = paymentService.getWebhookHandler();
      const unprocessed = webhookHandler.getUnprocessedWebhooks();

      expect(unprocessed.length).toBeGreaterThan(0);
    });

    it("should prevent duplicate webhook processing", async () => {
      const webhookHandler = paymentService.getWebhookHandler();
      const unprocessed = webhookHandler.getUnprocessedWebhooks();

      if (unprocessed.length > 0) {
        const webhookId = unprocessed[0].id;

        const result1 = webhookHandler.processWebhook(webhookId);
        expect(result1).toBe(true);

        const result2 = webhookHandler.processWebhook(webhookId);
        expect(result2).toBe(false);
      }
    });
  });

  describe("Circuit Breaker", () => {
    it("should expose circuit breaker state", () => {
      const state = paymentService.getCircuitBreakerState();
      expect(state).toBeDefined();
      expect(["CLOSED", "OPEN", "HALF_OPEN"]).toContain(state);
    });
  });

  describe("Edge Cases", () => {
    it("should handle very small amount", async () => {
      const payment = await paymentService.createPayment({
        amount: 0.01,
        idempotencyKey: "small-amount",
      });

      expect(payment.amount).toBe(0.01);
    });

    it("should handle maximum amount", async () => {
      const payment = await paymentService.createPayment({
        amount: 1000000,
        idempotencyKey: "max-amount",
      });

      expect(payment.amount).toBe(1000000);
    });
  });
});
