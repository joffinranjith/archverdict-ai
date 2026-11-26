/**
 * @fileoverview Decision Engine — Stage 3 of the ArchVerdict AI reasoning pipeline.
 * Executes structured logical decision-making using either Gemini API or a
 * sophisticated deterministic domain-rule engine fallback.
 * @module lib/engine/decisionEngine
 */

import type {
  ContextProfile,
  ContextAnalysis,
  PersonaRoutingResult,
  DecisionOutput,
  ActionStep,
  TradeOff,
  FollowUpChip,
  EngineMode,
} from '@/types/assistant';
import { buildPrompt, buildUserMessage } from './promptBuilder';

/** Result from the decision engine including mode metadata */
export interface DecisionEngineResult {
  readonly decision: DecisionOutput;
  readonly engineMode: EngineMode;
  readonly durationMs: number;
}

/**
 * Attempts to generate a decision using the Gemini API.
 * Falls back to deterministic engine if API call fails.
 *
 * @param context - User's context profile
 * @param analysis - Context analysis from Stage 1
 * @param routing - Persona routing result from Stage 2
 * @returns Decision engine result with mode indicator
 */
export async function executeDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): Promise<DecisionEngineResult> {
  const startTime = Date.now();
  const apiKey = process.env['GEMINI_API_KEY'];

  if (apiKey && apiKey.trim().length > 0) {
    try {
      const decision = await executeGeminiDecision(context, analysis, routing, apiKey);
      return {
        decision,
        engineMode: 'gemini',
        durationMs: Date.now() - startTime,
      };
    } catch {
      // Fallback to deterministic on any Gemini failure
    }
  }

  const decision = executeDeterministicDecision(context, analysis, routing);
  return {
    decision,
    engineMode: 'deterministic',
    durationMs: Date.now() - startTime,
  };
}

/**
 * Executes decision generation using the Gemini 2.5 Flash API.
 */
async function executeGeminiDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult,
  apiKey: string
): Promise<DecisionOutput> {
  const { GoogleGenerativeAI } = await import('@google/generative-ai');
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.5-flash',
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 4096,
      responseMimeType: 'application/json',
    },
  });

  const systemPrompt = buildPrompt(routing.persona, analysis, context);
  const userMessage = buildUserMessage(context);

  const result = await model.generateContent({
    systemInstruction: systemPrompt,
    contents: [{ role: 'user', parts: [{ text: userMessage }] }],
  });

  const responseText = result.response.text();
  const parsed = JSON.parse(responseText) as Record<string, unknown>;

  return validateAndNormalizeDecision(parsed);
}

/**
 * Validates and normalizes a parsed decision response.
 */
function validateAndNormalizeDecision(raw: Record<string, unknown>): DecisionOutput {
  return {
    executiveSummary: String(raw['executiveSummary'] ?? 'No summary provided'),
    confidenceScore: normalizeConfidence(raw['confidenceScore']),
    recommendation: String(raw['recommendation'] ?? 'No recommendation provided'),
    reasoning: String(raw['reasoning'] ?? 'No reasoning provided'),
    actionPlan: normalizeActionPlan(raw['actionPlan']),
    tradeOffs: normalizeTradeOffs(raw['tradeOffs']),
    followUpChips: normalizeFollowUpChips(raw['followUpChips']),
    risks: normalizeStringArray(raw['risks']),
    techStack: normalizeStringArray(raw['techStack']),
  };
}

function normalizeConfidence(value: unknown): number {
  const num = Number(value);
  if (isNaN(num)) return 70;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeActionPlan(value: unknown): ActionStep[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 8).map((item: Record<string, unknown>, index: number) => ({
    priority: Number(item?.['priority'] ?? index + 1),
    title: String(item?.['title'] ?? `Action ${index + 1}`),
    description: String(item?.['description'] ?? ''),
    effort: String(item?.['effort'] ?? 'TBD'),
    category: validateCategory(item?.['category']),
  }));
}

function validateCategory(value: unknown): 'immediate' | 'short-term' | 'long-term' {
  if (value === 'immediate' || value === 'short-term' || value === 'long-term') return value;
  return 'short-term';
}

