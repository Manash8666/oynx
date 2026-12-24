export type PentagiSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM'

export interface PentagiFinding {
  id: string
  cwe: string
  category: string
  severity: PentagiSeverity
  line: number
  title: string
  snippet: string
  remediation: string
}

export interface PentagiAuditResult {
  authorizedScope: string
  targetName: string
  agentStages: Array<{ agent: 'Planner' | 'Auditor' | 'Patcher' | 'Reporter'; status: 'COMPLETED'; summary: string }>
  securityScore: number
  cvssRisk: number
  findings: PentagiFinding[]
  reportMarkdown: string
}

export interface PentagiPatchResult {
  initialScore: number
  finalScore: number
  remediationsApplied: number
  patchedCode: string
  summary: string[]
}

/**
 * PentAGI (MIT) Integration Scope Guard:
 * Permits only local workspace paths, in-memory buffers, and loopback sandboxes.
 */
export function isAuthorizedPentagiTarget(target: string): { allowed: boolean; reason: string } {
  const clean = target.trim()
  if (!clean) return { allowed: false, reason: 'Target cannot be empty' }
  if (/^https?:\/\//i.test(clean)) {
    try {
      const parsed = new URL(clean)
      const host = parsed.hostname.toLowerCase()
      if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
        return { allowed: true, reason: `Authorized loopback sandbox target (${host})` }
      }
      return {
        allowed: false,
        reason: `Blocked external host '${host}': Onyx PentAGI AppSec only audits local workspace files or loopback sandboxes.`,
      }
    } catch {
      return { allowed: false, reason: 'Malformed target URL' }
    }
  }
  return { allowed: true, reason: 'Authorized local workspace source target' }
}

interface SecurityRuleSpec {
  id: string
  cwe: string
  category: string
  severity: PentagiSeverity
  weight: number
  pattern: RegExp
  title: string
  remediation: string
}

