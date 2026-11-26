/**
 * @fileoverview Core TypeScript interfaces and types for ArchVerdict AI.
 * Defines the complete type system for the multi-stage architecture decision engine.
 * @module types/assistant
 */

/* ─────────────────────────── Enums & Literals ─────────────────────────── */

/** Risk level classification for architecture decisions */
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

/** Reasoning strategy applied by the selected persona */
export type ReasoningStrategy = 'analytical' | 'tactical' | 'diagnostic' | 'creative-synthesis';

/** Available domain advisor personas */
export type PersonaId =
  | 'principal-solutions-architect'
  | 'finops-cost-strategist'
  | 'devsecops-compliance-auditor'
  | 'sre-scalability-lead';

/** Cache result status */
export type CacheStatus = 'HIT' | 'MISS';

/** Engine mode (AI or deterministic fallback) */
export type EngineMode = 'gemini' | 'deterministic';

/* ─────────────────────────── Context Profile ─────────────────────────── */

/** User-provided context for an architecture decision request */
export interface ContextProfile {
  /** User's role or persona description */
  readonly role: string;
  /** Experience or urgency level (1-10 scale) */
  readonly urgencyLevel: number;
  /** Budget constraint description (e.g., "$100/mo", "enterprise budget") */
  readonly budgetConstraint: string;
  /** Risk tolerance setting */
  readonly riskTolerance: RiskLevel;
  /** Time constraint description */
  readonly timeConstraint: string;
  /** Primary goal or query from the user */
  readonly query: string;
  /** Optional additional context or constraints */
  readonly additionalContext?: string;
}

/* ─────────────────────────── Context Analysis ─────────────────────────── */

/** Result of the context analysis stage */
export interface ContextAnalysis {
  /** Detected primary intent of the query */
  readonly intent: string;
  /** Extracted domain-specific entities */
  readonly domainEntities: readonly string[];
  /** Computed urgency score (1-10) */
  readonly urgencyScore: number;
  /** Classified risk level */
  readonly riskLevel: RiskLevel;
  /** List of constraints that were not provided but would improve the decision */
  readonly missingConstraints: readonly string[];
  /** Detected compliance frameworks (PCI, HIPAA, SOC2, etc.) */
  readonly complianceFrameworks: readonly string[];
  /** Whether budget is classified as tight */
  readonly budgetTight: boolean;
  /** Detected technical domain keywords */
  readonly techKeywords: readonly string[];
}

/* ─────────────────────────── Persona Routing ─────────────────────────── */

/** Persona metadata and configuration */
export interface PersonaConfig {
  /** Unique persona identifier */
  readonly id: PersonaId;
  /** Display name */
  readonly name: string;
  /** Short description of persona's expertise */
  readonly description: string;
  /** Emoji icon for the persona */
  readonly icon: string;
  /** Assigned reasoning strategy */
  readonly strategy: ReasoningStrategy;
  /** Domain guardrails and focus areas */
  readonly guardrails: readonly string[];
  /** Primary evaluation criteria for this persona */
  readonly evaluationCriteria: readonly string[];
}

/** Result of persona routing decision */
export interface PersonaRoutingResult {
  /** Selected persona configuration */
  readonly persona: PersonaConfig;
  /** Reasoning behind persona selection */
  readonly routingReason: string;
  /** Confidence in the routing decision (0-1) */
  readonly routingConfidence: number;
  /** Alternative personas considered */
  readonly alternatives: readonly PersonaId[];
}

/* ─────────────────────────── Decision Output ─────────────────────────── */

/** A single trade-off evaluation item */
export interface TradeOff {
  /** Dimension being evaluated (e.g., "Cost", "Performance") */
  readonly dimension: string;
  /** Score on this dimension (1-10) */
  readonly score: number;
  /** Explanation of the trade-off */
  readonly explanation: string;
  /** Impact level */
  readonly impact: 'positive' | 'neutral' | 'negative';
}

/** A prioritized action step */
export interface ActionStep {
  /** Step priority (1 = highest) */
  readonly priority: number;
  /** Action title */
  readonly title: string;
  /** Detailed action description */
  readonly description: string;
  /** Estimated effort (e.g., "2 hours", "1 sprint") */
  readonly effort: string;
  /** Category of the action */
  readonly category: 'immediate' | 'short-term' | 'long-term';
}

