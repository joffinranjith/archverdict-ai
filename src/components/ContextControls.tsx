/**
 * @fileoverview Context Controls panel component.
 * Provides accessible form inputs for the user's context profile including
 * role, urgency, budget, risk tolerance, time constraint, and optional context.
 * @module components/ContextControls
 */

'use client';

import React from 'react';
import type { ContextProfile, RiskLevel } from '@/types/assistant';
import { ENGINE_THRESHOLDS, VALIDATION_LIMITS } from '@/lib/constants';

/** Props for the ContextControls component */
export interface ContextControlsProps {
  /** Current context profile values */
  readonly context: ContextProfile;
  /** Handler for field changes */
  readonly onChange: (field: keyof ContextProfile, value: string | number) => void;
  /** Whether the form is currently submitting */
  readonly isLoading: boolean;
}

const RISK_OPTIONS: readonly RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

const RISK_LABELS: Record<RiskLevel, string> = {
  LOW: '🟢 LOW — Flexible, can experiment',
  MEDIUM: '🟡 MEDIUM — Standard production',
  HIGH: '🔴 HIGH — Regulated / mission-critical',
};

/**
 * Form controls for configuring the architecture decision context.
 * All inputs carry explicit labels, `aria-describedby` helper text, and length limits.
 *
 * @param props - Context profile state and change handler
 * @returns Rendered fieldset of context input controls
 */
export default function ContextControls({
  context,
  onChange,
  isLoading,
}: ContextControlsProps): React.ReactElement {
  return (
    <fieldset disabled={isLoading} className="space-y-4">
      <legend className="sr-only">Architecture Decision Context</legend>

      <div>
        <label
          htmlFor="ctx-role"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Your Role / Persona
        </label>
        <input
          id="ctx-role"
          type="text"
          value={context.role}
          onChange={(e) => onChange('role', e.target.value)}
          placeholder="e.g., CTO, Lead Engineer, Solo Founder"
          className="w-full px-3 py-2 rounded-lg text-sm border transition-colors"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border)',
            color: 'var(--text-primary)',
          }}
          aria-describedby="ctx-role-help"
          maxLength={VALIDATION_LIMITS.MAX_FIELD_LENGTH}
        />
        <p id="ctx-role-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Your role determines the perspective of the advice
        </p>
      </div>

      <div>
        <label
          htmlFor="ctx-urgency"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Urgency Level: {context.urgencyLevel}/{ENGINE_THRESHOLDS.URGENCY_MAX}
        </label>
        <input
          id="ctx-urgency"
          type="range"
          min={ENGINE_THRESHOLDS.URGENCY_MIN}
          max={ENGINE_THRESHOLDS.URGENCY_MAX}
          value={context.urgencyLevel}
          onChange={(e) => onChange('urgencyLevel', parseInt(e.target.value, 10))}
          className="w-full accent-indigo-500"
          aria-describedby="ctx-urgency-help"
          aria-valuemin={ENGINE_THRESHOLDS.URGENCY_MIN}
          aria-valuemax={ENGINE_THRESHOLDS.URGENCY_MAX}
          aria-valuenow={context.urgencyLevel}
          aria-valuetext={`Urgency level ${context.urgencyLevel} out of ${ENGINE_THRESHOLDS.URGENCY_MAX}`}
        />
        <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>Low priority</span>
          <span>Critical / ASAP</span>
        </div>
        <p id="ctx-urgency-help" className="sr-only">
          Higher urgency prioritizes speed and immediate action over long-term planning
        </p>
      </div>

      <div>
        <label
          htmlFor="ctx-budget"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Budget Constraint
        </label>
        <input
          id="ctx-budget"
          type="text"
          value={context.budgetConstraint}
          onChange={(e) => onChange('budgetConstraint', e.target.value)}
          placeholder="e.g., $100/mo cap, enterprise budget, bootstrap"
          className="w-full px-3 py-2 rounded-lg text-sm border transition-colors"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border)',
            color: 'var(--text-primary)',
          }}
          aria-describedby="ctx-budget-help"
          maxLength={VALIDATION_LIMITS.MAX_FIELD_LENGTH}
        />
        <p id="ctx-budget-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Budget context influences cost-sensitive recommendations
        </p>
      </div>

      <div>
        <label
          htmlFor="ctx-risk"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Risk Tolerance
        </label>
        <select
          id="ctx-risk"
          value={context.riskTolerance}
          onChange={(e) => onChange('riskTolerance', e.target.value)}
          className="w-full px-3 py-2 rounded-lg text-sm border transition-colors"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border)',
            color: 'var(--text-primary)',
          }}
          aria-describedby="ctx-risk-help"
        >
          {RISK_OPTIONS.map((level) => (
            <option key={level} value={level}>
              {RISK_LABELS[level]}
            </option>
          ))}
        </select>
        <p id="ctx-risk-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          HIGH risk triggers compliance-focused analysis
        </p>
      </div>

      <div>
        <label
          htmlFor="ctx-time"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Time Constraint
        </label>
        <input
          id="ctx-time"
          type="text"
          value={context.timeConstraint}
          onChange={(e) => onChange('timeConstraint', e.target.value)}
          placeholder="e.g., 2 weeks to MVP, Q2 deadline, urgent"
          className="w-full px-3 py-2 rounded-lg text-sm border transition-colors"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border)',
            color: 'var(--text-primary)',
          }}
          aria-describedby="ctx-time-help"
          maxLength={VALIDATION_LIMITS.MAX_FIELD_LENGTH}
        />
        <p id="ctx-time-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Timeline affects trade-offs between speed and rigor
        </p>
      </div>

      <div>
        <label
          htmlFor="ctx-additional"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Additional Context <span style={{ color: 'var(--text-muted)' }}>(optional)</span>
        </label>
        <textarea
          id="ctx-additional"
          value={context.additionalContext ?? ''}
          onChange={(e) => onChange('additionalContext', e.target.value)}
          placeholder="Team size, existing stack, specific requirements..."
          className="w-full px-3 py-2 rounded-lg text-sm border transition-colors resize-y"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border)',
            color: 'var(--text-primary)',
            minHeight: '60px',
          }}
          aria-describedby="ctx-additional-help"
          maxLength={VALIDATION_LIMITS.MAX_ADDITIONAL_CONTEXT_LENGTH}
          rows={2}
        />
        <p id="ctx-additional-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Extra context improves decision confidence
        </p>
      </div>
    </fieldset>
  );
}