function normalizeTradeOffs(value: unknown): TradeOff[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 8).map((item: Record<string, unknown>) => ({
    dimension: String(item?.['dimension'] ?? 'Unknown'),
    score: Math.max(1, Math.min(10, Number(item?.['score'] ?? 5))),
    explanation: String(item?.['explanation'] ?? ''),
    impact: validateImpact(item?.['impact']),
  }));
}

function validateImpact(value: unknown): 'positive' | 'neutral' | 'negative' {
  if (value === 'positive' || value === 'neutral' || value === 'negative') return value;
  return 'neutral';
}

function normalizeFollowUpChips(value: unknown): FollowUpChip[] {
  if (!Array.isArray(value)) return [];
  return value.slice(0, 6).map((item: Record<string, unknown>) => ({
    label: String(item?.['label'] ?? 'Follow up'),
    query: String(item?.['query'] ?? ''),
  }));
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string').slice(0, 10);
}

/* ══════════════════════════════════════════════════════════════════════════
   DETERMINISTIC DECISION ENGINE (Fallback when no API key is available)
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * Executes a sophisticated deterministic decision based on domain rules,
 * weighted scoring, and conditional branching. This provides a fully
 * functional experience without any API key.
 */
function executeDeterministicDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): DecisionOutput {
  const personaId = routing.persona.id;

  switch (personaId) {
    case 'finops-cost-strategist':
      return buildFinOpsDecision(context, analysis, routing);
    case 'devsecops-compliance-auditor':
      return buildSecurityDecision(context, analysis, routing);
    case 'sre-scalability-lead':
      return buildSREDecision(context, analysis, routing);
    default:
      return buildArchitectDecision(context, analysis, routing);
  }
}

/**
 * Calculates a deterministic confidence score based on input quality.
 */
function calculateDeterministicConfidence(analysis: ContextAnalysis, routing: PersonaRoutingResult): number {
  let confidence = 60; // base confidence
  confidence += routing.routingConfidence * 20; // routing confidence bonus
  confidence -= analysis.missingConstraints.length * 3; // penalty for missing info
  if (analysis.complianceFrameworks.length > 0) confidence += 5;
  if (analysis.domainEntities.length >= 3) confidence += 5;
  if (analysis.domainEntities.length >= 5) confidence += 5;
  return Math.max(40, Math.min(95, Math.round(confidence)));
}

function buildArchitectDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): DecisionOutput {
  const confidence = calculateDeterministicConfidence(analysis, routing);
  const hasDb = analysis.domainEntities.some((e) => ['database', 'sql', 'nosql', 'postgres', 'mongodb', 'dynamodb'].includes(e));
  const hasMicroservices = analysis.domainEntities.includes('microservices');
  const hasServerless = analysis.domainEntities.includes('serverless') || analysis.domainEntities.includes('lambda');

  let archStyle = 'modular monolith';
  let primaryDb = 'PostgreSQL';
  if (hasMicroservices) archStyle = 'microservices';
  else if (hasServerless) archStyle = 'serverless event-driven';
  if (analysis.domainEntities.includes('nosql') || analysis.domainEntities.includes('mongodb')) primaryDb = 'MongoDB';
  if (analysis.domainEntities.includes('dynamodb')) primaryDb = 'DynamoDB';

  const techStack = buildTechStack(archStyle, primaryDb, analysis);

  return {
    executiveSummary: `Based on the analysis of your ${analysis.intent} requirements with ${analysis.riskLevel} risk tolerance and urgency level ${analysis.urgencyScore}/10, I recommend a ${archStyle} architecture. This approach balances ${context.timeConstraint.toLowerCase().includes('fast') ? 'rapid delivery' : 'technical rigor'} with scalability considerations for your use case.`,
    confidenceScore: confidence,
    recommendation: `Adopt a ${archStyle} architecture pattern using ${techStack.slice(0, 3).join(', ')}. ${hasMicroservices ? 'Start with 3-5 bounded contexts aligned to your core domain capabilities.' : 'Begin with a well-structured monolith that can be decomposed later as requirements solidify.'} Use ${primaryDb} as your primary data store${hasDb ? ' given your data model requirements' : ''}.`,
    reasoning: `The ${archStyle} pattern is recommended because: (1) Your urgency level of ${analysis.urgencyScore}/10 ${analysis.urgencyScore >= 7 ? 'favors faster initial delivery with a simpler topology' : 'allows time for more sophisticated design'}. (2) Risk level ${analysis.riskLevel} ${analysis.riskLevel === 'HIGH' ? 'demands proven, well-understood patterns' : 'permits pragmatic trade-offs'}. (3) Budget constraint "${context.budgetConstraint}" ${analysis.budgetTight ? 'strongly favors cost-efficient infrastructure' : 'provides room for managed services'}. ${analysis.complianceFrameworks.length > 0 ? `(4) Compliance requirements (${analysis.complianceFrameworks.join(', ')}) have been factored into the architecture guardrails.` : ''}`,
    actionPlan: buildArchitectActions(context, analysis, archStyle),
    tradeOffs: buildArchitectTradeOffs(archStyle, analysis),
    followUpChips: buildFollowUpChips(analysis, 'architect'),
    risks: buildRisks(analysis, 'architect'),
    techStack,
  };
}

function buildFinOpsDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): DecisionOutput {
  const confidence = calculateDeterministicConfidence(analysis, routing);

  const hasAws = analysis.domainEntities.some((e) => ['aws', 'lambda', 'ec2', 'ecs', 'fargate', 'dynamodb'].includes(e));
  const hasGcp = analysis.domainEntities.some((e) => ['gcp', 'cloud run', 'gke', 'firebase'].includes(e));
  const preferredCloud = hasAws ? 'AWS' : hasGcp ? 'GCP' : 'GCP (Cloud Run)';

  return {
    executiveSummary: `Given your budget constraint of "${context.budgetConstraint}" and ${analysis.urgencyScore >= 7 ? 'urgent' : 'measured'} timeline, I recommend a cost-optimized serverless-first architecture on ${preferredCloud}. This approach minimizes fixed infrastructure costs and leverages pay-per-use pricing to stay within your budget while maintaining production readiness.`,
    confidenceScore: confidence,
    recommendation: `Deploy a serverless-first architecture on ${preferredCloud}. Use managed services to eliminate operational overhead. ${analysis.budgetTight ? 'Start with free-tier eligible services and scale only when usage demands it.' : 'Leverage reserved capacity discounts for predictable workloads.'} Key cost levers: serverless compute (pay-per-invocation), managed database with auto-pause, CDN for static assets, and aggressive caching.`,
    reasoning: `Cost optimization analysis: (1) Budget "${context.budgetConstraint}" ${analysis.budgetTight ? 'is tight — every dollar must be justified' : 'provides moderate room for managed services'}. (2) Serverless eliminates idle-compute cost which typically represents 60-80% of cloud waste. (3) Managed databases with auto-pause reduce costs to near-zero during off-peak hours. (4) CDN and edge caching reduce origin server load by 70-90%. (5) The ${analysis.urgencyScore >= 7 ? 'urgent timeline favors managed services over self-hosted alternatives' : 'timeline allows for some cost-optimized self-hosting'}.`,
    actionPlan: [
      { priority: 1, title: 'Audit Current/Planned Resource Usage', description: 'Map all compute, storage, database, and network requirements to specific cloud services with their free-tier limits and pricing tiers.', effort: '2-4 hours', category: 'immediate' },
      { priority: 2, title: 'Implement Serverless Compute Layer', description: `Deploy on ${preferredCloud === 'AWS' ? 'AWS Lambda + API Gateway' : 'Cloud Run'} with auto-scaling from 0. Set memory/CPU to minimum viable for your workload.`, effort: '1-2 days', category: 'immediate' },
      { priority: 3, title: 'Configure Cost-Optimized Database', description: `Use ${preferredCloud === 'AWS' ? 'DynamoDB on-demand or Aurora Serverless v2' : 'Cloud SQL with auto-pause or Firestore'} to eliminate fixed database costs.`, effort: '4-8 hours', category: 'short-term' },
      { priority: 4, title: 'Set Up Cost Alerting & Budgets', description: `Configure ${preferredCloud === 'AWS' ? 'AWS Budgets' : 'GCP Budget Alerts'} with hard alerts at 50%, 80%, and 100% of your monthly cap. Enable anomaly detection.`, effort: '1-2 hours', category: 'immediate' },
      { priority: 5, title: 'Optimize Static Asset Delivery', description: 'Deploy static assets to a CDN (CloudFront/Cloud CDN) with aggressive cache-control headers. Use image optimization and lazy loading.', effort: '2-4 hours', category: 'short-term' },
      { priority: 6, title: 'Implement Application-Level Caching', description: 'Add in-memory caching (or Redis free tier) for frequent queries. Target 70%+ cache hit rate to reduce database costs.', effort: '4-8 hours', category: 'short-term' },
    ],
    tradeOffs: [
      { dimension: 'Cost Efficiency', score: 9, explanation: 'Serverless pay-per-use with auto-scale-to-zero minimizes waste', impact: 'positive' },
      { dimension: 'Cold Start Latency', score: 4, explanation: 'Serverless cold starts add 100-500ms to initial requests', impact: 'negative' },
      { dimension: 'Operational Simplicity', score: 8, explanation: 'Managed services reduce ops burden to near-zero', impact: 'positive' },
      { dimension: 'Vendor Lock-in', score: 4, explanation: 'Deep serverless integration increases switching costs', impact: 'negative' },
      { dimension: 'Scalability', score: 7, explanation: 'Auto-scales well but may need concurrency limit monitoring', impact: 'positive' },
    ],
    followUpChips: buildFollowUpChips(analysis, 'finops'),
    risks: [
      'Unexpected cost spikes from traffic surges without budget caps in place',
      'Serverless cold-start latency may impact user experience for infrequent endpoints',
      'Free-tier limits may be exceeded sooner than expected with real user traffic',
      'Vendor lock-in increases migration costs if cloud provider needs to change',
    ],
    techStack: [
      `${preferredCloud} (Primary Cloud)`,
      preferredCloud === 'AWS' ? 'AWS Lambda' : 'Google Cloud Run',
      preferredCloud === 'AWS' ? 'DynamoDB On-Demand' : 'Cloud Firestore / Cloud SQL',
      'Cloudflare CDN (Free Tier)',
      'GitHub Actions (CI/CD)',
      'Upstash Redis (Free Tier Caching)',
    ],
  };
}

function buildSecurityDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): DecisionOutput {
  const confidence = calculateDeterministicConfidence(analysis, routing);
  const frameworks = analysis.complianceFrameworks.length > 0
    ? analysis.complianceFrameworks
    : ['General Security Best Practices'];

  return {
    executiveSummary: `Your scenario involves ${analysis.riskLevel} risk with ${frameworks.join(', ')} compliance considerations. I recommend a defense-in-depth security architecture with zero-trust networking, encrypted data pipelines, and comprehensive audit logging. ${analysis.riskLevel === 'HIGH' ? 'Given the HIGH risk classification, security controls must be treated as non-negotiable prerequisites, not post-launch additions.' : 'Security controls should be integrated from the design phase.'}`,
    confidenceScore: confidence,
    recommendation: `Implement a zero-trust security architecture with: (1) mTLS for all service-to-service communication, (2) AES-256 encryption at rest and TLS 1.3 in transit, (3) RBAC with principle of least privilege, (4) centralized audit logging with tamper-proof storage, (5) automated vulnerability scanning in CI/CD pipeline. ${analysis.complianceFrameworks.includes('PCI-DSS') ? 'PCI-DSS requires network segmentation, tokenization of card data, and quarterly ASV scans.' : ''} ${analysis.complianceFrameworks.includes('HIPAA') ? 'HIPAA requires BAAs with all data processors, PHI access logging, and breach notification procedures.' : ''}`,
    reasoning: `Security architecture decision based on: (1) Risk level ${analysis.riskLevel} requires ${analysis.riskLevel === 'HIGH' ? 'maximum' : 'standard'} security controls. (2) Compliance frameworks ${frameworks.join(', ')} mandate specific technical and administrative safeguards. (3) Data classification analysis indicates ${analysis.complianceFrameworks.length > 0 ? 'regulated data handling requirements' : 'standard data protection needs'}. (4) The attack surface of your planned architecture requires layered defenses against OWASP Top 10 and cloud-specific threats.`,
    actionPlan: [
      { priority: 1, title: 'Threat Modeling & Data Classification', description: 'Conduct a STRIDE threat model. Classify all data assets (public, internal, confidential, restricted). Map data flows and trust boundaries.', effort: '1-2 days', category: 'immediate' },
      { priority: 2, title: 'Identity & Access Management Setup', description: 'Implement RBAC with principle of least privilege. Configure MFA for all administrative access. Set up service accounts with scoped permissions.', effort: '1-2 days', category: 'immediate' },
      { priority: 3, title: 'Encryption Implementation', description: 'Enable AES-256 encryption at rest for all data stores. Configure TLS 1.3 for all in-transit communication. Implement key rotation with managed KMS.', effort: '4-8 hours', category: 'immediate' },
      { priority: 4, title: 'Network Security & Segmentation', description: 'Configure VPC with private subnets. Implement WAF rules for OWASP Top 10. Set up network policies for zero-trust service mesh.', effort: '1-2 days', category: 'short-term' },
      { priority: 5, title: 'Audit Logging & Monitoring', description: 'Deploy centralized logging (ELK/Cloud Logging). Configure SIEM alerts for suspicious patterns. Implement tamper-proof audit trails for compliance.', effort: '1-2 days', category: 'short-term' },
      { priority: 6, title: 'CI/CD Security Pipeline', description: 'Add SAST/DAST scanning to pipeline. Implement container image scanning. Configure dependency vulnerability checks (Snyk/Dependabot).', effort: '4-8 hours', category: 'short-term' },
    ],
    tradeOffs: [
      { dimension: 'Security Posture', score: 9, explanation: 'Defense-in-depth with zero-trust provides strong protection', impact: 'positive' },
      { dimension: 'Development Velocity', score: 4, explanation: 'Security reviews and compliance checks add overhead to dev cycles', impact: 'negative' },
      { dimension: 'Operational Cost', score: 4, explanation: 'Security tooling, logging, and monitoring add infrastructure cost', impact: 'negative' },
      { dimension: 'Compliance Readiness', score: 8, explanation: `Architecture is designed for ${frameworks.join(', ')} audit readiness`, impact: 'positive' },
      { dimension: 'User Experience', score: 6, explanation: 'MFA and security controls may add friction but protect users', impact: 'neutral' },
    ],
    followUpChips: buildFollowUpChips(analysis, 'security'),
    risks: [
      'Insufficient key rotation may lead to compromised encryption over time',
      'Overly permissive IAM policies can negate zero-trust architecture',
      'Missing audit log coverage creates blind spots for incident response',
      `${analysis.complianceFrameworks.length > 0 ? `Non-compliance with ${frameworks.join('/')} can result in significant fines and legal liability` : 'Without a formal compliance program, regulatory gaps may emerge'}`,
    ],
    techStack: [
      'HashiCorp Vault (Secrets Management)',
      'Open Policy Agent (Authorization)',
      'Istio / Linkerd (Service Mesh + mTLS)',
      'Cloud KMS (Key Management)',
      'OWASP ZAP / Snyk (Security Scanning)',
      'ELK Stack / Cloud Logging (Audit)',
    ],
  };
}

