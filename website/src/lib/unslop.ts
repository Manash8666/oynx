/**
 * Onyx Unslop Engine (Client-Side WebApp Integration)
 * Synthesized from:
 * - heydamir/unslop (9-pass craft method)
 * - erkamyaman/unslop-anything (tells, treatments, design tokens)
 * - asavvin-pixel/unslop (19-category prose blacklist and copywriting craft)
 * - avivgerz-hue/unslop (design system analyzer, presets, WCAG contrast)
 */

export type SlopCategory =
  | 'typography'
  | 'color'
  | 'spacing'
  | 'radii'
  | 'motion'
  | 'emoji'
  | 'prose_blacklist'
  | 'prose_structure'
  | 'prose_tone';

export type SlopSeverity = 'error' | 'warning' | 'info';
export type RuleSource = 'heydamir' | 'erkamyaman' | 'asavvin' | 'avivgerz';

export interface SlopRule {
  id: string;
  category: SlopCategory;
  severity: SlopSeverity;
  source: RuleSource;
  title: string;
  description: string;
  remediation: string;
  pattern: RegExp;
}

export interface SlopViolation {
  id: string;
  ruleId: string;
  category: SlopCategory;
  severity: SlopSeverity;
  source: RuleSource;
  title: string;
  message: string;
  line: number;
  column: number;
  match: string;
  replacementSuggestion: string;
}

export interface UnslopAuditStats {
  totalViolations: number;
  errors: number;
  warnings: number;
  emojisFound: number;
  neonGlowsFound: number;
  buzzwordsFound: number;
  typographyIssues: number;
  radiiIssues: number;
  proseIssues: number;
}

export interface UnslopAuditReport {
  score: number;
  clean: boolean;
  violations: SlopViolation[];
  stats: UnslopAuditStats;
  recommendations: string[];
}

export interface UnslopRefactorResult {
  original: string;
  refactored: string;
  diffsApplied: number;
  changes: string[];
  initialScore: number;
  finalScore: number;
}

