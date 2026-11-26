# ArchVerdict AI — Cloud & Software Architecture Decision Co-Pilot

> **PromptWars – AI Prompt Challenge** (PromptWars x Echo Engineer's AI VIBEATHON 2026)

- **Live Demo**: [https://archverdict-ai.netlify.app/](https://archverdict-ai.netlify.app/)
- **Public Repository**: [https://github.com/joffinranjith/archverdict-ai](https://github.com/joffinranjith/archverdict-ai)

ArchVerdict AI is a production-grade, multi-stage, context-aware AI assistant and logical decision engine for **Cloud & Software Architecture**. It dynamically analyzes multi-dimensional constraints, routes queries to the optimal specialized advisor persona, and returns structured, auditable architectural verdicts with zero-crash deterministic reliability.

---

## Vertical Alignment & Dynamic Advisor Personas

Architectural decisions depend on budget caps, compliance risk, latency SLAs, and delivery urgency. `personaRouter.ts` scores every request and routes it to one of four domain personas:

| Persona ID | Advisor Name | Strategy | Primary Routing Triggers |
| --- | --- | --- | --- |
| `principal-solutions-architect` | **Principal Solutions Architect** | `analytical` | Default for system design, stack selection, and migrations |
| `finops-cost-strategist` | **FinOps Cost Strategist** | `tactical` | Tight budget constraints (e.g., `$100/mo cap`, `bootstrap`) or cost optimization |
| `devsecops-compliance-auditor` | **DevSecOps & Compliance Auditor** | `diagnostic` | `HIGH` risk level or regulated data (`PCI-DSS`, `HIPAA`, `GDPR`, `SOC 2`, `PII`) |
| `sre-scalability-lead` | **SRE Scalability Lead** | `creative-synthesis` | Urgency score `>= 8` or high-concurrency / low-latency SLA requirements |

---

## System Architecture

```mermaid
flowchart TD
    UI["Split-Pane Next.js 14 UI (ErrorBoundary + WCAG 2.1 AA+)"] -->|"POST /api/assistant"| RL["Sliding-Window IP Rate Limiter (rateLimiter.ts)"]
    RL -->|"429 Too Many Requests + Retry-After"| ERR429["RateLimitError"]
    RL -->|"Allowed"| ZOD["Zod Schema Validation (assistantSchema.ts)"]
    ZOD -->|"400 ValidationError"| ERR400["ValidationError"]
    ZOD -->|"Valid"| SAN["XSS & Prompt-Injection Guard (sanitizer.ts)"]
    SAN -->|"400 SecurityViolationError"| ERRSEC["SecurityViolationError"]
    SAN -->|"Clean ContextProfile"| CACHE{"LRU Cache: 100 entries / 10m TTL (cache.ts)"}
    CACHE -->|"X-Cache: HIT"| RESP["Structured JSON Response + Telemetry Headers"]
    CACHE -->|"X-Cache: MISS"| S1["Stage 1: contextAnalyzer.ts (Intent, Entities, Urgency, Risk, Gaps)"]
    S1 --> S2["Stage 2: personaRouter.ts (Persona, Strategy, Guardrails)"]
    S2 --> S3["Stage 3: decisionEngine.ts"]
    S3 -->|"GEMINI_API_KEY present"| S4["Stage 4: promptBuilder.ts (XML + JSON Schema) -> Gemini 2.5 Flash"]
    S3 -->|"No API Key / Fallback"| STRAT["personaStrategies.ts (Deterministic Domain-Rule Engine)"]
    S4 --> RESP
    STRAT --> RESP
    RESP -->|"Store Response"| CACHE
```

---

## Directory Structure

```text
archverdict-ai/
├── .github/workflows/ci.yml           # CI pipeline: lint, tsc, vitest, next build
├── Dockerfile                         # Multi-stage Cloud Run container (0.0.0.0:8080)
├── next.config.mjs                    # Standalone output + OWASP HTTP security headers
├── tsconfig.json                      # Strict TypeScript (strict, noUncheckedIndexedAccess, noFallthroughCasesInSwitch)
├── vitest.config.ts                   # Vitest + jsdom + coverage configuration
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── assistant/route.ts     # POST decision endpoint (rate limit, Zod, guard, cache, 4-stage pipeline)
│   │   │   └── health/route.ts        # GET readiness & telemetry endpoint
│   │   ├── globals.css                # CSS variables, high-contrast theme, large text, focus-visible
│   │   ├── layout.tsx                 # Semantic root layout + Skip to main content link
│   │   └── page.tsx                   # Split-pane interactive workspace wrapped in ErrorBoundary
│   ├── components/
│   │   ├── ConfidenceGauge.tsx        # Accessible SVG arc gauge (0-100%)
│   │   ├── ContextControls.tsx        # Labeled context inputs with aria-describedby helpers
│   │   ├── DecisionView.tsx           # Modular decision renderer (Summary, Stack, Plan, Trade-offs, Risks)
│   │   ├── ErrorBoundary.tsx          # Recoverable React ErrorBoundary with role="alert"
│   │   ├── Header.tsx                 # Branding, High-Contrast toggle, Text-Size toggle, History trigger
│   │   ├── PresetScenarios.tsx        # 3 one-click vertical benchmark scenario triggers
│   │   ├── ReasoningTrace.tsx         # Collapsible Stage 1/2/Telemetry inspector
│   │   └── SessionHistoryDrawer.tsx   # localStorage history drawer with Escape dismissal
│   ├── lib/
│   │   ├── constants.ts               # Centralized `as const` thresholds, limits, and model config
│   │   ├── errors.ts                  # Typed AppError hierarchy (Validation, Security, RateLimit, Upstream)
│   │   ├── exportMarkdown.ts          # Portable Markdown decision brief formatter
│   │   ├── presets.ts                 # Pre-configured quick-test scenarios
│   │   ├── engine/
│   │   │   ├── cache.ts               # In-memory LRU cache with TTL & hit/miss stats
│   │   │   ├── contextAnalyzer.ts     # Stage 1: intent, entities, urgency, risk, missing constraints
│   │   │   ├── decisionEngine.ts      # Stage 3: Gemini 2.5 Flash + deterministic fallback orchestration
│   │   │   ├── personaRouter.ts       # Stage 2: dynamic advisor persona & strategy router
│   │   │   ├── personaStrategies.ts   # Modular deterministic persona rule & trade-off builders
│   │   │   └── promptBuilder.ts       # Stage 4: XML-delimited, injection-hardened prompt builder
│   │   ├── schemas/
│   │   │   └── assistantSchema.ts     # Runtime Zod request validation schemas
│   │   └── security/
│   │       ├── rateLimiter.ts         # Sliding-window IP rate limiter
│   │       └── sanitizer.ts           # HTML/XSS sanitizer & prompt-injection detector
│   └── types/
│       └── assistant.ts               # Core TypeScript domain & API interfaces
└── tests/
    ├── accessibility/ui.test.tsx      # Landmarks, labels, toggles, presets, Escape drawer, ErrorBoundary
    ├── integration/api.test.ts        # /api/assistant (200, MISS/HIT, 400 validation, 400 injection, 429) & /api/health
    └── unit/
        ├── cache.test.ts              # LRU eviction, TTL expiration, hit/miss metrics
        ├── contextAnalyzer.test.ts    # Intent, entities, urgency, risk, missing constraints
        ├── decisionEngine.test.ts     # Deterministic fallback & preset verification
        ├── errors.test.ts             # Domain error hierarchy & safe serialization
        ├── personaRouter.test.ts      # Dynamic persona & strategy routing
        ├── personaStrategies.test.ts  # Persona strategy outputs & confidence clamping
        └── security.test.ts           # XSS stripping, injection blocking, rate limiter
```

---

## API Contracts

### `POST /api/assistant`

**Request Body:**
```json
{
  "context": {
    "role": "Solo Founder / Full-Stack Developer",
    "urgencyLevel": 7,
    "budgetConstraint": "$100/mo cap",
    "riskTolerance": "LOW",
    "timeConstraint": "Ship MVP in 2 weeks",
    "query": "Design a cost-effective SaaS architecture for 5,000 users with auth and billing.",
    "additionalContext": "Prefer managed services."
  }
}
```

**Success Response (`200 OK`):**
Response headers include `X-Request-Id`, `X-Cache: MISS | HIT`, `X-Response-Time-Ms`, `X-RateLimit-Limit`, and `X-RateLimit-Remaining`.
```json
{
  "requestId": "av_mwxo3d3j_wpms20",
  "cached": false,
  "engineMode": "deterministic",
  "contextAnalysis": {
    "intent": "system-design",
    "domainEntities": ["saas"],
    "urgencyScore": 8,
    "riskLevel": "LOW",
    "missingConstraints": ["Team size and composition", "Geographic deployment requirements"],
    "complianceFrameworks": [],
    "budgetTight": true,
    "techKeywords": ["saas"]
  },
  "personaRouting": {
    "persona": {
      "id": "finops-cost-strategist",
      "name": "FinOps Cost Strategist",
      "strategy": "tactical"
    },
    "routingReason": "Budget constraint is tight",
    "routingConfidence": 0.8,
    "alternatives": ["principal-solutions-architect", "sre-scalability-lead"]
  },
  "decision": {
    "executiveSummary": "...",
    "confidenceScore": 77,
    "recommendation": "...",
    "reasoning": "...",
    "actionPlan": [],
    "tradeOffs": [],
    "followUpChips": [],
    "risks": [],
    "techStack": []
  },
  "metadata": {
    "totalTimeMs": 5,
    "timestamp": "2026-11-26T14:48:16.000Z",
    "engineMode": "deterministic",
    "stages": [
      { "name": "contextAnalysis", "durationMs": 1 },
      { "name": "personaRouting", "durationMs": 0 },
      { "name": "decisionEngine", "durationMs": 4 }
    ]
  }
}
```

### `GET /api/health`

**Success Response (`200 OK`):**
```json
{
  "status": "healthy",
  "uptimeSeconds": 124,
  "engineMode": "deterministic",
  "cache": {
    "size": 1,
    "maxSize": 100,
    "hits": 2,
    "misses": 1,
    "hitRate": 0.667
  },
  "timestamp": "2026-11-26T14:48:16.000Z"
}
```

---

## Security, Performance, Testing & Accessibility Summary

- **Security (OWASP & LLM Guardrails)**:
  - HTML/script payload and control-character stripping + 18 adversarial prompt-injection detectors (`400 SECURITY_VIOLATION`).
  - Strict Zod validation (`400 VALIDATION_ERROR`) and sliding-window IP rate limiting (`429 RATE_LIMITED` with `Retry-After`).
  - HTTP headers enforced in `next.config.mjs`: `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`.
- **Performance**:
  - Normalized LRU cache (`100` entries, `10m` TTL) returning `X-Cache: HIT | MISS` and `X-Response-Time-Ms`.
  - Memoized React handlers (`useCallback`, `useMemo`) and lightweight icons (`lucide-react`).
- **Accessibility (WCAG 2.1 AA+)**:
  - Semantic landmarks (`<header>`, `<nav>`, `<main id="main-content">`, `<aside>`, `<footer>`), focus-visible skip link, explicit `<label htmlFor>` + `aria-describedby`, `aria-live="polite"`, `role="alert"` error alerts & `ErrorBoundary`, `Escape` drawer dismissal, **High-Contrast Mode**, and **Text Size (Normal / Large)** toggles.

---

## Local Development, Cloud Run & Testing

```bash
# Install & run locally
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY
npm run dev

# Verification checks
npx tsc --noEmit
npm run lint
npm test
npm run test:coverage
npm run build
```

### Google Cloud Run Deployment
```bash
gcloud run deploy archverdict-ai \
  --source . \
  --platform managed \
  --region asia-south1 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi
```
