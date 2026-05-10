import logger from "./logger";

export enum WebhookEventType {
  PAYMENT_CREATED = "payment.created",
  PAYMENT_PROCESSING = "payment.processing",
  PAYMENT_SUCCESS = "payment.success",
  PAYMENT_FAILED = "payment.failed",
}

export interface Webhook {
  id: string;
  eventType: WebhookEventType;
  paymentId: string;
  timestamp: number;
  processed: boolean;
  processedAt?: number;
}

export class WebhookHandler {
  private webhooks: Map<string, Webhook> = new Map();

  registerWebhook(
    eventType: WebhookEventType,
    paymentId: string
  ): Webhook {
    const webhookId = `${paymentId}-${eventType}-${Date.now()}`;

    const webhook: Webhook = {
      id: webhookId,
      eventType,
      paymentId,
      timestamp: Date.now(),
      processed: false,
    };

    this.webhooks.set(webhookId, webhook);
    logger.info(
      `Webhook registered: ${webhookId} for payment ${paymentId}`,
      { eventType, paymentId }
    );

    return webhook;
  }

  processWebhook(webhookId: string): boolean {
    const webhook = this.webhooks.get(webhookId);

    if (!webhook) {
      logger.warn(`Webhook not found: ${webhookId}`);
      return false;
    }

    if (webhook.processed) {
      logger.warn(`Webhook already processed: ${webhookId}`, {
        processedAt: webhook.processedAt,
      });
      return false;
    }

    webhook.processed = true;
    webhook.processedAt = Date.now();
    logger.info(`Webhook processed: ${webhookId}`, webhook);

    return true;
  }

  getWebhook(webhookId: string): Webhook | undefined {
    return this.webhooks.get(webhookId);
  }

  getWebhooksByPayment(paymentId: string): Webhook[] {
    return Array.from(this.webhooks.values()).filter(
      (w) => w.paymentId === paymentId
    );
  }

  getUnprocessedWebhooks(): Webhook[] {
    return Array.from(this.webhooks.values()).filter((w) => !w.processed);
  }
}
