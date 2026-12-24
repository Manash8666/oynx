import fs from "fs"
import path from "path"
import { cmd } from "../../../cli/cmd/cmd"

type Mode = "ui" | "prose" | "all"

interface Violation {
  ruleId: string
  severity: "error" | "warning"
  title: string
  line: number
  match: string
  remediation: string
}

const RULES: Array<{
  id: string
  category: "ui" | "prose" | "all"
  severity: "error" | "warning"
  title: string
  remediation: string
  pattern: RegExp
}> = [
  {
    id: "damir-color-glow",
    category: "ui",
    severity: "error",
    title: "Neon dropshadow glow",
    remediation: "Replace with hairline border (border-white/[0.08]).",
    pattern: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g,
  },
  {
    id: "damir-color-gradient-text",
    category: "ui",
    severity: "error",
    title: "Gradient text mask",
    remediation: "Use solid foreground color (text-white).",
    pattern: /bg-clip-text\s+text-transparent/g,
  },
  {
    id: "damir-motion-looping",
    category: "ui",
    severity: "warning",
    title: "Looping animation on static status",
    remediation: "Reserve animation for async loading spinners.",
    pattern: /animate-(?:pulse|bounce|spin)/g,
  },
  {
    id: "damir-typography-allcaps",
    category: "ui",
    severity: "warning",
    title: "All-caps tracked shouting",
    remediation: "Use calm sentence case.",
    pattern: /(?:tracking-widest|tracking-wider)\s+uppercase/g,
  },
  {
    id: "erkam-emoji-labels",
    category: "all",
    severity: "error",
    title: "Decorative emoji in UI/copy",
    remediation: "Replace emojis with SVG line icons or clean text.",
    pattern: /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
  },
  {
    id: "erkam-purple-gradient-template",
    category: "ui",
    severity: "error",
    title: "Generic indigo/purple AI gradient",
    remediation: "Use graphite surface ramp with Volt accent.",
    pattern: /(?:from-indigo-\d+|from-purple-\d+|to-violet-\d+|bg-indigo-600\/30)/g,
  },
  {
    id: "savvin-hype-adjectives",
    category: "prose",
    severity: "error",
    title: "Promotional hype buzzword",
    remediation: "Replace empty adjectives with concrete specifications.",
    pattern:
      /\b(?:game-changing|revolutionary|seamlessly|turbocharge|supercharge|unleash|effortlessly|dive into|delve|powerhouse|bespoke|synergy|paradigm shift|next-gen(?:eration)?|cutting-edge|holistic|world-class|unparalleled)\b/gi,
  },
  {
    id: "savvin-trailing-periods",
    category: "prose",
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

function audit(content: string, mode: Mode) {
  const lines = content.split(/\r?\n/)
  const violations: Violation[] = []
  let errors = 0
  let warnings = 0

  for (const rule of RULES) {
    if (mode !== "all" && rule.category !== "all" && rule.category !== mode) continue
    rule.pattern.lastIndex = 0
    for (let i = 0; i < lines.length; i++) {
      for (const m of lines[i].matchAll(rule.pattern)) {
        violations.push({
          ruleId: rule.id,
          severity: rule.severity,
          title: rule.title,
          line: i + 1,
          match: m[0],
          remediation: rule.remediation,
        })
        if (rule.severity === "error") errors++
        else warnings++
      }
    }
  }

  const score = Math.max(0, 100 - errors * 10 - warnings * 4)
  return { score, violations }
}

function refactor(content: string, mode: Mode) {
  let out = content
  const changes: string[] = []

  const emojiRe = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu
  if (emojiRe.test(out)) {
    out = out.replace(emojiRe, "").replace(/\s{2,}/g, " ")
    changes.push("Stripped decorative emojis")
  }

  if (mode !== "prose") {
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
  }

  if (mode !== "ui") {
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
  }

  return { refactored: out, changes }
}

export const UnslopCommand = cmd({
  command: "unslop <target>",
  describe: "audit or auto-refactor UI code and prose using the 4-repo Unslop Craft engine",
  builder: (yargs) =>
    yargs
      .positional("target", {
        describe: "File path to audit or refactor",
        type: "string",
        demandOption: true,
      })
      .option("fix", {
        describe: "Apply clean craft refactors back to file",
        type: "boolean",
        default: false,
      })
      .option("mode", {
        describe: "Audit focus mode (ui | prose | all)",
        choices: ["ui", "prose", "all"] as const,
        default: "all" as const,
      }),
  async handler(args) {
    const targetPath = path.resolve(args.target)
    if (!fs.existsSync(targetPath)) {
      process.stderr.write(`Target not found: ${targetPath}\n`)
      process.exitCode = 1
      return
    }
    const content = fs.readFileSync(targetPath, "utf-8")
    const mode = args.mode as Mode
    const before = audit(content, mode)

    if (!args.fix) {
      process.stdout.write(`Onyx Unslop Craft Score: ${before.score}/100 (${before.violations.length} violations)\n`)
      for (const v of before.violations) {
        process.stdout.write(`  Line ${v.line} [${v.severity}] ${v.title}: "${v.match}" -> ${v.remediation}\n`)
      }
      if (before.violations.length > 0) process.exitCode = 1
      return
    }

    const { refactored, changes } = refactor(content, mode)
    const after = audit(refactored, mode)
    fs.writeFileSync(targetPath, refactored, "utf-8")
    process.stdout.write(`Unslopped ${targetPath}: ${before.score}/100 -> ${after.score}/100\n`)
    for (const c of changes) {
      process.stdout.write(`  - ${c}\n`)
    }
  },
})
