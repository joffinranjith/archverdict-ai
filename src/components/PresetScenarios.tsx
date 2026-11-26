/**
 * @fileoverview Preset scenario selector component.
 * Displays one-click preset scenarios that demonstrate different persona routing paths.
 * @module components/PresetScenarios
 */

'use client';

import React from 'react';
import { Zap } from 'lucide-react';
import type { PresetScenario } from '@/types/assistant';

/** Props for the PresetScenarios component */
export interface PresetScenariosProps {
  /** Available preset scenarios */
  readonly scenarios: readonly PresetScenario[];
  /** Handler when a preset is selected */
  readonly onSelect: (scenario: PresetScenario) => void;
  /** Whether the form is currently processing */
  readonly isLoading: boolean;
}

/**
 * Quick-test scenario selector with one-click preset buttons.
 * Each button loads a predefined context profile that routes to a specific advisor persona.
 *
 * @param props - Preset scenarios list and selection callback
 * @returns Rendered preset scenario section
 */
export default function PresetScenarios({
  scenarios,
  onSelect,
  isLoading,
}: PresetScenariosProps): React.ReactElement {
  return (
    <section aria-labelledby="presets-heading" className="space-y-2">
      <h3
        id="presets-heading"
        className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1"
        style={{ color: 'var(--text-muted)' }}
      >
        <Zap size={12} aria-hidden="true" />
        Quick-Test Presets
      </h3>
      <div className="space-y-2" role="group" aria-label="Preset scenario buttons">
        {scenarios.map((scenario) => (
          <button
            key={scenario.id}
            type="button"
            onClick={() => onSelect(scenario)}
            disabled={isLoading}
            className="w-full text-left px-3 py-2.5 rounded-lg border transition-all hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--bg-primary)',
              borderColor: 'var(--border)',
            }}
            aria-label={`Load preset: ${scenario.title}. ${scenario.description}. Routes to ${scenario.expectedPersona.replace(/-/g, ' ')}.`}
          >
            <div className="flex items-start gap-2">
              <span className="text-lg flex-shrink-0" aria-hidden="true">
                {scenario.icon}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                  {scenario.title}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {scenario.description}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
