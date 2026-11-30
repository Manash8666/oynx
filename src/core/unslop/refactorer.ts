import type { UnslopRefactorOptions, UnslopRefactorResult } from './types.js';
import { auditSlop } from './detector.js';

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

/**
 * Executes a deterministic 9-Pass UI craft refactor and 19-category prose unslop transformation.
 */
export function refactorSlop(content: string, options: UnslopRefactorOptions = {}): UnslopRefactorResult {
  const initialAudit = auditSlop(content);
  let result = content;
  const changes: string[] = [];

  const shouldDoUI = options.mode !== 'prose';
  const shouldDoProse = options.mode !== 'ui';

  // --- PASS 1: EMOJI REMOVAL (UI & Content) ---
  if (options.removeEmojis !== false) {
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu;
    if (emojiRegex.test(result)) {
      result = result.replace(emojiRegex, '');
      // Clean up orphaned spaces caused by emoji removal
      result = result.replace(/\s{2,}/g, ' ');
      changes.push('Stripped decorative emojis from labels, headers, and buttons');
    }
  }

  if (shouldDoUI) {
    // --- PASS 2: NEON GLOW & SHADOW STRIPPING ---
    const glowRegex = /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g;
    if (glowRegex.test(result)) {
      result = result.replace(glowRegex, 'shadow-sm border border-white/[0.08]');
      changes.push('Replaced neon box-shadow glows with subtle hairline borders (border-white/[0.08])');
    }

    // --- PASS 3: GRADIENT TEXT ELIMINATION ---
    const gradientTextRegex = /bg-clip-text\s+text-transparent\s+bg-gradient-to-[^\s"'>]+/g;
    if (gradientTextRegex.test(result)) {
      result = result.replace(gradientTextRegex, 'text-white font-semibold');
      changes.push('Eliminated gradient text masks; converted to solid high-contrast foreground');
    }

    // --- PASS 4: PURPLE/INDIGO AI TEMPLATE ELIMINATION ---
    const purpleClassRegex = /(?:bg-indigo-600\/30|text-indigo-300|border-indigo-400)/g;
    if (purpleClassRegex.test(result)) {
      result = result
        .replace(/bg-indigo-600\/30/g, 'bg-white/[0.08]')
        .replace(/text-indigo-300/g, 'text-zinc-200')
        .replace(/border-indigo-400/g, 'border-white/[0.1]');
      changes.push('Normalized purple/indigo template styling to clean graphite surface steps');
    }

    // --- PASS 5: RADII NORMALIZATION ON CONTAINERS ---
    if (options.normalizeRadii !== false) {
      const pillContainerRegex = /(<(?:div|section|aside)[^>]*class(?:Name)?=["'][^"']*?)\brounded-full\b([^"']*?["'])/g;
      if (pillContainerRegex.test(result)) {
        result = result.replace(pillContainerRegex, '$1rounded-xl$2');
        changes.push('Normalized pill radii (rounded-full) on containers to structured 12px card radii (rounded-xl)');
      }
    }

    // --- PASS 6: LOOPING ANIMATION RESTRAINT ---
    const loopingPulseRegex = /\banimate-pulse\b(?![^<]*\bloading\b)/g;
    if (loopingPulseRegex.test(result)) {
      result = result.replace(loopingPulseRegex, '');
      changes.push('Restrained looping animate-pulse animations on static status indicators');
    }

    // --- PASS 7: ALL-CAPS TRACKING NORMALIZATION ---
    if (options.fixAllcaps !== false) {
      const allcapsRegex = /\b(?:tracking-widest|tracking-wider)\s+uppercase\b/g;
      if (allcapsRegex.test(result)) {
        result = result.replace(allcapsRegex, 'font-mono tracking-wide');
        changes.push('Normalized all-caps tracked shouting to calm monospace formatting');
      }
    }
  }

  if (shouldDoProse) {
    // --- PASS 8: TRAILING PERIOD REMOVAL ON HEADINGS ---
    if (options.fixTrailingPeriods !== false) {
      const headingPeriodRegex = /(<h[1-6][^>]*>)([^<]*?)\.\s*(<\/h[1-6]>)/gi;
      if (headingPeriodRegex.test(result)) {
        result = result.replace(headingPeriodRegex, '$1$2$3');
        changes.push('Removed trailing periods from headings and titles');
      }
    }

    // --- PASS 9: SAVVIN 19-CATEGORY PROSE BLACKLIST FIXES ---
    if (options.stripHypeAdjectives !== false) {
      let buzzwordsReplaced = 0;
      for (const [slopWord, replacement] of Object.entries(PROSE_BUZZWORD_REPLACEMENTS)) {
        const wordRegex = new RegExp(`\\b${slopWord}\\b`, 'gi');
        if (wordRegex.test(result)) {
          result = result.replace(wordRegex, (matched) => {
            buzzwordsReplaced++;
            // Preserve capitalization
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