export const UNSLOP_RULES: SlopRule[] = [
  // --- Heydamir 9-Pass UI Craft Rules ---
  {
    id: 'damir-color-glow',
    category: 'color',
    severity: 'error',
    source: 'heydamir',
    title: 'Neon dropshadow or ambient colored glow',
    description: 'Neon glows, ambient backlights, and colored drop shadows degrade interface clarity.',
    remediation: 'Use subtle 1px hairline borders (border-white/[0.08]) and crisp neutral surface steps.',
    pattern: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g,
  },
  {
    id: 'damir-color-gradient-text',
    category: 'color',
    severity: 'error',
    source: 'heydamir',
    title: 'Gradient text mask',
    description: 'Rainbow or multi-stop gradient text (bg-clip-text text-transparent) creates visual fatigue.',
    remediation: 'Use solid high-contrast foreground typography (text-white or text-zinc-100).',
    pattern: /bg-clip-text\s+text-transparent/g,
  },
  {
    id: 'damir-radii-pill-container',
    category: 'radii',
    severity: 'warning',
    source: 'heydamir',
    title: 'Pill radius on rectangular container or card',
    description: 'rounded-full on structural cards or rectangular containers looks generic and consumes extra whitespace.',
    remediation: 'Use 8px (rounded-lg) for controls, 12px (rounded-xl) for cards, and 16px (rounded-2xl) for modal viewports.',
    pattern: /(?:card|container|panel)[^"'>]*rounded-full/g,
  },
  {
    id: 'damir-motion-looping',
    category: 'motion',
    severity: 'warning',
    source: 'heydamir',
    title: 'Looping animation on static status element',
    description: 'Constant animate-pulse or animate-bounce creates visual distraction without providing new information.',
    remediation: 'Reserve animation for active asynchronous loading states or user interaction responses.',
    pattern: /animate-(?:pulse|bounce|spin)/g,
  },
  {
    id: 'damir-typography-allcaps',
    category: 'typography',
    severity: 'warning',
    source: 'heydamir',
    title: 'All-caps tracked shouting',
    description: 'UPPERCASE text with tracking-widest reduces reading speed and creates unnecessary visual volume.',
    remediation: 'Use sentence case for headings, buttons, and badges. Reserve uppercase only for standard acronyms.',
    pattern: /(?:tracking-widest|tracking-wider)\s+uppercase/g,
  },

  // --- Erkamyaman Unslop Anything Tells ---
  {
    id: 'erkam-emoji-labels',
    category: 'emoji',
    severity: 'error',
    source: 'erkamyaman',
    title: 'Emoji in interface label, button, or file tree',
    description: 'Decorative emojis (⚡, 🚀, 🛡️, 🧪, 📂, 🧠) look informal and degrade professional tooling credibility.',
    remediation: 'Replace emojis with semantic 14-16px line icons from Lucide or quiet typography.',
    pattern: /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
  },
  {
    id: 'erkam-purple-gradient-template',
    category: 'color',
    severity: 'error',
    source: 'erkamyaman',
    title: 'Indigo/Violet generic AI template gradient',
    description: 'Generic purple/violet gradients (from-indigo-500 to-purple-600) signal unstyled AI boilerplate.',
    remediation: 'Use a monochrome graphite ramp with a single intentional accent (#d8ff38 Volt).',
    pattern: /(?:from-indigo-\d+|from-purple-\d+|to-violet-\d+|bg-indigo-600\/30)/g,
  },

  // --- Alex Savvin 19-Category Prose Blacklist ---
  {
    id: 'savvin-hype-adjectives',
    category: 'prose_blacklist',
    severity: 'error',
    source: 'asavvin',
    title: 'Promotional hype adjective or empty buzzword',
    description: 'Hyperbolic marketing fluff undermines technical authority and creates user skepticism.',
    remediation: 'Replace empty adjectives with concrete, verifiable specifications and benchmarks.',
    pattern: /\b(?:game-changing|revolutionary|seamlessly|turbocharge|supercharge|unleash|effortlessly|dive into|delve|powerhouse|bespoke|synergy|paradigm shift|next-gen(?:eration)?|cutting-edge|holistic|world-class|unparalleled)\b/gi,
  },
  {
    id: 'savvin-trailing-periods',
    category: 'prose_structure',
    severity: 'error',
    source: 'asavvin',
    title: 'Trailing period on title, header, or hero headline',
    description: 'Headings, hero titles, and card headers should not end with a period.',
    remediation: 'Remove trailing period from the heading string.',
    pattern: /<h[1-6][^>]*>[^<]*\.\s*<\/h[1-6]>/gi,
  },
  {
    id: 'savvin-negative-parallelism',
    category: 'prose_tone',
    severity: 'warning',
    source: 'asavvin',
    title: 'Negative parallelism phrasing',
    description: 'Formulas like "Not just X, it\'s Y" or "Don\'t just code, craft" sound clichéd and formulaic.',
    remediation: 'State what the product actually does directly without the synthetic contrast setup.',
    pattern: /\b(?:not just|don't just)\s+[^,.]+,\s*(?:it's|we|an?)\b/gi,
  },
  {
    id: 'savvin-fake-empathy',
    category: 'prose_tone',
    severity: 'warning',
    source: 'asavvin',
    title: 'Conversational filler or fake empathy',
    description: 'Phrases like "Whether you are a developer or..." and "Look no further" waste reader attention.',
    remediation: 'Lead immediately with the core technical value proposition or capability.',
    pattern: /\b(?:whether you are|look no further|in today's fast-paced world)\b/gi,
  },
  {
    id: 'savvin-rhetorical-question',
    category: 'prose_structure',
    severity: 'warning',
    source: 'asavvin',
    title: 'Rhetorical question in marketing copy',
    description: 'Asking the reader questions ("Ready to take your code to the next level?") feels like telemarketing.',
    remediation: 'Use direct, declarative statements about features and workflows.',
    pattern: /\b(?:ready to|tired of|want to|looking for)\s+[^?]+\?/gi,
  },

  // --- Aviv Gerz Design System Rules ---
  {
    id: 'aviv-hairline-border',
    category: 'radii',
    severity: 'info',
    source: 'avivgerz',
    title: 'Coarse border opacity',
    description: 'Borders heavier than border-white/[0.1] create boxy visual clutter.',
    remediation: 'Use refined hairline border classes: border-white/[0.08] or border-white/[0.06].',
    pattern: /border-2\s+border-zinc-[6-8]00/g,
  },
];

export const DESIGN_PRESETS = [
  {
    id: 'onyx-craft',
    name: 'Onyx Graphite & Volt',
    source: 'heydamir',
    description: 'Precision engineering aesthetic with an ink/graphite neutral ramp and single #d8ff38 Volt accent.',
    accent: '#d8ff38',
    surface: '#0b0e14',
    border: 'border-white/[0.08]',
  },
  {
    id: 'linear-dark',
    name: 'Linear Dark Precision',
    source: 'avivgerz',
    description: 'Restrained graphite dark mode with micro-borders and zero saturated drop shadows.',
    accent: '#5e6ad2',
    surface: '#0f1011',
    border: 'border-white/[0.06]',
  },
  {
    id: 'vercel-monochrome',
    name: 'Vercel High-Contrast Monochrome',
    source: 'avivgerz',
    description: 'Pure black and white with geometric grid alignment and zero chromatic saturation.',
    accent: '#ffffff',
    surface: '#0a0a0a',
    border: 'border-zinc-800',
  },
  {
    id: 'teenage-engineering',
    name: 'Teenage Engineering Hardware',
    source: 'heydamir',
    description: 'Industrial hardware design with tabular figures, monospace labels, and tactical contrast.',
    accent: '#ff4400',
    surface: '#181818',
    border: 'border-zinc-700',
  },
];

const PROSE_BUZZWORD_REPLACEMENTS: Record<string, string> = {
  'game-changing': 'high-performance',
  'revolutionary': 'deterministic',
  'seamlessly': 'directly',
  'supercharge': 'accelerate',
  'supercharged': 'accelerated',
  'turbocharge': 'optimize',
  'unleash': 'deploy',
  'effortlessly': 'automatically',
  'delve into': 'inspect',
  'dive into': 'inspect',
  'delve': 'inspect',
  'powerhouse': 'engine',
  'bespoke': 'dedicated',
  'synergy': 'coordination',
  'paradigm shift': 'architectural upgrade',
  'cutting-edge': 'modern',
  'next-gen': 'modern',
  'next-generation': 'modern',
  'holistic': 'comprehensive',
  'world-class': 'production-grade',
  'unparalleled': 'verified',
};

export function auditSlop(content: string): UnslopAuditReport {
  const violations: SlopViolation[] = [];
  const lines = content.split(/\r?\n/);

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
  };

  for (const rule of UNSLOP_RULES) {
    rule.pattern.lastIndex = 0;
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx];
      const matches = Array.from(line.matchAll(rule.pattern));

      for (const m of matches) {
        const matchText = m[0];
        const col = (m.index ?? 0) + 1;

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
        });

        stats.totalViolations++;
        if (rule.severity === 'error') stats.errors++;
        if (rule.severity === 'warning') stats.warnings++;
        if (rule.category === 'emoji') stats.emojisFound++;
        if (rule.id === 'damir-color-glow') stats.neonGlowsFound++;
        if (rule.id === 'savvin-hype-adjectives') stats.buzzwordsFound++;
        if (rule.category === 'typography') stats.typographyIssues++;
        if (rule.category === 'radii') stats.radiiIssues++;
        if (rule.category.startsWith('prose')) stats.proseIssues++;
      }
    }
  }

  const penalty = stats.errors * 10 + stats.warnings * 4;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  const recommendations: string[] = [];
  if (stats.emojisFound > 0) {
    recommendations.push(
      `Remove ${stats.emojisFound} decorative emoji(s) from buttons and headers; replace with 16px Lucide line icons.`
    );
  }
  if (stats.neonGlowsFound > 0) {
    recommendations.push(
      `Strip ${stats.neonGlowsFound} neon drop-shadow glow(s); replace with border-white/[0.08] hairline borders.`
    );
  }
  if (stats.buzzwordsFound > 0) {
    recommendations.push(
      `Replace ${stats.buzzwordsFound} promotional buzzword(s) with verifiable engineering specifications.`
    );
  }
  if (stats.typographyIssues > 0) {
    recommendations.push(
      'Convert all-caps tracked shouting to sentence case with tabular numerals.'
    );
  }
  if (recommendations.length === 0 && violations.length === 0) {
    recommendations.push('Code and copy adhere fully to the 9-Pass Craft and 19-Blacklist standards.');
  }

  return {
    score,
    clean: violations.length === 0,
    violations,
    stats,
    recommendations,
  };
}

