# ArchVerdict AI — Cloud & Software Architecture Decision Co-Pilot

> **PromptWars – AI Prompt Challenge** (PromptWars x Echo Engineer's AI VIBEATHON 2026)

ArchVerdict AI is a production-grade, multi-stage, context-aware AI assistant and logical decision engine for **Cloud & Software Architecture**. It dynamically analyzes user constraints, routes requests to the optimal specialized advisor persona, and produces structured, actionable architectural verdicts with full reasoning transparency.

---

## Vertical Alignment

ArchVerdict AI addresses the **Cloud & Software Architecture Decision Co-Pilot** vertical by solving the core problem of generic AI advice: architectural decisions depend heavily on **budget caps, regulatory risk, urgency, and team context**.

### Dynamic Advisor Personas (`src/lib/engine/personaRouter.ts`)
1. **Principal Solutions Architect** (`analytical` strategy) — Default for system design, stack selection, and migrations.
2. **FinOps Cost Strategist** (`tactical` strategy) — Routed when budget constraints are tight or cost-optimization is prioritized.
3. **DevSecOps & Compliance Auditor** (`diagnostic` strategy) — Routed when risk level is `HIGH` or regulated data (`PCI-DSS`, `HIPAA`, `GDPR`, `SOC 2`, `PII`) is detected.
4. **SRE Scalability Lead** (`creative-synthesis` strategy) — Routed when `urgency >= 8` or high-concurrency / low-latency SLAs are specified.

---

## Architecture Diagram

```mermaid
flowchart TD
    UI["Split-Pane Next.js 14 UI (WCAG 2.1 AA+)"] -->|"POST /api/assistant"| RL["Sliding-Window IP Rate Limiter"]
    RL -->|"429 Too Many Requests"| ERR429["Rate Limit Error + Retry-After"]
    RL -->|"Allowed"| ZOD["Zod Schema Validation"]
    ZOD -->|"Invalid"| ERR400["400 Validation Error"]
    ZOD -->|"Valid"| SAN["XSS & Prompt Injection Guard"]
    SAN -->|"Injection Detected"| ERRSEC["400 Security Violation"]
    SAN -->|"Clean"| CACHE{"LRU Cache (100 entries, 10m TTL)"}
    CACHE -->|"X-Cache: HIT"| RESP["Structured JSON Response"]
    CACHE -->|"X-Cache: MISS"| S1["Stage 1: contextAnalyzer.ts"]
    S1 -->|"Intent, Entities, Urgency, Risk, Missing Constraints"| S2["Stage 2: personaRouter.ts"]
    S2 -->|"Persona, Strategy, Guardrails"| S3["Stage 3: decisionEngine.ts"]
    S3 -->|"GEMINI_API_KEY present"| S4["Stage 4: promptBuilder.ts (XML + JSON Schema) -> Gemini 2.5 Flash"]
    S3 -->|"No API Key / Fallback"| DET["Deterministic Domain-Rule Engine"]
    S4 --> RESP
    DET --> RESP
    RESP -->|"Cache Store"| CACHE
```

---

## Decision Logic Explanation

The 4-stage pipeline in `src/lib/engine/` operates deterministically and transparently:

1. **Stage 1 — Context Analyzer (`contextAnalyzer.ts`)**:
   - Classifies primary intent (`system-design`, `cost-optimization`, `scaling-strategy`, `security-compliance`, `migration`, `reliability`, `devops`).
   - Extracts technical domain entities (e.g., `kubernetes`, `redis`, `serverless`, `postgres`).
   - Computes urgency score (`1-10`) using explicit slider input plus text amplifiers (`urgent`, `spike`, `outage`).
   - Classifies risk level (`LOW | MEDIUM | HIGH`) and detects compliance frameworks (`PCI-DSS`, `HIPAA`, `GDPR`, `SOC 2`, `PII`).
   - Flags missing constraints (team size, timeline, user volume, geo requirements, data classification).

2. **Stage 2 — Persona Router (`personaRouter.ts`)**:
   - Scores all 4 personas against the Stage 1 `ContextAnalysis`.
   - Selects the highest-scoring persona, assigns its reasoning strategy and guardrails, and records `routingReason`, `routingConfidence`, and `alternatives`.

3. **Stage 3 — Decision Engine (`decisionEngine.ts`)**:
   - When `GEMINI_API_KEY` is configured, uses `promptBuilder.ts` and `gemini-2.5-flash` with strict JSON output enforcement.
   - When `GEMINI_API_KEY` is absent (or on upstream failure), seamlessly falls back to a rich deterministic domain-rule engine tailored to each persona—guaranteeing **zero HTTP 500 crashes**.

4. **Stage 4 — Prompt Builder (`promptBuilder.ts`)**:
   - Wraps system identity, guardrails, evaluation criteria, and XML-escaped user context inside `<system>` delimiters to prevent prompt/XML injection.

---

## Security Architecture (OWASP & LLM Guardrails)

- **Input Sanitization & Prompt-Injection Guard (`src/lib/security/sanitizer.ts`)**: Strips `<script>`, `<iframe>`, event handlers, `javascript:` URIs, and control characters; detects and blocks adversarial prompt-injection patterns (`ignore previous instructions`, `reveal system prompt`, `[SYSTEM]`, `jailbreak`, etc.) with HTTP `400`.
- **Strict Zod Validation (`src/lib/schemas/assistantSchema.ts`)**: Enforces length caps, enum validation, integer bounds (`1-10`), and total payload size limits.
- **Sliding-Window Rate Limiter (`src/lib/security/rateLimiter.ts`)**: IP-based rate limiting returning HTTP `429` with `Retry-After`, `X-RateLimit-Limit`, and `X-RateLimit-Remaining` headers.
- **HTTP Security Headers (`next.config.mjs`)**: Enforces `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security`.
- **No Secret Leakage**: Zero hardcoded secrets; stack traces are never exposed in API error responses.

---

## Accessibility (WCAG 2.1 AA+) Compliance Checklist

- [x] **Semantic Landmarks**: `<header>`, `<nav>`, `<main id="main-content">`, `<section>`, `<aside>`, `<footer>`.
- [x] **Skip Link**: Visible-on-focus `"Skip to main content"` link at the top of the document.
- [x] **Explicit Form Labels**: Every `<input>`, `<select>`, and `<textarea>` is bound via `htmlFor` / `id` and `aria-describedby`.
- [x] **Live Regions**: `aria-live="polite"` on the decision output panel and `role="alert"` for error notices.
- [x] **Keyboard Navigation**: `focus-visible` outlines, `Escape` key closes the Session History drawer, zero non-semantic clickable `<div>` elements.
- [x] **Visual Controls**: Header toggles for **High-Contrast Mode** (`data-theme="high-contrast"`) and **Text Size (Normal / Large)** (`data-text-size="large"`).

---

## Local Development & Google Cloud Run Deployment

### Local Setup
```bash
# 1. Install dependencies
npm install

# 2. Optional: configure environment variables
cp .env.example .env.local
# Add GEMINI_API_KEY=... if desired (works 100% without it)

# 3. Run development server
npm run dev
```

### Production Build
```bash
npm run build
npm start
```

### Google Cloud Run Deployment
The repository includes `next.config.mjs` (`output: 'standalone'`), a multi-stage `Dockerfile` listening on `0.0.0.0:8080`, and `.dockerignore`.

```bash
# Build & deploy directly to Google Cloud Run
gcloud run deploy archverdict-ai \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080
```

---

## Testing Instructions

```bash
# TypeScript strict typecheck
npx tsc --noEmit

# ESLint check
npm run lint

# Run all unit, integration, and accessibility tests
npm test

# Run tests with coverage report
npm run test:coverage
```

### Test Suite Coverage
- `tests/unit/contextAnalyzer.test.ts` — Intent detection, urgency scoring, risk classification, missing constraint detection.
- `tests/unit/personaRouter.test.ts` — Dynamic persona & strategy routing across contexts.
- `tests/unit/decisionEngine.test.ts` — Deterministic decision logic, confidence scoring, trade-off generation.
- `tests/unit/security.test.ts` — XSS sanitization, prompt-injection blocking, sliding-window rate limiter.
- `tests/unit/cache.test.ts` — LRU eviction, TTL expiration, hit/miss statistics.
- `tests/integration/api.test.ts` — End-to-end tests for `/api/assistant` (`200`, `400` validation, `400` injection block, `429` rate limit) and `/api/health` (`200`).
- `tests/accessibility/ui.test.tsx` — ARIA roles, form label associations, keyboard navigation, and skip-link verification.
