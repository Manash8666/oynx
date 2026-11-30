/**
 * Core type definitions for Onyx Unslop Engine.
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
  pattern?: RegExp;
}

export interface SlopViolation {
  id: string;
  ruleId: string;
  category: SlopCategory;
  severity: SlopSeverity;
  source: RuleSource;
  title: string;
  message: string;
  line?: number;
  column?: number;
  match?: string;
  replacementSuggestion?: string;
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
  score: number; // 0 - 100 (100 = flawless craft)
  clean: boolean;
  violations: SlopViolation[];
  stats: UnslopAuditStats;
  recommendations: string[];
}

export interface UnslopRefactorOptions {
  mode?: 'ui' | 'prose' | 'all';
  preset?: 'onyx-craft' | 'linear-dark' | 'vercel-monochrome' | 'teenage-engineering';
  removeEmojis?: boolean;
  normalizeRadii?: boolean;
  stripHypeAdjectives?: boolean;
  fixTrailingPeriods?: boolean;
  fixAllcaps?: boolean;
}

export interface UnslopRefactorResult {
  original: string;
  refactored: string;
  diffsApplied: number;
  changes: string[];
  initialScore: number;
  finalScore: number;
}

export interface DesignPreset {
  id: string;
  name: string;
  source: RuleSource;
  description: string;
  accent: string;
  surface: string[];
  radii: {
    control: string;
    card: string;
    panel: string;
  };
  typography: {
    fontSans: string;
    fontMono: string;
  };
}
