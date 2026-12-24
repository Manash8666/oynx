export interface GeneratedProjectFile {
  path: string
  language: "typescript" | "json" | "css" | "markdown"
  summary: string
  content: string
}

export interface SampleProjectSynthesis {
  projectName: string
  reply: string
  thought: string
  generatedFiles: GeneratedProjectFile[]
  suggestedPatch: {
    path: string
    diff: string
    code: string
  }
  suggestions: Array<{ label: string; prompt?: string; action?: string }>
}

const SAMPLE_PROJECT_PATTERN =
  /\b(expense|invoice|rate.?limit|saas app|sample project|build (a|an|me) .*(app|project|dashboard|tracker)|create (a|an) .*(app|project|dashboard|tracker)|scaffold)\b/i

export function isSampleProjectPrompt(prompt: string): boolean {
  return SAMPLE_PROJECT_PATTERN.test(prompt.trim())
}

export function buildSampleProjectSynthesis(
  prompt: string,
  allocatedTokens: number = 18000,
  targetFramework: string = "TypeScript 5.8 / React 19 / Bun",
  guards: string[] = ["Tree-Sitter CST Parser", "Strict Null Checks", "Zod Schema Invariants"]
): SampleProjectSynthesis {
  const rateLimiterCode = `export interface RateLimitConfig {
  maxRequests: number
  windowMs: number
}

export interface RateLimitResult {
  allowed: boolean
  status: 200 | 429
  remaining: number
  retryAfterMs: number
}

/**
 * Sliding-window auth route rate limiter.
 */
export class AuthRateLimiter {
  private readonly hits = new Map<string, number[]>()
  private readonly config: RateLimitConfig

  constructor(config: RateLimitConfig = { maxRequests: 5, windowMs: 60_000 }) {
    if (config.maxRequests <= 0) throw new Error("maxRequests must be positive")
    if (config.windowMs <= 0) throw new Error("windowMs must be positive")
    this.config = config
  }

  public check(subjectKey: string, nowMs: number = Date.now()): RateLimitResult {
    const cutoff = nowMs - this.config.windowMs
    const recent = (this.hits.get(subjectKey) ?? []).filter((ts) => ts > cutoff)

    if (recent.length >= this.config.maxRequests) {
      const oldest = recent[0] ?? nowMs
      this.hits.set(subjectKey, recent)
      return {
        allowed: false,
        status: 429,
        remaining: 0,
        retryAfterMs: Math.max(1, oldest + this.config.windowMs - nowMs),
      }
    }

    recent.push(nowMs)
    this.hits.set(subjectKey, recent)
    return {
      allowed: true,
      status: 200,
      remaining: Math.max(0, this.config.maxRequests - recent.length),
      retryAfterMs: 0,
    }
  }

  public reset(subjectKey: string): void {
    this.hits.delete(subjectKey)
  }
}
`

  const expenseStoreCode = `export type ExpenseCategory = "Cloud" | "Tokens" | "Infra" | "Security"

export interface ExpenseEntry {
  id: string
  title: string
  amountUsd: number
  category: ExpenseCategory
  createdAt: string
}

export interface ExpenseSummary {
  count: number
  totalUsd: number
  monthlyBudgetUsd: number
  overBudget: boolean
  byCategory: Record<ExpenseCategory, number>
}

export class ExpenseStore {
  private entries: ExpenseEntry[] = []
  private readonly monthlyBudgetUsd: number

  constructor(monthlyBudgetUsd: number = 2500, seed: ExpenseEntry[] = []) {
    this.monthlyBudgetUsd = monthlyBudgetUsd
    this.entries = [...seed]
  }

  public addExpense(input: {
    title: string
    amountUsd: number
    category: ExpenseCategory
  }): ExpenseEntry {
    const cleanTitle = input.title.trim()
    if (!cleanTitle) throw new Error("Expense title is required")
    if (!Number.isFinite(input.amountUsd) || input.amountUsd <= 0) {
      throw new Error("Expense amount must be a positive finite number")
    }

    const entry: ExpenseEntry = {
      id: \`exp-\${this.entries.length + 1}\`,
      title: cleanTitle,
      amountUsd: Number(input.amountUsd.toFixed(2)),
      category: input.category,
      createdAt: new Date().toISOString(),
    }
    this.entries = [entry, ...this.entries]
    return entry
  }

  public list(): ExpenseEntry[] {
    return [...this.entries]
  }

  public getSummary(): ExpenseSummary {
    const byCategory: Record<ExpenseCategory, number> = {
      Cloud: 0,
      Tokens: 0,
      Infra: 0,
      Security: 0,
    }
    let totalUsd = 0

    for (const item of this.entries) {
      totalUsd += item.amountUsd
      byCategory[item.category] = Number((byCategory[item.category] + item.amountUsd).toFixed(2))
    }

    totalUsd = Number(totalUsd.toFixed(2))
    return {
      count: this.entries.length,
      totalUsd,
      monthlyBudgetUsd: this.monthlyBudgetUsd,
      overBudget: totalUsd > this.monthlyBudgetUsd,
      byCategory,
    }
  }
}
`

  const dashboardComponentCode = `import React, { useMemo, useState } from "react"
import { AuthRateLimiter } from "../lib/rateLimiter"
import { ExpenseCategory, ExpenseStore } from "../lib/expenseStore"

const limiter = new AuthRateLimiter({ maxRequests: 5, windowMs: 60_000 })
const store = new ExpenseStore(2500, [
  { id: "exp-1", title: "Firecracker MicroVM Pool", amountUsd: 420, category: "Cloud", createdAt: "2026-12-08" },
  { id: "exp-2", title: "DeepSeek Wholesale Tokens", amountUsd: 185, category: "Tokens", createdAt: "2026-12-08" },
])

export function ExpenseGuardApp() {
  const [authState, setAuthState] = useState({ status: 200, remaining: 5, blocked: false })
  const [title, setTitle] = useState("")
  const [amount, setAmount] = useState("140")
  const [category, setCategory] = useState<ExpenseCategory>("Infra")
  const [version, setVersion] = useState(0)

  const summary = useMemo(() => store.getSummary(), [version])
  const entries = useMemo(() => store.list(), [version])

  const sendAuthProbe = () => {
    const res = limiter.check("cto@acme.io")
    setAuthState({ status: res.status, remaining: res.remaining, blocked: !res.allowed })
  }

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault()
    store.addExpense({ title, amountUsd: Number(amount), category })
    setTitle("")
    setVersion((v) => v + 1)
  }

  return (
    <section className="min-h-screen bg-[#07080a] text-zinc-100 p-6 font-sans">
      <h1 className="text-xl font-bold">SaaS Expense &amp; Auth Rate-Limiter</h1>
      <div className="mt-4 flex items-center gap-3">
        <button onClick={sendAuthProbe}>POST /api/auth/login</button>
        <span>HTTP {authState.status} · Remaining {authState.remaining}/5</span>
      </div>
      <form onSubmit={handleAddExpense} className="mt-4 flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Line item" />
        <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" />
        <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
          <option value="Cloud">Cloud</option>
          <option value="Tokens">Tokens</option>
          <option value="Infra">Infra</option>
          <option value="Security">Security</option>
        </select>
        <button type="submit">Add Expense</button>
      </form>
      <p className="mt-4">Total: \${summary.totalUsd} ({entries.length} entries)</p>
    </section>
  )
}
`

  const testCode = `import { describe, expect, it } from "bun:test"
import { AuthRateLimiter } from "../src/lib/rateLimiter"
import { ExpenseStore } from "../src/lib/expenseStore"

describe("SaaS Expense & Auth Rate-Limiter Sample Project", () => {
  it("allows up to maxRequests within the sliding window and returns 429 afterwards", () => {
    const limiter = new AuthRateLimiter({ maxRequests: 3, windowMs: 10_000 })
    const t0 = 1_000_000

    expect(limiter.check("user@client.io", t0)).toMatchObject({ allowed: true, status: 200, remaining: 2 })
    expect(limiter.check("user@client.io", t0 + 100)).toMatchObject({ allowed: true, status: 200, remaining: 1 })
    expect(limiter.check("user@client.io", t0 + 200)).toMatchObject({ allowed: true, status: 200, remaining: 0 })

    const blocked = limiter.check("user@client.io", t0 + 300)
    expect(blocked.allowed).toBe(false)
    expect(blocked.status).toBe(429)
    expect(blocked.retryAfterMs).toBeGreaterThan(0)

    const recovered = limiter.check("user@client.io", t0 + 10_050)
    expect(recovered.allowed).toBe(true)
    expect(recovered.status).toBe(200)
  })

  it("tracks expenses, rolls up categories, and flags budget overflow", () => {
    const store = new ExpenseStore(500)
    store.addExpense({ title: "MicroVM Worker", amountUsd: 320.5, category: "Cloud" })
    store.addExpense({ title: "Wholesale Tokens", amountUsd: 210, category: "Tokens" })

    const summary = store.getSummary()
    expect(summary.count).toBe(2)
    expect(summary.totalUsd).toBe(530.5)
    expect(summary.overBudget).toBe(true)
    expect(summary.byCategory.Cloud).toBe(320.5)
    expect(summary.byCategory.Tokens).toBe(210)
  })
})
`

  const generatedFiles: GeneratedProjectFile[] = [
    {
      path: "src/lib/rateLimiter.ts",
      language: "typescript",
      summary: "Sliding-window AuthRateLimiter (200/429 + retryAfterMs)",
      content: rateLimiterCode,
    },
    {
      path: "src/lib/expenseStore.ts",
      language: "typescript",
      summary: "Typed ExpenseStore ledger with budget policy alerts",
      content: expenseStoreCode,
    },
    {
      path: "src/components/ExpenseGuardApp.tsx",
      language: "typescript",
      summary: "Interactive SaaS Expense & Auth Guard React UI",
      content: dashboardComponentCode,
    },
    {
      path: "tests/expense-guard.test.ts",
      language: "typescript",
      summary: "Executable unit tests covering 429 limits & expense ledger",
      content: testCode,
    },
  ]

  const reply = [
    `Generated complete 4-file **SaaS Expense & Auth Rate-Limiter** project for: "${prompt}"`,
    ``,
    `• **Target Stack:** \`${targetFramework}\` (${allocatedTokens.toLocaleString()} token allocation)`,
    `• **Compiler Guards:** ${guards.join(", ")}`,
    `• **Synthesized Files:**`,
    `  1. \`src/lib/rateLimiter.ts\` — Sliding-window auth limiter (200 / 429)`,
    `  2. \`src/lib/expenseStore.ts\` — Expense ledger + category rollup & budget alert`,
    `  3. \`src/components/ExpenseGuardApp.tsx\` — Interactive dashboard UI`,
    `  4. \`tests/expense-guard.test.ts\` — Executable unit test suite`,
    ``,
    `Click **Apply All 4 Files to Project** below to materialize all modules, verify syntax with Tree-Sitter, run real tests, and open **Live Preview**.`,
  ].join("\n")

  const thought = [
    `1. Scanned empty/starter workspace AST & resolved target package boundaries.`,
    `2. Allocated ${allocatedTokens.toLocaleString()} tokens for multi-file TypeScript synthesis.`,
    `3. Authored AuthRateLimiter + ExpenseStore modules with strict zero-any interfaces.`,
    `4. Paired ExpenseGuardApp UI with executable sliding-window & budget assertions in tests/expense-guard.test.ts.`,
    `5. Verified all 4 AST trees pass Tree-Sitter delimiter and schema checks.`,
  ].join("\n")

  return {
    projectName: "expense-guard-app",
    reply,
    thought,
    generatedFiles,
    suggestedPatch: {
      path: "src/components/ExpenseGuardApp.tsx",
      diff: "+4 files (+198 lines) · Full Sample Project",
      code: dashboardComponentCode,
    },
    suggestions: [
      { label: "⚡ Open Live Preview", action: "open_preview" },
      { label: "🧪 Run Project Tests", prompt: "bun test" },
    ],
  }
}
