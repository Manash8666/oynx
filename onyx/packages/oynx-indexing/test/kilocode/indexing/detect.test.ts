import { describe, expect, test } from "bun:test"
import { mkdtemp } from "node:fs/promises"
import { tmpdir } from "node:os"
import { fileURLToPath } from "node:url"
import { hasIndexingPlugin, isIndexingPlugin, normalizePluginName } from "../../../src/detect"

describe("indexing plugin detection", () => {
  test("bundles detect module for browser targets", async () => {
    const dir = await mkdtemp(`${tmpdir()}/kilo-indexing-detect-`)
    const result = await Bun.build({
      entrypoints: [fileURLToPath(new URL("../../../src/detect.ts", import.meta.url))],
      minify: true,
      outdir: dir,
      target: "browser",
    })

    expect(result.success).toBe(true)
  })

  test("normalizes supported plugin forms", () => {
    expect(normalizePluginName("oynx-indexing")).toBe("oynx-indexing")
    expect(normalizePluginName("kilo-indexing@1.2.3")).toBe("oynx-indexing")
    expect(normalizePluginName("@oynx/indexing")).toBe("@oynx/indexing")
    expect(normalizePluginName("@oynx/indexing@1.2.3")).toBe("@oynx/indexing")
    expect(normalizePluginName("../../packages/oynx-indexing")).toBe("@oynx/indexing")
    expect(normalizePluginName("file:///tmp/.opencode/plugin/kilo-indexing.js")).toBe("oynx-indexing")
    expect(normalizePluginName("file:///tmp/node_modules/@oynx/indexing/index.js")).toBe(
      "@oynx/indexing",
    )
    expect(normalizePluginName("file:///tmp/repo/packages/oynx-indexing/src/index.ts")).toBe("@oynx/indexing")
  })

  test("detects supported indexing plugin specifiers", () => {
    const values = [
      "oynx-indexing",
      "kilo-indexing@1.2.3",
      "@oynx/indexing",
      "@oynx/indexing@1.2.3",
      "../../packages/oynx-indexing",
      "file:///tmp/.opencode/plugin/kilo-indexing.js",
      "file:///tmp/node_modules/@oynx/indexing/index.js",
      "file:///tmp/repo/packages/oynx-indexing/src/index.ts",
    ]

    for (const value of values) {
      expect(isIndexingPlugin(value)).toBe(true)
    }
  })

  test("ignores unrelated plugin specifiers", () => {
    expect(isIndexingPlugin("@oynx/gateway")).toBe(false)
    expect(isIndexingPlugin("file:///tmp/.opencode/plugin/index.js")).toBe(false)
    expect(hasIndexingPlugin(["@oynx/gateway", "foo@1.0.0"])).toBe(false)
  })

  test("detects indexing plugin in merged plugin lists", () => {
    expect(
      hasIndexingPlugin(["@oynx/gateway", "file:///tmp/node_modules/@oynx/indexing/index.js"]),
    ).toBe(true)
  })
})
