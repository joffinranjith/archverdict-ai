/**
 * @fileoverview Typed domain error hierarchy for ArchVerdict AI.
 * Provides consistent HTTP status codes, public error codes, and safe serialization
 * without exposing internal stack traces.
 * @module lib/errors
 */

import type { ApiError } from '@/types/assistant';

/** Supported public API error codes */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'SECURITY_VIOLATION'
  | 'RATE_LIMITED'
  | 'UPSTREAM_ENGINE_ERROR'
  | 'INTERNAL_ERROR';

/**
 * Base application error carrying HTTP status code, safe error code, and optional headers.
 */
export class AppError extends Error {
  /** HTTP status code associated with this error */
  public readonly statusCode: number;
  /** Machine-readable public error code */
  public readonly code: ErrorCode;
  /** Optional HTTP response headers to include with the error response */
  public readonly headers: Record<string, string>;

  /**
   * Creates a new AppError.
   * @param message - Safe, user-facing error message
   * @param statusCode - HTTP status code
   * @param code - Public error code identifier
   * @param headers - Optional HTTP headers for the error response
   */
  constructor(
    message: string,
    statusCode: number,
    code: ErrorCode,
    headers: Record<string, string> = {}
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.headers = headers;
  }

  /**
   * Converts the error into the public ApiError JSON payload.
   * @param requestId - Request correlation identifier
   * @returns Safe public ApiError object
   */
  public toApiError(requestId: string): ApiError {
    return {
      code: this.code,
      message: this.message,
      requestId,
    };
  }
}

/**
 * Error thrown when request JSON parsing or Zod schema validation fails.
 */
export class ValidationError extends AppError {
  /**
   * Creates a ValidationError with HTTP 400 status.
   * @param message - Human-readable validation failure description
   * @param code - Specific validation error code (default: 'VALIDATION_ERROR')
   */
  constructor(
    message: string,
    code: 'VALIDATION_ERROR' | 'INVALID_JSON' = 'VALIDATION_ERROR'
  ) {
    super(message, 400, code);
  }
}

/**
 * Error thrown when an adversarial prompt injection or security violation is detected.
 */
export class SecurityViolationError extends AppError {
  /** Detected pattern description for audit context */
  public readonly pattern: string;

  /**
   * Creates a SecurityViolationError with HTTP 400 status.
   * @param pattern - Description of the matched security pattern
   */
  constructor(pattern: string = 'Potential prompt injection detected') {
    super(
      `Request blocked: ${pattern}. Please submit a genuine architecture query.`,
      400,
      'SECURITY_VIOLATION'
    );
    this.pattern = pattern;
  }
}

/**
 * Error thrown when an IP exceeds the sliding-window rate limit.
 */
export class RateLimitError extends AppError {
  /** Seconds until the client may retry */
  public readonly retryAfterSeconds: number;

  /**
   * Creates a RateLimitError with HTTP 429 status and standard rate-limit headers.
   * @param retryAfterSeconds - Seconds until the window resets
   * @param limit - Configured maximum requests per window
   */
  constructor(retryAfterSeconds: number, limit: number) {
    super('Too many requests. Please try again later.', 429, 'RATE_LIMITED', {
      'Retry-After': String(retryAfterSeconds),
      'X-RateLimit-Limit': String(limit),
      'X-RateLimit-Remaining': '0',
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Error thrown when an upstream AI engine invocation fails unexpectedly.
 */
export class UpstreamEngineError extends AppError {
  /**
   * Creates an UpstreamEngineError with HTTP 502 status.
   * @param message - Safe description of the upstream failure
   */
  constructor(message: string = 'Upstream AI engine request failed.') {
    super(message, 502, 'UPSTREAM_ENGINE_ERROR');
  }
}

/**
 * Type guard verifying whether an unknown caught value is an AppError instance.
 * @param error - Unknown caught error value
 * @returns True if error is an AppError instance
 */
export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
