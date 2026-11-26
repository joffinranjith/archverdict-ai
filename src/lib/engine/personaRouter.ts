/**
 * @fileoverview Persona Router — Stage 2 of the ArchVerdict AI reasoning pipeline.
 * Dynamically selects the optimal specialized advisor persona based on context analysis.
 * @module lib/engine/personaRouter
 */

import type {
  PersonaId,
  PersonaConfig,
  PersonaRoutingResult,
  ContextAnalysis,
  ReasoningStrategy,
} from '@/types/assistant';
import { ENGINE_THRESHOLDS } from '@/lib/constants';

/** Complete persona configuration registry */
const PERSONA_REGISTRY: Record<PersonaId, PersonaConfig> = {
  'principal-solutions-architect': {
    id: 'principal-solutions-architect',
    name: 'Principal Solutions Architect',
    description: 'Expert in system design, technology selection, and scalable architecture patterns.',
    icon: '🏗️',
    strategy: 'analytical',
    guardrails: [
      'Recommend proven architectural patterns over experimental ones',
      'Consider long-term maintainability and team skill alignment',
      'Evaluate vendor lock-in risks for all cloud recommendations',
      'Prioritize separation of concerns and modularity',
    ],
    evaluationCriteria: [
      'Architectural soundness',
      'Technology fit',
      'Scalability potential',
      'Maintainability',
      'Team alignment',
    ],
  },
  'finops-cost-strategist': {
    id: 'finops-cost-strategist',
    name: 'FinOps Cost Strategist',
    description: 'Specialist in cloud cost optimization, budget-aware architecture, and resource efficiency.',
    icon: '💰',
    strategy: 'tactical',
    guardrails: [
      'Always quantify cost estimates with specific pricing tiers',
      'Recommend free/open-source alternatives when budget is constrained',
      'Identify hidden costs (egress, storage, API calls, support)',
      'Suggest reserved/spot/preemptible instances when applicable',
      'Consider total cost of ownership including operational overhead',
    ],
    evaluationCriteria: [
      'Cost efficiency',
      'Budget compliance',
      'Resource utilization',
      'Price-performance ratio',
      'Operational overhead cost',
    ],
  },
  'devsecops-compliance-auditor': {
    id: 'devsecops-compliance-auditor',
    name: 'DevSecOps & Compliance Auditor',
    description: 'Authority on security architecture, compliance frameworks, and risk mitigation strategies.',
    icon: '🛡️',
    strategy: 'diagnostic',
    guardrails: [
      'Map all recommendations to specific compliance requirements',
      'Identify data classification and sovereignty requirements',
      'Recommend defense-in-depth with multiple security layers',
      'Mandate encryption at rest and in transit as baseline',
      'Require audit logging and incident response planning',
    ],
    evaluationCriteria: [
      'Security posture',
      'Compliance alignment',
      'Risk mitigation',
      'Data protection',
      'Audit readiness',
    ],
  },
  'sre-scalability-lead': {
    id: 'sre-scalability-lead',
    name: 'SRE Scalability Lead',
    description: 'Expert in high-availability systems, performance engineering, and traffic management.',
    icon: '⚡',
    strategy: 'creative-synthesis',
    guardrails: [
      'Define and enforce SLO/SLA targets with error budgets',
      'Recommend auto-scaling and load-shedding strategies',
      'Design for graceful degradation under extreme load',
      'Mandate observability stack (metrics, traces, logs)',
      'Consider geographic distribution and edge caching',
    ],
    evaluationCriteria: [
      'Availability (uptime)',
      'Latency (p50/p95/p99)',
      'Throughput capacity',
      'Resilience to failure',
      'Observability coverage',
    ],
  },
};

/** Routing score weights for each dimension */
interface RoutingScores {
  readonly personaId: PersonaId;
  readonly score: number;
  readonly reasons: string[];
}

/**
 * Calculates routing scores for each persona based on context analysis.
 * @param analysis - Context analysis result from Stage 1
 * @returns Array of persona routing scores sorted by relevance
 */
