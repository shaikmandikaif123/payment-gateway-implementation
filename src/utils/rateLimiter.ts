export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number; // milliseconds
}

export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(config: RateLimitConfig = { maxRequests: 100, windowMs: 60000 }) {
    this.maxRequests = config.maxRequests;
    this.windowMs = config.windowMs;
  }

  isAllowed(key: string): boolean {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    if (!this.requests.has(key)) {
      this.requests.set(key, [now]);
      return true;
    }

    const timestamps = this.requests.get(key)!;
    const validTimestamps = timestamps.filter((ts) => ts > windowStart);

    if (validTimestamps.length < this.maxRequests) {
      validTimestamps.push(now);
      this.requests.set(key, validTimestamps);
      return true;
    }

    return false;
  }

  getRemainingRequests(key: string): number {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    if (!this.requests.has(key)) {
      return this.maxRequests;
    }

    const timestamps = this.requests.get(key)!;
    const validTimestamps = timestamps.filter((ts) => ts > windowStart);
    return Math.max(0, this.maxRequests - validTimestamps.length);
  }

  getResetTime(key: string): number {
    if (!this.requests.has(key) || this.requests.get(key)!.length === 0) {
      return 0;
    }

    const timestamps = this.requests.get(key)!;
    const oldestTimestamp = Math.min(...timestamps);
    return Math.max(0, oldestTimestamp + this.windowMs - Date.now());
  }
}
