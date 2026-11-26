/**
 * @fileoverview Health & readiness check endpoint for ArchVerdict AI.
 * Returns service status, uptime, engine mode, and cache statistics.
 * @module app/api/health/route
 */

import { NextResponse } from 'next/server';
import type { HealthResponse } from '@/types/assistant';
import { assistantCache } from '@/lib/engine/cache';

/** Server start time for uptime calculation */
const startTime = Date.now();

/**
 * GET /api/health
 *
 * Returns the current health status of the ArchVerdict AI service.
 * Used by load balancers, Cloud Run, and monitoring tools.
 *
 * @returns Health response with status, uptime, engine mode, and cache stats
 */
export async function GET(): Promise<NextResponse<HealthResponse>> {
  const hasApiKey = !!(process.env['GEMINI_API_KEY'] && process.env['GEMINI_API_KEY'].trim().length > 0);

  const response: HealthResponse = {
    status: 'healthy',
    uptimeSeconds: Math.floor((Date.now() - startTime) / 1000),
    engineMode: hasApiKey ? 'gemini' : 'deterministic',
    cache: assistantCache.getStats(),
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(response, {
    status: 200,
    headers: {
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
  });
}
