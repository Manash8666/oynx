/**
 * Onyx Unslop Engine (SolidJS Console & Desktop WebApp Subsystem)
 * Synthesized from:
 * - heydamir/unslop (9-pass UI craft method)
 * - erkamyaman/unslop-anything (AI tells & visual treatments)
 * - asavvin-pixel/unslop (19-category prose blacklist)
 * - avivgerz-hue/unslop (Design system presets & WCAG contrast tokens)
 */

export type SlopCategory =
  | "typography"
  | "color"
  | "spacing"
  | "radii"
  | "motion"
  | "emoji"
  | "prose_blacklist"
  | "prose_structure"
  | "prose_tone"

export type SlopSeverity = "error" | "warning" | "info"
export type RuleSource = "heydamir" | "erkamyaman" | "asavvin" | "avivgerz"

export interface SlopRule {
  id: string
  category: SlopCategory
  severity: SlopSeverity
  source: RuleSource
  title: string
  description: string
  remediation: string
  pattern: RegExp
}

export interface SlopViolation {
  id: string
  ruleId: string
  category: SlopCategory
  severity: SlopSeverity
  source: RuleSource
  title: string
  message: string
  line: number
  column: number
  match: string
  replacementSuggestion: string
}

export interface UnslopAuditStats {
  totalViolations: number
  errors: number
  warnings: number
  emojisFound: number
  neonGlowsFound: number
  buzzwordsFound: number
  typographyIssues: number
  radiiIssues: number
  proseIssues: number
}

export interface UnslopAuditReport {
  score: number
  clean: boolean
  violations: SlopViolation[]
  stats: UnslopAuditStats
  recommendations: string[]
}

export interface UnslopRefactorResult {
  original: string
  refactored: string
  diffsApplied: number
  changes: string[]
  initialScore: number
  finalScore: number
}

