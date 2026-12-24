import type { Component, JSX } from "solid-js"
import type { ToolProps } from "../message-part"
import { registerApplyPatchToolRenderer } from "./tools/apply-patch-tool"
import { registerEditWriteToolRenderers } from "./tools/edit-write-tools"
import { registerMetaToolRenderers } from "./tools/meta-tools"
import { registerReadSearchToolRenderers } from "./tools/read-search-tools"
import { registerTaskBashToolRenderers } from "./tools/task-bash-tools"

export interface BuiltinToolRegistryLike {
  register(input: { name: string; render?: Component<ToolProps> }): void
}

export interface BuiltinToolRendererDeps {
  ToolRegistry: BuiltinToolRegistryLike
  getDirectory: (path: string | undefined) => string
  ExaOutput: (props: { output?: string }) => JSX.Element
  ToolFileAccordion: (props: { path: string; actions?: JSX.Element; children: JSX.Element }) => JSX.Element
}

export function registerBuiltinToolRenderers(deps: BuiltinToolRendererDeps) {
  registerReadSearchToolRenderers(deps)
  registerTaskBashToolRenderers(deps)
  registerEditWriteToolRenderers(deps)
  registerApplyPatchToolRenderer(deps)
  registerMetaToolRenderers(deps)
}
