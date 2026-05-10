import { Request, Response } from "express";
import { PaymentService } from "../services/paymentService";
import { ValidationError, validatePaymentId } from "../utils/validation";
import logger from "../utils/logger";

const paymentService = new PaymentService();

export const createPayment = async (req: Request, res: Response) => {
  try {
    logger.info("Create payment request", { body: req.body });
    const payment = await paymentService.createPayment(req.body);
    res.status(201).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      logger.warn("Validation error in create payment", { error: error.message });
      return res.status(400).json({
        success: false,
        error: error.message,
        code: "VALIDATION_ERROR",
      });
    }

    logger.error("Error creating payment", { error });
    res.status(500).json({
      success: false,
      error: "Payment creation failed",
      code: "INTERNAL_ERROR",
    });
  }
};

export const getPayment = async (req: Request, res: Response) => {
  try {
    logger.info("Get payment request", { paymentId: req.params.id });
    const paymentId = validatePaymentId(req.params.id);

    const payment = await paymentService.getPayment(paymentId);

    if (!payment) {
      logger.warn("Payment not found", { paymentId });
      return res.status(404).json({
        success: false,
        error: "Payment not found",
        code: "NOT_FOUND",
      });
    }

    res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      logger.warn("Validation error in get payment", { error: error.message });
      return res.status(400).json({
        success: false,
        error: error.message,
        code: "VALIDATION_ERROR",
      });
    }

    logger.error("Error retrieving payment", { error });
    res.status(500).json({
      success: false,
      error: "Internal server error",
      code: "INTERNAL_ERROR",
    });
  }
};

export const handleWebhook = async (req: Request, res: Response) => {
  try {
    logger.info("Webhook received", { body: req.body });

    const { webhookId } = req.body;

    if (!webhookId) {
      return res.status(400).json({
        success: false,
        error: "webhookId is required",
        code: "VALIDATION_ERROR",
      });
    }

    const webhookHandler = paymentService.getWebhookHandler();
    const processed = webhookHandler.processWebhook(webhookId);

    if (!processed) {
      return res.status(409).json({
        success: false,
        error: "Webhook already processed or not found",
        code: "WEBHOOK_DUPLICATE",
      });
    }

    res.status(200).json({
      success: true,
      message: "Webhook processed successfully",
    });
  } catch (error) {
    logger.error("Error processing webhook", { error });
    res.status(500).json({
      success: false,
      error: "Webhook processing failed",
      code: "INTERNAL_ERROR",
    });
  }
};

export const getWebhooks = async (req: Request, res: Response) => {
  try {
    const { paymentId } = req.query;

    const webhookHandler = paymentService.getWebhookHandler();
    const webhooks = paymentId
      ? webhookHandler.getWebhooksByPayment(paymentId as string)
      : webhookHandler.getUnprocessedWebhooks();

    res.status(200).json({
      success: true,
      data: webhooks,
    });
  } catch (error) {
    logger.error("Error retrieving webhooks", { error });
    res.status(500).json({
      success: false,
      error: "Failed to retrieve webhooks",
      code: "INTERNAL_ERROR",
    });
  }
};

export const getCircuitBreakerStatus = async (req: Request, res: Response) => {
  try {
    const state = paymentService.getCircuitBreakerState();
    res.status(200).json({
      success: true,
      data: {
        circuitBreakerState: state,
      },
    });
  } catch (error) {
    logger.error("Error retrieving circuit breaker status", { error });
    res.status(500).json({
      success: false,
      error: "Failed to retrieve circuit breaker status",
      code: "INTERNAL_ERROR",
    });
  }
};
