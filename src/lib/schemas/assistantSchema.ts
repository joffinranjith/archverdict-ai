/**
 * @fileoverview Zod validation schemas for ArchVerdict AI API request/response validation.
 * Provides runtime type safety and input sanitization for all API boundaries.
 * @module lib/schemas/assistantSchema
 */

import { z } from 'zod';

/** Maximum allowed query length */
const MAX_QUERY_LENGTH = 2000;

/** Maximum additional context length */
const MAX_CONTEXT_LENGTH = 1000;

/** Maximum total payload size in characters */
const MAX_PAYLOAD_SIZE = 5000;

/** Risk level enum schema */
export const riskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

/** Context profile validation schema */
export const contextProfileSchema = z.object({
  role: z
    .string()
    .min(1, 'Role is required')
    .max(200, 'Role must be under 200 characters')
    .trim(),
  urgencyLevel: z
    .number()
    .int('Urgency level must be an integer')
    .min(1, 'Urgency level minimum is 1')
    .max(10, 'Urgency level maximum is 10'),
  budgetConstraint: z
    .string()
    .min(1, 'Budget constraint is required')
    .max(200, 'Budget constraint must be under 200 characters')
    .trim(),
  riskTolerance: riskLevelSchema,
  timeConstraint: z
    .string()
    .min(1, 'Time constraint is required')
    .max(200, 'Time constraint must be under 200 characters')
    .trim(),
  query: z
    .string()
    .min(5, 'Query must be at least 5 characters')
    .max(MAX_QUERY_LENGTH, `Query must be under ${MAX_QUERY_LENGTH} characters`)
    .trim(),
  additionalContext: z
    .string()
    .max(MAX_CONTEXT_LENGTH, `Additional context must be under ${MAX_CONTEXT_LENGTH} characters`)
    .trim()
    .optional(),
});

/** Full request validation schema with payload size check */
export const assistantRequestSchema = z
  .object({
    context: contextProfileSchema,
  })
  .refine(
    (data) => {
      const totalSize = JSON.stringify(data).length;
      return totalSize <= MAX_PAYLOAD_SIZE;
    },
    { message: `Total payload size must be under ${MAX_PAYLOAD_SIZE} characters` }
  );

/** Type inferred from the request schema */
export type ValidatedRequest = z.infer<typeof assistantRequestSchema>;
