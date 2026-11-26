/**
 * @fileoverview Context Analyzer — Stage 1 of the ArchVerdict AI reasoning pipeline.
 * Extracts intent, domain entities, urgency score, risk level, and missing constraints
 * from the user's input and context profile.
 * @module lib/engine/contextAnalyzer
 */

import type { ContextProfile, ContextAnalysis, RiskLevel } from '@/types/assistant';
import { ENGINE_THRESHOLDS } from '@/lib/constants';

/** Keywords that indicate compliance-related requirements */
const COMPLIANCE_KEYWORDS: Record<string, string> = {
  pci: 'PCI-DSS',
  'pci-dss': 'PCI-DSS',
  'pci dss': 'PCI-DSS',
  hipaa: 'HIPAA',
  'phi': 'HIPAA',
  gdpr: 'GDPR',
  soc2: 'SOC 2',
  'soc 2': 'SOC 2',
  'iso 27001': 'ISO 27001',
  iso27001: 'ISO 27001',
  fedramp: 'FedRAMP',
  'fed ramp': 'FedRAMP',
  ferpa: 'FERPA',
  ccpa: 'CCPA',
  pii: 'PII Protection',
};

/** Keywords indicating budget sensitivity */
const BUDGET_TIGHT_SIGNALS = [
  'cheap', 'tight budget', 'low budget', 'limited budget', 'small budget',
  'affordable', 'frugal', 'free tier', 'minimal spend', 'low cost',
  'save money', 'economical', '$100', '$50', 'bootstrap', 'mvp',
  'shoestring', 'cap',
];

/** Technology and architecture domain keywords */
const TECH_KEYWORDS = [
  'kubernetes', 'k8s', 'docker', 'serverless', 'lambda', 'microservices',
  'monolith', 'api', 'rest', 'graphql', 'grpc', 'database', 'sql', 'nosql',
  'redis', 'kafka', 'rabbitmq', 'cdn', 'load balancer', 'auto-scaling',
  'ci/cd', 'terraform', 'cloud run', 'ecs', 'fargate', 'ec2', 'gke', 'eks',
  'azure', 'aws', 'gcp', 'firebase', 'supabase', 'vercel', 'netlify',
  'postgres', 'mongodb', 'dynamodb', 'saas', 'paas', 'iaas', 'mesh',
  'sla', 'uptime', 'latency', 'throughput', 'concurrent', 'availability',
  'payment', 'fintech', 'e-commerce', 'authentication', 'oauth', 'jwt',
];

/** Intent classification keywords */
const INTENT_PATTERNS: Record<string, readonly string[]> = {
  'system-design': ['design', 'architect', 'build', 'create', 'structure', 'blueprint'],
  'stack-selection': ['stack', 'choose', 'select', 'pick', 'technology', 'framework', 'language'],
  'cost-optimization': ['cost', 'budget', 'optimize', 'save', 'reduce', 'pricing', 'cheap', 'affordable'],
  'scaling-strategy': ['scale', 'traffic', 'concurrent', 'load', 'spike', 'throughput', 'performance'],
  'security-compliance': ['security', 'compliance', 'audit', 'pci', 'hipaa', 'gdpr', 'encrypt', 'vulnerability'],
  'migration': ['migrate', 'migration', 'move', 'transition', 'upgrade', 'modernize', 'refactor'],
  'reliability': ['uptime', 'sla', 'reliability', 'resilience', 'failover', 'disaster recovery', 'ha'],
  'devops': ['ci/cd', 'deploy', 'pipeline', 'automation', 'monitoring', 'observability', 'devops'],
};

/** Essential constraints to check for completeness */
const ESSENTIAL_CONSTRAINTS = [
  { key: 'team-size', signals: ['team', 'developer', 'engineer'], label: 'Team size and composition' },
  { key: 'timeline', signals: ['deadline', 'timeline', 'launch', 'ship'], label: 'Project timeline / deadline' },
  { key: 'users', signals: ['users', 'customers', 'traffic', 'concurrent'], label: 'Expected user count / traffic volume' },
  { key: 'region', signals: ['region', 'geo', 'global', 'multi-region', 'latency'], label: 'Geographic deployment requirements' },
  { key: 'existing-stack', signals: ['current', 'existing', 'legacy', 'migrate'], label: 'Existing technology stack / infrastructure' },
  { key: 'data-sensitivity', signals: ['pii', 'sensitive', 'encrypt', 'personal', 'health'], label: 'Data sensitivity classification' },
];

/**
 * Normalizes text to lowercase for consistent matching.
 * @param text - Input text to normalize
 * @returns Lowercase trimmed text
 */
function normalize(text: string): string {
  return text.toLowerCase().trim();
}

/**
 * Counts occurrences of signal words in the given text.
 * @param text - Normalized text to search
 * @param signals - Array of signal words to look for
 * @returns Number of matching signals found
 */
function countSignals(text: string, signals: readonly string[]): number {
  return signals.reduce((count, signal) => count + (text.includes(signal) ? 1 : 0), 0);
}

/**
 * Detects the primary intent from the user's query and context.
 * @param text - Combined normalized text from all inputs
 * @returns The classified intent string
 */
