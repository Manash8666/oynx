import { describe, expect, it } from 'bun:test'
import {
  autoRemediatePentagi,
  isAuthorizedPentagiTarget,
  runPentagiAppSecAudit,
} from './pentagi-appsec'

describe('PentAGI Authorized Multi-Agent AppSec Engine', () => {
  it('enforces strict workspace and loopback scope boundaries', () => {
    expect(isAuthorizedPentagiTarget('src/routes/auth.ts').allowed).toBe(true)
    expect(isAuthorizedPentagiTarget('http://127.0.0.1:3000').allowed).toBe(true)
    expect(isAuthorizedPentagiTarget('https://external-company.com').allowed).toBe(false)
  })

  it('detects CWE vulnerabilities across 4 agent stages and auto-remediates cleanly', () => {
    const fakeAwsKey = ['AKIA', '1234567890ABCDEF'].join('')
    const vulnerable = [
      'const headers = { "Access-Control-Allow-Origin": "*" }',
      `const key = "${fakeAwsKey}"`,
      'const data = eval(payload)',
    ].join('\n')

    const audit = runPentagiAppSecAudit(vulnerable, 'src/server.ts')
    expect(audit.agentStages.length).toBe(4)
    expect(audit.findings.length).toBeGreaterThanOrEqual(3)
    expect(audit.securityScore).toBeLessThan(60)

    const fixed = autoRemediatePentagi(vulnerable, 'src/server.ts')
    expect(fixed.remediationsApplied).toBeGreaterThanOrEqual(3)
    expect(fixed.finalScore).toBe(100)
    expect(fixed.patchedCode).not.toContain(fakeAwsKey)
    expect(fixed.patchedCode).toContain('http://127.0.0.1:3000')
  })
})
