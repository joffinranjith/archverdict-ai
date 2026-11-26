import { describe, it, expect } from 'vitest';
import {
  AppError,
  ValidationError,
  SecurityViolationError,
  RateLimitError,
  UpstreamEngineError,
  isAppError,
} from '@/lib/errors';

describe('Domain Errors (src/lib/errors.ts)', () => {
  it('constructs ValidationError with HTTP 400 and serializes safely', () => {
    const err = new ValidationError('Invalid field');
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('VALIDATION_ERROR');
    expect(isAppError(err)).toBe(true);
    expect(err.toApiError('req_123')).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Invalid field',
      requestId: 'req_123',
    });
  });

  it('constructs SecurityViolationError with HTTP 400 and pattern metadata', () => {
    const err = new SecurityViolationError('Role override attempt');
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('SECURITY_VIOLATION');
    expect(err.pattern).toBe('Role override attempt');
    expect(err.message).toContain('Role override attempt');
  });

  it('constructs RateLimitError with HTTP 429 and retry headers', () => {
    const err = new RateLimitError(45, 30);
    expect(err.statusCode).toBe(429);
    expect(err.code).toBe('RATE_LIMITED');
    expect(err.retryAfterSeconds).toBe(45);
    expect(err.headers).toEqual({
      'Retry-After': '45',
      'X-RateLimit-Limit': '30',
      'X-RateLimit-Remaining': '0',
    });
  });

  it('constructs UpstreamEngineError and identifies non-AppError values cleanly', () => {
    const upstream = new UpstreamEngineError();
    expect(upstream.statusCode).toBe(502);
    expect(upstream.code).toBe('UPSTREAM_ENGINE_ERROR');
    expect(isAppError(new AppError('test', 418, 'INTERNAL_ERROR'))).toBe(true);
    expect(isAppError(new Error('plain'))).toBe(false);
    expect(isAppError('string error')).toBe(false);
  });
});