/** Follow-up clarifying question chip */
export interface FollowUpChip {
  /** Display label for the chip */
  readonly label: string;
  /** Query to submit when chip is clicked */
  readonly query: string;
}

/** Complete structured decision output */
export interface DecisionOutput {
  /** Executive summary recommendation */
  readonly executiveSummary: string;
  /** Overall confidence score (0-100) */
  readonly confidenceScore: number;
  /** Recommended architecture or approach */
  readonly recommendation: string;
  /** Detailed reasoning */
  readonly reasoning: string;
  /** Prioritized action plan */
  readonly actionPlan: readonly ActionStep[];
  /** Trade-off analysis matrix */
  readonly tradeOffs: readonly TradeOff[];
  /** Suggested follow-up questions */
  readonly followUpChips: readonly FollowUpChip[];
  /** Key risks identified */
  readonly risks: readonly string[];
  /** Technology stack recommendations */
  readonly techStack: readonly string[];
}

/* ─────────────────────────── API Request/Response ─────────────────────── */

/** API request payload */
export interface AssistantRequest {
  /** User's context profile */
  readonly context: ContextProfile;
}

/** Full API response including pipeline metadata */
export interface AssistantResponse {
  /** Unique request identifier */
  readonly requestId: string;
  /** Whether the response was served from cache */
  readonly cached: boolean;
  /** Engine mode used for this response */
  readonly engineMode: EngineMode;
  /** Context analysis result (stage 1) */
  readonly contextAnalysis: ContextAnalysis;
  /** Persona routing result (stage 2) */
  readonly personaRouting: PersonaRoutingResult;
  /** Decision output (stage 3) */
  readonly decision: DecisionOutput;
  /** Pipeline execution metadata */
  readonly metadata: PipelineMetadata;
}

/** Execution metadata for observability */
export interface PipelineMetadata {
  /** Total pipeline execution time in ms */
  readonly totalTimeMs: number;
  /** Timestamp of the response */
  readonly timestamp: string;
  /** Engine mode used */
  readonly engineMode: EngineMode;
  /** Stage-level timing breakdown */
  readonly stages: readonly StageMetric[];
}

/** Individual stage timing metric */
export interface StageMetric {
  /** Stage name */
  readonly name: string;
  /** Duration in ms */
  readonly durationMs: number;
}

/* ─────────────────────────── Session & History ─────────────────────────── */

/** A stored session entry */
export interface SessionEntry {
  /** Unique session ID */
  readonly id: string;
  /** Timestamp */
  readonly timestamp: string;
  /** Original query */
  readonly query: string;
  /** Persona used */
  readonly personaId: PersonaId;
  /** Confidence score */
  readonly confidenceScore: number;
  /** Full response data */
  readonly response: AssistantResponse;
}

/* ─────────────────────────── Health Check ─────────────────────────── */

/** Health endpoint response */
export interface HealthResponse {
  /** Service status */
  readonly status: 'healthy' | 'degraded';
  /** Uptime in seconds */
  readonly uptimeSeconds: number;
  /** Current engine mode */
  readonly engineMode: EngineMode;
  /** Cache statistics */
  readonly cache: CacheStats;
  /** Timestamp */
  readonly timestamp: string;
}

/** Cache statistics */
export interface CacheStats {
  /** Number of cached entries */
  readonly size: number;
  /** Maximum cache capacity */
  readonly maxSize: number;
  /** Cache hit count */
  readonly hits: number;
  /** Cache miss count */
  readonly misses: number;
  /** Hit rate (0-1) */
  readonly hitRate: number;
}

/* ─────────────────────────── Preset Scenarios ─────────────────────────── */

/** A preset quick-test scenario */
export interface PresetScenario {
  /** Scenario ID */
  readonly id: string;
  /** Display title */
  readonly title: string;
  /** Short description */
  readonly description: string;
  /** Expected persona to route to */
  readonly expectedPersona: PersonaId;
  /** Pre-filled context profile */
  readonly context: ContextProfile;
  /** Emoji icon */
  readonly icon: string;
}

/* ─────────────────────────── Error Types ─────────────────────────── */

/** Structured API error response */
export interface ApiError {
  /** Error code */
  readonly code: string;
  /** Human-readable error message */
  readonly message: string;
  /** Request ID for correlation */
  readonly requestId: string;
}
