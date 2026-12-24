import { createMemo, createSignal, Show } from "solid-js"
import { Dynamic } from "solid-js/web"
import { checksum } from "@opencode-ai/core/util/encode"
import { getFilename } from "@opencode-ai/core/util/path"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { useData } from "../../../context"
import { useFileComponent } from "../../../context/file"
import { useI18n } from "../../../context/i18n"
import { BasicTool } from "../../basic-tool"
import { normalize } from "../../session-diff"
import { useToolApproval } from "../../tool-approval"
import { busy } from "../../tool-utils"
import { DiagnosticsDisplay } from "../diagnostics"
import type { BuiltinToolRendererDeps } from "../tool-renderers"
import {
  ToolChanges,
  ToolDiffAction,
  ToolFileMeta,
  ToolTriggerRow,
} from "../tool-primitives"
import { getDiagnostics, relativizeProjectPath, streamedChanges } from "../utils"

export function registerEditWriteToolRenderers(deps: Pick<BuiltinToolRendererDeps, "ToolRegistry" | "getDirectory" | "ToolFileAccordion">) {
  const { ToolRegistry, getDirectory, ToolFileAccordion } = deps

  ToolRegistry.register({
    name: "edit",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const fileComponent = useFileComponent()
      const diagnostics = createMemo(() => getDiagnostics(props.metadata.diagnostics, props.input.filePath))
      const path = createMemo(() => props.metadata?.filediff?.file || props.input.filePath || "")
      const pending = () => busy(props.status)
      // The host streams a provisional count from oldString/newString until the
      // permission ask returns the real filediff.
      const streamed = () => streamedChanges(props.metadata, pending())
      // A plain function, not `createMemo`: Solid evaluates a memo eagerly on
      // render, which parsed the patch with Pierre even while the card stayed
      // collapsed. This is only read when the deferred body mounts or the user
      // opens the diff viewer, so collapsed cards do no parse work.
      const view = () => {
        const diff = props.metadata?.filediff
        if (diff?.patch) return normalize(diff)
        // Pending state: tool-part metadata.filediff is written only after the
        // permission ask completes, so render from the tool input in the meantime.
        const before = props.input.oldString ?? ""
        const after = props.input.newString ?? ""
        if (!before && !after) return
        return normalize({
          file: diff?.file ?? path(),
          before,
          after,
          additions: diff?.additions ?? 0,
          deletions: diff?.deletions ?? 0,
        })
      }
      const canOpenDiff = () => {
        if (!data.openDiff || !path()) return false
        // Presence check instead of `view()` so the always-rendered trigger does
        // not parse the patch while the card stays collapsed.
        const diff = props.metadata?.filediff
        if (diff?.patch) return true
        return !!(props.input.oldString || props.input.newString)
      }
      const openDiff = () => {
        const v = view()
        if (!canOpenDiff() || !v) return
        data.openDiff!({
          file: path(),
          patch: v.patch,
          additions: v.additions,
          deletions: v.deletions,
        })
      }

      const handleOpenDiffClick = (e: MouseEvent) => {
        e.stopPropagation()
        openDiff()
      }

      return (
        <div data-component="edit-tool">
          <BasicTool
            {...props}
            revision={props.metadata?.filediff?.patch ?? props.input.newString}
            icon="code-lines"
            defer
            hasDetails
            trigger={
              <div data-component="edit-trigger">
                <div data-slot="message-part-title-area">
                  <div data-slot="message-part-title">
                    <span data-slot="message-part-title-text">
                      <TextShimmer text={i18n.t("ui.messagePart.title.edit")} active={pending()} />
                    </span>
                    <ToolFileMeta filePath={props.input.filePath} changes={props.metadata.filediff ?? streamed()} />
                  </div>
                </div>
                <ToolDiffAction when={canOpenDiff()} onClick={handleOpenDiffClick} />
              </div>
            }
          >
            <Show when={path()}>
              <ToolFileAccordion
                path={path()}
                actions={
                  <Show when={!pending() && props.metadata.filediff}>{(diff) => <ToolChanges changes={diff()} />}</Show>
                }
              >
                <div data-component="edit-content">
                  <Show when={view()}>
                    {(v) => (
                      <Dynamic component={fileComponent} mode="diff" hunkSeparators="simple" fileDiff={v().fileDiff} />
                    )}
                  </Show>
                </div>
              </ToolFileAccordion>
            </Show>
            <DiagnosticsDisplay diagnostics={diagnostics()} />
          </BasicTool>
        </div>
      )
    },
  })

  ToolRegistry.register({
    name: "write",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const fileComponent = useFileComponent()
      const diagnostics = createMemo(() => getDiagnostics(props.metadata.diagnostics, props.input.filePath))
      const path = createMemo(() => props.input.filePath || "")
      const pending = () => busy(props.status)
      // While the model streams the file, the host sends a provisional count as
      // `metadata.streamChanges`, so the header counts up before the diff exists.
      const streamed = () => streamedChanges(props.metadata, pending())
      // A write that leaves the file as it was has an empty diff: show only the header.
      const unchanged = () => {
        const diff = props.metadata?.filediff
        return !pending() && !!diff && !diff.additions && !diff.deletions
      }
      // Lazy like the edit card: only parsed when the deferred body mounts or the
      // user opens the diff viewer, never while the card is collapsed.
      const view = () => {
        const diff = props.metadata?.filediff
        if (!diff?.patch) return
        return normalize(diff)
      }
      // Cheap presence check instead of `view()` so a collapsed card never
      // parses its patch with Pierre just to decide whether to show the button.
      const canOpenDiff = () => !!data.openDiff && !!props.input.filePath && !!props.metadata?.filediff?.patch
      const openDiff = () => {
        const v = view()
        if (!data.openDiff || !props.input.filePath || !v) return
        data.openDiff({
          file: props.metadata?.filediff?.file || props.input.filePath,
          patch: v.patch,
          additions: v.additions,
          deletions: v.deletions,
        })
      }

      const handleOpenDiffClick = (e: MouseEvent) => {
        e.stopPropagation()
        openDiff()
      }

      return (
        <div data-component="write-tool">
          <BasicTool
            {...props}
            revision={props.metadata?.filediff?.patch ?? props.input.content}
            icon="code-lines"
            defer
            hasDetails
            hideDetails={props.hideDetails || (unchanged() && !diagnostics().length)}
            trigger={
              <div data-component="write-trigger">
                <div data-slot="message-part-title-area">
                  <div data-slot="message-part-title">
                    <span data-slot="message-part-title-text">
                      <TextShimmer text={i18n.t("ui.messagePart.title.write")} active={pending()} />
                    </span>
                    <ToolFileMeta
                      filePath={props.input.filePath}
                      changes={props.metadata.filediff ?? streamed()}
                      fallback={
                        // Some models stream the content before the file path.
                        <Show when={streamed()}>{(changes) => <ToolChanges changes={changes()} />}</Show>
                      }
                    />
                  </div>
                </div>
                <ToolDiffAction when={canOpenDiff()} onClick={handleOpenDiffClick} />
              </div>
            }
          >
            <Show when={(props.input.content || view()) && path()}>
              <ToolFileAccordion
                path={path()}
                actions={
                  <Show when={!pending() && props.metadata.filediff}>{(diff) => <ToolChanges changes={diff()} />}</Show>
                }
              >
                <div data-component="write-content">
                  <Show
                    when={view()}
                    fallback={
                      <Dynamic
                        component={fileComponent}
                        mode="text"
                        file={{
                          name: props.input.filePath,
                          contents: props.input.content,
                          cacheKey: checksum(props.input.content),
                        }}
                        overflow="scroll"
                      />
                    }
                  >
                    {(diff) => (
                      <Dynamic component={fileComponent} mode="diff" hunkSeparators="simple" fileDiff={diff().fileDiff} />
                    )}
                  </Show>
                </div>
              </ToolFileAccordion>
            </Show>
            <DiagnosticsDisplay diagnostics={diagnostics()} />
          </BasicTool>
        </div>
      )
    },
  })
}