export function detectIntent(text: string): string {
  const normalized = normalize(text);
  let bestIntent = 'system-design';
  let bestScore = 0;

  for (const [intent, keywords] of Object.entries(INTENT_PATTERNS)) {
    const score = countSignals(normalized, keywords);
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  return bestIntent;
}

/**
 * Extracts domain entities (technology terms, services, patterns) from text.
 * @param text - Input text to analyze
 * @returns Array of unique domain entities found
 */
export function extractDomainEntities(text: string): string[] {
  const normalized = normalize(text);
  const entities: string[] = [];

  for (const keyword of TECH_KEYWORDS) {
    if (normalized.includes(keyword)) {
      entities.push(keyword);
    }
  }

  return Array.from(new Set(entities));
}

/**
 * Calculates urgency score based on context profile and query signals.
 * @param context - User's context profile
 * @returns Urgency score from 1-10
 */
export function calculateUrgencyScore(context: ContextProfile): number {
  let score = context.urgencyLevel;
  const text = normalize(`${context.query} ${context.timeConstraint} ${context.additionalContext ?? ''}`);

  // Urgency amplifiers
  if (text.includes('urgent') || text.includes('asap') || text.includes('immediately')) {
    score = Math.min(ENGINE_THRESHOLDS.URGENCY_MAX, score + 2);
  }
  if (text.includes('spike') || text.includes('outage') || text.includes('down')) {
    score = Math.min(ENGINE_THRESHOLDS.URGENCY_MAX, score + 2);
  }
  if (text.includes('deadline') || text.includes('launch')) {
    score = Math.min(ENGINE_THRESHOLDS.URGENCY_MAX, score + 1);
  }

  // Urgency dampeners
  if (text.includes('no rush') || text.includes('eventually') || text.includes('long-term')) {
    score = Math.max(ENGINE_THRESHOLDS.URGENCY_MIN, score - 1);
  }

  return Math.max(
    ENGINE_THRESHOLDS.URGENCY_MIN,
    Math.min(ENGINE_THRESHOLDS.URGENCY_MAX, score)
  );
}

/**
 * Classifies the risk level based on context signals and explicit settings.
 * @param context - User's context profile
 * @returns Classified risk level
 */
export function classifyRiskLevel(context: ContextProfile): RiskLevel {
  const text = normalize(
    `${context.query} ${context.budgetConstraint} ${context.additionalContext ?? ''} ${context.role}`
  );

  // Check for high-risk signals
  const highRiskSignals = ['pci', 'hipaa', 'payment', 'fintech', 'health data', 'pii', 'regulated', 'compliance', 'audit'];
  if (context.riskTolerance === 'HIGH' || countSignals(text, highRiskSignals) >= 2) {
    return 'HIGH';
  }

  // Check for medium-risk signals
  const mediumRiskSignals = ['enterprise', 'production', 'customer data', 'authentication', 'gdpr', 'soc2'];
  if (context.riskTolerance === 'MEDIUM' || countSignals(text, mediumRiskSignals) >= 1) {
    return 'MEDIUM';
  }

  return context.riskTolerance;
}

/**
 * Detects compliance frameworks mentioned or implied in the context.
 * @param text - Combined text from all inputs
 * @returns Array of compliance framework names
 */
export function detectComplianceFrameworks(text: string): string[] {
  const normalized = normalize(text);
  const frameworks: string[] = [];

  for (const [keyword, framework] of Object.entries(COMPLIANCE_KEYWORDS)) {
    if (normalized.includes(keyword)) {
      frameworks.push(framework);
    }
  }

  return Array.from(new Set(frameworks));
}

/**
 * Identifies missing constraints that would improve the decision quality.
 * @param context - User's context profile
 * @returns Array of missing constraint descriptions
 */
export function detectMissingConstraints(context: ContextProfile): string[] {
  const allText = normalize(
    `${context.query} ${context.role} ${context.budgetConstraint} ${context.timeConstraint} ${context.additionalContext ?? ''}`
  );

  const missing: string[] = [];

  for (const constraint of ESSENTIAL_CONSTRAINTS) {
    const hasSignal = constraint.signals.some((signal) => allText.includes(signal));
    if (!hasSignal) {
      missing.push(constraint.label);
    }
  }

  return missing;
}

/**
 * Determines if the budget is classified as tight/constrained.
 * @param context - User's context profile
 * @returns True if the budget appears tight
 */
export function isBudgetTight(context: ContextProfile): boolean {
  const text = normalize(`${context.budgetConstraint} ${context.query} ${context.additionalContext ?? ''}`);
  return countSignals(text, BUDGET_TIGHT_SIGNALS) >= 1;
}

/**
 * Performs complete context analysis on a user's input.
 * This is Stage 1 of the ArchVerdict reasoning pipeline.
 *
 * @param context - User's context profile containing role, urgency, constraints, and query
 * @returns Complete context analysis including intent, entities, risk, and gaps
 *
 * @example
 * ```ts
 * const analysis = analyzeContext({
 *   role: 'CTO',
 *   urgencyLevel: 8,
 *   budgetConstraint: '$100/mo cap',
 *   riskTolerance: 'LOW',
 *   timeConstraint: 'Launch in 2 weeks',
 *   query: 'Design a SaaS MVP with user auth'
 * });
 * ```
 */
export function analyzeContext(context: ContextProfile): ContextAnalysis {
  const combinedText = `${context.query} ${context.role} ${context.budgetConstraint} ${context.timeConstraint} ${context.additionalContext ?? ''}`;

  return {
    intent: detectIntent(combinedText),
    domainEntities: extractDomainEntities(combinedText),
    urgencyScore: calculateUrgencyScore(context),
    riskLevel: classifyRiskLevel(context),
    missingConstraints: detectMissingConstraints(context),
    complianceFrameworks: detectComplianceFrameworks(combinedText),
    budgetTight: isBudgetTight(context),
    techKeywords: extractDomainEntities(combinedText),
  };
}
