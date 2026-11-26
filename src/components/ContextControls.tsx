/**
 * @fileoverview Context Controls panel component.
 * Provides form inputs for the user's context profile including role, urgency,
 * budget, risk, time constraint, and query fields.
 * @module components/ContextControls
 */

'use client';

import React from 'react';
import type { ContextProfile, RiskLevel } from '@/types/assistant';

/** Props for the ContextControls component */
interface ContextControlsProps {
  /** Current context profile values */
  context: ContextProfile;
  /** Handler for field changes */
  onChange: (field: keyof ContextProfile, value: string | number) => void;
  /** Whether the form is currently submitting */
  isLoading: boolean;
}

/**
 * Form controls for configuring the architecture decision context.
 * All inputs have proper labels, ARIA attributes, and helper text.
 */
export default function ContextControls({ context, onChange, isLoading }: ContextControlsProps) {
  const riskOptions: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

  return (
    <fieldset disabled={isLoading} className="space-y-4">
      <legend className="sr-only">Architecture Decision Context</legend>

      {/* Role */}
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
          maxLength={200}
        />
        <p id="ctx-role-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Your role determines the perspective of the advice
        </p>
      </div>

      {/* Urgency Level */}
      <div>
        <label
          htmlFor="ctx-urgency"
          className="block text-sm font-medium mb-1"
          style={{ color: 'var(--text-primary)' }}
        >
          Urgency Level: {context.urgencyLevel}/10
        </label>
        <input
          id="ctx-urgency"
          type="range"
          min={1}
          max={10}
          value={context.urgencyLevel}
          onChange={(e) => onChange('urgencyLevel', parseInt(e.target.value, 10))}
          className="w-full accent-indigo-500"
          aria-describedby="ctx-urgency-help"
          aria-valuemin={1}
          aria-valuemax={10}
          aria-valuenow={context.urgencyLevel}
          aria-valuetext={`Urgency level ${context.urgencyLevel} out of 10`}
        />
        <div className="flex justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
          <span>Low priority</span>
          <span>Critical / ASAP</span>
        </div>
        <p id="ctx-urgency-help" className="sr-only">
          Higher urgency prioritizes speed and immediate action over long-term planning
        </p>
      </div>

      {/* Budget Constraint */}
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
          maxLength={200}
        />
        <p id="ctx-budget-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Budget context influences cost-sensitive recommendations
        </p>
      </div>

      {/* Risk Tolerance */}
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
          {riskOptions.map((level) => (
            <option key={level} value={level}>
              {level === 'LOW' ? '🟢 LOW — Flexible, can experiment' :
               level === 'MEDIUM' ? '🟡 MEDIUM — Standard production' :
               '🔴 HIGH — Regulated / mission-critical'}
            </option>
          ))}
        </select>
        <p id="ctx-risk-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          HIGH risk triggers compliance-focused analysis
        </p>
      </div>

      {/* Time Constraint */}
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
          maxLength={200}
        />
        <p id="ctx-time-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Timeline affects trade-offs between speed and rigor
        </p>
      </div>

      {/* Additional Context */}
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
          maxLength={1000}
          rows={2}
        />
        <p id="ctx-additional-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
          Extra context improves decision confidence
        </p>
      </div>
    </fieldset>
  );
}
