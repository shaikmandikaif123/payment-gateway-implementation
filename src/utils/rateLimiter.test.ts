import { RateLimiter } from "../utils/rateLimiter";

describe("RateLimiter", () => {
  let rateLimiter: RateLimiter;

  beforeEach(() => {
    rateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 1000 });
  });

  it("should allow requests within limit", () => {
    for (let i = 0; i < 5; i++) {
      expect(rateLimiter.isAllowed("client-1")).toBe(true);
    }
  });

  it("should reject requests exceeding limit", () => {
    for (let i = 0; i < 5; i++) {
      rateLimiter.isAllowed("client-1");
    }

    expect(rateLimiter.isAllowed("client-1")).toBe(false);
  });

  it("should track different clients separately", () => {
    for (let i = 0; i < 5; i++) {
      expect(rateLimiter.isAllowed("client-1")).toBe(true);
      expect(rateLimiter.isAllowed("client-2")).toBe(true);
    }

    expect(rateLimiter.isAllowed("client-1")).toBe(false);
    expect(rateLimiter.isAllowed("client-2")).toBe(false);
  });

  it("should report remaining requests correctly", () => {
    expect(rateLimiter.getRemainingRequests("client-1")).toBe(5);

    rateLimiter.isAllowed("client-1");
    expect(rateLimiter.getRemainingRequests("client-1")).toBe(4);

    rateLimiter.isAllowed("client-1");
    expect(rateLimiter.getRemainingRequests("client-1")).toBe(3);
  });

  it("should reset after window expires", async () => {
    for (let i = 0; i < 5; i++) {
      rateLimiter.isAllowed("client-1");
    }

    expect(rateLimiter.isAllowed("client-1")).toBe(false);

    // Wait for window to expire
    await new Promise((resolve) => setTimeout(resolve, 1100));

    expect(rateLimiter.isAllowed("client-1")).toBe(true);
  });

  it("should calculate reset time correctly", async () => {
    rateLimiter.isAllowed("client-1");

    const resetTime = rateLimiter.getResetTime("client-1");
    expect(resetTime).toBeGreaterThan(0);
    expect(resetTime).toBeLessThanOrEqual(1000);
  });

  it("should return 0 reset time for unknown client", () => {
    const resetTime = rateLimiter.getResetTime("unknown-client");
    expect(resetTime).toBe(0);
  });
});