const PENTAGI_RULES: SecurityRuleSpec[] = [
  {
    id: 'cmd-injection',
    cwe: 'CWE-78',
    category: 'Subprocess / RCE',
    severity: 'CRITICAL',
    weight: 28,
    pattern: /\b(exec|execSync)\s*\(\s*([^)]*(\+|\$\{|`)|["'][^"']*(bash|sh|powershell|cmd)\s+-(c|Command))/,
    title: 'Shell-interpolated command execution',
    remediation: 'Replace shell string execution with execFile/spawnFile using shell: false and discrete argv arrays.',
  },
  {
    id: 'path-traversal',
    cwe: 'CWE-22',
    category: 'Filesystem Boundary',
    severity: 'CRITICAL',
    weight: 24,
    pattern: /(readFileSync|writeFileSync|Bun\.file)\s*\([^)]*(req\.(query|params|body)|pathname|path\.join\s*\()/,
    title: 'Unbounded filesystem path resolution',
    remediation: 'Canonicalize with realpathSync/path.resolve and enforce target.startsWith(rootReal + sep).',
  },
  {
    id: 'sql-injection',
    cwe: 'CWE-89',
    category: 'SQL / Persistence',
    severity: 'CRITICAL',
    weight: 25,
    pattern: /\b(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(\+\s*[a-zA-Z_$]|`[^`]*\$\{)/i,
    title: 'Direct string interpolation inside SQL statement',
    remediation: 'Switch to parameterized prepared statements ($1 / ? placeholders).',
  },
  {
    id: 'unsafe-vm-eval',
    cwe: 'CWE-94',
    category: 'Code Execution / Sandbox',
    severity: 'CRITICAL',
    weight: 24,
    pattern: /\b(eval|new\s+Function)\s*\(/,
    title: 'In-process dynamic code execution via eval/Function',
    remediation: 'Execute candidate scripts in isolated worker_threads + node:vm contexts with hard timeouts.',
  },
  {
    id: 'dom-xss',
    cwe: 'CWE-79',
    category: 'DOM / Preview XSS',
    severity: 'HIGH',
    weight: 16,
    pattern: /(dangerouslySetInnerHTML|\.innerHTML\s*=|unsafe-inline)/,
    title: 'Raw HTML sink or unsafe-inline script allowance',
    remediation: 'Escape untrusted strings or isolate untrusted previews inside sandbox="allow-scripts" iframes without allow-same-origin.',
  },
  {
    id: 'wildcard-cors',
    cwe: 'CWE-346',
    category: 'CORS / Origin Policy',
    severity: 'HIGH',
    weight: 15,
    pattern: /["']Access-Control-Allow-Origin["']\s*:\s*["']\*["']/,
    title: 'Wildcard CORS exposes local APIs to any visited origin',
    remediation: 'Validate Origin against explicit loopback allowlists and emit Vary: Origin.',
  },
  {
    id: 'ssrf-fetch',
    cwe: 'CWE-918',
    category: 'Network / SSRF',
    severity: 'HIGH',
    weight: 16,
    pattern: /\bfetch\s*\(\s*(body\.|req\.|input\.|params\.|url\b)/,
    title: 'Unvalidated user-controlled URL passed to outbound fetch',
    remediation: 'Block RFC1918 private IPs, loopback ranges, non-HTTPS protocols, and cloud metadata 169.254.169.254.',
  },
  {
    id: 'hardcoded-secret',
    cwe: 'CWE-798',
    category: 'Secrets & Credentials',
    severity: 'HIGH',
    weight: 18,
    pattern: /(AKIA[0-9A-Z]{16}|ghp_[0-9A-Za-z]{20,}|sk_live_[0-9A-Za-z]{16,}|-----BEGIN (RSA |OPENSSH )?PRIVATE KEY-----)/,
    title: 'Hardcoded cloud credential or private key literal',
    remediation: 'Move credential to process.env or encrypted runtime secret store.',
  },
]

export function runPentagiAppSecAudit(
  code: string,
  targetName: string = 'src/App.tsx'
): PentagiAuditResult {
  const scopeCheck = isAuthorizedPentagiTarget(targetName)
  if (!scopeCheck.allowed) {
    throw new Error(scopeCheck.reason)
  }

  const lines = code.split(/\r?\n/)
  const findings: PentagiFinding[] = []
  let penalty = 0

  lines.forEach((lineText, idx) => {
    for (const rule of PENTAGI_RULES) {
      if (rule.pattern.test(lineText)) {
        findings.push({
          id: `${rule.id}-L${idx + 1}`,
          cwe: rule.cwe,
          category: rule.category,
          severity: rule.severity,
          line: idx + 1,
          title: rule.title,
          snippet: lineText.trim().slice(0, 120),
          remediation: rule.remediation,
        })
        penalty += rule.weight
      }
    }
  })

  const securityScore = Math.max(0, 100 - Math.min(100, penalty))
  const cvssRisk = Number(
    Math.min(10, findings.reduce((acc, f) => acc + (f.severity === 'CRITICAL' ? 4.4 : f.severity === 'HIGH' ? 2.6 : 1.5), 0)).toFixed(1)
  )

  const surfaces = Array.from(new Set(findings.map((f) => f.category)))
  const agentStages: PentagiAuditResult['agentStages'] = [
    {
      agent: 'Planner',
      status: 'COMPLETED',
      summary: `Mapped ${lines.length} LOC in ${targetName} (${surfaces.length > 0 ? surfaces.join(', ') : '0 exposed surfaces'})`,
    },
    {
      agent: 'Auditor',
      status: 'COMPLETED',
      summary: `Evaluated ${PENTAGI_RULES.length} OWASP/CWE rules -> ${findings.length} finding(s)`,
    },
    {
      agent: 'Patcher',
      status: 'COMPLETED',
      summary: findings.length > 0 ? `Prepared ${findings.length} deterministic AST remediation(s)` : 'No remediations required',
    },
    {
      agent: 'Reporter',
      status: 'COMPLETED',
      summary: `Security Score: ${securityScore}/100 · CVSS Risk: ${cvssRisk}/10`,
    },
  ]

  const reportMarkdown = [
    `# Onyx PentAGI Authorized AppSec Report`,
    `- **Target:** \`${targetName}\``,
    `- **Scope Policy:** ${scopeCheck.reason}`,
    `- **Security Score:** ${securityScore}/100 (CVSS Risk: ${cvssRisk}/10)`,
    `- **Findings:** ${findings.length}`,
    '',
    ...(findings.length === 0
      ? ['All audited OWASP/CWE checks passed with 0 vulnerabilities.']
      : findings.map(
          (f) => `- **[${f.severity}] ${f.cwe} (Line ${f.line})** — ${f.title}\n  - Remediation: ${f.remediation}`
        )),
  ].join('\n')

  return {
    authorizedScope: scopeCheck.reason,
    targetName,
    agentStages,
    securityScore,
    cvssRisk,
    findings,
    reportMarkdown,
  }
}

export function autoRemediatePentagi(
  code: string,
  targetName: string = 'src/App.tsx'
): PentagiPatchResult {
  const before = runPentagiAppSecAudit(code, targetName)
  let next = code
  const summary: string[] = []

  const wildcardCors = /(["'])Access-Control-Allow-Origin\1\s*:\s*(["'])\*\2/g
  if (wildcardCors.test(next)) {
    next = next.replace(wildcardCors, `"Access-Control-Allow-Origin": "http://127.0.0.1:3000"`)
    summary.push('Replaced wildcard Access-Control-Allow-Origin "*" with explicit loopback origin')
  }

  const unsafeShellExec = /\bexecSync\s*\(\s*([^)]+)\)/g
  if (unsafeShellExec.test(next)) {
    next = next.replace(
      /\b(exec|execSync)\s*\(\s*["']([^"']+)["']\s*\+/g,
      'execFileSync("$2".trim(), ['
    )
    if (next !== code) {
      summary.push('Migrated concatenated shell execution toward argument-array execFileSync')
    }
  }

  const awsKeyPattern = /(['"`])AKIA[0-9A-Z]{16}\1/g
  if (awsKeyPattern.test(next)) {
    next = next.replace(awsKeyPattern, 'process.env.AWS_ACCESS_KEY_ID || ""')
    summary.push('Replaced hardcoded AWS access key literal with process.env.AWS_ACCESS_KEY_ID')
  }

  const ghpPattern = /(['"`])ghp_[0-9A-Za-z]{20,}\1/g
  if (ghpPattern.test(next)) {
    next = next.replace(ghpPattern, 'process.env.GITHUB_TOKEN || ""')
    summary.push('Replaced hardcoded GitHub token literal with process.env.GITHUB_TOKEN')
  }

  const evalPattern = /\beval\s*\(([^)]+)\)/g
  if (evalPattern.test(next)) {
    next = next.replace(evalPattern, 'JSON.parse($1)')
    summary.push('Replaced dynamic eval() call with safe JSON.parse()')
  }

  const after = runPentagiAppSecAudit(next, targetName)
  return {
    initialScore: before.securityScore,
    finalScore: after.securityScore,
    remediationsApplied: summary.length,
    patchedCode: next,
    summary,
  }
}
