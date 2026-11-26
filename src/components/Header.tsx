/**
 * @fileoverview Application header with branding and accessibility controls.
 * Includes high-contrast mode toggle, text size controls, and session history button.
 * @module components/Header
 */

'use client';

import React from 'react';
import { Settings, History, Sun, Type } from 'lucide-react';

/** Props for the Header component */
export interface HeaderProps {
  /** Whether high-contrast mode is active */
  readonly highContrast: boolean;
  /** Toggle high-contrast mode */
  readonly onToggleContrast: () => void;
  /** Current text size setting */
  readonly textSize: 'normal' | 'large';
  /** Toggle text size */
  readonly onToggleTextSize: () => void;
  /** Open session history drawer */
  readonly onOpenHistory: () => void;
  /** Number of saved sessions */
  readonly sessionCount: number;
}

/**
 * Application header with branding, accessibility controls, and navigation.
 *
 * @param props - Header configuration and event callbacks
 * @returns Rendered semantic header element
 */
export default function Header({
  highContrast,
  onToggleContrast,
  textSize,
  onToggleTextSize,
  onOpenHistory,
  sessionCount,
}: HeaderProps): React.ReactElement {
  return (
    <header
      className="border-b px-4 py-3 flex items-center justify-between"
      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-secondary)' }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white text-sm"
          style={{ backgroundColor: 'var(--accent)' }}
          aria-hidden="true"
        >
          AV
        </div>
        <div>
          <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            ArchVerdict AI
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Architecture Decision Co-Pilot
          </p>
        </div>
      </div>

      <nav aria-label="Accessibility and settings controls" className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleContrast}
          className="p-2 rounded-lg transition-colors"
          style={{
            backgroundColor: highContrast ? 'var(--accent)' : 'var(--bg-tertiary)',
            color: highContrast ? 'white' : 'var(--text-secondary)',
          }}
          aria-label={`High contrast mode: ${highContrast ? 'on' : 'off'}. Click to toggle.`}
          aria-pressed={highContrast}
          title="Toggle high contrast mode"
        >
          <Sun size={18} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleTextSize}
          className="p-2 rounded-lg transition-colors"
          style={{
            backgroundColor: textSize === 'large' ? 'var(--accent)' : 'var(--bg-tertiary)',
            color: textSize === 'large' ? 'white' : 'var(--text-secondary)',
          }}
          aria-label={`Text size: ${textSize}. Click to toggle.`}
          aria-pressed={textSize === 'large'}
          title="Toggle large text"
        >
          <Type size={18} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="p-2 rounded-lg transition-colors relative"
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-secondary)',
          }}
          aria-label={`Session history. ${sessionCount} saved sessions.`}
          title="View session history"
        >
          <History size={18} aria-hidden="true" />
          {sessionCount > 0 && (
            <span
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--accent)' }}
              aria-hidden="true"
            >
              {sessionCount > 9 ? '9+' : sessionCount}
            </span>
          )}
        </button>

        <span
          className="ml-2 text-xs px-2 py-1 rounded"
          style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}
          role="status"
          aria-label="Settings indicator"
        >
          <Settings size={12} className="inline mr-1" aria-hidden="true" />
          WCAG AA+
        </span>
      </nav>
    </header>
  );
}
