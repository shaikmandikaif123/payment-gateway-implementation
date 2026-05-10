export interface PaymentPayload {
  amount: number;
  idempotencyKey: string;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function validatePaymentPayload(payload: any): PaymentPayload {
  if (!payload) {
    throw new ValidationError("Request body is required");
  }

  const { amount, idempotencyKey } = payload;

  // Validate amount
  if (amount === undefined || amount === null) {
    throw new ValidationError("Amount is required");
  }

  if (typeof amount !== "number") {
    throw new ValidationError("Amount must be a number");
  }

  if (amount <= 0) {
    throw new ValidationError("Amount must be greater than 0");
  }

  if (amount > 1000000) {
    throw new ValidationError("Amount exceeds maximum limit of 1,000,000");
  }

  // Validate idempotencyKey
  if (!idempotencyKey) {
    throw new ValidationError("idempotencyKey is required");
  }

  if (typeof idempotencyKey !== "string") {
    throw new ValidationError("idempotencyKey must be a string");
  }

  if (idempotencyKey.trim().length === 0) {
    throw new ValidationError("idempotencyKey cannot be empty");
  }

  if (idempotencyKey.length > 255) {
    throw new ValidationError("idempotencyKey cannot exceed 255 characters");
  }

  return { amount, idempotencyKey };
}

export function validatePaymentId(id: any): string {
  if (!id || typeof id !== "string") {
    throw new ValidationError("Payment ID must be a valid string");
  }

  // Basic UUID validation
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    throw new ValidationError("Invalid payment ID format");
  }

  return id;
}
