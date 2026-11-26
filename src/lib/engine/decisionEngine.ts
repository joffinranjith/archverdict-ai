/**
 * @fileoverview Decision Engine — Stage 3 of the ArchVerdict AI reasoning pipeline.
 * Orchestrates structured logical decision-making via Gemini 2.5 Flash when configured,
 * falling back seamlessly to persona-specific deterministic domain rules.
 * @module lib/engine/decisionEngine
 */

import type {
  ActionStep,
  ContextAnalysis,
  ContextProfile,
  DecisionOutput,
  EngineMode,
  FollowUpChip,
  PersonaRoutingResult,
  TradeOff,
} from '@/types/assistant';
import { AI_MODEL_CONFIG, ENGINE_THRESHOLDS } from '@/lib/constants';
import { UpstreamEngineError } from '@/lib/errors';
import { buildPrompt, buildUserMessage } from './promptBuilder';
import { executePersonaStrategy } from './personaStrategies';

/** Result from the decision engine including mode and latency metadata */
export interface DecisionEngineResult {
  /** Generated structured decision output */
  readonly decision: DecisionOutput;
  /** Engine execution mode used */
  readonly engineMode: EngineMode;
  /** Execution duration in milliseconds */
  readonly durationMs: number;
}

/**
 * Generates an architectural decision using Gemini API when available,
 * or falls back to the deterministic persona strategy engine.
 *
 * @param context - User's context profile
 * @param analysis - Context analysis from Stage 1
 * @param routing - Persona routing result from Stage 2
 * @returns Decision engine result with mode indicator and duration
 */
export async function executeDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): Promise<DecisionEngineResult> {
  const startTime = Date.now();
  const apiKey = process.env['GEMINI_API_KEY'];

  if (apiKey && apiKey.trim().length > 0) {
    try {
      const decision = await executeGeminiDecision(context, analysis, routing, apiKey);
      return {
        decision,
        engineMode: 'gemini',
        durationMs: Date.now() - startTime,
      };
    } catch {
      // Zero-crash guarantee: fall back to deterministic engine on upstream failure
    }
  }

  const decision = executePersonaStrategy(context, analysis, routing);
  return {
    decision,
    engineMode: 'deterministic',
    durationMs: Date.now() - startTime,
  };
}

/**
 * Executes structured JSON decision generation using the Gemini API.
 *
 * @param context - User's context profile
 * @param analysis - Context analysis from Stage 1
 * @param routing - Persona routing result from Stage 2
 * @param apiKey - Validated Gemini API key
 * @returns Normalized structured decision output
 * @throws {UpstreamEngineError} When Gemini returns malformed or empty JSON
 */
async function executeGeminiDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult,
  apiKey: string
): Promise<DecisionOutput> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: AI_MODEL_CONFIG.GEMINI_MODEL,
    generationConfig: {
      temperature: AI_MODEL_CONFIG.TEMPERATURE,
      maxOutputTokens: AI_MODEL_CONFIG.MAX_OUTPUT_TOKENS,
      responseMimeType: AI_MODEL_CONFIG.RESPONSE_MIME_TYPE,
    },
  });

  const systemPrompt = buildPrompt(routing.persona, analysis, context);
  const userMessage = buildUserMessage(context);

  const result = await model.generateContent({
    systemInstruction: systemPrompt,
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
  });

  const responseText = result.response.text();
  if (!responseText) {
    throw new UpstreamEngineError('Empty response received from Gemini API.');
  }

  const parsed = JSON.parse(responseText) as Record<string, unknown>;
  return validateAndNormalizeDecision(parsed);
}

/**
 * Validates and normalizes a raw parsed JSON object into a DecisionOutput.
 *
 * @param raw - Raw parsed JSON record
 * @returns Normalized DecisionOutput
 */
function validateAndNormalizeDecision(raw: Record<string, unknown>): DecisionOutput {
  return {
    executiveSummary: String(raw['executiveSummary'] ?? 'No summary provided'),
    confidenceScore: normalizeConfidence(raw['confidenceScore']),
    recommendation: String(raw['recommendation'] ?? 'No recommendation provided'),
    reasoning: String(raw['reasoning'] ?? 'No reasoning provided'),
    actionPlan: normalizeActionPlan(raw['actionPlan']),
    tradeOffs: normalizeTradeOffs(raw['tradeOffs']),
    followUpChips: normalizeFollowUpChips(raw['followUpChips']),
    risks: normalizeStringArray(raw['risks']),
    techStack: normalizeStringArray(raw['techStack']),
  };
}

function normalizeConfidence(value: unknown): number {
  const num = Number(value);
  if (Number.isNaN(num)) return ENGINE_THRESHOLDS.CONFIDENCE_FALLBACK;
  return Math.max(
    ENGINE_THRESHOLDS.CONFIDENCE_MIN,
    Math.min(ENGINE_THRESHOLDS.CONFIDENCE_MAX, Math.round(num))
  );
}

function normalizeActionPlan(value: unknown): ActionStep[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, ENGINE_THRESHOLDS.MAX_ACTION_STEPS)
    .map((item: unknown, index: number): ActionStep => {
      const record = (typeof item === 'object' && item !== null ? item : {}) as Record<
        string,
        unknown
      >;
      return {
        priority: Number(record['priority'] ?? index + 1),
        title: String(record['title'] ?? `Action ${index + 1}`),
        description: String(record['description'] ?? ''),
        effort: String(record['effort'] ?? 'TBD'),
        category: validateCategory(record['category']),
      };
    });
}

function validateCategory(value: unknown): ActionStep['category'] {
  if (value === 'immediate' || value === 'short-term' || value === 'long-term') {
    return value;
  }
  return 'short-term';
}

function normalizeTradeOffs(value: unknown): TradeOff[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, ENGINE_THRESHOLDS.MAX_TRADE_OFFS)
    .map((item: unknown): TradeOff => {
      const record = (typeof item === 'object' && item !== null ? item : {}) as Record<
        string,
        unknown
      >;
      return {
        dimension: String(record['dimension'] ?? 'Unknown'),
        score: Math.max(1, Math.min(10, Number(record['score'] ?? 5))),
        explanation: String(record['explanation'] ?? ''),
        impact: validateImpact(record['impact']),
      };
    });
}

function validateImpact(value: unknown): TradeOff['impact'] {
  if (value === 'positive' || value === 'neutral' || value === 'negative') {
    return value;
  }
  return 'neutral';
}

function normalizeFollowUpChips(value: unknown): FollowUpChip[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, ENGINE_THRESHOLDS.MAX_FOLLOW_UP_CHIPS)
    .map((item: unknown): FollowUpChip => {
      const record = (typeof item === 'object' && item !== null ? item : {}) as Record<
        string,
        unknown
      >;
      return {
        label: String(record['label'] ?? 'Follow up'),
        query: String(record['query'] ?? ''),
      };
    });
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, ENGINE_THRESHOLDS.MAX_STRING_ITEMS);
}
