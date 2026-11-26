/**
 * @fileoverview Accessible Session History drawer component.
 * Displays past decisions saved in localStorage with Escape key dismissal.
 * @module components/SessionHistoryDrawer
 */

'use client';

import React, { useEffect } from 'react';
import { X, Trash2, Clock } from 'lucide-react';
import type { SessionEntry } from '@/types/assistant';

/** Props for SessionHistoryDrawer */
export interface SessionHistoryDrawerProps {
  /** Whether the drawer is open */
  readonly isOpen: boolean;
  /** Close drawer handler */
  readonly onClose: () => void;
  /** Stored sessions */
  readonly sessions: readonly SessionEntry[];
  /** Load a saved session */
  readonly onSelectSession: (entry: SessionEntry) => void;
  /** Clear all saved sessions */
  readonly onClearHistory: () => void;
}

/**
 * Slide-over drawer showing saved decision sessions from localStorage.
 * Supports keyboard navigation and Escape key dismissal.
 *
 * @param props - Drawer visibility, saved sessions, and callbacks
 * @returns Modal dialog element when open, otherwise null
 */
export default function SessionHistoryDrawer({
  isOpen,
  onClose,
  sessions,
  onSelectSession,
  onClearHistory,
}: SessionHistoryDrawerProps): React.ReactElement | null {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <aside
        className="w-full max-w-md h-full border-l flex flex-col shadow-2xl"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border)' }}
        >
          <h2
            id="history-drawer-title"
            className="text-base font-bold flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <Clock size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Session History ({sessions.length})
          </h2>
          <div className="flex items-center gap-2">
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="text-xs px-2.5 py-1 rounded border flex items-center gap-1 transition-colors hover:opacity-80"
                style={{
                  borderColor: 'var(--border)',
                  color: 'var(--danger)',
                  backgroundColor: 'var(--bg-primary)',
                }}
                aria-label="Clear all session history"
              >
                <Trash2 size={12} aria-hidden="true" />
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg border transition-colors"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
                backgroundColor: 'var(--bg-primary)',
              }}
              aria-label="Close session history drawer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sessions.length === 0 ? (
            <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
              No saved decisions yet. Submit an architecture query to save it here automatically.
            </p>
          ) : (
            sessions.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  onSelectSession(entry);
                  onClose();
                }}
                className="w-full text-left p-3 rounded-lg border transition-all hover:scale-[1.01]"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderColor: 'var(--border)',
                }}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                    {entry.response.personaRouting.persona.icon}{' '}
                    {entry.response.personaRouting.persona.name}
                  </span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {entry.confidenceScore}% conf.
                  </span>
                </div>
                <p
                  className="text-xs line-clamp-2 mb-1.5"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {entry.query}
                </p>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {new Date(entry.timestamp).toLocaleString()}
                </span>
              </button>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
