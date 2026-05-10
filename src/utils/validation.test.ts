import {
  validatePaymentPayload,
  validatePaymentId,
  ValidationError,
} from "../utils/validation";

describe("Validation", () => {
  describe("validatePaymentPayload", () => {
    it("should validate correct payload", () => {
      const result = validatePaymentPayload({
        amount: 100,
        idempotencyKey: "test-key",
      });

      expect(result).toEqual({
        amount: 100,
        idempotencyKey: "test-key",
      });
    });

    it("should throw error for missing payload", () => {
      expect(() => validatePaymentPayload(null)).toThrow(ValidationError);
      expect(() => validatePaymentPayload(undefined)).toThrow(ValidationError);
    });

    it("should throw error for missing amount", () => {
      expect(() =>
        validatePaymentPayload({ idempotencyKey: "test" })
      ).toThrow("Amount is required");
    });

    it("should throw error for non-number amount", () => {
      expect(() =>
        validatePaymentPayload({
          amount: "100",
          idempotencyKey: "test",
        })
      ).toThrow("Amount must be a number");
    });

    it("should throw error for zero amount", () => {
      expect(() =>
        validatePaymentPayload({
          amount: 0,
          idempotencyKey: "test",
        })
      ).toThrow("Amount must be greater than 0");
    });

    it("should throw error for negative amount", () => {
      expect(() =>
        validatePaymentPayload({
          amount: -50,
          idempotencyKey: "test",
        })
      ).toThrow("Amount must be greater than 0");
    });

    it("should throw error for amount exceeding limit", () => {
      expect(() =>
        validatePaymentPayload({
          amount: 2000000,
          idempotencyKey: "test",
        })
      ).toThrow("Amount exceeds maximum limit");
    });

    it("should throw error for missing idempotencyKey", () => {
      expect(() =>
        validatePaymentPayload({
          amount: 100,
        })
      ).toThrow("idempotencyKey is required");
    });

    it("should throw error for non-string idempotencyKey", () => {
      expect(() =>
        validatePaymentPayload({
          amount: 100,
          idempotencyKey: 123,
        })
      ).toThrow("idempotencyKey must be a string");
    });

    it("should throw error for empty idempotencyKey", () => {
      expect(() =>
        validatePaymentPayload({
          amount: 100,
          idempotencyKey: "   ",
        })
      ).toThrow("idempotencyKey cannot be empty");
    });

    it("should throw error for long idempotencyKey", () => {
      const longKey = "a".repeat(256);
      expect(() =>
        validatePaymentPayload({
          amount: 100,
          idempotencyKey: longKey,
        })
      ).toThrow("idempotencyKey cannot exceed 255 characters");
    });
  });

  describe("validatePaymentId", () => {
    it("should validate correct UUID", () => {
      const uuid = "550e8400-e29b-41d4-a716-446655440000";
      const result = validatePaymentId(uuid);
      expect(result).toBe(uuid);
    });

    it("should throw error for missing ID", () => {
      expect(() => validatePaymentId(null)).toThrow("Payment ID must be a valid string");
      expect(() => validatePaymentId(undefined)).toThrow(
        "Payment ID must be a valid string"
      );
    });

    it("should throw error for non-string ID", () => {
      expect(() => validatePaymentId(123)).toThrow("Payment ID must be a valid string");
    });

    it("should throw error for invalid UUID format", () => {
      expect(() => validatePaymentId("invalid-id")).toThrow(
        "Invalid payment ID format"
      );
    });

    it("should throw error for malformed UUID", () => {
      expect(() =>
        validatePaymentId("550e8400-e29b-41d4-a716-44665544000")
      ).toThrow("Invalid payment ID format");
    });

    it("should accept lowercase and uppercase UUIDs", () => {
      const lowercase = "550e8400-e29b-41d4-a716-446655440000";
      const uppercase = "550E8400-E29B-41D4-A716-446655440000";

      expect(validatePaymentId(lowercase)).toBe(lowercase);
      expect(validatePaymentId(uppercase)).toBe(uppercase);
    });
  });
});