function buildSREDecision(
  context: ContextProfile,
  analysis: ContextAnalysis,
  routing: PersonaRoutingResult
): DecisionOutput {
  const confidence = calculateDeterministicConfidence(analysis, routing);
  const hasLatency = analysis.techKeywords.includes('latency');
  const hasConcurrent = analysis.techKeywords.includes('concurrent');

  return {
    executiveSummary: `Your scenario demands high scalability (urgency ${analysis.urgencyScore}/10) with ${hasLatency ? 'strict latency requirements' : 'standard performance targets'}${hasConcurrent ? ' under high concurrency' : ''}. I recommend a horizontally-scalable, multi-layer caching architecture with auto-scaling, geographic distribution, and circuit-breaker patterns to handle traffic spikes gracefully while maintaining SLA targets.`,
    confidenceScore: confidence,
    recommendation: `Deploy a horizontally-scalable architecture with: (1) Auto-scaling compute (Kubernetes HPA or serverless) with pre-warming for predictable spikes, (2) Multi-layer caching (CDN edge → Redis → application), (3) Async processing for non-critical paths via message queues, (4) Circuit breakers and bulkheads to prevent cascade failures, (5) Geographic load balancing with health-check failover. Target SLOs: ${hasLatency ? 'p99 < 100ms' : 'p99 < 500ms'} latency, 99.9%+ availability.`,
    reasoning: `Scalability analysis: (1) Urgency score ${analysis.urgencyScore}/10 indicates ${analysis.urgencyScore >= 8 ? 'critical need for immediate scalability measures' : 'standard scaling requirements'}. (2) ${hasConcurrent ? 'High concurrency requirements demand stateless compute and connection pooling' : 'Standard concurrency is manageable with proper auto-scaling'}. (3) ${hasLatency ? 'Strict latency targets require edge caching, read replicas, and query optimization' : 'Standard latency targets are achievable with basic caching'}. (4) Traffic spike resilience requires pre-provisioned capacity buffers and graceful degradation strategies.`,
    actionPlan: [
      { priority: 1, title: 'Define SLOs/SLIs and Error Budgets', description: 'Establish measurable SLOs (latency p50/p95/p99, availability, throughput). Set error budgets that balance reliability with feature velocity.', effort: '2-4 hours', category: 'immediate' },
      { priority: 2, title: 'Implement Auto-Scaling Infrastructure', description: 'Configure HPA/VPA for Kubernetes or concurrency-based scaling for serverless. Set scaling policies with appropriate cool-down periods and pre-warming.', effort: '1-2 days', category: 'immediate' },
      { priority: 3, title: 'Deploy Multi-Layer Caching', description: 'Set up CDN edge caching for static/semi-static content. Deploy Redis cluster for application-level caching. Implement cache invalidation strategies.', effort: '1-2 days', category: 'immediate' },
      { priority: 4, title: 'Circuit Breaker & Resilience Patterns', description: 'Implement circuit breakers on all external service calls. Add bulkhead isolation for critical paths. Configure retry policies with exponential backoff.', effort: '4-8 hours', category: 'short-term' },
      { priority: 5, title: 'Observability Stack Deployment', description: 'Deploy metrics (Prometheus/Datadog), distributed tracing (Jaeger/Cloud Trace), and structured logging. Create SLO-based alerting dashboards.', effort: '1-2 days', category: 'short-term' },
      { priority: 6, title: 'Load Testing & Chaos Engineering', description: 'Run load tests at 2x expected peak traffic. Implement chaos experiments (pod failures, network partitions). Validate graceful degradation.', effort: '1-2 days', category: 'long-term' },
    ],
    tradeOffs: [
      { dimension: 'Availability', score: 9, explanation: 'Multi-region with auto-failover targets 99.99% uptime', impact: 'positive' },
      { dimension: 'Latency (p99)', score: 8, explanation: 'Edge caching and read replicas reduce p99 latency significantly', impact: 'positive' },
      { dimension: 'Infrastructure Cost', score: 4, explanation: 'High-availability multi-region setup increases base costs', impact: 'negative' },
      { dimension: 'Operational Complexity', score: 3, explanation: 'Distributed systems require significant operational expertise', impact: 'negative' },
      { dimension: 'Data Consistency', score: 5, explanation: 'Multi-region replication introduces eventual consistency trade-offs', impact: 'neutral' },
    ],
    followUpChips: buildFollowUpChips(analysis, 'sre'),
    risks: [
      'Auto-scaling may not react fast enough to sudden traffic spikes (consider pre-warming)',
      'Cache invalidation bugs can serve stale data to users',
      'Distributed system complexity increases mean-time-to-recovery for novel failure modes',
      'Cost of multi-region HA infrastructure may exceed budget without careful right-sizing',
      'Observability data volume can become a significant cost driver at scale',
    ],
    techStack: [
      'Kubernetes (GKE/EKS) with HPA',
      'Redis Cluster (Caching Layer)',
      'Cloud CDN / CloudFront (Edge)',
      'Kafka / Cloud Pub/Sub (Async)',
      'Prometheus + Grafana (Monitoring)',
      'Istio (Service Mesh + Load Balancing)',
    ],
  };
}

