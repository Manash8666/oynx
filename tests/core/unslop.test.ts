import { describe, it, expect } from 'vitest';
import { auditSlop } from '../../src/core/unslop/detector.js';
import { refactorSlop } from '../../src/core/unslop/refactorer.js';
import { UNSLOP_RULES, DESIGN_PRESETS } from '../../src/core/unslop/rules.js';

describe('Unslop Core Subsystem (4-Repo Craft Engine)', () => {
  it('should expose complete rule catalogue synthesized from all 4 repositories', () => {
    expect(UNSLOP_RULES.length).toBeGreaterThanOrEqual(10);
    const sources = new Set(UNSLOP_RULES.map((r) => r.source));
    expect(sources.has('heydamir')).toBe(true);
    expect(sources.has('erkamyaman')).toBe(true);
    expect(sources.has('asavvin')).toBe(true);
    expect(sources.has('avivgerz')).toBe(true);

    expect(DESIGN_PRESETS.length).toBeGreaterThanOrEqual(3);
    const presetIds = DESIGN_PRESETS.map((p) => p.id);
    expect(presetIds).toContain('onyx-craft');
    expect(presetIds).toContain('linear-dark');
    expect(presetIds).toContain('vercel-monochrome');
  });

  it('should audit slopped UI code and penalize score accurately', () => {
    const sloppedCode = `
      <section className="bg-anthracite p-4">
        <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-indigo-500 shadow-[0_0_20px_#d8ff38]">
          ⚡ Supercharged AI Platform.
        </h2>
        <div className="rounded-full bg-indigo-600/30 text-indigo-300 tracking-widest uppercase">
          🚀 Revolutionary Next-Gen Experience
        </div>
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
      </section>
    `;

    const report = auditSlop(sloppedCode);
    expect(report.clean).toBe(false);
    expect(report.score).toBeLessThan(50);
    expect(report.stats.emojisFound).toBeGreaterThanOrEqual(2);
    expect(report.stats.neonGlowsFound).toBeGreaterThanOrEqual(1);
    expect(report.stats.buzzwordsFound).toBeGreaterThanOrEqual(2);
    expect(report.violations.length).toBeGreaterThanOrEqual(5);
    expect(report.recommendations.length).toBeGreaterThan(0);
  });

  it('should give a 100/100 craft score to clean, unslopped code', () => {
    const cleanCode = `
      <section className="bg-zinc-950 p-4 border border-white/[0.08] rounded-xl">
        <h2 className="text-2xl font-semibold text-white tracking-tight">
          Deterministic compiler verification
        </h2>
        <div className="rounded-lg bg-white/[0.04] text-zinc-300 font-mono text-xs border border-white/[0.06] px-2.5 py-1">
          AST parser active
        </div>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
      </section>
    `;

    const report = auditSlop(cleanCode);
    expect(report.clean).toBe(true);
    expect(report.score).toBe(100);
    expect(report.violations.length).toBe(0);
  });

  it('should auto-refactor slopped UI code and copywriting deterministically', () => {
    const sloppedInput = `
      <section>
        <h2 className="text-2xl bg-clip-text text-transparent bg-gradient-to-r shadow-[0_0_12px_#38bdf8]">
          ⚡ Revolutionary Architecture.
        </h2>
        <div className="card rounded-full bg-indigo-600/30 text-indigo-300 tracking-widest uppercase animate-pulse">
          🚀 Supercharge your workflow seamlessly
        </div>
      </section>
    `;

    const result = refactorSlop(sloppedInput);
    expect(result.diffsApplied).toBeGreaterThanOrEqual(4);
    expect(result.refactored).not.toContain('⚡');
    expect(result.refactored).not.toContain('🚀');
    expect(result.refactored).not.toContain('shadow-[');
    expect(result.refactored).not.toContain('bg-clip-text text-transparent');
    expect(result.refactored).not.toContain('bg-indigo-600/30');
    expect(result.refactored).not.toContain('Revolutionary Architecture.');
    expect(result.refactored).toContain('Deterministic Architecture');
    expect(result.finalScore).toBeGreaterThan(result.initialScore);
  });
});
