import type { UiI18n } from "../../context/i18n"
import type { Diagnostic } from "./types"

export const CONTEXT_GROUP_TOOLS = new Set(["read", "glob", "grep", "list"])
export const HIDDEN_TOOLS = new Set(["todowrite", "todoread"])

/**
 * Windows CLI tools (e.g. winget) use \r to overwrite progress bars in-place.
 * Without this, every progress frame renders as a separate visual line.
 */
export function processCarriageReturns(input: string): string {
  const normalized = input.replace(/\r\n/g, "\n")
  return normalized
    .split("\n")
    .map((line) => {
      if (!line.includes("\r")) return line
      const parts = line.split("\r")
      const last = parts[parts.length - 1]
      if (last !== "") return last
      for (let i = parts.length - 2; i >= 0; i--) {
        if (parts[i] !== "") return parts[i]
      }
      return ""
    })
    .join("\n")
}

export function getDiagnostics(
  diagnosticsByFile: Record<string, Diagnostic[]> | undefined,
  filePath: string | undefined,
): Diagnostic[] {
  if (!diagnosticsByFile || !filePath) return []
  const diagnostics = diagnosticsByFile[filePath] ?? []
  return diagnostics.filter((d) => d.severity === 1).slice(0, 3)
}

/**
 * The host streams a provisional diff count while a write, edit, or
 * apply_patch runs, so the header counts up before the final diff exists. It
 * can differ from the final metadata and is replaced by it at completion.
 */
export function streamedChanges(
  metadata: Record<string, any>,
  pending: boolean,
): { additions: number; deletions: number } | undefined {
  if (!pending) return undefined
  const changes = metadata?.streamChanges
  if (!changes || typeof changes.additions !== "number" || typeof changes.deletions !== "number") return undefined
  return changes
}

export function relativizeProjectPath(path: string, directory?: string) {
  if (!path) return ""
  if (!directory) return path
  if (directory === "/") return path
  if (directory === "\\") return path

  const target = path.replaceAll("\\", "/")
  const root = directory.replaceAll("\\", "/")
  const trim = (value: string) => value.replace(/\/+$/, "")
  if (trim(target) === trim(root)) return ""

  const prefix = root.endsWith("/") ? root : root + "/"
  if (!target.startsWith(prefix)) return path
  return path.slice(directory.length)
}

export function agentTitle(i18n: UiI18n, type?: string) {
  if (!type) return i18n.t("ui.tool.agent.default")
  return i18n.t("ui.tool.agent", { type })
}

export function urls(text: string | undefined) {
  if (!text) return []
  const seen = new Set<string>()
  return [...text.matchAll(/https?:\/\/[^\s<>"'`)\]]+/g)]
    .map((item) => item[0].replace(/[),.;:!?]+$/g, ""))
    .filter((item) => {
      if (seen.has(item)) return false
      seen.add(item)
      return true
    })
}

export function list<T>(value: T[] | undefined | null, fallback: T[]) {
  if (Array.isArray(value)) return value
  return fallback
}
