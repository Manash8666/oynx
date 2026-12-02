import { describe, expect, test } from "bun:test"
import { auditSlop, refactorSlop, DESIGN_PRESETS } from "./unslop"

describe("onyx-console unslop engine", () => {
  test("detects emojis, neon shadows, and hype buzzwords and restores clean score", () => {
    const slopped = `
      <section className="rounded-full shadow-[0_0_24px_#d8ff38]">
        <h2>⚡ Revolutionary Workflow.</h2>
        <p>Supercharge your stack seamlessly.</p>
      </section>
    `
    const before = auditSlop(slopped)
    expect(before.clean).toBe(false)
    expect(before.score).toBeLessThan(70)
    expect(before.stats.emojisFound).toBe(1)
    expect(before.stats.neonGlowsFound).toBe(1)
    expect(before.stats.buzzwordsFound).toBe(3)

    const refactored = refactorSlop(slopped, "all")
    expect(refactored.diffsApplied).toBeGreaterThanOrEqual(4)
    expect(refactored.finalScore).toBeGreaterThan(before.score)
    expect(refactored.refactored).toContain("Deterministic Workflow")
    expect(refactored.refactored).not.toContain("⚡")
  })

  test("exposes 4 repository design presets", () => {
    expect(DESIGN_PRESETS.length).toBe(4)
  })
})