function calculateRoutingScores(analysis: ContextAnalysis): RoutingScores[] {
  const scores: RoutingScores[] = [];

  // Principal Solutions Architect scoring
  const architectReasons: string[] = [];
  let architectScore = 5; // base score (default persona)
  if (analysis.intent === 'system-design' || analysis.intent === 'stack-selection') {
    architectScore += 4;
    architectReasons.push(`Primary intent is ${analysis.intent}`);
  }
  if (analysis.intent === 'migration') {
    architectScore += 3;
    architectReasons.push('Migration requires architectural expertise');
  }
  if (analysis.domainEntities.length >= 3) {
    architectScore += 2;
    architectReasons.push(`Multiple technologies involved (${analysis.domainEntities.length} entities)`);
  }
  scores.push({ personaId: 'principal-solutions-architect', score: architectScore, reasons: architectReasons });

  // FinOps Cost Strategist scoring
  const finopsReasons: string[] = [];
  let finopsScore = 0;
  if (analysis.budgetTight) {
    finopsScore += 12;
    finopsReasons.push('Budget constraint is tight');
  }
  if (analysis.intent === 'cost-optimization') {
    finopsScore += 6;
    finopsReasons.push('Primary intent is cost optimization');
  }
  if (analysis.domainEntities.some((e) => ['serverless', 'lambda', 'free tier'].includes(e))) {
    finopsScore += 2;
    finopsReasons.push('Cost-sensitive technology mentions detected');
  }
  scores.push({ personaId: 'finops-cost-strategist', score: finopsScore, reasons: finopsReasons });

  // DevSecOps & Compliance Auditor scoring
  const securityReasons: string[] = [];
  let securityScore = 0;
  if (analysis.riskLevel === 'HIGH') {
    securityScore += 8;
    securityReasons.push('Risk level classified as HIGH');
  }
  if (analysis.complianceFrameworks.length > 0) {
    securityScore += 6;
    securityReasons.push(`Compliance frameworks detected: ${analysis.complianceFrameworks.join(', ')}`);
  }
  if (analysis.intent === 'security-compliance') {
    securityScore += 5;
    securityReasons.push('Primary intent is security/compliance');
  }
  if (analysis.riskLevel === 'MEDIUM') {
    securityScore += 2;
    securityReasons.push('Elevated risk level (MEDIUM)');
  }
  scores.push({ personaId: 'devsecops-compliance-auditor', score: securityScore, reasons: securityReasons });

  // SRE Scalability Lead scoring
  const sreReasons: string[] = [];
  let sreScore = 0;
  if (analysis.urgencyScore >= ENGINE_THRESHOLDS.SRE_URGENCY_THRESHOLD) {
    sreScore += 7;
    sreReasons.push(`High urgency score (${analysis.urgencyScore}/10)`);
  }
  if (analysis.intent === 'scaling-strategy') {
    sreScore += 6;
    sreReasons.push('Primary intent is scaling strategy');
  }
  if (analysis.intent === 'reliability') {
    sreScore += 5;
    sreReasons.push('Primary intent is reliability');
  }
  const scalingKeywords = ['concurrent', 'latency', 'throughput', 'load balancer', 'auto-scaling', 'cdn', 'sla', 'uptime'];
  const scalingMatches = analysis.techKeywords.filter((k) => scalingKeywords.includes(k));
  if (scalingMatches.length >= 2) {
    sreScore += 4;
    sreReasons.push(`Scaling-related keywords: ${scalingMatches.join(', ')}`);
  }
  scores.push({ personaId: 'sre-scalability-lead', score: sreScore, reasons: sreReasons });

  return scores.sort((a, b) => b.score - a.score);
}

/**
 * Routes context to the optimal persona advisor.
 * This is Stage 2 of the ArchVerdict reasoning pipeline.
 *
 * @param analysis - Context analysis from Stage 1
 * @returns Persona routing result with selected persona, reasoning, and alternatives
 *
 * @example
 * ```ts
 * const routing = routePersona(contextAnalysis);
 * console.log(routing.persona.name); // "FinOps Cost Strategist"
 * console.log(routing.routingReason); // "Budget constraint is tight; ..."
 * ```
 */
export function routePersona(analysis: ContextAnalysis): PersonaRoutingResult {
  const scores = calculateRoutingScores(analysis);

  const topScore = scores[0];
  if (!topScore) {
    // Fallback to default persona (should never happen)
    const defaultPersona = PERSONA_REGISTRY['principal-solutions-architect'];
    return {
      persona: defaultPersona,
      routingReason: 'Default persona selected (no specific routing signals detected)',
      routingConfidence: 0.5,
      alternatives: [],
    };
  }

  const selectedPersona = PERSONA_REGISTRY[topScore.personaId];
  const confidence = Math.min(
    1,
    Math.max(
      ENGINE_THRESHOLDS.MIN_ROUTING_CONFIDENCE,
      topScore.score / ENGINE_THRESHOLDS.MAX_ROUTING_SCORE
    )
  );

  const alternatives = scores
    .slice(1)
    .filter((s) => s.score > 0)
    .map((s) => s.personaId);

  return {
    persona: selectedPersona,
    routingReason: topScore.reasons.length > 0
      ? topScore.reasons.join('; ')
      : 'Default persona selected based on general system design needs',
    routingConfidence: Math.round(confidence * 100) / 100,
    alternatives,
  };
}

/**
 * Returns the full persona configuration for a given persona ID.
 * @param id - Persona identifier
 * @returns Persona configuration
 */
export function getPersonaConfig(id: PersonaId): PersonaConfig {
  return PERSONA_REGISTRY[id];
}

/**
 * Returns all available persona configurations.
 * @returns Array of all persona configs
 */
export function getAllPersonas(): PersonaConfig[] {
  return Object.values(PERSONA_REGISTRY);
}

/**
 * Maps a reasoning strategy to its description.
 * @param strategy - The reasoning strategy to describe
 * @returns Human-readable description
 */
export function describeStrategy(strategy: ReasoningStrategy): string {
  const descriptions: Record<ReasoningStrategy, string> = {
    analytical: 'Systematic evaluation of options through structured comparison and evidence-based reasoning',
    tactical: 'Pragmatic, constraint-driven approach prioritizing immediate actionability and resource efficiency',
    diagnostic: 'Risk-first analysis identifying vulnerabilities, compliance gaps, and mitigation strategies',
    'creative-synthesis': 'Innovative problem-solving combining multiple approaches for optimal scalability outcomes',
  };
  return descriptions[strategy];
}
