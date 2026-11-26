import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { executeDecision } from '@/lib/engine/decisionEngine';
import { analyzeContext } from '@/lib/engine/contextAnalyzer';
import { routePersona } from '@/lib/engine/personaRouter';
import { PRESET_SCENARIOS } from '@/lib/presets';
import type { PresetScenario } from '@/types/assistant';

function getPresetOrThrow(index: number): PresetScenario {
  const preset = PRESET_SCENARIOS[index];
  if (!preset) {
    throw new Error(`Missing preset scenario at index ${index}`);
  }
  return preset;
}

describe('decisionEngine', () => {
  const originalKey = process.env['GEMINI_API_KEY'];

  beforeEach(() => {
    delete process.env['GEMINI_API_KEY'];
  });

  afterEach(() => {
    if (originalKey !== undefined) {
      process.env['GEMINI_API_KEY'] = originalKey;
    }
  });

  it('executes deterministic fallback cleanly when GEMINI_API_KEY is absent', async () => {
    const context = getPresetOrThrow(0).context;
    const analysis = analyzeContext(context);
    const routing = routePersona(analysis);

    const result = await executeDecision(context, analysis, routing);

    expect(result.engineMode).toBe('deterministic');
    expect(result.decision.confidenceScore).toBeGreaterThanOrEqual(40);
    expect(result.decision.confidenceScore).toBeLessThanOrEqual(95);
    expect(result.decision.actionPlan.length).toBeGreaterThanOrEqual(4);
    expect(result.decision.tradeOffs.length).toBeGreaterThanOrEqual(4);
    expect(result.decision.followUpChips.length).toBeGreaterThanOrEqual(1);
    expect(result.decision.techStack.length).toBeGreaterThanOrEqual(3);
  });

  it('generates persona-specific recommendations across all 3 presets', async () => {
    for (const preset of PRESET_SCENARIOS) {
      const analysis = analyzeContext(preset.context);
      const routing = routePersona(analysis);
      const result = await executeDecision(preset.context, analysis, routing);

      expect(routing.persona.id).toBe(preset.expectedPersona);
      expect(result.decision.executiveSummary.length).toBeGreaterThan(20);
      expect(result.decision.risks.length).toBeGreaterThan(0);
    }
  });
});