function buildTechStack(archStyle: string, primaryDb: string, analysis: ContextAnalysis): string[] {
  const stack: string[] = [];

  if (archStyle === 'microservices') {
    stack.push('Kubernetes (Container Orchestration)', 'gRPC / REST (Service Communication)');
  } else if (archStyle === 'serverless event-driven') {
    stack.push('Cloud Run / Lambda (Serverless Compute)', 'EventBridge / Pub/Sub (Event Bus)');
  } else {
    stack.push('Docker + Cloud Run (Container Deployment)', 'Next.js / Express (Application Framework)');
  }

  stack.push(`${primaryDb} (Primary Database)`);

  if (analysis.domainEntities.includes('redis')) stack.push('Redis (Caching & Sessions)');
  else stack.push('Redis / Memcached (Caching Layer)');

  if (analysis.domainEntities.includes('kafka')) stack.push('Apache Kafka (Event Streaming)');
  if (analysis.domainEntities.includes('graphql')) stack.push('Apollo GraphQL (API Layer)');

  stack.push('Terraform / Pulumi (Infrastructure as Code)');
  stack.push('GitHub Actions (CI/CD Pipeline)');

  return stack.slice(0, 7);
}

function buildArchitectActions(context: ContextProfile, analysis: ContextAnalysis, archStyle: string): ActionStep[] {
  return [
    { priority: 1, title: 'Architecture Decision Record (ADR)', description: `Document the decision to use ${archStyle} pattern with rationale, constraints, and trade-offs. Get stakeholder alignment.`, effort: '2-4 hours', category: 'immediate' },
    { priority: 2, title: 'Domain Model & Service Boundaries', description: 'Define core domain entities, bounded contexts, and service interfaces. Create C4 model diagrams for system/container/component levels.', effort: '1-2 days', category: 'immediate' },
    { priority: 3, title: 'Infrastructure Foundation', description: `Set up IaC (Terraform) for ${analysis.domainEntities.includes('aws') ? 'AWS' : 'GCP'} infrastructure. Configure networking, compute, and database resources.`, effort: '1-2 days', category: 'short-term' },
    { priority: 4, title: 'API Design & Contracts', description: 'Design RESTful/gRPC API contracts with OpenAPI specifications. Define versioning strategy and backward compatibility rules.', effort: '4-8 hours', category: 'short-term' },
    { priority: 5, title: 'CI/CD Pipeline Setup', description: 'Configure automated build, test, security scan, and deployment pipeline. Include staging environment with smoke tests.', effort: '4-8 hours', category: 'short-term' },
    { priority: 6, title: 'Observability & Monitoring', description: 'Deploy logging, metrics, and tracing stack. Create dashboards for key SLIs and set up alerting for SLO breaches.', effort: '1 day', category: 'long-term' },
  ];
}

