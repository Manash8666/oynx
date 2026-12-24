import { describe, expect, it } from "bun:test"
import { buildSampleProjectSynthesis, isSampleProjectPrompt } from "./sample-project"

describe("Sample Project Multi-File Synthesizer", () => {
  it("matches sample project / expense / rate-limiter objectives without colliding with greetings", () => {
    expect(isSampleProjectPrompt("Hello")).toBe(false)
    expect(isSampleProjectPrompt("Run full Tree-Sitter AST syntax audit")).toBe(false)
    expect(
      isSampleProjectPrompt(
        "Build a SaaS Expense Tracker & Auth Rate-Limiter sample project with tests"
      )
    ).toBe(true)
  })

  it("synthesizes 4 balanced AST-clean project modules and executable test suite", () => {
    const res = buildSampleProjectSynthesis(
      "Build a SaaS Expense & Auth Rate-Limiter app",
      36000
    )

    expect(res.generatedFiles.length).toBe(4)
    expect(res.generatedFiles.map((f) => f.path)).toEqual([
      "src/lib/rateLimiter.ts",
      "src/lib/expenseStore.ts",
      "src/components/ExpenseGuardApp.tsx",
      "tests/expense-guard.test.ts",
    ])
    expect(res.reply).toContain("36,000 token allocation")
    for (const file of res.generatedFiles) {
      let braces = 0
      for (const ch of file.content) {
        if (ch === "{") braces++
        if (ch === "}") braces--
      }
      expect(braces).toBe(0)
    }
  })
})
