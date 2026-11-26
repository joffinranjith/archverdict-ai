import { describe, it, expect } from 'vitest';
import {
  calculateDeterministicConfidence,
  executePersonaStrategy,
} from '@/lib/engine/personaStrategies';
import { analyzeContext } from '@/lib/engine/contextAnalyzer';
import { getPersonaConfig, routePersona } from '@/lib/engine/personaRouter';
import type { ContextProfile, PersonaId, PersonaRoutingResult } from '@/types/assistant';

function buildRoutingFor(personaId: PersonaId): PersonaRoutingResult {
  return {
    persona: getPersonaConfig(personaId),
    routingReason: 'Unit test routing',
    routingConfidence: 0.85,
    alternatives: [],
  };
}

describe('personaStrategies', () => {
  const baseContext: ContextProfile = {
    role: 'Staff Architect',
    urgencyLevel: 5,
    budgetConstraint: 'Standard enterprise budget',
    riskTolerance: 'MEDIUM',
    timeConstraint: '6 weeks',
    query: 'Design an event-driven microservices platform with Kubernetes, Kafka, and PostgreSQL',
  };

  it('clamps deterministic confidence within configured bounds [40, 95]', () => {
    const richAnalysis = analyzeContext(baseContext);
    const routing = routePersona(richAnalysis);
    const score = calculateDeterministicConfidence(richAnalysis, routing);
    expect(score).toBeGreaterThanOrEqual(40);
    expect(score).toBeLessThanOrEqual(95);
  });

  it('produces tailored strategy outputs for each of the 4 personas', () => {
    const personas: PersonaId[] = [
      'principal-solutions-architect',
      'finops-cost-strategist',
      'devsecops-compliance-auditor',
      'sre-scalability-lead',
    ];
    const analysis = analyzeContext(baseContext);

    for (const id of personas) {
      const output = executePersonaStrategy(baseContext, analysis, buildRoutingFor(id));
      expect(output.executiveSummary.length).toBeGreaterThan(20);
      expect(output.actionPlan.length).toBeGreaterThanOrEqual(6);
      expect(output.tradeOffs.length).toBe(5);
      expect(output.techStack.length).toBeGreaterThanOrEqual(5);
      expect(output.followUpChips.length).toBeGreaterThanOrEqual(3);
    }
  });
});