function buildArchitectTradeOffs(archStyle: string, analysis: ContextAnalysis): TradeOff[] {
  return [
    { dimension: 'Architectural Flexibility', score: archStyle === 'microservices' ? 9 : 7, explanation: `${archStyle} provides ${archStyle === 'microservices' ? 'maximum' : 'good'} flexibility for independent evolution`, impact: 'positive' },
    { dimension: 'Initial Complexity', score: archStyle === 'microservices' ? 3 : 7, explanation: `${archStyle} has ${archStyle === 'microservices' ? 'high' : 'manageable'} initial setup complexity`, impact: archStyle === 'microservices' ? 'negative' : 'positive' },
    { dimension: 'Scalability', score: archStyle === 'serverless event-driven' ? 9 : 7, explanation: `${archStyle} ${archStyle === 'serverless event-driven' ? 'auto-scales seamlessly' : 'scales with proper configuration'}`, impact: 'positive' },
    { dimension: 'Team Productivity', score: archStyle === 'modular monolith' ? 8 : 5, explanation: `${archStyle} ${archStyle === 'modular monolith' ? 'minimizes cross-team coordination' : 'requires mature DevOps practices'}`, impact: archStyle === 'modular monolith' ? 'positive' : 'neutral' },
    { dimension: 'Operational Cost', score: analysis.budgetTight ? 5 : 7, explanation: `${analysis.budgetTight ? 'Budget constraints limit infrastructure options' : 'Adequate budget for managed services'}`, impact: analysis.budgetTight ? 'neutral' : 'positive' },
  ];
}

