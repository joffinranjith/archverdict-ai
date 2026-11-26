/**
 * @fileoverview Accessible SVG confidence gauge component.
 * Renders a visual arc gauge for the 0-100 decision confidence score.
 * @module components/ConfidenceGauge
 */

'use client';

import React from 'react';
import { ENGINE_THRESHOLDS } from '@/lib/constants';

/** Props for ConfidenceGauge */
export interface ConfidenceGaugeProps {
  /** Confidence score from 0 to 100 */
  readonly score: number;
}

/**
 * Displays the decision confidence score as an accessible SVG circular gauge.
 *
 * @param props - Confidence score value
 * @returns Rendered gauge figure with ARIA description
 */
export default function ConfidenceGauge({ score }: ConfidenceGaugeProps): React.ReactElement {
  const clamped = Math.max(
    ENGINE_THRESHOLDS.CONFIDENCE_MIN,
    Math.min(ENGINE_THRESHOLDS.CONFIDENCE_MAX, Math.round(score))
  );
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const color =
    clamped >= 80
      ? 'var(--success)'
      : clamped >= 60
      ? 'var(--accent)'
      : 'var(--warning)';

  const label =
    clamped >= 80
      ? 'High Confidence'
      : clamped >= 60
      ? 'Moderate Confidence'
      : 'Low Confidence';

  return (
    <div
      className="flex flex-col items-center justify-center p-3 rounded-xl border"
      style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
      role="img"
      aria-label={`Confidence score: ${clamped} percent, ${label}`}
    >
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 88 88" aria-hidden="true">
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke="var(--bg-tertiary)"
            strokeWidth="8"
          />
          <circle
            cx="44"
            cy="44"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {clamped}%
          </span>
        </div>
      </div>
      <span className="text-xs font-medium mt-1" style={{ color }}>
        {label}
      </span>
    </div>
  );
}
