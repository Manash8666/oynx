import fs from "fs"
import path from "path"
import { cmd } from "../../../cli/cmd/cmd"
import {
  autoRemediatePentagi,
  isAuthorizedPentagiTarget,
  runPentagiAppSecAudit,
} from "../../../../../onyx-console/src/lib/pentagi-appsec"

const SUPPORTED_EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".rs", ".sql", ".html", ".json"])
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".turbo", ".onyx", "test-results"])

function collectTargets(targetPath: string, acc: string[] = []): string[] {
  const st = fs.statSync(targetPath)
  if (st.isFile()) {
    if (SUPPORTED_EXTS.has(path.extname(targetPath))) acc.push(targetPath)
    return acc
  }
  if (st.isDirectory()) {
    for (const entry of fs.readdirSync(targetPath)) {
      if (SKIP_DIRS.has(entry)) continue
      collectTargets(path.join(targetPath, entry), acc)
    }
  }
  return acc
}

export const PentagiCommand = cmd({
  command: "pentagi <target>",
  describe: "run authorized PentAGI AppSec audit & auto-remediation on local workspace targets",
  builder: (yargs) =>
    yargs
      .positional("target", {
        type: "string",
        describe: "Local file or workspace directory to audit",
        demandOption: true,
      })
      .option("fix", {
        type: "boolean",
        default: false,
        describe: "Apply deterministic security remediations to audited files",
      })
      .option("json", {
        type: "boolean",
        default: false,
        describe: "Emit structured JSON report",
      }),
  handler: async (args) => {
    const scope = isAuthorizedPentagiTarget(String(args.target || ""))
    if (!scope.allowed) {
      console.error(`Security Scope Rejected: ${scope.reason}`)
      process.exitCode = 1
      return
    }

    const resolved = path.resolve(process.cwd(), String(args.target))
    if (!fs.existsSync(resolved)) {
      console.error(`Target not found: ${resolved}`)
      process.exitCode = 1
      return
    }

    const files = collectTargets(resolved)
    if (files.length === 0) {
      console.log(`No supported source files found under ${resolved}`)
      return
    }

    let totalFindings = 0
    let totalRemediated = 0
    const fileReports: Array<{ file: string; score: number; findings: number }> = []

    for (const file of files) {
      const rel = path.relative(process.cwd(), file) || file
      const original = fs.readFileSync(file, "utf8")
      if (args.fix) {
        const patch = autoRemediatePentagi(original, rel)
        if (patch.remediationsApplied > 0 && patch.patchedCode !== original) {
          fs.writeFileSync(file, patch.patchedCode, "utf8")
          totalRemediated += patch.remediationsApplied
        }
      }
      const latest = fs.readFileSync(file, "utf8")
      const audit = runPentagiAppSecAudit(latest, rel)
      totalFindings += audit.findings.length
      fileReports.push({ file: rel, score: audit.securityScore, findings: audit.findings.length })

      if (!args.json && audit.findings.length > 0) {
        console.log(`\n[${rel}] Score: ${audit.securityScore}/100 (${audit.findings.length} findings)`)
        for (const f of audit.findings) {
          console.log(`  L${f.line} [${f.severity}] ${f.cwe}: ${f.title}`)
        }
      }
    }

    if (args.json) {
      console.log(
        JSON.stringify(
          {
            scope: scope.reason,
            filesScanned: files.length,
            totalFindings,
            totalRemediated,
            files: fileReports,
          },
          null,
          2
        )
      )
      return
    }

    const avgScore = Math.round(fileReports.reduce((a, b) => a + b.score, 0) / fileReports.length)
    console.log(
      `\nOnyx PentAGI AppSec Score: ${avgScore}/100 (${totalFindings} remaining findings across ${files.length} files${args.fix ? `, ${totalRemediated} remediations applied` : ""})`
    )
  },
})
