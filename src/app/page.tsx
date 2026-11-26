/**
 * @fileoverview Main ArchVerdict AI Split-Pane Workspace page.
 * Combines Context Controls, Preset Quick-Test Scenarios, Prompt Input,
 * Structured Decision Output, Live Reasoning Trace, ErrorBoundary, and Session History.
 * @module app/page
 */

'use client';

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Send, Loader2, ShieldCheck, AlertCircle, Sparkles } from 'lucide-react';
import type {
  ContextProfile,
  AssistantResponse,
  SessionEntry,
  PresetScenario,
  ApiError,
} from '@/types/assistant';
import { PRESET_SCENARIOS } from '@/lib/presets';
import { UI_STORAGE_CONFIG, VALIDATION_LIMITS } from '@/lib/constants';
import { formatDecisionAsMarkdown } from '@/lib/exportMarkdown';
import Header from '@/components/Header';
import ContextControls from '@/components/ContextControls';
import PresetScenarios from '@/components/PresetScenarios';
import DecisionView from '@/components/DecisionView';
import SessionHistoryDrawer from '@/components/SessionHistoryDrawer';
import ErrorBoundary from '@/components/ErrorBoundary';

const DEFAULT_CONTEXT: ContextProfile = {
  role: 'Staff Software Engineer',
  urgencyLevel: 5,
  budgetConstraint: 'Standard cloud budget ($500-$1,500/mo)',
  riskTolerance: 'MEDIUM',
  timeConstraint: '4-6 weeks to production launch',
  query: '',
  additionalContext: '',
};

/**
 * Main interactive ArchVerdict AI workspace page.
 *
 * @returns Complete accessible split-pane application shell
 */
