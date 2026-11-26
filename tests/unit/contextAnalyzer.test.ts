import { describe, it, expect } from 'vitest';
import {
  analyzeContext,
  detectIntent,
  extractDomainEntities,
  calculateUrgencyScore,
  classifyRiskLevel,
  detectMissingConstraints,
} from '@/lib/engine/contextAnalyzer';
import type { ContextProfile } from '@/types/assistant';

describe('contextAnalyzer', () => {
  const baseContext: ContextProfile = {
    role: 'CTO',
    urgencyLevel: 5,
    budgetConstraint: 'Standard budget',
    riskTolerance: 'MEDIUM',
    timeConstraint: '1 month',
    query: 'Design a scalable microservices system using Kubernetes and PostgreSQL',
  };

  it('detects primary intent accurately', () => {
    expect(detectIntent('Optimize cloud cost and reduce monthly budget')).toBe('cost-optimization');
    expect(detectIntent('Scale our API for 100k concurrent traffic spike')).toBe('scaling-strategy');
    expect(detectIntent('Audit our payment system for PCI compliance and security')).toBe('security-compliance');
    expect(detectIntent('Design and architect a new SaaS platform')).toBe('system-design');
  });

  it('extracts domain entities from query text', () => {
    const entities = extractDomainEntities('Use Kubernetes, Redis, PostgreSQL, and Terraform on GCP');
    expect(entities).toContain('kubernetes');
    expect(entities).toContain('redis');
    expect(entities).toContain('gcp');
    expect(entities).toContain('terraform');
  });

  it('amplifies and clamps urgency score between 1 and 10', () => {
    const urgentCtx: ContextProfile = {
      ...baseContext,
      urgencyLevel: 8,
      timeConstraint: 'urgent asap outage',
      query: 'Traffic spike happening now',
    };
    expect(calculateUrgencyScore(urgentCtx)).toBe(10);

    const calmCtx: ContextProfile = {
      ...baseContext,
      urgencyLevel: 1,
      timeConstraint: 'no rush eventually',
    };
    expect(calculateUrgencyScore(calmCtx)).toBe(1);
  });

  it('classifies HIGH risk when regulated data or HIGH riskTolerance is provided', () => {
    const pciCtx: ContextProfile = {
      ...baseContext,
      riskTolerance: 'LOW',
      query: 'Build a fintech payment API with PCI-DSS and PII encryption',
    };
    expect(classifyRiskLevel(pciCtx)).toBe('HIGH');
  });

  it('detects missing constraints when details are omitted', () => {
    const minimalCtx: ContextProfile = {
      role: 'Founder',
      urgencyLevel: 5,
      budgetConstraint: 'None',
      riskTolerance: 'LOW',
      timeConstraint: 'Flexible',
      query: 'Build an API',
    };
    const missing = detectMissingConstraints(minimalCtx);
    expect(missing.length).toBeGreaterThan(0);
    expect(missing).toContain('Team size and composition');
  });

  it('produces complete ContextAnalysis via analyzeContext', () => {
    const result = analyzeContext({
      ...baseContext,
      budgetConstraint: '$100/mo cap',
      query: 'Design an MVP SaaS app with PostgreSQL and Redis for 5000 users',
    });
    expect(result.budgetTight).toBe(true);
    expect(result.domainEntities).toContain('redis');
    expect(result.intent).toBe('system-design');
  });
});
