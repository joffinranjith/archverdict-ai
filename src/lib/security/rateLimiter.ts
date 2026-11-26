/**
 * @fileoverview Sliding Window Rate Limiter.
 * IP-based rate limiting with configurable windows and limits.
 * Returns standardized rate-limit headers for HTTP responses.
 * @module lib/security/rateLimiter
 */

import { RATE_LIMIT_CONFIG } from '@/lib/constants';

/** Rate limit check result */
export interface RateLimitResult {
  /** Whether the request is allowed */
  readonly allowed: boolean;
  /** Remaining requests in the current window */
  readonly remaining: number;
  /** Total limit per window */
  readonly limit: number;
  /** Seconds until the window resets */
  readonly retryAfterSeconds: number;
}

/** Internal record of requests from a single IP */
interface IPRecord {
  timestamps: number[];
}

/**
 * Sliding-window IP rate limiter.
 * Tracks request timestamps per IP and enforces a configurable limit
 * within a sliding time window.
 *
 * @example
 * ```ts
 * const limiter = new RateLimiter(30, 60000);
 * const result = limiter.check('192.168.1.1');
 * if (!result.allowed) {
 *   // Return 429 with Retry-After header
 * }
 * ```
 */
export class RateLimiter {
  private readonly records: Map<string, IPRecord>;
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private lastCleanup: number;

  /**
   * Creates a new rate limiter instance.
   * @param maxRequests - Maximum requests allowed per window (default from env or 30)
   * @param windowMs - Window duration in milliseconds (default: 60000)
   */
  constructor(
    maxRequests: number = RATE_LIMIT_CONFIG.DEFAULT_MAX_REQUESTS,
    windowMs: number = RATE_LIMIT_CONFIG.WINDOW_MS
  ) {
    this.records = new Map();
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.lastCleanup = Date.now();
  }

  /**
   * Checks whether a request from the given IP should be allowed.
   * Records the request timestamp if allowed.
   *
   * @param ip - Client IP address
   * @returns Rate limit result with remaining count and retry timing
   */
  check(ip: string): RateLimitResult {
    const now = Date.now();
    this.maybeCleanup(now);

    const record = this.records.get(ip) ?? { timestamps: [] };

    // Filter to only timestamps within the current window
    const windowStart = now - this.windowMs;
    record.timestamps = record.timestamps.filter((t) => t > windowStart);

    if (record.timestamps.length >= this.maxRequests) {
      // Rate limited
      const oldestInWindow = record.timestamps[0] ?? now;
      const retryAfterMs = oldestInWindow + this.windowMs - now;
      const retryAfterSeconds = Math.max(
        RATE_LIMIT_CONFIG.MIN_RETRY_AFTER_SECONDS,
        Math.ceil(retryAfterMs / 1000)
      );

      this.records.set(ip, record);

      return {
        allowed: false,
        remaining: 0,
        limit: this.maxRequests,
        retryAfterSeconds,
      };
    }

    // Allow and record
    record.timestamps.push(now);
    this.records.set(ip, record);

    return {
      allowed: true,
      remaining: this.maxRequests - record.timestamps.length,
      limit: this.maxRequests,
      retryAfterSeconds: 0,
    };
  }

  /**
   * Resets all rate limit records.
   * Useful for testing or administrative reset.
   */
  reset(): void {
    this.records.clear();
  }

  /**
   * Returns the current number of tracked IPs.
   * @returns Number of IPs being tracked
   */
  get trackedIPs(): number {
    return this.records.size;
  }

  /**
   * Periodically cleans up expired records to prevent memory leaks.
   * Runs at most once per window period.
   */
  private maybeCleanup(now: number): void {
    if (now - this.lastCleanup < this.windowMs) return;

    this.lastCleanup = now;
    const windowStart = now - this.windowMs;

    for (const [ip, record] of this.records.entries()) {
      record.timestamps = record.timestamps.filter((t: number) => t > windowStart);
      if (record.timestamps.length === 0) {
        this.records.delete(ip);
      }
    }
  }
}

/** Singleton rate limiter instance */
export const rateLimiter = new RateLimiter(
  parseInt(
    process.env['RATE_LIMIT_MAX'] ?? String(RATE_LIMIT_CONFIG.DEFAULT_MAX_REQUESTS),
    10
  ),
  RATE_LIMIT_CONFIG.WINDOW_MS
);