export function refactorSlop(content: string, mode: 'ui' | 'prose' | 'all' = 'all'): UnslopRefactorResult {
  const initialAudit = auditSlop(content);
  let result = content;
  const changes: string[] = [];

  const shouldDoUI = mode !== 'prose';
  const shouldDoProse = mode !== 'ui';

  // 1. Emoji Removal
  const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
  if (emojiRegex.test(result)) {
    result = result.replace(emojiRegex, '').replace(/\s{2,}/g, ' ');
    changes.push('Stripped decorative emojis from labels, headers, and buttons');
  }

  if (shouldDoUI) {
    // 2. Neon Glow & Shadow Stripping
    const glowRegex = /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g;
    if (glowRegex.test(result)) {
      result = result.replace(glowRegex, 'shadow-sm border border-white/[0.08]');
      changes.push('Replaced neon box-shadow glows with subtle hairline borders (border-white/[0.08])');
    }

    // 3. Gradient Text Elimination
    const gradientTextRegex = /bg-clip-text\s+text-transparent\s+bg-gradient-to-[^\s"'>]+/g;
    if (gradientTextRegex.test(result)) {
      result = result.replace(gradientTextRegex, 'text-white font-semibold');
      changes.push('Eliminated gradient text masks; converted to solid high-contrast foreground');
    }

    // 4. Purple/Indigo Template Elimination
    const purpleClassRegex = /(?:bg-indigo-600\/30|text-indigo-300|border-indigo-400)/g;
    if (purpleClassRegex.test(result)) {
      result = result
        .replace(/bg-indigo-600\/30/g, 'bg-white/[0.08]')
        .replace(/text-indigo-300/g, 'text-zinc-200')
        .replace(/border-indigo-400/g, 'border-white/[0.1]');
      changes.push('Normalized purple/indigo template styling to clean graphite surface steps');
    }

    // 5. Radii Normalization on Containers
    const pillContainerRegex = /(<(?:div|section|aside)[^>]*class(?:Name)?=["'][^"']*?)\brounded-full\b([^"']*?["'])/g;
    if (pillContainerRegex.test(result)) {
      result = result.replace(pillContainerRegex, '$1rounded-xl$2');
      changes.push('Normalized pill radii (rounded-full) on containers to structured 12px card radii (rounded-xl)');
    }

    // 6. Looping Animation Restraint
    const loopingPulseRegex = /\banimate-pulse\b(?![^<]*\bloading\b)/g;
    if (loopingPulseRegex.test(result)) {
      result = result.replace(loopingPulseRegex, '');
      changes.push('Restrained looping animate-pulse animations on static status indicators');
    }

    // 7. All-Caps Tracking Normalization
    const allcapsRegex = /\b(?:tracking-widest|tracking-wider)\s+uppercase\b/g;
    if (allcapsRegex.test(result)) {
      result = result.replace(allcapsRegex, 'font-mono tracking-wide');
      changes.push('Normalized all-caps tracked shouting to calm monospace formatting');
    }
  }

  if (shouldDoProse) {
    // 8. Trailing Period Removal on Headings
    const headingPeriodRegex = /(<h[1-6][^>]*>)([^<]*?)\.\s*(<\/h[1-6]>)/gi;
    if (headingPeriodRegex.test(result)) {
      result = result.replace(headingPeriodRegex, '$1$2$3');
      changes.push('Removed trailing periods from headings and titles');
    }

    // 9. Buzzwords & Hype Substitutions
    let buzzwordsReplaced = 0;
    for (const [slopWord, replacement] of Object.entries(PROSE_BUZZWORD_REPLACEMENTS)) {
      const wordRegex = new RegExp(`\\b${slopWord}\\b`, 'gi');
      if (wordRegex.test(result)) {
        result = result.replace(wordRegex, (matched) => {
          buzzwordsReplaced++;
          if (matched[0] === matched[0].toUpperCase()) {
            return replacement.charAt(0).toUpperCase() + replacement.slice(1);
          }
          return replacement;
        });
      }
    }
    if (buzzwordsReplaced > 0) {
      changes.push(`Substituted ${buzzwordsReplaced} promotional hype word(s) with concrete technical equivalents`);
    }
  }

  const finalAudit = auditSlop(result);

  return {
    original: content,
    refactored: result,
    diffsApplied: changes.length,
    changes,
    initialScore: initialAudit.score,
    finalScore: finalAudit.score,
  };
}
