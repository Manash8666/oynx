import type { BuiltinTuiPlugin } from "@opencode-ai/tui/builtins"
import HomeNews from "@/oynx/plugins/home-news"
import HomeOnboarding from "@/oynx/plugins/home-onboarding"
import Attention from "@/oynx/plugins/attention"
import HomeFooter from "@/oynx/plugins/home-footer"
import Permissions from "@/oynx/plugins/permissions"
import SidebarFooter from "@/oynx/plugins/sidebar-footer"
import MemoryStatus from "@/oynx/plugins/memory-status"
import MemoryPalette from "@/oynx/plugins/memory-palette"
import SidebarProcesses from "@/oynx/plugins/sidebar-background-processes"
import SidebarIndexing from "@/oynx/plugins/sidebar-indexing"
import SidebarPr from "@/oynx/plugins/sidebar-pr"
import SidebarUsage from "@/oynx/plugins/sidebar-usage"
import Sandbox from "@/oynx/plugins/sandbox"
import Remote from "@/oynx/plugins/remote"
import Reload from "@/oynx/plugins/reload"
import SessionSwitcher from "@/oynx/plugins/session-switcher"
import SessionV2Debug from "@/oynx/plugins/session-v2-debug"
import type { RuntimeFlags } from "@/effect/runtime-flags"

const plugins = [
  HomeNews,
  HomeOnboarding,
  Attention,
  HomeFooter,
  Permissions,
  SidebarFooter,
  MemoryStatus,
  MemoryPalette,
  SidebarProcesses,
  SidebarIndexing,
  SidebarPr,
  SidebarUsage,
  Sandbox,
  Remote,
  Reload,
] satisfies BuiltinTuiPlugin[]

export function withKiloTuiPlugins(
  builtins: BuiltinTuiPlugin[],
  flags: Pick<RuntimeFlags.Info, "experimentalEventSystem" | "experimentalSessionSwitcher">,
) {
  return [
    ...plugins,
    ...(flags.experimentalEventSystem ? [SessionV2Debug] : []),
    ...(flags.experimentalSessionSwitcher ? [SessionSwitcher] : []),
    ...builtins,
  ]
}
