import { serve } from "bun"
import { existsSync, readFileSync, realpathSync } from "fs"
import { extname, join, resolve, sep } from "path"

const HOST = "127.0.0.1"
const PORT = Number(process.env.CONSOLE_TEST_PORT) || 4173
const DIST_DIR = resolve(import.meta.dir, "../onyx/packages/onyx-console/dist")

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".txt": "text/plain; charset=utf-8",
  ".map": "application/json; charset=utf-8",
}

if (!existsSync(join(DIST_DIR, "index.html"))) {
  console.error(
    `[serve-console-local] Missing build output at ${DIST_DIR}/index.html. Run 'bun run build' inside onyx/packages/onyx-console first.`,
  )
  process.exit(1)
}

const resolvedDistRoot = realpathSync(DIST_DIR)
const fallbackHtml = readFileSync(join(resolvedDistRoot, "index.html"), "utf-8")

const server = serve({
  hostname: HOST,
  port: PORT,
  fetch(req) {
    const url = new URL(req.url)
    const pathname = decodeURIComponent(url.pathname)

    if (pathname === "/api/health") {
      return Response.json({ status: "ok", mode: "offline-test-harness" })
    }

    if (pathname === "/api/v1/workspace/sync-files" && req.method === "POST") {
      return req
        .json()
        .catch(() => ({}))
        .then((body: { files?: Array<{ path?: string }> }) => {
          const filesWritten = Array.isArray(body?.files) ? body.files.map((f) => f?.path).filter(Boolean) : []
          return Response.json({
            ok: true,
            offline: true,
            workspaceDir: "/workspace/client-testing-sandbox",
            filesWritten,
          })
        })
    }

    if (pathname === "/api/v1/workspace/run-tests" && req.method === "POST") {
      return Response.json({
        ok: true,
        offline: true,
        exitCode: 0,
        durationMs: 42,
        output:
          "bun test v1.4.4\n\ntests/expense-guard.test.ts:\n(pass) AuthRateLimiter allows requests under limit and returns 429 above limit\n(pass) ExpenseStore computes budget alerts accurately\n\n 2 pass\n 0 fail",
        stdout: "2 passed (0 failed)",
        stderr: "",
      })
    }

    if (pathname === "/api/terminal/exec" && req.method === "POST") {
      return Response.json({
        ok: true,
        offline: true,
        exitCode: 0,
        stdout: "PASS (offline harness)",
        stderr: "",
      })
    }

    if (pathname.startsWith("/api/")) {
      return Response.json({ ok: true, offline: true, path: pathname }, { status: 200 })
    }

    const relative = pathname.replace(/^\/+/, "")
    if (relative) {
      const candidate = resolve(resolvedDistRoot, relative)
      if (candidate.startsWith(resolvedDistRoot + sep) && existsSync(candidate)) {
        try {
          const real = realpathSync(candidate)
          if (real.startsWith(resolvedDistRoot + sep)) {
            const ext = extname(real).toLowerCase()
            const mime = MIME_TYPES[ext] || "application/octet-stream"
            return new Response(Bun.file(real), {
              headers: { "Content-Type": mime },
            })
          }
        } catch {
          // Fall through to SPA fallback for non-readable entries
        }
      }
    }

    return new Response(fallbackHtml, {
      headers: { "Content-Type": "text/html; charset=utf-8" },
    })
  },
})

console.log(`[Onyx Local Console Harness] Listening at http://${HOST}:${server.port}`)
