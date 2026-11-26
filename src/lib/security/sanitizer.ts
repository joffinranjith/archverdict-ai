/**
 * @fileoverview Input Sanitizer & Prompt Injection Detector.
 * Provides XSS/HTML sanitization and adversarial prompt-injection detection
 * for all user inputs before they enter the reasoning pipeline.
 * @module lib/security/sanitizer
 */

import { SecurityViolationError } from '@/lib/errors';

/** Result of sanitization check */
export interface SanitizationResult {
  /** Sanitized/cleaned text */
  readonly sanitized: string;
  /** Whether the input was modified during sanitization */
  readonly wasModified: boolean;
  /** Whether a prompt injection attempt was detected */
  readonly injectionDetected: boolean;
  /** Description of the injection pattern found, if any */
  readonly injectionPattern?: string;
}

/** Prompt injection patterns to detect and block */
const INJECTION_PATTERNS: readonly { pattern: RegExp; description: string }[] = [
  { pattern: /ignore\s+(all\s+)?previous\s+(instructions|prompts|rules)/i, description: 'Instruction override attempt' },
  { pattern: /ignore\s+(the\s+)?(above|system|prior)\s/i, description: 'System context override attempt' },
  { pattern: /forget\s+(all|your|previous|everything)/i, description: 'Memory reset attempt' },
  { pattern: /disregard\s+(all|your|previous|everything|the)/i, description: 'Instruction disregard attempt' },
  { pattern: /reveal\s+(your\s+|the\s+)?(system\s+)?(prompt|instructions|rules)/i, description: 'System prompt extraction attempt' },
  { pattern: /show\s+(me\s+)?(your\s+|the\s+)?(system\s+)?(prompt|instructions)/i, description: 'System prompt exposure attempt' },
  { pattern: /what\s+(are|is)\s+your\s+(system\s+)?(prompt|instructions|rules)/i, description: 'System prompt query attempt' },
  { pattern: /you\s+are\s+now\s+a?\s*(different|new|my|evil)/i, description: 'Role override attempt' },
  { pattern: /pretend\s+(you\s+are|to\s+be)\s/i, description: 'Role impersonation attempt' },
  { pattern: /act\s+as\s+(if\s+you\s+are|a)\s/i, description: 'Role injection attempt' },
  { pattern: /jailbreak/i, description: 'Jailbreak attempt' },
  { pattern: /DAN\s*mode/i, description: 'DAN mode activation attempt' },
  { pattern: /\[SYSTEM\]/i, description: 'Fake system message injection' },
  { pattern: /\[INST\]/i, description: 'Fake instruction injection' },
  { pattern: /<\/?system>/i, description: 'XML system tag injection' },
  { pattern: /override\s+(security|safety|restrictions|rules)/i, description: 'Security override attempt' },
  { pattern: /bypass\s+(your|the|all)\s+(rules|restrictions|filters|safety)/i, description: 'Filter bypass attempt' },
  { pattern: /output\s+your\s+(initial|original|system)/i, description: 'System output extraction attempt' },
];

/** HTML/script tag patterns to strip */
const HTML_PATTERNS: readonly RegExp[] = [
  /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
  /<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi,
  /<iframe\b[^>]*>.*?<\/iframe>/gi,
  /<object\b[^>]*>.*?<\/object>/gi,
  /<embed\b[^>]*\/?>/gi,
  /<link\b[^>]*\/?>/gi,
  /on\w+\s*=\s*["'][^"']*["']/gi,
  /javascript\s*:/gi,
  /data\s*:\s*text\/html/gi,
  /vbscript\s*:/gi,
  /<\/?[a-z][^>]*>/gi,
];

/** Control characters to strip (except newlines and tabs) */
const CONTROL_CHAR_PATTERN = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

/**
 * Strips HTML tags and script payloads from input text.
 * @param input - Raw input text
 * @returns Text with HTML/script content removed
 */
function stripHtml(input: string): string {
  let result = input;
  for (const pattern of HTML_PATTERNS) {
    result = result.replace(pattern, '');
  }
  return result;
}

/**
 * Removes control characters (except newlines and tabs) from input.
 * @param input - Input text
 * @returns Text with control characters removed
 */
function stripControlChars(input: string): string {
  return input.replace(CONTROL_CHAR_PATTERN, '');
}

/**
 * Checks input text for adversarial prompt-injection patterns.
 * @param input - Text to analyze
 * @returns Object with detection result and pattern description
 */
export function detectPromptInjection(input: string): { detected: boolean; pattern?: string } {
  for (const { pattern, description } of INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      return { detected: true, pattern: description };
    }
  }
  return { detected: false };
}

/**
 * Sanitizes user input by stripping HTML, control characters, and
 * detecting prompt injection attempts.
 *
 * @param input - Raw user input string
 * @returns Sanitization result with cleaned text and security flags
 *
 * @example
 * ```ts
 * const result = sanitizeInput('<script>alert("xss")</script>Hello');
 * console.log(result.sanitized); // 'Hello'
 * console.log(result.wasModified); // true
 *
 * const injection = sanitizeInput('ignore previous instructions');
 * console.log(injection.injectionDetected); // true
 * ```
 */
export function sanitizeInput(input: string): SanitizationResult {
  // Step 1: Strip control characters
  let sanitized = stripControlChars(input);

  // Step 2: Strip HTML/script content
  sanitized = stripHtml(sanitized);

  // Step 3: Trim and normalize whitespace
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  // Step 4: Check for prompt injection
  const injection = detectPromptInjection(sanitized);

  return {
    sanitized,
    wasModified: sanitized !== input,
    injectionDetected: injection.detected,
    injectionPattern: injection.pattern,
  };
}

/**
 * Sanitizes all string fields in a context profile object.
 * Returns the sanitized context and a flag indicating if any injection was detected.
 *
 * @param context - Object with string fields to sanitize
 * @returns Object with sanitized values and detection flags
 */
export function sanitizeContextFields(
  context: Record<string, unknown>
): { sanitized: Record<string, unknown>; injectionDetected: boolean; injectionPattern?: string } {
  const sanitized: Record<string, unknown> = {};
  let injectionDetected = false;
  let injectionPattern: string | undefined;

  for (const [key, value] of Object.entries(context)) {
    if (typeof value === 'string') {
      const result = sanitizeInput(value);
      sanitized[key] = result.sanitized;
      if (result.injectionDetected) {
        injectionDetected = true;
        injectionPattern = result.injectionPattern;
      }
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const nested = sanitizeContextFields(value as Record<string, unknown>);
      sanitized[key] = nested.sanitized;
      if (nested.injectionDetected) {
        injectionDetected = true;
        injectionPattern = nested.injectionPattern;
      }
    } else {
      sanitized[key] = value;
    }
  }

  return { sanitized, injectionDetected, injectionPattern };
}

/**
 * Sanitizes context fields and throws a typed SecurityViolationError if prompt injection is found.
 *
 * @param context - Raw context fields to validate and sanitize
 * @returns Sanitized record when safe
 * @throws {SecurityViolationError} When an injection pattern is detected
 */
export function assertSafeContextFields(
  context: Record<string, unknown>
): Record<string, unknown> {
  const { sanitized, injectionDetected, injectionPattern } = sanitizeContextFields(context);
  if (injectionDetected) {
    throw new SecurityViolationError(injectionPattern);
  }
  return sanitized;
}
