/**
 * @fileoverview Zod validation schemas for ArchVerdict AI API request/response validation.
 * Provides runtime type safety and input length/size enforcement for all API boundaries.
 * @module lib/schemas/assistantSchema
 */

import { z } from 'zod';
import { ENGINE_THRESHOLDS, VALIDATION_LIMITS } from '@/lib/constants';

/** Risk level enum schema */
export const riskLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

/** Context profile validation schema */
export const contextProfileSchema = z.object({
  role: z
    .string()
    .min(1, 'Role is required')
    .max(
      VALIDATION_LIMITS.MAX_FIELD_LENGTH,
      `Role must be under ${VALIDATION_LIMITS.MAX_FIELD_LENGTH} characters`
    )
    .trim(),
  urgencyLevel: z
    .number()
    .int('Urgency level must be an integer')
    .min(
      ENGINE_THRESHOLDS.URGENCY_MIN,
      `Urgency level minimum is ${ENGINE_THRESHOLDS.URGENCY_MIN}`
    )
    .max(
      ENGINE_THRESHOLDS.URGENCY_MAX,
      `Urgency level maximum is ${ENGINE_THRESHOLDS.URGENCY_MAX}`
    ),
  budgetConstraint: z
    .string()
    .min(1, 'Budget constraint is required')
    .max(
      VALIDATION_LIMITS.MAX_FIELD_LENGTH,
      `Budget constraint must be under ${VALIDATION_LIMITS.MAX_FIELD_LENGTH} characters`
    )
    .trim(),
  riskTolerance: riskLevelSchema,
  timeConstraint: z
    .string()
    .min(1, 'Time constraint is required')
    .max(
      VALIDATION_LIMITS.MAX_FIELD_LENGTH,
      `Time constraint must be under ${VALIDATION_LIMITS.MAX_FIELD_LENGTH} characters`
    )
    .trim(),
  query: z
    .string()
    .min(
      VALIDATION_LIMITS.MIN_QUERY_LENGTH,
      `Query must be at least ${VALIDATION_LIMITS.MIN_QUERY_LENGTH} characters`
    )
    .max(
      VALIDATION_LIMITS.MAX_QUERY_LENGTH,
      `Query must be under ${VALIDATION_LIMITS.MAX_QUERY_LENGTH} characters`
    )
    .trim(),
  additionalContext: z
    .string()
    .max(
      VALIDATION_LIMITS.MAX_ADDITIONAL_CONTEXT_LENGTH,
      `Additional context must be under ${VALIDATION_LIMITS.MAX_ADDITIONAL_CONTEXT_LENGTH} characters`
    )
    .trim()
    .optional(),
});

/** Full request validation schema with payload size cap */
export const assistantRequestSchema = z
  .object({
    context: contextProfileSchema,
  })
  .refine(
    (data): boolean => JSON.stringify(data).length <= VALIDATION_LIMITS.MAX_PAYLOAD_SIZE,
    {
      message: `Total payload size must be under ${VALIDATION_LIMITS.MAX_PAYLOAD_SIZE} characters`,
    }
  );

/** Type inferred from the validated request schema */
export type ValidatedRequest = z.infer<typeof assistantRequestSchema>;
