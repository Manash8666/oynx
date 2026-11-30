import type {
  SlopViolation,
  UnslopAuditReport,
  UnslopAuditStats,
  SlopCategory,
} from './types.js';
import { UNSLOP_RULES } from './rules.js';

/**
 * High-performance analyzer that scans UI code or prose text for design and copywriting slop.
 */
export function auditSlop(content: string, categoryFilter?: SlopCategory[]): UnslopAuditReport {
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

  const activeRules = categoryFilter
    ? UNSLOP_RULES.filter((r) => categoryFilter.includes(r.category))
    : UNSLOP_RULES;

  for (const rule of activeRules) {
    if (!rule.pattern) continue;

    // Reset regex state
    rule.pattern.lastIndex = 0;

    // Scan line by line for precise line and column reporting
    for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
      const line = lines[lineIdx];
      const matches = Array.from(line.matchAll(rule.pattern));

      for (const m of matches) {
        const matchText = m[0];
        const col = (m.index ?? 0) + 1;

        const violation: SlopViolation = {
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
        };

        violations.push(violation);

        // Update statistics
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

  // Calculate Craft Score (100 = spotless craft)
  // Penalties: Error = -10, Warning = -4
  const penalty = stats.errors * 10 + stats.warnings * 4;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  // Synthesize top actionable recommendations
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
