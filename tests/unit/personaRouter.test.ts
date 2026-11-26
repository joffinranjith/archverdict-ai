import { describe, it, expect } from 'vitest';
import { routePersona, getPersonaConfig, getAllPersonas } from '@/lib/engine/personaRouter';
import { analyzeContext } from '@/lib/engine/contextAnalyzer';
import { PRESET_SCENARIOS } from '@/lib/presets';

describe('personaRouter', () => {
  it('routes tight budget MVP scenario to FinOps Cost Strategist', () => {
    const mvpPreset = PRESET_SCENARIOS[0]!;
    const analysis = analyzeContext(mvpPreset.context);
    const routing = routePersona(analysis);
    expect(routing.persona.id).toBe('finops-cost-strategist');
    expect(routing.persona.strategy).toBe('tactical');
    expect(routing.routingConfidence).toBeGreaterThan(0.3);
  });

  it('routes high-risk PCI/compliance scenario to DevSecOps & Compliance Auditor', () => {
    const fintechPreset = PRESET_SCENARIOS[1]!;
    const analysis = analyzeContext(fintechPreset.context);
    const routing = routePersona(analysis);
    expect(routing.persona.id).toBe('devsecops-compliance-auditor');
    expect(routing.persona.strategy).toBe('diagnostic');
  });

  it('routes high-urgency scaling scenario to SRE Scalability Lead', () => {
    const viralPreset = PRESET_SCENARIOS[2]!;
    const analysis = analyzeContext(viralPreset.context);
    const routing = routePersona(analysis);
    expect(routing.persona.id).toBe('sre-scalability-lead');
    expect(routing.persona.strategy).toBe('creative-synthesis');
  });

  it('defaults to Principal Solutions Architect for general system design', () => {
    const analysis = analyzeContext({
      role: 'Staff Engineer',
      urgencyLevel: 4,
      budgetConstraint: 'Standard enterprise budget',
      riskTolerance: 'LOW',
      timeConstraint: '3 months',
      query: 'Design a modular monolith architecture for an internal CMS',
    });
    const routing = routePersona(analysis);
    expect(routing.persona.id).toBe('principal-solutions-architect');
    expect(routing.persona.strategy).toBe('analytical');
  });

  it('exposes all 4 personas via registry helpers', () => {
    expect(getAllPersonas()).toHaveLength(4);
    expect(getPersonaConfig('finops-cost-strategist').name).toBe('FinOps Cost Strategist');
  });
});
