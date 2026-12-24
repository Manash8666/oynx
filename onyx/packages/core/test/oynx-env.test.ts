import { describe, expect, test } from "bun:test"
import { readOynxEnv } from "../src/oynx/env"

describe("readOynxEnv", () => {
  test("prefers OYNX_* over legacy KILO_*", () => {
    expect(readOynxEnv("OYNX_API_KEY", "KILO_API_KEY", { OYNX_API_KEY: "oynx-val", KILO_API_KEY: "kilo-val" })).toBe(
      "oynx-val",
    )
  })

  test("falls back to legacy KILO_* when OYNX_* is unset", () => {
    expect(readOynxEnv("OYNX_ORG_ID", "KILO_ORG_ID", { KILO_ORG_ID: "org-legacy" })).toBe("org-legacy")
  })

  test("returns undefined when neither variable is set", () => {
    expect(readOynxEnv("OYNX_API_KEY", "KILO_API_KEY", {})).toBeUndefined()
  })
})
