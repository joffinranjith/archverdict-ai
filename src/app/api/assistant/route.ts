/**
 * @fileoverview Main assistant API endpoint for ArchVerdict AI.
 * Handles POST requests through the complete 4-stage reasoning pipeline
 * with Zod validation, rate limiting, prompt injection detection, caching,
 * and structured JSON responses.
 * @module app/api/assistant/route
 */

import { NextRequest, NextResponse } from 'next/server';
import { assistantRequestSchema } from '@/lib/schemas/assistantSchema';
import { analyzeContext } from '@/lib/engine/contextAnalyzer';
import { routePersona } from '@/lib/engine/personaRouter';
import { executeDecision } from '@/lib/engine/decisionEngine';
import { assistantCache, generateCacheKey } from '@/lib/engine/cache';
import { sanitizeContextFields } from '@/lib/security/sanitizer';
import { rateLimiter } from '@/lib/security/rateLimiter';
import type { AssistantResponse, ApiError, CacheStatus, StageMetric } from '@/types/assistant';

/**
 * Generates a unique request ID for correlation.
 * @returns Unique request identifier string
 */
function generateRequestId(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `av_${timestamp}_${random}`;
}

/**
 * Extracts client IP from the request headers.
 * @param request - Incoming Next.js request
 * @returns Client IP string
 */
function getClientIP(request: NextRequest): string {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    '127.0.0.1'
  );
}

/**
 * POST /api/assistant
 *
 * Main endpoint for architecture decision requests.
 * Processes requests through the 4-stage reasoning pipeline:
 * 1. Context Analysis
 * 2. Persona Routing
 * 3. Decision Generation (Gemini or Deterministic)
 * 4. Structured Response Formatting
 *
 * @param request - Incoming POST request with context profile
 * @returns Structured decision response or error
 *
 * @example
 * ```
 * POST /api/assistant
 * Content-Type: application/json
 *
 * {
 *   "context": {
 *     "role": "CTO",
 *     "urgencyLevel": 7,
 *     "budgetConstraint": "$500/mo",
 *     "riskTolerance": "MEDIUM",
 *     "timeConstraint": "2 weeks",
 *     "query": "Design a microservices architecture for our e-commerce platform"
 *   }
 * }
 * ```
 */
export async function POST(request: NextRequest): Promise<NextResponse<AssistantResponse | ApiError>> {
  const requestId = generateRequestId();
  const pipelineStart = Date.now();
  const stages: StageMetric[] = [];

  try {
    // ── Rate Limiting ──────────────────────────────────────────────
    const clientIP = getClientIP(request);
    const rateResult = rateLimiter.check(clientIP);

    if (!rateResult.allowed) {
      return NextResponse.json(
        {
          code: 'RATE_LIMITED',
          message: 'Too many requests. Please try again later.',
          requestId,
        } satisfies ApiError,
        {
          status: 429,
          headers: {
            'Retry-After': String(rateResult.retryAfterSeconds),
            'X-RateLimit-Limit': String(rateResult.limit),
            'X-RateLimit-Remaining': '0',
            'X-Request-Id': requestId,
          },
        }
      );
    }

    // ── Parse & Validate Request ───────────────────────────────────
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          code: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
          requestId,
        } satisfies ApiError,
        {
          status: 400,
          headers: { 'X-Request-Id': requestId },
        }
      );
    }

    const validation = assistantRequestSchema.safeParse(body);
    if (!validation.success) {
      const errorMessages = validation.error.errors
        .map((e) => `${e.path.join('.')}: ${e.message}`)
        .join('; ');

      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: `Invalid request: ${errorMessages}`,
          requestId,
        } satisfies ApiError,
        {
          status: 400,
          headers: { 'X-Request-Id': requestId },
        }
      );
    }

    // ── Sanitize Input ─────────────────────────────────────────────
    const { sanitized, injectionDetected, injectionPattern } = sanitizeContextFields(
      validation.data.context as unknown as Record<string, unknown>
    );

    if (injectionDetected) {
      return NextResponse.json(
        {
          code: 'SECURITY_VIOLATION',
          message: `Request blocked: ${injectionPattern ?? 'Potential prompt injection detected'}. Please submit a genuine architecture query.`,
          requestId,
        } satisfies ApiError,
        {
          status: 400,
          headers: { 'X-Request-Id': requestId },
        }
      );
    }

    const context = {
      role: String(sanitized['role'] ?? ''),
      urgencyLevel: validation.data.context.urgencyLevel,
      budgetConstraint: String(sanitized['budgetConstraint'] ?? ''),
      riskTolerance: validation.data.context.riskTolerance,
      timeConstraint: String(sanitized['timeConstraint'] ?? ''),
      query: String(sanitized['query'] ?? ''),
      additionalContext: sanitized['additionalContext'] != null ? String(sanitized['additionalContext']) : undefined,
    };

    // ── Cache Check ────────────────────────────────────────────────
    const cacheKey = generateCacheKey({
      role: context.role,
      urgency: context.urgencyLevel,
      budget: context.budgetConstraint,
      risk: context.riskTolerance,
      query: context.query,
    });

    const cachedResponse = assistantCache.get(cacheKey);
    let cacheStatus: CacheStatus = 'MISS';

    if (cachedResponse) {
      cacheStatus = 'HIT';
      const parsed = JSON.parse(cachedResponse) as AssistantResponse;
      const totalTimeMs = Date.now() - pipelineStart;

      return NextResponse.json(
        { ...parsed, requestId, cached: true },
        {
          status: 200,
          headers: buildResponseHeaders(requestId, cacheStatus, totalTimeMs, rateResult.remaining, rateResult.limit),
        }
      );
    }

    // ── Stage 1: Context Analysis ──────────────────────────────────
    const stage1Start = Date.now();
    const contextAnalysis = analyzeContext(context);
    stages.push({ name: 'contextAnalysis', durationMs: Date.now() - stage1Start });

    // ── Stage 2: Persona Routing ───────────────────────────────────
    const stage2Start = Date.now();
    const personaRouting = routePersona(contextAnalysis);
    stages.push({ name: 'personaRouting', durationMs: Date.now() - stage2Start });

    // ── Stage 3: Decision Engine ───────────────────────────────────
    const stage3Start = Date.now();
    const decisionResult = await executeDecision(context, contextAnalysis, personaRouting);
    stages.push({ name: 'decisionEngine', durationMs: Date.now() - stage3Start });

    // ── Build Response ─────────────────────────────────────────────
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

    // ── Cache Response ─────────────────────────────────────────────
    assistantCache.set(cacheKey, JSON.stringify(response));

    return NextResponse.json(response, {
      status: 200,
      headers: buildResponseHeaders(requestId, cacheStatus, totalTimeMs, rateResult.remaining, rateResult.limit),
    });
  } catch {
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
}

/**
 * Builds standard response headers for the assistant API.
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