export default function HomePage(): React.ReactElement {
  const [context, setContext] = useState<ContextProfile>(DEFAULT_CONTEXT);
  const [response, setResponse] = useState<AssistantResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [highContrast, setHighContrast] = useState(false);
  const [textSize, setTextSize] = useState<'normal' | 'large'>('normal');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sessions, setSessions] = useState<SessionEntry[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(UI_STORAGE_CONFIG.SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SessionEntry[];
        if (Array.isArray(parsed)) {
          setSessions(parsed);
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      highContrast ? 'high-contrast' : 'default'
    );
  }, [highContrast]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
  }, [textSize]);

  const handleFieldChange = useCallback(
    (field: keyof ContextProfile, value: string | number): void => {
      setContext((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const submitDecisionRequest = useCallback(
    async (profileToSubmit: ContextProfile): Promise<void> => {
      if (profileToSubmit.query.trim().length < VALIDATION_LIMITS.MIN_QUERY_LENGTH) {
        setError(
          `Please enter an architecture question of at least ${VALIDATION_LIMITS.MIN_QUERY_LENGTH} characters.`
        );
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const res = await fetch('/api/assistant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ context: profileToSubmit }),
        });

        const data = (await res.json()) as AssistantResponse | ApiError;

        if (!res.ok) {
          const apiErr = data as ApiError;
          setError(apiErr.message || 'Failed to generate architecture decision.');
          return;
        }

        const assistantRes = data as AssistantResponse;
        setResponse(assistantRes);

        const newEntry: SessionEntry = {
          id: assistantRes.requestId,
          timestamp: assistantRes.metadata.timestamp,
          query: profileToSubmit.query,
          personaId: assistantRes.personaRouting.persona.id,
          confidenceScore: assistantRes.decision.confidenceScore,
          response: assistantRes,
        };

        setSessions((prev) => {
          const updated = [newEntry, ...prev].slice(0, UI_STORAGE_CONFIG.MAX_HISTORY_ITEMS);
          try {
            window.localStorage.setItem(
              UI_STORAGE_CONFIG.SESSION_STORAGE_KEY,
              JSON.stringify(updated)
            );
          } catch {
            // Ignore quota errors
          }
          return updated;
        });
      } catch {
        setError('Network error while contacting ArchVerdict AI. Please try again.');
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent): void => {
      e.preventDefault();
      void submitDecisionRequest(context);
    },
    [context, submitDecisionRequest]
  );

  const handleSelectPreset = useCallback(
    (scenario: PresetScenario): void => {
      setContext(scenario.context);
      void submitDecisionRequest(scenario.context);
    },
    [submitDecisionRequest]
  );

  const handleFollowUp = useCallback(
    (followUpQuery: string): void => {
      const updated: ContextProfile = { ...context, query: followUpQuery };
      setContext(updated);
      void submitDecisionRequest(updated);
    },
    [context, submitDecisionRequest]
  );

  const handleExportMarkdown = useCallback((): void => {
    if (!response) return;
    const md = formatDecisionAsMarkdown(response, context.query);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `archverdict-brief-${response.requestId}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }, [response, context.query]);

  const handleSelectSession = useCallback((entry: SessionEntry): void => {
    setResponse(entry.response);
    setContext((prev) => ({ ...prev, query: entry.query }));
    setError(null);
  }, []);

  const handleClearHistory = useCallback((): void => {
    setSessions([]);
    try {
      window.localStorage.removeItem(UI_STORAGE_CONFIG.SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleResetWorkspace = useCallback((): void => {
    setResponse(null);
    setError(null);
    setContext(DEFAULT_CONTEXT);
  }, []);

  const toggleContrast = useCallback((): void => setHighContrast((p) => !p), []);
  const toggleTextSize = useCallback(
    (): void => setTextSize((p) => (p === 'normal' ? 'large' : 'normal')),
    []
  );

  const queryCharCount = useMemo((): number => context.query.length, [context.query]);

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        highContrast={highContrast}
        onToggleContrast={toggleContrast}
        textSize={textSize}
        onToggleTextSize={toggleTextSize}
        onOpenHistory={() => setHistoryOpen(true)}
        sessionCount={sessions.length}
      />

      <ErrorBoundary onReset={handleResetWorkspace}>
        <main
          id="main-content"
          className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <aside
            aria-label="Architecture context and query input"
            className="lg:col-span-5 space-y-5"
          >
            <div
              className="rounded-xl border p-5 space-y-5"
              style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            >
              <PresetScenarios
                scenarios={PRESET_SCENARIOS}
                onSelect={handleSelectPreset}
                isLoading={isLoading}
              />

              <hr style={{ borderColor: 'var(--border)' }} />

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <ContextControls
                  context={context}
                  onChange={handleFieldChange}
                  isLoading={isLoading}
                />

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="ctx-query"
                      className="block text-sm font-medium"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      Architecture Question / Goal
                    </label>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {queryCharCount}/{VALIDATION_LIMITS.MAX_QUERY_LENGTH}
                    </span>
                  </div>
                  <textarea
                    id="ctx-query"
                    value={context.query}
                    onChange={(e) => handleFieldChange('query', e.target.value)}
                    placeholder="Describe your system, scale targets, compliance needs, or architectural dilemma..."
                    className="w-full px-3 py-2.5 rounded-lg text-sm border transition-colors resize-y"
                    style={{
                      backgroundColor: 'var(--bg-primary)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      minHeight: '110px',
                    }}
                    aria-describedby="ctx-query-help"
                    maxLength={VALIDATION_LIMITS.MAX_QUERY_LENGTH}
                    rows={4}
                    required
                  />
                  <p id="ctx-query-help" className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Minimum {VALIDATION_LIMITS.MIN_QUERY_LENGTH} characters. Injection-hardened &amp; Zod validated.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 px-4 rounded-lg font-semibold text-sm text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: 'var(--accent)' }}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Analyzing Architecture...
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      Generate Architecture Verdict
                    </>
                  )}
                </button>
              </form>
            </div>
          </aside>

          <section
            aria-label="Architecture decision output"
            aria-live="polite"
            className="lg:col-span-7 space-y-4"
          >
            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl border flex items-start gap-3"
                style={{
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  borderColor: 'var(--danger)',
                  color: 'var(--text-primary)',
                }}
              >
                <AlertCircle
                  size={20}
                  className="flex-shrink-0 mt-0.5"
                  style={{ color: 'var(--danger)' }}
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-sm font-bold" style={{ color: 'var(--danger)' }}>
                    Request Notice
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    {error}
                  </p>
                </div>
              </div>
            )}

            {isLoading && (
              <div
                className="rounded-xl border p-8 text-center space-y-3"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
              >
                <Loader2
                  size={32}
                  className="animate-spin mx-auto"
                  style={{ color: 'var(--accent)' }}
                  aria-hidden="true"
                />
                <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Running 4-Stage Reasoning Pipeline...
                </p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Context Analysis → Dynamic Persona Routing → Decision Engine → Structured Verdict
                </p>
              </div>
            )}

            {!isLoading && response && (
              <DecisionView
                response={response}
                onFollowUp={handleFollowUp}
                onExportMarkdown={handleExportMarkdown}
              />
            )}

            {!isLoading && !response && !error && (
              <div
                className="rounded-xl border p-8 text-center space-y-4"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
              >
                <div
                  className="w-12 h-12 rounded-xl mx-auto flex items-center justify-center"
                  style={{ backgroundColor: 'var(--bg-tertiary)' }}
                >
                  <Sparkles size={24} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                    Ready for Your Architecture Dilemma
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Select a one-click preset on the left or configure your context constraints and
                    submit a query to see dynamic persona routing in action.
                  </p>
                </div>
                <div
                  className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  <ShieldCheck size={14} style={{ color: 'var(--success)' }} aria-hidden="true" />
                  Zero-crash deterministic fallback &amp; OWASP injection guard active
                </div>
              </div>
            )}
          </section>
        </main>
      </ErrorBoundary>

      <footer
        className="border-t py-3 px-4 text-center text-xs"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--bg-secondary)',
          color: 'var(--text-muted)',
        }}
      >
        ArchVerdict AI • PromptWars x Echo Engineer&apos;s AI VIBEATHON 2026 • Cloud &amp; Software Architecture Decision Co-Pilot
      </footer>

      <SessionHistoryDrawer
        isOpen={historyOpen}
        onClose={() => setHistoryOpen(false)}
        sessions={sessions}
        onSelectSession={handleSelectSession}
        onClearHistory={handleClearHistory}
      />
    </div>
  );
}
