/**
 * @fileoverview Collapsible Live Reasoning & Context Trace inspector component.
 * Exposes Stage 1 (Context Analysis), Stage 2 (Persona Routing), and Pipeline Telemetry.
 * @module components/ReasoningTrace
 */

'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Cpu, ShieldAlert, Layers, Clock } from 'lucide-react';
import type { AssistantResponse, ContextAnalysis, PersonaRoutingResult, PipelineMetadata } from '@/types/assistant';

/** Props for ReasoningTrace */
export interface ReasoningTraceProps {
  /** Full assistant API response */
  readonly response: AssistantResponse;
}

/**
 * Renders Stage 1 Context Analysis breakdown.
 *
 * @param props - Context analysis results from Stage 1
 * @returns Context analysis detail block
 */
function ContextAnalysisStage({ analysis }: { readonly analysis: ContextAnalysis }): React.ReactElement {
  const riskColor =
    analysis.riskLevel === 'HIGH'
      ? 'var(--danger)'
      : analysis.riskLevel === 'MEDIUM'
      ? 'var(--warning)'
      : 'var(--success)';

  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
        <Layers size={14} aria-hidden="true" />
        Stage 1: Context Analyzer
      </h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <span className="block" style={{ color: 'var(--text-muted)' }}>Detected Intent</span>
          <strong style={{ color: 'var(--text-primary)' }}>{analysis.intent}</strong>
        </div>
        <div className="p-2 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <span className="block" style={{ color: 'var(--text-muted)' }}>Urgency Score</span>
          <strong style={{ color: 'var(--text-primary)' }}>{analysis.urgencyScore}/10</strong>
        </div>
        <div className="p-2 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <span className="block" style={{ color: 'var(--text-muted)' }}>Risk Level</span>
          <strong style={{ color: riskColor }}>{analysis.riskLevel}</strong>
        </div>
        <div className="p-2 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <span className="block" style={{ color: 'var(--text-muted)' }}>Budget Tight</span>
          <strong style={{ color: 'var(--text-primary)' }}>{analysis.budgetTight ? 'Yes' : 'No'}</strong>
        </div>
      </div>

      {analysis.domainEntities.length > 0 && (
        <div className="flex flex-wrap gap-1.5 items-center text-xs">
          <span style={{ color: 'var(--text-muted)' }}>Entities:</span>
          {analysis.domainEntities.map((entity) => (
            <span
              key={entity}
              className="px-2 py-0.5 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/50"
            >
              {entity}
            </span>
          ))}
        </div>
      )}

      {analysis.complianceFrameworks.length > 0 && (
        <div className="flex flex-wrap gap-1.5 items-center text-xs">
          <span style={{ color: 'var(--text-muted)' }}>Compliance:</span>
          {analysis.complianceFrameworks.map((fw) => (
            <span
              key={fw}
              className="px-2 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-800/50"
            >
              {fw}
            </span>
          ))}
        </div>
      )}

      {analysis.missingConstraints.length > 0 && (
        <div className="text-xs p-2 rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <span className="font-medium flex items-center gap-1" style={{ color: 'var(--warning)' }}>
            <ShieldAlert size={12} aria-hidden="true" />
            Missing Constraints Detected:
          </span>
          <ul className="list-disc list-inside mt-1 space-y-0.5" style={{ color: 'var(--text-secondary)' }}>
            {analysis.missingConstraints.map((constraint) => (
              <li key={constraint}>{constraint}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Renders Stage 2 Dynamic Persona Routing details.
 *
 * @param props - Persona routing metadata
 * @returns Persona routing detail block
 */
function PersonaRoutingStage({ routing }: { readonly routing: PersonaRoutingResult }): React.ReactElement {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--accent)' }}>
        Stage 2: Dynamic Persona Router
      </h4>
      <div className="p-3 rounded-lg border space-y-1.5 text-xs" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center justify-between">
          <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
            {routing.persona.icon} {routing.persona.name}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            Strategy: <strong style={{ color: 'var(--text-primary)' }}>{routing.persona.strategy}</strong> •
            Routing Confidence: {Math.round(routing.routingConfidence * 100)}%
          </span>
        </div>
        <p style={{ color: 'var(--text-secondary)' }}>
          <strong>Reason:</strong> {routing.routingReason}
        </p>
        {routing.alternatives.length > 0 && (
          <p style={{ color: 'var(--text-muted)' }}>
            Alternatives considered: {routing.alternatives.join(', ')}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Renders Stage-level pipeline timing telemetry.
 *
 * @param props - Pipeline execution metadata and request ID
 * @returns Timing metrics block
 */
function PipelineMetricsStage({
  metadata,
  requestId,
}: {
  readonly metadata: PipelineMetadata;
  readonly requestId: string;
}): React.ReactElement {
  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--accent)' }}>
        <Clock size={14} aria-hidden="true" />
        Pipeline Execution Metrics
      </h4>
      <div className="flex flex-wrap gap-2 text-xs">
        {metadata.stages.map((stage) => (
          <span
            key={stage.name}
            className="px-2 py-1 rounded border"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            {stage.name}: <strong>{stage.durationMs}ms</strong>
          </span>
        ))}
        <span
          className="px-2 py-1 rounded border"
          style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
        >
          Request ID: <code>{requestId}</code>
        </span>
      </div>
    </div>
  );
}

/**
 * Collapsible inspector showing how ArchVerdict AI analyzed context,
 * routed the advisor persona, and executed each pipeline stage.
 *
 * @param props - Full assistant API response
 * @returns Collapsible reasoning trace section
 */
export default function ReasoningTrace({ response }: ReasoningTraceProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const { contextAnalysis, personaRouting, metadata, cached, requestId } = response;

  return (
    <section
      aria-labelledby="trace-toggle"
      className="rounded-xl border overflow-hidden"
      style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
    >
      <button
        id="trace-toggle"
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls="trace-panel"
        className="w-full px-4 py-3 flex items-center justify-between text-left transition-colors hover:opacity-90"
      >
        <div className="flex items-center gap-2">
          <Cpu size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Live Reasoning &amp; Context Trace
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full font-medium"
            style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-secondary)' }}
          >
            {personaRouting.persona.icon} {personaRouting.persona.name}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
            {metadata.totalTimeMs}ms • {cached ? 'CACHE HIT' : 'CACHE MISS'} • {metadata.engineMode.toUpperCase()}
          </span>
          {isOpen ? (
            <ChevronDown size={18} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
          ) : (
            <ChevronRight size={18} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
          )}
        </div>
      </button>

      {isOpen && (
        <div
          id="trace-panel"
          className="px-4 pb-4 pt-2 border-t space-y-4 text-sm"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-primary)' }}
        >
          <ContextAnalysisStage analysis={contextAnalysis} />
          <PersonaRoutingStage routing={personaRouting} />
          <PipelineMetricsStage metadata={metadata} requestId={requestId} />
        </div>
      )}
    </section>
  );
}
