import { lazy } from "@/kilocode/cli/lazy-commands"

export const KiloConsoleCommand = lazy({
  command: "console",
  describe: "open or stop the local Onyx Console (deprecated)",
  load: async () => (await import("@/kilocode/cli/cmd/console")).KiloConsoleCommand,
})

export const CloudCommand = lazy({
  command: "cloud",
  describe: "run Cloud Agent tasks",
  load: async () => (await import("@/kilocode/cli/cmd/cloud")).CloudCommand,
})

export const RollCallCommand = lazy({
  command: "roll-call <filter>",
  describe: "batch-test text models matching a filter for connectivity and latency",
  load: async () => (await import("@/kilocode/cli/cmd/roll-call")).RollCallCommand,
})

export const ProfileCommand = lazy({
  command: "profile",
  describe: "show Onyx account profile",
  load: async () => (await import("@/kilocode/cli/cmd/profile")).ProfileCommand,
})

export const AutoCommand = lazy({
  command: "auto",
  describe: "custom auto routers: register client models and run client evals",
  load: async () => (await import("@/kilocode/cli/cmd/auto")).AutoCommand,
})

export const RemoteCommand = lazy({
  command: "remote",
  describe: "enable remote connection for real-time session relay",
  load: async () => (await import("@/cli/cmd/remote")).RemoteCommand,
})

export const DaemonCommand = lazy({
  command: "daemon",
  describe: "manage the local onyx daemon",
  load: async () => (await import("@/kilocode/cli/cmd/daemon")).DaemonCommand,
})

export const ConfigCLICommand = lazy({
  command: "config",
  describe: "configuration tools",
  load: async () => (await import("@/cli/cmd/config")).ConfigCommand,
})

export const WorktreeCommand = lazy({
  command: "worktree",
  describe: "manage git worktrees",
  load: async () => (await import("@/kilocode/cli/cmd/worktree")).WorktreeCommand,
})

export const PtySmokeCommand = lazy({
  command: "__pty-smoke",
  describe: false,
  load: async () => (await import("@/kilocode/cli/cmd/pty-smoke")).PtySmokeCommand,
})

export const DevSetupCommand = lazy({
  command: "dev-setup",
  describe: "install an `onyxdev` shell alias for this checkout",
  load: async () => (await import("@/kilocode/cli/dev-setup")).DevSetupCommand,
})

export const DevAliasCommand = lazy({
  command: "dev-alias [shell]",
  describe: false,
  load: async () => (await import("@/kilocode/cli/dev-setup")).DevAliasCommand,
})

export const UnslopCommand = lazy({
  command: "unslop <target>",
  describe: "audit or auto-refactor UI code and prose using the 4-repo Unslop Craft engine",
  load: async () => (await import("@/kilocode/cli/cmd/unslop")).UnslopCommand,
})

export const PentagiCommand = lazy({
  command: "pentagi <target>",
  describe: "run authorized PentAGI AppSec audit & auto-remediation on local workspace targets",
  load: async () => (await import("@/kilocode/cli/cmd/pentagi")).PentagiCommand,
})
