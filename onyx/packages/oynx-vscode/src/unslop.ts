export interface VscodeSlopViolation {
  ruleId: string
  severity: "error" | "warning"
  title: string
  line: number
  column: number
  match: string
  remediation: string
}

const RULES: Array<{
  id: string
  severity: "error" | "warning"
  title: string
  remediation: string
  pattern: RegExp
}> = [
  {
    id: "damir-color-glow",
    severity: "error",
    title: "Neon dropshadow glow",
    remediation: "Use hairline border (border-white/[0.08]).",
    pattern: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g,
  },
  {
    id: "damir-color-gradient-text",
    severity: "error",
    title: "Gradient text mask",
    remediation: "Use solid foreground color (text-white).",
    pattern: /bg-clip-text\s+text-transparent/g,
  },
  {
    id: "damir-motion-looping",
    severity: "warning",
    title: "Looping animation on static status",
    remediation: "Reserve animation for async loading spinners.",
    pattern: /animate-(?:pulse|bounce|spin)/g,
  },
  {
    id: "damir-typography-allcaps",
    severity: "warning",
    title: "All-caps tracked shouting",
    remediation: "Use sentence case.",
    pattern: /(?:tracking-widest|tracking-wider)\s+uppercase/g,
  },
  {
    id: "erkam-emoji-labels",
    severity: "error",
    title: "Decorative emoji in UI/copy",
    remediation: "Replace emojis with SVG vector icons.",
    pattern: /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
  },
  {
    id: "erkam-purple-gradient-template",
    severity: "error",
    title: "Indigo/Purple template gradient",
    remediation: "Use graphite surface ramp with single accent.",
    pattern: /(?:from-indigo-\d+|from-purple-\d+|to-violet-\d+|bg-indigo-600\/30)/g,
  },
  {
    id: "savvin-hype-adjectives",
    severity: "error",
    title: "Promotional hype buzzword",
    remediation: "Replace empty adjectives with concrete specifications.",
    pattern:
      /\b(?:game-changing|revolutionary|seamlessly|turbocharge|supercharge|unleash|effortlessly|dive into|delve|powerhouse|bespoke|synergy|paradigm shift|next-gen(?:eration)?|cutting-edge|holistic|world-class|unparalleled)\b/gi,
  },
  {
    id: "savvin-trailing-periods",
    severity: "error",
    title: "Trailing period on HTML heading",
    remediation: "Remove trailing period from heading.",
    pattern: /<h[1-6][^>]*>[^<]*\.\s*<\/h[1-6]>/gi,
  },
]

const BUZZWORD_MAP: Record<string, string> = {
  "game-changing": "high-performance",
  revolutionary: "deterministic",
  seamlessly: "directly",
  supercharge: "accelerate",
  supercharged: "accelerated",
  turbocharge: "optimize",
  unleash: "deploy",
  effortlessly: "automatically",
  "delve into": "inspect",
  "dive into": "inspect",
  delve: "inspect",
  powerhouse: "engine",
  bespoke: "dedicated",
  synergy: "coordination",
  "paradigm shift": "architectural upgrade",
  "cutting-edge": "modern",
  "next-gen": "modern",
  "next-generation": "modern",
  holistic: "comprehensive",
  "world-class": "production-grade",
  unparalleled: "verified",
}

export function auditDocumentSlop(text: string): { score: number; violations: VscodeSlopViolation[] } {
  const lines = text.split(/\r?\n/)
  const violations: VscodeSlopViolation[] = []
  let errors = 0
  let warnings = 0

  for (const rule of RULES) {
    rule.pattern.lastIndex = 0
    for (let i = 0; i < lines.length; i++) {
      for (const m of lines[i].matchAll(rule.pattern)) {
        violations.push({
          ruleId: rule.id,
          severity: rule.severity,
          title: rule.title,
          line: i + 1,
          column: (m.index ?? 0) + 1,
          match: m[0],
          remediation: rule.remediation,
        })
        if (rule.severity === "error") errors++
        else warnings++
      }
    }
  }

  return {
    score: Math.max(0, 100 - errors * 10 - warnings * 4),
    violations,
  }
}

export function refactorDocumentSlop(text: string): { refactored: string; changes: string[]; scoreBefore: number; scoreAfter: number } {
  const before = auditDocumentSlop(text)
  let out = text
  const changes: string[] = []

  const emojiRe = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu
  if (emojiRe.test(out)) {
    out = out.replace(emojiRe, "").replace(/\s{2,}/g, " ")
    changes.push("Stripped decorative emojis")
  }

  const glowRe = /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g
  if (glowRe.test(out)) {
    out = out.replace(glowRe, "shadow-sm border border-white/[0.08]")
    changes.push("Replaced neon box-shadow glows with hairline borders")
  }

  const gradRe = /bg-clip-text\s+text-transparent\s+bg-gradient-to-[^\s"'>]+/g
  if (gradRe.test(out)) {
    out = out.replace(gradRe, "text-white font-semibold")
    changes.push("Converted gradient text masks to solid foreground")
  }

  const purpleRe = /(?:bg-indigo-600\/30|text-indigo-300|border-indigo-400)/g
  if (purpleRe.test(out)) {
    out = out
      .replace(/bg-indigo-600\/30/g, "bg-white/[0.08]")
      .replace(/text-indigo-300/g, "text-zinc-200")
      .replace(/border-indigo-400/g, "border-white/[0.1]")
    changes.push("Normalized generic purple/indigo template tokens")
  }

  const headingRe = /(<h[1-6][^>]*>)([^<]*?)\.\s*(<\/h[1-6]>)/gi
  if (headingRe.test(out)) {
    out = out.replace(headingRe, "$1$2$3")
    changes.push("Removed trailing periods from headings")
  }

  let replaced = 0
  for (const [k, v] of Object.entries(BUZZWORD_MAP)) {
    const re = new RegExp(`\\b${k}\\b`, "gi")
    if (re.test(out)) {
      out = out.replace(re, (m) => {
        replaced++
        return m[0] === m[0].toUpperCase() ? v.charAt(0).toUpperCase() + v.slice(1) : v
      })
    }
  }
  if (replaced > 0) changes.push(`Substituted ${replaced} hype buzzword(s)`)

  const after = auditDocumentSlop(out)
  return { refactored: out, changes, scoreBefore: before.score, scoreAfter: after.score }
}
