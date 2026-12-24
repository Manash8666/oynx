export interface VscodePentagiFinding {
  cwe: string
  severity: "CRITICAL" | "HIGH" | "MEDIUM"
  line: number
  title: string
  remediation: string
}

const RULES: Array<{
  cwe: string
  severity: "CRITICAL" | "HIGH" | "MEDIUM"
  weight: number
  pattern: RegExp
  title: string
  remediation: string
}> = [
  {
    cwe: "CWE-78",
    severity: "CRITICAL",
    weight: 28,
    pattern: /\b(exec|execSync)\s*\(\s*([^)]*(\+|\$\{|`)|["'][^"']*(bash|sh|powershell|cmd)\s+-(c|Command))/,
    title: "Shell-interpolated command execution",
    remediation: "Use execFile/spawnFile with shell: false and discrete argv arrays.",
  },
  {
    cwe: "CWE-22",
    severity: "CRITICAL",
    weight: 24,
    pattern: /(readFileSync|writeFileSync|Bun\.file)\s*\([^)]*(req\.(query|params|body)|pathname|path\.join\s*\()/,
    title: "Unbounded filesystem path resolution",
    remediation: "Canonicalize via realpathSync/path.resolve and enforce root boundary checks.",
  },
  {
    cwe: "CWE-89",
    severity: "CRITICAL",
    weight: 25,
    pattern: /\b(SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(\+\s*[a-zA-Z_$]|`[^`]*\$\{)/i,
    title: "Direct string interpolation in SQL query",
    remediation: "Switch to parameterized SQL placeholders.",
  },
  {
    cwe: "CWE-94",
    severity: "CRITICAL",
    weight: 24,
    pattern: /\b(eval|new\s+Function)\s*\(/,
    title: "Dynamic host-realm code execution via eval/Function",
    remediation: "Use isolated worker_threads / node:vm contexts or structured JSON parsing.",
  },
  {
    cwe: "CWE-346",
    severity: "HIGH",
    weight: 15,
    pattern: /["']Access-Control-Allow-Origin["']\s*:\s*["']\*["']/,
    title: "Wildcard CORS header on local IDE server",
    remediation: "Validate Origin against explicit loopback allowlists.",
  },
  {
    cwe: "CWE-798",
    severity: "HIGH",
    weight: 18,
    pattern: /(AKIA[0-9A-Z]{16}|ghp_[0-9A-Za-z]{20,}|sk_live_[0-9A-Za-z]{16,}|-----BEGIN (RSA |OPENSSH )?PRIVATE KEY-----)/,
    title: "Hardcoded credential or private key literal",
    remediation: "Store secrets in process.env or an encrypted credential manager.",
  },
]

export function auditDocumentPentagi(text: string): { score: number; findings: VscodePentagiFinding[] } {
  const lines = text.split(/\r?\n/)
  const findings: VscodePentagiFinding[] = []
  let penalty = 0
  lines.forEach((lineText, idx) => {
    for (const r of RULES) {
      if (r.pattern.test(lineText)) {
        findings.push({
          cwe: r.cwe,
          severity: r.severity,
          line: idx + 1,
          title: r.title,
          remediation: r.remediation,
        })
        penalty += r.weight
      }
    }
  })
  return {
    score: Math.max(0, 100 - Math.min(100, penalty)),
    findings,
  }
}

export function remediateDocumentPentagi(text: string): {
  patched: string
  scoreBefore: number
  scoreAfter: number
  changes: string[]
} {
  const before = auditDocumentPentagi(text)
  let next = text
  const changes: string[] = []

  const wildcardCors = /(["'])Access-Control-Allow-Origin\1\s*:\s*(["'])\*\2/g
  if (wildcardCors.test(next)) {
    next = next.replace(wildcardCors, `"Access-Control-Allow-Origin": "http://127.0.0.1:3000"`)
    changes.push("loopback-cors")
  }
  const awsKey = /(['"`])AKIA[0-9A-Z]{16}\1/g
  if (awsKey.test(next)) {
    next = next.replace(awsKey, 'process.env.AWS_ACCESS_KEY_ID || ""')
    changes.push("env-aws-key")
  }
  const ghpKey = /(['"`])ghp_[0-9A-Za-z]{20,}\1/g
  if (ghpKey.test(next)) {
    next = next.replace(ghpKey, 'process.env.GITHUB_TOKEN || ""')
    changes.push("env-github-token")
  }
  const evalCall = /\beval\s*\(([^)]+)\)/g
  if (evalCall.test(next)) {
    next = next.replace(evalCall, "JSON.parse($1)")
    changes.push("safe-json-parse")
  }

  const after = auditDocumentPentagi(next)
  return {
    patched: next,
    scoreBefore: before.score,
    scoreAfter: after.score,
    changes,
  }
}
