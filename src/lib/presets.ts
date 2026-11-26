/**
 * @fileoverview Preset quick-test scenarios for ArchVerdict AI.
 * Provides one-click scenario configurations that demonstrate different persona routing paths.
 * @module lib/presets
 */

import type { PresetScenario } from '@/types/assistant';

/** Pre-configured test scenarios for the UI */
export const PRESET_SCENARIOS: readonly PresetScenario[] = [
  {
    id: 'mvp-saas',
    title: 'MVP SaaS Launch',
    description: '$100/mo cap, 5k users, fast ship',
    expectedPersona: 'finops-cost-strategist',
    icon: '🚀',
    context: {
      role: 'Solo Founder / Full-Stack Developer',
      urgencyLevel: 7,
      budgetConstraint: '$100/mo cap — bootstrap budget, every dollar counts',
      riskTolerance: 'LOW',
      timeConstraint: 'Ship MVP in 2 weeks, iterate fast after launch',
      query:
        'Design a cost-effective SaaS architecture for a project management tool. Need user authentication, real-time collaboration, file storage, and a subscription billing system. Must support 5,000 users on a $100/month infrastructure budget. What stack and cloud services should I use to minimize costs while keeping the app production-ready?',
      additionalContext:
        'Solo developer, TypeScript/React expertise. Prefer managed services to minimize ops overhead. Free tiers are welcome.',
    },
  },
  {
    id: 'fintech-payment',
    title: 'Fintech Payment API',
    description: 'Strict PCI compliance, 99.99% uptime, high risk',
    expectedPersona: 'devsecops-compliance-auditor',
    icon: '🏦',
    context: {
      role: 'VP of Engineering at a fintech startup',
      urgencyLevel: 6,
      budgetConstraint: 'Enterprise budget — willing to invest in security and compliance infrastructure',
      riskTolerance: 'HIGH',
      timeConstraint: 'Full audit readiness within 3 months, PCI-DSS certification by Q2',
      query:
        'Design a PCI-DSS compliant payment processing API architecture. Must handle credit card tokenization, secure transaction processing, and integrate with Stripe/Adyen. Requires 99.99% uptime SLA, end-to-end encryption, comprehensive audit logging, and SOC 2 Type II compliance. How should we architect the system to pass PCI-DSS Level 1 audit?',
      additionalContext:
        'Team of 12 engineers. Currently processing $5M/month. Must handle PII and cardholder data securely. Need HIPAA compliance for health payment vertical.',
    },
  },
  {
    id: 'viral-ai-app',
    title: 'Viral AI App Traffic Spike',
    description: '100k concurrent users, <100ms latency, urgent',
    expectedPersona: 'sre-scalability-lead',
    icon: '⚡',
    context: {
      role: 'SRE Lead / Platform Engineer',
      urgencyLevel: 9,
      budgetConstraint: 'Growth-stage budget — can scale spend with revenue, focus on efficiency',
      riskTolerance: 'MEDIUM',
      timeConstraint: 'Urgent — viral growth spike happening NOW, need immediate scaling strategy',
      query:
        'Our AI-powered image generation app just went viral on social media. We need to handle 100,000 concurrent users with sub-100ms API latency for text inputs and <3s for image generation. Currently running on a single Cloud Run instance that is maxing out. What is the optimal auto-scaling, caching, and load balancing architecture to handle this traffic spike without degrading user experience?',
      additionalContext:
        'Current stack: Next.js frontend, Python FastAPI backend, Redis cache, PostgreSQL. GPU inference for image gen. Users in US, EU, and Asia. CDN already in place for static assets.',
    },
  },
] as const;
