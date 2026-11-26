/**
 * @fileoverview Main assistant API endpoint for ArchVerdict AI.
 * Handles POST requests through the 4-stage reasoning pipeline with Zod validation,
 * rate limiting, prompt-injection detection, LRU caching, and structured JSON responses.
 * @module app/api/assistant/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { assistantRequestSchema } from '@/lib/schemas/assistantSchema';
import { analyzeContext } from '@/lib/engine/contextAnalyzer';
import { routePersona } from '@/lib/engine/personaRouter';
import { executeDecision } from '@/lib/engine/decisionEngine';
import { assistantCache, generateCacheKey } from '@/lib/engine/cache';
import { assertSafeContextFields } from '@/lib/security/sanitizer';
import { rateLimiter } from '@/lib/security/rateLimiter';
import { RateLimitError, ValidationError, isAppError } from '@/lib/errors';
import type {
  ApiError,
  AssistantResponse,
  CacheStatus,
  ContextProfile,
  StageMetric,
} from '@/types/assistant';

/**
 * Generates a unique request ID for response correlation.
 *
 * @returns Unique request identifier string
 */
function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `av_${timestamp}_${random}`;
}

/**
 * Extracts client IP address from request headers.
 *
 * @param request - Incoming Next.js request
 * @returns Client IP address string
 */
function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    '127.0.0.1'
  );
}

/**
 * Parses, validates, and sanitizes an incoming assistant POST request body.
 *
 * @param request - Incoming Next.js request
 * @returns Sanitized and validated ContextProfile
 * @throws {ValidationError} When JSON is malformed or fails Zod validation
 * @throws {SecurityViolationError} When prompt injection is detected
 */
async function parseAndSanitizeContext(request: NextRequest): Promise<ContextProfile> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError('Request body must be valid JSON.', 'INVALID_JSON');
  }

  const validation = assistantRequestSchema.safeParse(body);
  if (!validation.success) {
    const errorMessages = validation.error.errors
      .map((err) => `${err.path.join('.')}: ${err.message}`)
      .join('; ');
    throw new ValidationError(`Invalid request: ${errorMessages}`);
  }

  const sanitized = assertSafeContextFields(
    validation.data.context as unknown as Record<string, unknown>
  );

  return {
    role: String(sanitized['role'] ?? ''),
    urgencyLevel: validation.data.context.urgencyLevel,
    budgetConstraint: String(sanitized['budgetConstraint'] ?? ''),
    riskTolerance: validation.data.context.riskTolerance,
    timeConstraint: String(sanitized['timeConstraint'] ?? ''),
    query: String(sanitized['query'] ?? ''),
    additionalContext:
      sanitized['additionalContext'] != null
        ? String(sanitized['additionalContext'])
        : undefined,
  };
}

/**
 * Builds standard HTTP headers for successful assistant responses.
 *
 * @param requestId - Correlation ID
 * @param cacheStatus - Cache HIT or MISS indicator
 * @param responseTimeMs - Total execution latency in milliseconds
 * @param remaining - Remaining rate-limit quota
 * @param limit - Configured rate-limit maximum
 * @returns Response header map
 */
function buildResponseHeaders(
  requestId: string,
  cacheStatus: CacheStatus,
  responseTimeMs: number,
  remaining: number,
  limit: number
): Record<string, string> {
  return {
    'X-Request-Id': requestId,
    'X-Cache': cacheStatus,
    'X-Response-Time-Ms': String(responseTimeMs),
    'X-RateLimit-Limit': String(limit),
    'X-RateLimit-Remaining': String(remaining),
    'Content-Type': 'application/json',
  };
}

/**
 * Maps any thrown error into a safe HTTP JSON error response without exposing stack traces.
 *
 * @param error - Unknown caught error
 * @param requestId - Correlation ID
 * @returns NextResponse containing structured ApiError payload
 */
function handleApiError(error: unknown, requestId: string): NextResponse<ApiError> {
  if (isAppError(error)) {
    return NextResponse.json(error.toApiError(requestId), {
      status: error.statusCode,
      headers: {
        ...error.headers,
        'X-Request-Id': requestId,
      },
    });
  }

  return NextResponse.json(
    {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred. Please try again.',
      requestId,
    } satisfies ApiError,
    {
      status: 500,
      headers: { 'X-Request-Id': requestId },
    }
  );
}

/**
 * POST /api/assistant
 *
 * Processes architecture decision requests through the 4-stage reasoning pipeline:
 * 1. Rate limiting & Zod validation + prompt-injection guard
 * 2. LRU cache lookup (`X-Cache: HIT | MISS`)
 * 3. Context analysis & dynamic persona routing
 * 4. Decision engine execution (Gemini 2.5 Flash or deterministic fallback)
 *
 * @param request - Incoming POST request with validated ContextProfile payload
 * @returns Structured AssistantResponse or safe ApiError JSON
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<AssistantResponse | ApiError>> {
  const requestId = generateRequestId();
  const pipelineStart = Date.now();
  const stages: StageMetric[] = [];

  try {
    const rateResult = rateLimiter.check(getClientIP(request));
    if (!rateResult.allowed) {
      throw new RateLimitError(rateResult.retryAfterSeconds, rateResult.limit);
    }

    const context = await parseAndSanitizeContext(request);

    const cacheKey = generateCacheKey({
      role: context.role,
      urgency: context.urgencyLevel,
      budget: context.budgetConstraint,
      risk: context.riskTolerance,
      query: context.query,
    });

    const cachedResponse = assistantCache.get(cacheKey);
    if (cachedResponse) {
      const parsed = JSON.parse(cachedResponse) as AssistantResponse;
      const totalTimeMs = Date.now() - pipelineStart;
      return NextResponse.json(
        { ...parsed, requestId, cached: true },
        {
          status: 200,
          headers: buildResponseHeaders(
            requestId,
            'HIT',
            totalTimeMs,
            rateResult.remaining,
            rateResult.limit
          ),
        }
      );
    }

    const stage1Start = Date.now();
    const contextAnalysis = analyzeContext(context);
    stages.push({ name: 'contextAnalysis', durationMs: Date.now() - stage1Start });

    const stage2Start = Date.now();
    const personaRouting = routePersona(contextAnalysis);
    stages.push({ name: 'personaRouting', durationMs: Date.now() - stage2Start });

    const stage3Start = Date.now();
    const decisionResult = await executeDecision(context, contextAnalysis, personaRouting);
    stages.push({ name: 'decisionEngine', durationMs: Date.now() - stage3Start });

    const totalTimeMs = Date.now() - pipelineStart;
    const response: AssistantResponse = {
      requestId,
      cached: false,
      engineMode: decisionResult.engineMode,
      contextAnalysis,
      personaRouting,
      decision: decisionResult.decision,
      metadata: {
        totalTimeMs,
        timestamp: new Date().toISOString(),
        engineMode: decisionResult.engineMode,
        stages,
      },
    };

    assistantCache.set(cacheKey, JSON.stringify(response));

    return NextResponse.json(response, {
      status: 200,
      headers: buildResponseHeaders(
        requestId,
        'MISS',
        totalTimeMs,
        rateResult.remaining,
        rateResult.limit
      ),
    });
  } catch (error: unknown) {
    return handleApiError(error, requestId);
  }
}
