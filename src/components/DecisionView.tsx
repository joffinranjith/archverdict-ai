/**
 * @fileoverview Structured Decision Output viewer component.
 * Renders Executive Recommendation, Confidence Gauge, Prioritized Action Plan,
 * Risk & Trade-off Matrix, Tech Stack, Follow-up Chips, and Markdown Export.
 * @module components/DecisionView
 */

'use client';

import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  Sparkles,
  Scale,
  Server,
  MessageSquarePlus,
} from 'lucide-react';
import type { AssistantResponse } from '@/types/assistant';
import ConfidenceGauge from './ConfidenceGauge';
import ReasoningTrace from './ReasoningTrace';

/** Props for DecisionView */
interface DecisionViewProps {
  /** Assistant response to display */
  response: AssistantResponse;
  /** Callback when a follow-up chip is clicked */
  onFollowUp: (query: string) => void;
  /** Callback to export decision as Markdown */
  onExportMarkdown: () => void;
}

/**
 * Displays the complete structured architecture decision output.
 */
export default function DecisionView({
  response,
  onFollowUp,
  onExportMarkdown,
}: DecisionViewProps) {
  const { decision, personaRouting, cached, metadata, engineMode } = response;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Live Reasoning & Context Trace */}
      <ReasoningTrace response={response} />

      {/* Executive Summary + Confidence Gauge */}
      <section
        aria-labelledby="exec-summary-heading"
        className="rounded-xl border p-5"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-col sm:flex-row gap-4 items-start justify-between">
          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full"
                style={{ backgroundColor: 'var(--accent)', color: 'white' }}
              >
                {personaRouting.persona.icon} {personaRouting.persona.name}
              </span>
              <span
                className="text-xs px-2 py-0.5 rounded border"
                style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
              >
                {engineMode === 'gemini' ? 'Gemini 2.5 Flash' : 'Deterministic Engine'}
              </span>
              <span
                className="text-xs px-2 py-0.5 rounded border"
                style={{
                  borderColor: 'var(--border)',
                  color: cached ? 'var(--success)' : 'var(--text-muted)',
                }}
              >
                {cached ? 'CACHE HIT' : `${metadata.totalTimeMs}ms`}
              </span>
            </div>

            <h2
              id="exec-summary-heading"
              className="text-lg font-bold flex items-center gap-2"
              style={{ color: 'var(--text-primary)' }}
            >
              <Sparkles size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              Executive Recommendation
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {decision.executiveSummary}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2 self-center sm:self-start">
            <ConfidenceGauge score={decision.confidenceScore} />
            <button
              type="button"
              onClick={onExportMarkdown}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-primary)',
                borderColor: 'var(--border)',
                color: 'var(--text-secondary)',
              }}
              aria-label="Export decision brief as Markdown file"
            >
              <Download size={14} aria-hidden="true" />
              Export Brief (.md)
            </button>
          </div>
        </div>

        {/* Detailed Recommendation & Reasoning */}
        <div
          className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Recommended Architecture
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
              {decision.recommendation}
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Logical Reasoning
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {decision.reasoning}
            </p>
          </div>
        </div>
      </section>

      {/* Recommended Tech Stack */}
      {decision.techStack.length > 0 && (
        <section
          aria-labelledby="tech-stack-heading"
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
        >
          <h3
            id="tech-stack-heading"
            className="text-sm font-semibold mb-3 flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <Server size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Recommended Technology Stack
          </h3>
          <div className="flex flex-wrap gap-2">
            {decision.techStack.map((tech) => (
              <span
                key={tech}
                className="text-xs px-3 py-1.5 rounded-lg border font-medium"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {tech}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Prioritized Action Plan */}
      <section
        aria-labelledby="action-plan-heading"
        className="rounded-xl border p-5"
        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
      >
        <h3
          id="action-plan-heading"
          className="text-base font-bold mb-3 flex items-center gap-2"
          style={{ color: 'var(--text-primary)' }}
        >
          <CheckCircle2 size={18} style={{ color: 'var(--success)' }} aria-hidden="true" />
          Prioritized Action Plan
        </h3>
        <ol className="space-y-3">
          {decision.actionPlan.map((step) => (
            <li
              key={step.priority}
              className="p-3.5 rounded-lg border flex flex-col sm:flex-row sm:items-start justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center text-white flex-shrink-0"
                    style={{ backgroundColor: 'var(--accent)' }}
                  >
                    {step.priority}
                  </span>
                  <span className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                    {step.title}
                  </span>
                </div>
                <p className="text-xs leading-relaxed pl-8" style={{ color: 'var(--text-secondary)' }}>
                  {step.description}
                </p>
              </div>
              <div className="flex items-center gap-2 pl-8 sm:pl-0 flex-shrink-0">
                <span
                  className="text-xs px-2 py-0.5 rounded border"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
                >
                  {step.effort}
                </span>
                <span
                  className="text-xs px-2 py-0.5 rounded font-medium uppercase"
                  style={{
                    backgroundColor:
                      step.category === 'immediate'
                        ? 'rgba(239, 68, 68, 0.15)'
                        : step.category === 'short-term'
                        ? 'rgba(245, 158, 11, 0.15)'
                        : 'rgba(34, 197, 94, 0.15)',
                    color:
                      step.category === 'immediate'
                        ? 'var(--danger)'
                        : step.category === 'short-term'
                        ? 'var(--warning)'
                        : 'var(--success)',
                  }}
                >
                  {step.category}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Trade-Off Matrix & Risks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Trade-Offs */}
        <section
          aria-labelledby="tradeoffs-heading"
          className="rounded-xl border p-5"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
        >
          <h3
            id="tradeoffs-heading"
            className="text-base font-bold mb-3 flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <Scale size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Trade-Off Matrix
          </h3>
          <div className="space-y-3">
            {decision.tradeOffs.map((t) => (
              <div
                key={t.dimension}
                className="p-3 rounded-lg border space-y-1.5"
                style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {t.dimension}
                  </span>
                  <span
                    className="font-bold"
                    style={{
                      color:
                        t.impact === 'positive'
                          ? 'var(--success)'
                          : t.impact === 'negative'
                          ? 'var(--danger)'
                          : 'var(--warning)',
                    }}
                  >
                    {t.score}/10 ({t.impact})
                  </span>
                </div>
                <div
                  className="w-full h-1.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--bg-tertiary)' }}
                  role="progressbar"
                  aria-valuenow={t.score}
                  aria-valuemin={1}
                  aria-valuemax={10}
                  aria-label={`${t.dimension} score ${t.score} out of 10`}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${t.score * 10}%`,
                      backgroundColor:
                        t.impact === 'positive'
                          ? 'var(--success)'
                          : t.impact === 'negative'
                          ? 'var(--danger)'
                          : 'var(--warning)',
                    }}
                  />
                </div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {t.explanation}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Key Risks */}
        <section
          aria-labelledby="risks-heading"
          className="rounded-xl border p-5"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
        >
          <h3
            id="risks-heading"
            className="text-base font-bold mb-3 flex items-center gap-2"
            style={{ color: 'var(--text-primary)' }}
          >
            <AlertTriangle size={18} style={{ color: 'var(--warning)' }} aria-hidden="true" />
            Identified Risks &amp; Mitigations
          </h3>
          <ul className="space-y-2.5">
            {decision.risks.map((risk, idx) => (
              <li
                key={idx}
                className="p-3 rounded-lg border text-xs leading-relaxed flex items-start gap-2"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span className="font-bold" style={{ color: 'var(--warning)' }} aria-hidden="true">
                  !
                </span>
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Clarifying Follow-up Chips */}
      {decision.followUpChips.length > 0 && (
        <section
          aria-labelledby="followup-heading"
          className="rounded-xl border p-4"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
        >
          <h3
            id="followup-heading"
            className="text-xs font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-1.5"
            style={{ color: 'var(--text-muted)' }}
          >
            <MessageSquarePlus size={14} aria-hidden="true" />
            Explore Follow-Up Questions
          </h3>
          <div className="flex flex-wrap gap-2">
            {decision.followUpChips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => onFollowUp(chip.query)}
                className="text-xs px-3 py-2 rounded-lg border transition-all hover:scale-[1.02]"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
