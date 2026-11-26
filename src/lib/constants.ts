/**
 * @fileoverview Centralized configuration constants and thresholds for ArchVerdict AI.
 * Eliminates magic numbers across validation, caching, rate limiting, reasoning, and UI layers.
 * @module lib/constants
 */

/** LRU cache configuration defaults */
export const CACHE_CONFIG = {
  /** Maximum number of cached decision responses */
  MAX_SIZE: 100,
  /** Entry time-to-live in milliseconds (10 minutes) */
  TTL_MS: 10 * 60 * 1000,
  /** Prefix applied to generated cache keys */
  KEY_PREFIX: 'av_',
} as const;

/** Sliding-window IP rate limiter defaults */
export const RATE_LIMIT_CONFIG = {
  /** Sliding window duration in milliseconds (1 minute) */
  WINDOW_MS: 60 * 1000,
  /** Default maximum requests allowed per IP within a window */
  DEFAULT_MAX_REQUESTS: 30,
  /** Minimum Retry-After seconds returned on 429 responses */
  MIN_RETRY_AFTER_SECONDS: 1,
} as const;

/** Request schema validation length and size limits */
export const VALIDATION_LIMITS = {
  /** Minimum character length for user query */
  MIN_QUERY_LENGTH: 5,
  /** Maximum character length for user query */
  MAX_QUERY_LENGTH: 2000,
  /** Maximum character length for role, budget, and time constraints */
  MAX_FIELD_LENGTH: 200,
  /** Maximum character length for optional additional context */
  MAX_ADDITIONAL_CONTEXT_LENGTH: 1000,
  /** Maximum serialized JSON payload size in characters */
  MAX_PAYLOAD_SIZE: 5000,
} as const;

/** Urgency, routing, and confidence scoring thresholds */
export const ENGINE_THRESHOLDS = {
  /** Minimum urgency score on the 1-10 scale */
  URGENCY_MIN: 1,
  /** Maximum urgency score on the 1-10 scale */
  URGENCY_MAX: 10,
  /** Urgency score threshold that boosts SRE Scalability Lead routing */
  SRE_URGENCY_THRESHOLD: 8,
  /** Minimum confidence score (0-100 scale) */
  CONFIDENCE_MIN: 0,
  /** Maximum confidence score (0-100 scale) */
  CONFIDENCE_MAX: 100,
  /** Default confidence used when upstream output lacks a valid number */
  CONFIDENCE_FALLBACK: 70,
  /** Base confidence before routing and context adjustments in deterministic mode */
  DETERMINISTIC_BASE_CONFIDENCE: 60,
  /** Minimum clamped confidence in deterministic mode */
  DETERMINISTIC_CONFIDENCE_MIN: 40,
  /** Maximum clamped confidence in deterministic mode */
  DETERMINISTIC_CONFIDENCE_MAX: 95,
  /** Maximum routing score denominator for normalized routing confidence */
  MAX_ROUTING_SCORE: 15,
  /** Minimum normalized routing confidence */
  MIN_ROUTING_CONFIDENCE: 0.3,
  /** Maximum items retained in normalized arrays */
  MAX_ACTION_STEPS: 8,
  MAX_TRADE_OFFS: 8,
  MAX_FOLLOW_UP_CHIPS: 6,
  MAX_STRING_ITEMS: 10,
} as const;

/** Gemini model configuration */
export const AI_MODEL_CONFIG = {
  /** Primary Gemini model identifier */
  GEMINI_MODEL: 'gemini-2.5-flash',
  /** Sampling temperature for structured JSON generation */
  TEMPERATURE: 0.7,
  /** Maximum output tokens requested from Gemini */
  MAX_OUTPUT_TOKENS: 4096,
  /** Enforced MIME type for structured responses */
  RESPONSE_MIME_TYPE: 'application/json',
} as const;

/** Client-side session history persistence defaults */
export const UI_STORAGE_CONFIG = {
  /** localStorage key for persisted session history */
  SESSION_STORAGE_KEY: 'archverdict_session_history_v1',
  /** Maximum number of saved decision sessions */
  MAX_HISTORY_ITEMS: 20,
} as const;
