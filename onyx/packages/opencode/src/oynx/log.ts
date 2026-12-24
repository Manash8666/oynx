import { readOynxEnv } from "@opencode-ai/core/oynx/env"
import * as Log from "@opencode-ai/core/util/log"
import { InstallationBuildKind } from "@opencode-ai/core/installation/version"

export namespace KiloLog {
  export function init() {
    const value = readOynxEnv("OYNX_LOG_LEVEL", "KILO_LOG_LEVEL")?.toUpperCase()
    const level: Log.Level =
      value === "DEBUG" || value === "INFO" || value === "WARN" || value === "ERROR"
        ? value
        : InstallationBuildKind === "release"
          ? "INFO"
          : "DEBUG"
    return Log.init({
      print: readOynxEnv("OYNX_PRINT_LOGS", "KILO_PRINT_LOGS") === "1",
      dev: InstallationBuildKind !== "release",
      level,
    })
  }
}