export const UNSLOP_RULES: SlopRule[] = [
  {
    id: "damir-color-glow",
    category: "color",
    severity: "error",
    source: "heydamir",
    title: "Neon dropshadow or ambient colored glow",
    description: "Neon glows, ambient backlights, and colored drop shadows degrade interface clarity.",
    remediation: "Use subtle 1px hairline borders (border-white/[0.08]) and crisp neutral surface steps.",
    pattern: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g,
  },
  {
    id: "damir-color-gradient-text",
    category: "color",
    severity: "error",
    source: "heydamir",
    title: "Gradient text mask",
    description: "Multi-stop gradient text (bg-clip-text text-transparent) creates visual fatigue.",
    remediation: "Use solid high-contrast foreground typography (text-white or text-zinc-100).",
    pattern: /bg-clip-text\s+text-transparent/g,
  },
  {
    id: "damir-radii-pill-container",
    category: "radii",
    severity: "warning",
    source: "heydamir",
    title: "Pill radius on rectangular container or card",
    description: "rounded-full on structural cards or rectangular containers looks generic and consumes extra space.",
    remediation: "Use 8px (rounded-lg) for controls, 12px (rounded-xl) for cards, and 16px (rounded-2xl) for modals.",
    pattern: /(?:card|container|panel)[^"'>]*rounded-full/g,
  },
  {
    id: "damir-motion-looping",
    category: "motion",
    severity: "warning",
    source: "heydamir",
    title: "Looping animation on static status element",
    description: "Constant animate-pulse or animate-bounce creates visual distraction without conveying state change.",
    remediation: "Reserve motion for active asynchronous loading or direct user response.",
    pattern: /animate-(?:pulse|bounce|spin)/g,
  },
  {
    id: "damir-typography-allcaps",
    category: "typography",
    severity: "warning",
    source: "heydamir",
    title: "All-caps tracked shouting",
    description: "UPPERCASE text with tracking-widest reduces reading speed.",
    remediation: "Use sentence case for headings, buttons, and badges.",
    pattern: /(?:tracking-widest|tracking-wider)\s+uppercase/g,
  },
  {
    id: "erkam-emoji-labels",
    category: "emoji",
    severity: "error",
    source: "erkamyaman",
    title: "Emoji in interface label, button, or file tree",
    description: "Decorative emojis degrade professional tooling hierarchy.",
    remediation: "Replace emojis with 14-16px SVG vector icons or quiet monospace labels.",
    pattern: /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
  },
  {
    id: "erkam-purple-gradient-template",
    category: "color",
    severity: "error",
    source: "erkamyaman",
    title: "Indigo/Violet generic AI template gradient",
    description: "Generic purple/violet gradients signal unstyled AI boilerplate.",
    remediation: "Use a graphite neutral ramp with a single intentional accent (#d8ff38 Volt).",
    pattern: /(?:from-indigo-\d+|from-purple-\d+|to-violet-\d+|bg-indigo-600\/30)/g,
  },
  {
    id: "savvin-hype-adjectives",
    category: "prose_blacklist",
    severity: "error",
    source: "asavvin",
    title: "Promotional hype adjective or empty buzzword",
    description: "Hyperbolic marketing fluff undermines technical authority.",
    remediation: "Replace empty adjectives with concrete specifications and benchmarks.",
    pattern:
      /\b(?:game-changing|revolutionary|seamlessly|turbocharge|supercharge|unleash|effortlessly|dive into|delve|powerhouse|bespoke|synergy|paradigm shift|next-gen(?:eration)?|cutting-edge|holistic|world-class|unparalleled)\b/gi,
  },
  {
    id: "savvin-trailing-periods",
    category: "prose_structure",
    severity: "error",
    source: "asavvin",
    title: "Trailing period on heading or title",
    description: "Headings, hero titles, and card headers should not end with a period.",
    remediation: "Remove trailing period from the heading text.",
    pattern: /<h[1-6][^>]*>[^<]*\.\s*<\/h[1-6]>/gi,
  },
  {
    id: "savvin-negative-parallelism",
    category: "prose_tone",
    severity: "warning",
    source: "asavvin",
    title: "Negative parallelism phrasing",
    description: 'Formulas like "Not just X, it is Y" sound cliched and synthetic.',
    remediation: "State what the system directly does without synthetic setup.",
    pattern: /\b(?:not just|don't just)\s+[^,.]+,\s*(?:it's|we|an?)\b/gi,
  },
  {
    id: "savvin-fake-empathy",
    category: "prose_tone",
    severity: "warning",
    source: "asavvin",
    title: "Conversational filler or fake empathy",
    description: 'Phrases like "Whether you are..." or "Look no further" waste reader attention.',
    remediation: "Lead directly with technical capabilities.",
    pattern: /\b(?:whether you are|look no further|in today's fast-paced world)\b/gi,
  },
  {
    id: "savvin-rhetorical-question",
    category: "prose_structure",
    severity: "warning",
    source: "asavvin",
    title: "Rhetorical question in technical copy",
    description: "Asking rhetorical sales questions breaks engineering documentation tone.",
    remediation: "Use direct declarative statements.",
    pattern: /\b(?:ready to|tired of|want to|looking for)\s+[^?]+\?/gi,
  },
  {
    id: "aviv-hairline-border",
    category: "radii",
    severity: "info",
    source: "avivgerz",
    title: "Coarse border opacity",
    description: "Heavy 2px borders create boxy visual clutter.",
    remediation: "Use refined 1px hairline borders: border-white/[0.08].",
    pattern: /border-2\s+border-zinc-[6-8]00/g,
  },
]

export const DESIGN_PRESETS = [
  {
    id: "onyx-craft",
    name: "Onyx Graphite & Volt",
    source: "heydamir",
    accent: "#d8ff38",
    surface: "#0b0e14",
  },
  {
    id: "linear-dark",
    name: "Linear Dark Precision",
    source: "avivgerz",
    accent: "#5e6ad2",
    surface: "#0f1011",
  },
  {
    id: "vercel-monochrome",
    name: "Vercel High-Contrast Monochrome",
    source: "avivgerz",
    accent: "#ffffff",
    surface: "#0a0a0a",
  },
  {
    id: "teenage-engineering",
    name: "Teenage Engineering Hardware",
    source: "heydamir",
    accent: "#ff4400",
    surface: "#181818",
  },
] as const

const PROSE_BUZZWORD_REPLACEMENTS: Record<string, string> = {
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

export function auditSlop(content: string): UnslopAuditReport {
  const violations: SlopViolation[] = []
  const lines = content.split(/\r?\n/)

  const stats: UnslopAuditStats = {
    totalViolations: 0,
    errors: 0,
    warnings: 0,
    emojisFound: 0,
    neonGlowsFound: 0,
    buzzwordsFound: 0,
    typographyIssues: 0,
    radiiIssues: 0,
    proseIssues: 0,
  }

  for (const rule of UNSLOP_RULES) {
    rule.pattern.lastIndex = 0
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx]
      const matches = Array.from(line.matchAll(rule.pattern))

      for (const m of matches) {
        const matchText = m[0]
        const col = (m.index ?? 0) + 1

        violations.push({
          id: `${rule.id}-${lineIdx + 1}-${col}`,
          ruleId: rule.id,
          category: rule.category,
          severity: rule.severity,
          source: rule.source,
          title: rule.title,
          message: `${rule.description} Found "${matchText}" at line ${lineIdx + 1}.`,
          line: lineIdx + 1,
          column: col,
          match: matchText,
          replacementSuggestion: rule.remediation,
        })

        stats.totalViolations++
        if (rule.severity === "error") stats.errors++
        if (rule.severity === "warning") stats.warnings++
        if (rule.category === "emoji") stats.emojisFound++
        if (rule.id === "damir-color-glow") stats.neonGlowsFound++
        if (rule.id === "savvin-hype-adjectives") stats.buzzwordsFound++
        if (rule.category === "typography") stats.typographyIssues++
        if (rule.category === "radii") stats.radiiIssues++
        if (rule.category.startsWith("prose")) stats.proseIssues++
      }
    }
  }

  const penalty = stats.errors * 10 + stats.warnings * 4
  const score = Math.max(0, Math.min(100, 100 - penalty))

  const recommendations: string[] = []
  if (stats.emojisFound > 0) {
    recommendations.push(`Remove ${stats.emojisFound} decorative emoji(s); replace with SVG vector icons.`)
  }
  if (stats.neonGlowsFound > 0) {
    recommendations.push(`Strip ${stats.neonGlowsFound} neon glow shadow(s); use border-white/[0.08].`)
  }
  if (stats.buzzwordsFound > 0) {
    recommendations.push(`Replace ${stats.buzzwordsFound} promotional buzzword(s) with measurable specifications.`)
  }
  if (stats.typographyIssues > 0) {
    recommendations.push("Convert all-caps tracked shouting to calm sentence case.")
  }
  if (recommendations.length === 0 && violations.length === 0) {
    recommendations.push("Code and copy adhere to the 9-Pass Craft and 19-Blacklist standards.")
  }

  return {
    score,
    clean: violations.length === 0,
    violations,
    stats,
    recommendations,
  }
}

export function refactorSlop(content: string, mode: "ui" | "prose" | "all" = "all"): UnslopRefactorResult {
  const initialAudit = auditSlop(content)
  let result = content
  const changes: string[] = []

  const shouldDoUI = mode !== "prose"
  const shouldDoProse = mode !== "ui"

  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu
  if (emojiRegex.test(result)) {
    result = result.replace(emojiRegex, "").replace(/\s{2,}/g, " ")
    changes.push("Stripped decorative emojis from labels, headers, and buttons")
  }

  if (shouldDoUI) {
    const glowRegex = /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g
    if (glowRegex.test(result)) {
      result = result.replace(glowRegex, "shadow-sm border border-white/[0.08]")
      changes.push("Replaced neon box-shadow glows with hairline borders (border-white/[0.08])")
    }

    const gradientTextRegex = /bg-clip-text\s+text-transparent\s+bg-gradient-to-[^\s"'>]+/g
    if (gradientTextRegex.test(result)) {
      result = result.replace(gradientTextRegex, "text-white font-semibold")
      changes.push("Eliminated gradient text masks; converted to solid foreground color")
    }

    const purpleClassRegex = /(?:bg-indigo-600\/30|text-indigo-300|border-indigo-400)/g
    if (purpleClassRegex.test(result)) {
      result = result
        .replace(/bg-indigo-600\/30/g, "bg-white/[0.08]")
        .replace(/text-indigo-300/g, "text-zinc-200")
        .replace(/border-indigo-400/g, "border-white/[0.1]")
      changes.push("Replaced purple/indigo template colors with graphite surface tokens")
    }

    const pillContainerRegex = /(<(?:div|section|aside)[^>]*class(?:Name)?=["'][^"']*?)\brounded-full\b([^"']*?["'])/g
    if (pillContainerRegex.test(result)) {
      result = result.replace(pillContainerRegex, "$1rounded-xl$2")
      changes.push("Normalized pill radii on structural containers to 12px card radii")
    }

    const loopingPulseRegex = /\banimate-pulse\b(?![^<]*\bloading\b)/g
    if (loopingPulseRegex.test(result)) {
      result = result.replace(loopingPulseRegex, "")
      changes.push("Removed looping animate-pulse on static indicators")
    }

    const allcapsRegex = /\b(?:tracking-widest|tracking-wider)\s+uppercase\b/g
    if (allcapsRegex.test(result)) {
      result = result.replace(allcapsRegex, "font-mono tracking-wide")
      changes.push("Normalized all-caps tracked shouting to monospace formatting")
    }
  }

  if (shouldDoProse) {
    const headingPeriodRegex = /(<h[1-6][^>]*>)([^<]*?)\.\s*(<\/h[1-6]>)/gi
    if (headingPeriodRegex.test(result)) {
      result = result.replace(headingPeriodRegex, "$1$2$3")
      changes.push("Removed trailing periods from headings")
    }

    let buzzwordsReplaced = 0
    for (const [slopWord, replacement] of Object.entries(PROSE_BUZZWORD_REPLACEMENTS)) {
      const wordRegex = new RegExp(`\\b${slopWord}\\b`, "gi")
      if (wordRegex.test(result)) {
        result = result.replace(wordRegex, (matched) => {
          buzzwordsReplaced++
          if (matched[0] === matched[0].toUpperCase()) {
            return replacement.charAt(0).toUpperCase() + replacement.slice(1)
          }
          return replacement
        })
      }
    }
    if (buzzwordsReplaced > 0) {
      changes.push(`Replaced ${buzzwordsReplaced} promotional hype word(s) with technical equivalents`)
    }
  }

  const finalAudit = auditSlop(result)

  return {
    original: content,
    refactored: result,
    diffsApplied: changes.length,
    changes,
    initialScore: initialAudit.score,
    finalScore: finalAudit.score,
  }
}