function buildFollowUpChips(analysis: ContextAnalysis, persona: string): FollowUpChip[] {
  const chips: FollowUpChip[] = [];

  if (persona === 'architect') {
    chips.push(
      { label: '📊 Compare monolith vs microservices', query: 'Compare monolith vs microservices architecture for my use case with detailed trade-offs' },
      { label: '🔄 Database selection deep-dive', query: 'Help me choose between SQL and NoSQL databases for this architecture' },
      { label: '☁️ Multi-cloud strategy', query: 'Should I adopt a multi-cloud strategy or single vendor?' },
    );
  } else if (persona === 'finops') {
    chips.push(
      { label: '💵 Cost breakdown estimate', query: 'Provide a monthly cost breakdown estimate for this architecture' },
      { label: '📉 Reduce costs further', query: 'What additional cost optimization strategies can I apply?' },
      { label: '🆓 Free tier maximization', query: 'How can I maximize free-tier services for my MVP?' },
    );
  } else if (persona === 'security') {
    chips.push(
      { label: '🔐 Encryption strategy', query: 'Detail the encryption strategy for data at rest and in transit' },
      { label: '📋 Compliance checklist', query: `Generate a compliance checklist for ${analysis.complianceFrameworks.join(', ') || 'my security requirements'}` },
      { label: '🚨 Incident response plan', query: 'Help me design an incident response and breach notification plan' },
    );
  } else {
    chips.push(
      { label: '📈 Load testing plan', query: 'Design a comprehensive load testing strategy for my expected traffic' },
      { label: '🔄 Auto-scaling configuration', query: 'What auto-scaling policies and thresholds should I configure?' },
      { label: '📊 SLO/SLI definitions', query: 'Help me define specific SLOs and SLIs for my service' },
    );
  }

  if (analysis.missingConstraints.length > 0) {
    chips.push({
      label: '❓ Refine with more context',
      query: `I can provide more details about: ${analysis.missingConstraints.slice(0, 2).join(', ')}`,
    });
  }

  return chips.slice(0, 4);
}

function buildRisks(analysis: ContextAnalysis, _persona: string): string[] {
  const risks: string[] = [];

  if (analysis.urgencyScore >= 8) {
    risks.push('High urgency may lead to shortcuts that create technical debt');
  }
  if (analysis.budgetTight) {
    risks.push('Tight budget constraints may limit scalability options and require trade-offs');
  }
  if (analysis.missingConstraints.length >= 3) {
    risks.push(`${analysis.missingConstraints.length} missing constraints reduce decision confidence — consider providing more context`);
  }
  if (analysis.riskLevel === 'HIGH') {
    risks.push('High-risk environment requires rigorous testing and security controls before production');
  }

  risks.push('Architecture decisions made early are costly to reverse — validate assumptions with prototypes');

  return risks.slice(0, 5);
}
