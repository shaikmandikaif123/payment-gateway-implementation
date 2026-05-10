import { v4 as uuidv4 } from "uuid";
import { acquireLock, releaseLock } from "../utils/lock";
import { simulateGateway } from "./providerSimulation";
import logger from "../utils/logger";
import { CircuitBreaker } from "../utils/circuitBreaker";
import { WebhookHandler, WebhookEventType } from "../utils/webhookHandler";
import { validatePaymentPayload } from "../utils/validation";

export enum PaymentStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
}

export interface Payment {
  id: string;
  amount: number;
  status: PaymentStatus;
  retries: number;
  createdAt: number;
  updatedAt: number;
  lastError?: string;
}

export class PaymentService {
  private payments: Map<string, Payment> = new Map();
  private idempotencyMap: Map<string, string> = new Map();
  private circuitBreaker: CircuitBreaker;
  private webhookHandler: WebhookHandler;
  private maxRetries: number = 3;

  constructor(maxRetries: number = 3) {
    this.maxRetries = maxRetries;
    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: 5,
      successThreshold: 2,
      timeout: 60000,
    });
    this.webhookHandler = new WebhookHandler();
  }

  async createPayment(payload: any): Promise<Payment> {
    const { amount, idempotencyKey } = validatePaymentPayload(payload);

    // Return existing if duplicate request
    if (this.idempotencyMap.has(idempotencyKey)) {
      const existingPaymentId = this.idempotencyMap.get(idempotencyKey)!;
      const existingPayment = this.payments.get(existingPaymentId);
      if (existingPayment) {
        logger.info(
          `Idempotent request: returning existing payment ${existingPaymentId}`,
          { idempotencyKey }
        );
        return existingPayment;
      }
    }

    const paymentId = uuidv4();
    const now = Date.now();

    const payment: Payment = {
      id: paymentId,
      amount,
      status: PaymentStatus.PENDING,
      retries: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.payments.set(paymentId, payment);
    this.idempotencyMap.set(idempotencyKey, paymentId);

    logger.info(`Payment created: ${paymentId}`, {
      amount,
      idempotencyKey,
    });

    this.webhookHandler.registerWebhook(
      WebhookEventType.PAYMENT_CREATED,
      paymentId
    );

    // Start async processing
    this.processPayment(paymentId);

    return payment;
  }

  async processPayment(paymentId: string): Promise<void> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      logger.error(`Payment not found: ${paymentId}`);
      return;
    }

    const lockKey = `payment:${paymentId}`;
    const locked = await acquireLock(lockKey);

    if (!locked) {
      logger.warn(`Payment ${paymentId} already processing`);
      return;
    }

    try {
      payment.status = PaymentStatus.PROCESSING;
      payment.updatedAt = Date.now();

      this.webhookHandler.registerWebhook(
        WebhookEventType.PAYMENT_PROCESSING,
        paymentId
      );

      logger.info(`Processing payment: ${paymentId}`, { amount: payment.amount });

      const result = await this.circuitBreaker.execute(() =>
        simulateGateway()
      );

      payment.status = PaymentStatus.SUCCESS;
      payment.updatedAt = Date.now();

      this.webhookHandler.registerWebhook(
        WebhookEventType.PAYMENT_SUCCESS,
        paymentId
      );

      logger.info(`Payment succeeded: ${paymentId}`, {
        amount: payment.amount,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      payment.lastError = errorMessage;

      if (payment.retries < this.maxRetries) {
        payment.retries++;
        const delay = Math.pow(2, payment.retries) * 1000;

        logger.warn(`Payment retry scheduled for ${paymentId}`, {
          retry: payment.retries,
          maxRetries: this.maxRetries,
          delay,
          error: errorMessage,
        });

        setTimeout(() => {
          this.processPayment(paymentId);
        }, delay);
      } else {
        payment.status = PaymentStatus.FAILED;
        payment.updatedAt = Date.now();

        this.webhookHandler.registerWebhook(
          WebhookEventType.PAYMENT_FAILED,
          paymentId
        );

        logger.error(`Payment failed after ${this.maxRetries} retries: ${paymentId}`, {
          amount: payment.amount,
          error: errorMessage,
        });
      }
    } finally {
      await releaseLock(lockKey);
    }
  }

  async getPayment(paymentId: string): Promise<Payment | null> {
    const payment = this.payments.get(paymentId);

    if (!payment) {
      logger.warn(`Payment not found: ${paymentId}`);
      return null;
    }

    return payment;
  }

  getWebhookHandler(): WebhookHandler {
    return this.webhookHandler;
  }

  getPayments(): Payment[] {
    return Array.from(this.payments.values());
  }

  getCircuitBreakerState() {
    return this.circuitBreaker.getState();
  }
}
