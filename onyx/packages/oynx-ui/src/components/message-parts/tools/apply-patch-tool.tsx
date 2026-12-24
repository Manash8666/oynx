import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js"
import { Dynamic } from "solid-js/web"
import { getFilename } from "@opencode-ai/core/util/path"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { useData } from "../../../context"
import { useFileComponent } from "../../../context/file"
import { useI18n } from "../../../context/i18n"
import { Accordion } from "../../accordion"
import { BasicTool } from "../../basic-tool"
import { DiffChanges } from "../../diff-changes"
import { FileIcon } from "../../file-icon"
import { Icon } from "../../icon"
import { normalize } from "../../session-diff"
import { StickyAccordionHeader } from "../../sticky-accordion-header"
import { busy } from "../../tool-utils"
import { DiagnosticsDisplay } from "../diagnostics"
import type { BuiltinToolRendererDeps } from "../tool-renderers"
import {
  ToolChanges,
  ToolDiffAction,
  ToolFileMeta,
  ToolMetaLine,
  ToolText,
  ToolTriggerRow,
} from "../tool-primitives"
import { getDiagnostics, relativizeProjectPath, streamedChanges } from "../utils"

interface ApplyPatchFile {
  filePath: string
  relativePath: string
  type: "add" | "update" | "delete" | "move"
  patch?: string
  diff: string
  additions: number
  deletions: number
  movePath?: string
}

const HUNK_MARKER = /^\s*@@/m

