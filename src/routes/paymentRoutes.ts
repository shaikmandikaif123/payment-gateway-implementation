import { Router, Request, Response } from "express";
import {
  createPayment,
  getPayment,
  handleWebhook,
  getWebhooks,
  getCircuitBreakerStatus,
} from "../controllers/paymentController";
import { RateLimiter } from "../utils/rateLimiter";

const router = Router();
const rateLimiter = new RateLimiter({ maxRequests: 100, windowMs: 60000 });

// Rate limiting middleware
const rateLimitMiddleware = (req: Request, res: Response, next: Function) => {
  const clientIp = req.ip || "unknown";
  const allowed = rateLimiter.isAllowed(clientIp);

  const remaining = rateLimiter.getRemainingRequests(clientIp);
  const resetTime = rateLimiter.getResetTime(clientIp);

  res.setHeader("X-RateLimit-Limit", "100");
  res.setHeader("X-RateLimit-Remaining", remaining.toString());
  if (resetTime > 0) {
    res.setHeader("X-RateLimit-Reset", Math.ceil(resetTime / 1000).toString());
  }

  if (!allowed) {
    return res.status(429).json({
      success: false,
      error: "Too many requests",
      code: "RATE_LIMIT_EXCEEDED",
      retryAfter: Math.ceil(resetTime / 1000),
    });
  }

  next();
};

router.use(rateLimitMiddleware);

/**
 * @swagger
 * components:
 *   schemas:
 *     Payment:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         amount: { type: number }
 *         status: { type: string, enum: [PENDING, PROCESSING, SUCCESS, FAILED] }
 *         retries: { type: number }
 *         createdAt: { type: number }
 *         updatedAt: { type: number }
 *     PaymentRequest:
 *       type: object
 *       required: [amount, idempotencyKey]
 *       properties:
 *         amount: { type: number, minimum: 0.01, maximum: 1000000 }
 *         idempotencyKey: { type: string, maxLength: 255 }
 */

/**
 * @swagger
 * /payments:
 *   post:
 *     summary: Create payment
 *     tags: [Payments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/PaymentRequest'
 *     responses:
 *       201: { description: Payment created }
 *       400: { description: Validation error }
 *       429: { description: Rate limit exceeded }
 */
router.post("/", createPayment);

/**
 * @swagger
 * /payments/{id}:
 *   get:
 *     summary: Get payment
 *     tags: [Payments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Payment details }
 *       404: { description: Not found }
 *       429: { description: Rate limit exceeded }
 */
router.get("/:id", getPayment);

/**
 * @swagger
 * /payments/webhook/process:
 *   post:
 *     summary: Process webhook
 *     tags: [Webhooks]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               webhookId: { type: string }
 *     responses:
 *       200: { description: Processed }
 *       409: { description: Already processed }
 */
router.post("/webhook/process", handleWebhook);

/**
 * @swagger
 * /payments/webhook/list:
 *   get:
 *     summary: List webhooks
 *     tags: [Webhooks]
 *     parameters:
 *       - in: query
 *         name: paymentId
 *         schema: { type: string }
 *     responses:
 *       200: { description: Webhook list }
 */
router.get("/webhook/list", getWebhooks);

/**
 * @swagger
 * /payments/status/circuit-breaker:
 *   get:
 *     summary: Get circuit breaker status
 *     description: Check the current state of the circuit breaker
 *     tags:
 *       - Status
 *     responses:
 *       200:
 *         description: Circuit breaker status
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Response'
 *       429:
 *         description: Rate limit exceeded
 *       500:
 *         description: Internal server error
 */
router.get("/status/circuit-breaker", getCircuitBreakerStatus);

export default router;