export function registerApplyPatchToolRenderer(deps: Pick<BuiltinToolRendererDeps, "ToolRegistry" | "getDirectory" | "ToolFileAccordion">) {
  const { ToolRegistry, getDirectory, ToolFileAccordion } = deps

  ToolRegistry.register({
    name: "apply_patch",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const fileComponent = useFileComponent()
      const files = createMemo(() => (props.metadata.files ?? []) as ApplyPatchFile[])
      const view = (file: ApplyPatchFile) => {
        const patch = file.patch ?? file.diff
        if (!patch) return
        const value = normalize({
          file: file.relativePath,
          patch,
          additions: file.additions,
          deletions: file.deletions,
        })
        // apply_patch can report a file whose payload is not a parsable unified
        // diff. Rendering it yields an empty "+0 -0" pane, so treat such a file
        // as having no preview instead of showing a blank diff.
        if (!value.fileDiff.hunks.length) return
        return value
      }
      const openAllDiff = () => {
        const diffs = files().flatMap((file) => {
          const diff = view(file)
          return diff
            ? [
                {
                  file: file.relativePath,
                  patch: diff.patch,
                  status:
                    file.type === "add"
                      ? ("added" as const)
                      : file.type === "delete"
                        ? ("deleted" as const)
                        : ("modified" as const),
                  additions:
                    file.type === "add" && diff.additions === 0
                      ? diff.fileDiff.hunks.reduce((sum, hunk) => sum + hunk.additionLines, 0)
                      : diff.additions,
                  deletions:
                    file.type === "delete" && diff.deletions === 0
                      ? diff.fileDiff.hunks.reduce((sum, hunk) => sum + hunk.deletionLines, 0)
                      : diff.deletions,
                },
              ]
            : []
        })
        const first = diffs[0]
        if (!data.openDiff || !first) return
        data.openDiff(diffs.length === 1 ? first : { ...first, files: diffs })
      }
      // Cheap `@@` marker check: keeps the trigger hidden for unparsable patches
      // like the `view` guard did, without parsing every file while collapsed.
      const hasHunk = (file: ApplyPatchFile) => HUNK_MARKER.test(file.patch ?? file.diff ?? "")
      const allDiffAction = () => (
        <ToolDiffAction
          when={!!data.openDiff && files().some(hasHunk)}
          onClick={(e) => {
            e.stopPropagation()
            openAllDiff()
          }}
        />
      )
      const pending = createMemo(() => busy(props.status))
      // The host streams a provisional count from patchText until the parsed
      // files metadata arrives at completion.
      const streamed = () => streamedChanges(props.metadata, pending())
      // The aggregate count shows the parsed files once they exist, and the
      // provisional streamed count while the patch is still being generated.
      const triggerChanges = () => {
        const list = files()
        if (list.some((file) => file.additions > 0 || file.deletions > 0)) return list
        return streamed()
      }
      const single = createMemo(() => {
        const list = files()
        if (list.length !== 1) return
        return list[0]
      })
      const [expanded, setExpanded] = createSignal<string[]>([])
      let seeded = false
      createEffect(() => {
        const list = files()
        if (list.length === 0) return
        if (seeded) return
        seeded = true
        setExpanded(list.filter((f) => f.type !== "delete").map((f) => f.filePath))
      })
      // Deleted files start collapsed above. A generic forceOpen (still part of
      // this component's API) expands everything rather than nothing.
      createEffect(() => {
        if (!props.forceOpen) return
        setExpanded(files().map((f) => f.filePath))
      })
      const subtitle = createMemo(() => {
        const count = files().length
        if (count === 0) return ""
        return `${count} ${i18n.t(count > 1 ? "ui.common.file.other" : "ui.common.file.one")}`
      })

      return (
        <div data-component="apply-patch-tool">
          <BasicTool
            {...props}
            revision={props.input.patchText}
            icon="code-lines"
            defer
            hasDetails
            trigger={
              <div data-component={single() ? "edit-trigger" : "write-trigger"}>
                <div data-slot="message-part-title-area">
                  <div data-slot="message-part-title">
                    <span data-slot="message-part-title-text">
                      <TextShimmer text={i18n.t("ui.tool.patch")} active={pending()} />
                    </span>
                    <Show when={single()}>
                      {(file) => (
                        <ToolMetaLine
                          filename={getFilename(file().relativePath)}
                          path={file().relativePath.includes("/") ? getDirectory(file().relativePath) : undefined}
                          changes={{ additions: file().additions, deletions: file().deletions }}
                        />
                      )}
                    </Show>
                    <Show when={!single() && subtitle()}>{(text) => <ToolText text={text()} />}</Show>
                    <Show when={!single() && triggerChanges()}>
                      {(changes) => <ToolChanges changes={changes()} slot="message-part-tool-changes" />}
                    </Show>
                  </div>
                </div>
                {allDiffAction()}
              </div>
            }
          >
            <Show
              when={single()}
              fallback={
                <Show when={files().length > 0}>
                  <Accordion
                    multiple
                    data-scope="apply-patch"
                    style={{ "--sticky-accordion-offset": "37px" }}
                    value={expanded()}
                    onChange={(value) => {
                      const next = Array.isArray(value) ? value : value ? [value] : []
                      setExpanded(next)
                    }}
                  >
                    <For each={files()}>
                      {(file) => {
                        // Diff defers its own expensive render; mounting the container
                        // here avoids dropping the last item during batch expansion.
                        const active = createMemo(() => expanded().includes(file.filePath))

                        return (
                          <Accordion.Item value={file.filePath} data-type={file.type}>
                            <StickyAccordionHeader>
                              <Accordion.Trigger>
                                <div data-slot="apply-patch-trigger-content">
                                  <div data-slot="apply-patch-file-info">
                                    <FileIcon node={{ path: file.relativePath, type: "file" }} />
                                    <div data-slot="apply-patch-file-name-container">
                                      <Show when={file.relativePath.includes("/")}>
                                        <span data-slot="apply-patch-directory">{`\u2066${getDirectory(file.relativePath)}\u2069`}</span>
                                      </Show>

                                      <span data-slot="apply-patch-filename">{getFilename(file.relativePath)}</span>
                                    </div>
                                  </div>
                                  <div data-slot="apply-patch-trigger-actions">
                                    <Switch>
                                      <Match when={file.type === "add"}>
                                        <span data-slot="apply-patch-change" data-type="added">
                                          {i18n.t("ui.patch.action.created")}
                                        </span>
                                      </Match>
                                      <Match when={file.type === "delete"}>
                                        <span data-slot="apply-patch-change" data-type="removed">
                                          {i18n.t("ui.patch.action.deleted")}
                                        </span>
                                      </Match>
                                      <Match when={file.type === "move"}>
                                        <span data-slot="apply-patch-change" data-type="modified">
                                          {i18n.t("ui.patch.action.moved")}
                                        </span>
                                      </Match>
                                      <Match when={true}>
                                        <DiffChanges changes={{ additions: file.additions, deletions: file.deletions }} />
                                      </Match>
                                    </Switch>
                                    <Icon name="chevron-grabber-vertical" size="small" />
                                  </div>
                                </div>
                              </Accordion.Trigger>
                            </StickyAccordionHeader>
                            <Accordion.Content>
                              <Show when={active() && view(file)}>
                                {(diff) => (
                                  <div data-component="apply-patch-file-diff">
                                    <Dynamic
                                      component={fileComponent}
                                      mode="diff"
                                      hunkSeparators="simple"
                                      fileDiff={diff().fileDiff}
                                    />
                                  </div>
                                )}
                              </Show>
                            </Accordion.Content>
                          </Accordion.Item>
                        )
                      }}
                    </For>
                  </Accordion>
                </Show>
              }
            >
              {(file) => (
                <ToolFileAccordion
                  path={file().relativePath}
                  actions={
                    <Switch>
                      <Match when={file().type === "add"}>
                        <span data-slot="apply-patch-change" data-type="added">
                          {i18n.t("ui.patch.action.created")}
                        </span>
                      </Match>
                      <Match when={file().type === "delete"}>
                        <span data-slot="apply-patch-change" data-type="removed">
                          {i18n.t("ui.patch.action.deleted")}
                        </span>
                      </Match>
                      <Match when={file().type === "move"}>
                        <span data-slot="apply-patch-change" data-type="modified">
                          {i18n.t("ui.patch.action.moved")}
                        </span>
                      </Match>
                      <Match when={true}>
                        <ToolChanges changes={{ additions: file().additions, deletions: file().deletions }} />
                      </Match>
                    </Switch>
                  }
                >
                  <Show when={view(file())}>
                    {(diff) => (
                      <div data-component="apply-patch-file-diff">
                        <Dynamic
                          component={fileComponent}
                          mode="diff"
                          hunkSeparators="simple"
                          fileDiff={diff().fileDiff}
                        />
                      </div>
                    )}
                  </Show>
                </ToolFileAccordion>
              )}
            </Show>
          </BasicTool>
        </div>
      )
    },
  })
}
