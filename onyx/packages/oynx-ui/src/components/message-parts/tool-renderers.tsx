import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  Match,
  Show,
  Switch,
  type Component,
  type JSX,
} from "solid-js"
import { Dynamic } from "solid-js/web"
import stripAnsi from "strip-ansi"
import { checksum } from "@opencode-ai/core/util/encode"
import { getFilename } from "@opencode-ai/core/util/path"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import type { QuestionAnswer, QuestionInfo, Todo } from "@kilocode/sdk/v2"
import { useData } from "../../context"
import { useDialog } from "../../context/dialog"
import { useFileComponent } from "../../context/file"
import { useI18n } from "../../context/i18n"
import { Accordion } from "../accordion"
import { AgentAvatar, taskStatus } from "../agent-avatar"
import { BasicTool, useToolApprovalLine } from "../basic-tool"
import { Card } from "../card"
import { ChartTool } from "../chart"
import { DiffChanges } from "../diff-changes"
import { FileIcon } from "../file-icon"
import { Icon } from "../icon"
import { ImagePreview } from "../image-preview"
import { Markdown } from "../markdown"
import type { ToolProps } from "../message-part"
import { normalize } from "../session-diff"
import { ShellRollingResults } from "../shell-rolling-results"
import { StickyAccordionHeader } from "../sticky-accordion-header"
import { useToolApproval } from "../tool-approval"
import { readToolOpen, toolOpenKey } from "../tool-open-state"
import { busy, createThrottledValue, TEXT_RENDER_THROTTLE_MS } from "../tool-utils"
import { Tooltip } from "../tooltip"
import { BashHighlightedOutput } from "./bash-output"
import { DiagnosticsDisplay } from "./diagnostics"
import { hiddenText, isTodoView } from "./todo-helpers"
import {
  ShellText,
  TaskLink,
  ToolChanges,
  ToolDiffAction,
  ToolFileMeta,
  ToolLoadedFile,
  ToolMetaLine,
  ToolText,
  ToolTriggerRow,
  WebfetchMeta,
} from "./tool-primitives"
import type { TodoItem, TodoView } from "./types"
import {
  agentTitle,
  getDiagnostics,
  processCarriageReturns,
  relativizeProjectPath,
  streamedChanges,
  urls,
} from "./utils"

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
  const { ToolRegistry, getDirectory, ExaOutput, ToolFileAccordion } = deps

  ToolRegistry.register({
    name: "read",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const dialog = useDialog()
      const args: string[] = []
      if (props.input.offset) args.push("offset=" + props.input.offset)
      if (props.input.limit) args.push("limit=" + props.input.limit)
      const loaded = createMemo(() => {
        const value = props.metadata.loaded
        if (!value || !Array.isArray(value)) return []
        return value.filter((p): p is string => typeof p === "string")
      })
      const pending = createMemo(() => busy(props.status))
      const images = createMemo(() => (props.attachments ?? []).filter((f) => f.mime.startsWith("image/") && f.url))
      const preview = (url: string, alt?: string) => dialog.show(() => <ImagePreview src={url} alt={alt} />)
      // Read is high-frequency and low-risk, so details stay hidden unless the target was outside
      // the workspace, in which case the approval reason explains what looks like an "agent escape".
      const approval = useToolApproval()
      return (
        <>
          <BasicTool
            hideDetails={!approval()?.approval.outsideWorkspace}
            {...props}
            icon="glasses"
            trigger={
              <ToolTriggerRow
                title={i18n.t("ui.tool.read")}
                pending={pending()}
                subtitle={props.input.filePath ? getFilename(props.input.filePath) : ""}
                args={args}
                onClick={
                  data.openFile && props.input.filePath
                    ? (event) => {
                        event.stopPropagation()
                        data.openFile!(props.input.filePath)
                      }
                    : undefined
                }
              />
            }
          />
          <For each={loaded()}>
            {(filepath) => (
              <ToolLoadedFile
                text={`${i18n.t("ui.tool.loaded")} ${relativizeProjectPath(filepath, data.directory)}`}
                onClick={data.openFile ? () => data.openFile!(filepath) : undefined}
              />
            )}
          </For>
          <Show when={images().length > 0}>
            <div data-slot="tool-read-images">
              <For each={images()}>
                {(file) => (
                  <div data-slot="tool-read-image" onClick={() => preview(file.url, file.filename)}>
                    <img
                      data-slot="tool-read-image-img"
                      src={file.url}
                      alt={file.filename ?? i18n.t("ui.message.attachment.alt")}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                )}
              </For>
            </div>
          </Show>
        </>
      )
    },
  })

  ToolRegistry.register({
    name: "list",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="bullet-list"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.list")}
              pending={pending()}
              subtitle={getDirectory(props.input.path)}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "glob",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="magnifying-glass-menu"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.glob")}
              pending={pending()}
              subtitle={getDirectory(props.input.path)}
              args={props.input.pattern ? ["pattern=" + props.input.pattern] : []}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "grep",
    render(props) {
      const i18n = useI18n()
      const data = useData()
      const args: string[] = []
      if (props.input.pattern) args.push("pattern=" + props.input.pattern)
      if (props.input.include) args.push("include=" + props.input.include)
      const pending = createMemo(() => busy(props.status))
      return (
        <BasicTool
          {...props}
          icon="magnifying-glass-menu"
          trigger={
            <ToolTriggerRow
              title={i18n.t("ui.tool.grep")}
              pending={pending()}
              subtitle={relativizeProjectPath(props.input.path, data.directory)}
              args={args}
            />
          }
        >
          <Show when={props.output}>
            {(output) => (
              <div data-component="tool-output" data-variant="preview" data-scrollable>
                <Markdown text={output()} />
              </div>
            )}
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "webfetch",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      const url = createMemo(() => {
        const value = props.input.url
        if (typeof value !== "string") return ""
        return value
      })
      return (
        <BasicTool
          hideDetails
          {...props}
          icon="window-cursor"
          trigger={
            <div data-slot="basic-tool-tool-info-structured">
              <div data-slot="basic-tool-tool-info-main">
                <span data-slot="basic-tool-tool-title">
                  <TextShimmer text={i18n.t("ui.tool.webfetch")} active={pending()} />
                </span>
                <Show when={url()}>{(value) => <WebfetchMeta url={value()} />}</Show>
              </div>
            </div>
          }
        />
      )
    },
  })

  ToolRegistry.register({
    name: "websearch",
    render(props) {
      const i18n = useI18n()
      const query = createMemo(() => {
        const value = props.input.query
        if (typeof value !== "string") return ""
        return value
      })

      return (
        <BasicTool
          {...props}
          icon="window-cursor"
          trigger={{
            title: i18n.t("ui.tool.websearch"),
            subtitle: query(),
            subtitleClass: "exa-tool-query",
          }}
        >
          <ExaOutput output={props.output} />
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "codesearch",
    render(props) {
      const i18n = useI18n()
      const query = createMemo(() => {
        const value = props.input.query
        if (typeof value !== "string") return ""
        return value
      })

      return (
        <BasicTool
          {...props}
          icon="code"
          trigger={{
            title: i18n.t("ui.tool.codesearch"),
            subtitle: query(),
            subtitleClass: "exa-tool-query",
          }}
        >
          <ExaOutput output={props.output} />
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "task",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const childSessionId = () => props.metadata.sessionId as string | undefined
      const type = createMemo(() => {
        const raw = props.input.subagent_type
        if (typeof raw !== "string" || !raw) return undefined
        return raw[0]!.toUpperCase() + raw.slice(1)
      })
      const title = createMemo(() => agentTitle(i18n, type()))
      const description = createMemo(() => {
        const value = props.input.description
        if (typeof value === "string") return value
        return undefined
      })
      const running = createMemo(() => busy(props.status))

      const href = createMemo(() => {
        const sessionId = childSessionId()
        if (!sessionId) return

        const direct = data.sessionHref?.(sessionId)
        if (direct) return direct

        if (typeof window === "undefined") return
        const path = window.location.pathname
        const idx = path.indexOf("/session")
        if (idx === -1) return
        return `${path.slice(0, idx)}/session/${sessionId}`
      })

      const handleLinkClick = (e: MouseEvent) => {
        const sessionId = childSessionId()
        const url = href()
        if (!sessionId || !url) return

        e.stopPropagation()

        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

        const nav = data.navigateToSession
        if (!nav || typeof window === "undefined") return

        e.preventDefault()
        const before = window.location.pathname + window.location.search + window.location.hash
        nav(sessionId)
        setTimeout(() => {
          const after = window.location.pathname + window.location.search + window.location.hash
          if (after === before) window.location.assign(url)
        }, 50)
      }

      const approvalLine = useToolApprovalLine()

      const trigger = () => (
        <div data-slot="basic-tool-tool-info-structured">
          <div data-slot="basic-tool-tool-info-main">
            <span data-slot="basic-tool-tool-title">
              <TextShimmer text={title()} active={running()} />
            </span>
            <Show when={description()}>
              <Switch>
                <Match when={href()}>
                  {(url) => <TaskLink href={url()} text={description() ?? ""} onClick={handleLinkClick} />}
                </Match>
                <Match when={true}>
                  <ToolText text={description() ?? ""} />
                </Match>
              </Switch>
            </Show>
            {/* Keep the auto-approve line attached to the subagent card instead of forcing a collapsible body. */}
            {approvalLine()}
          </div>
        </div>
      )

      return (
        <BasicTool
          hideDetails
          approvalPlacement="hidden"
          icon="task"
          iconNode={<AgentAvatar id={childSessionId() ?? ""} status={taskStatus(props.status)} />}
          status={props.status}
          trigger={trigger()}
          animated
        />
      )
    },
  })


  ToolRegistry.register({
    name: "bash",
    render(props) {
      const i18n = useI18n()
      const pending = () => busy(props.status)
      const subtitle = () => props.input.description ?? props.metadata.description
      const key = () => toolOpenKey(props)
      const [open, setOpen] = createSignal(readToolOpen(key(), props.defaultOpen ?? true) ?? true)
      const [mounted, setMounted] = createSignal(open())

      // BasicTool's `initialOpen()` forces its own open state to true whenever
      // forceOpen is set, but that's an initial value, not a transition — if
      // it's already mounted open (e.g. after a virtualized remount), there's
      // no open/close change for `onOpenChange={setOpen}` below to fire, so
      // this local `open`/`mounted` pair (seeded independently from
      // readToolOpen) can stay stale and out of sync, leaving the accordion
      // visibly expanded with no output mounted inside it.
      createEffect(() => {
        if (open() || pending() || props.forceOpen) setMounted(true)
      })

      // also apply processCarriageReturns for Windows CLI tools
      const cmd = createMemo(() => {
        const value = props.input.command ?? props.metadata.command
        if (typeof value === "string") return value
        return ""
      })
      const rawOutput = createMemo(() => {
        if (typeof props.output === "string") return props.output
        if (typeof props.metadata.output === "string") return props.metadata.output
        return ""
      })
      const out = createMemo(() => processCarriageReturns(stripAnsi(rawOutput())))

      return (
        <BasicTool
          {...props}
          icon="console"
          hasDetails
          defaultOpen={props.defaultOpen ?? true}
          onOpenChange={setOpen}
          allowPendingToggle
          trigger={
            <div data-slot="basic-tool-tool-info-structured">
              <div data-slot="basic-tool-tool-info-main">
                <span data-slot="basic-tool-tool-title">
                  <TextShimmer text={i18n.t("ui.tool.shell")} active={pending()} />
                </span>
                <Show when={subtitle()}>{(text) => <ShellText text={text()} />}</Show>
              </div>
            </div>
          }
        >
          <Show when={mounted()}>
            <BashHighlightedOutput
              cmd={cmd()}
              output={out()}
              outputPath={props.metadata.outputPath}
              active={open() || !!props.forceOpen}
              running={pending()}
            />
          </Show>
        </BasicTool>
      )
    },
  })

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

  function TodoCheckbox(props: { checked: boolean; done?: boolean; started?: boolean; children: JSX.Element }) {
    const id = createUniqueId()
    const state = () => (props.checked ? "" : undefined)
    return (
      <div
        role="group"
        data-component="checkbox"
        data-readonly=""
        data-checked={state()}
        data-done={props.done ? "" : undefined}
        data-started={props.started ? "" : undefined}
      >
        <input
          type="checkbox"
          id={`${id}-input`}
          data-slot="checkbox-checkbox-input"
          data-readonly=""
          data-checked={state()}
          checked={props.checked}
          readOnly
          aria-readonly="true"
          aria-labelledby={`${id}-label`}
          onChange={(event) => {
            event.currentTarget.checked = props.checked
          }}
        />
        <div data-slot="checkbox-checkbox-control" data-readonly="" data-checked={state()}>
          <Show when={props.checked}>
            <div data-slot="checkbox-checkbox-indicator" data-readonly="" data-checked="">
              <svg viewBox="0 0 12 12" fill="none" width="10" height="10" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M3 7.17905L5.02703 8.85135L9 3.5"
                  pathLength="1"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="square"
                />
              </svg>
            </div>
          </Show>
        </div>
        <div data-slot="checkbox-checkbox-content">
          <label
            id={`${id}-label`}
            for={`${id}-input`}
            data-slot="checkbox-checkbox-label"
            data-readonly=""
            data-checked={state()}
          >
            {props.children}
          </label>
        </div>
      </div>
    )
  }

  ToolRegistry.register({
    name: "todowrite",
    render(props) {
      const i18n = useI18n()
      const view = createMemo(() => (isTodoView(props.metadata?.view) ? props.metadata.view : undefined))
      const todos = createMemo(() => {
        const meta = props.metadata?.todos
        if (Array.isArray(meta)) return meta

        const input = props.input.todos
        if (Array.isArray(input)) return input

        return []
      })
      const shown = createMemo(() => view()?.todos ?? todos())
      const pending = createMemo(() => busy(props.status))

      const subtitle = createMemo(() => {
        const list = todos()
        if (list.length === 0) return ""
        return `${list.filter((t: Todo) => t.status === "completed").length}/${list.length}`
      })

      return (
        <BasicTool
          {...props}
          defaultOpen
          approvalPlacement="hidden"
          icon="checklist"
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.todos")} pending={pending()} subtitle={subtitle()} />}
        >
          <Show when={shown().length}>
            <div data-component="todos">
              <Show when={view()?.mode === "compact" && (view()?.hiddenBefore ?? 0) > 0}>
                <div data-slot="message-part-todo-hidden">{hiddenText("earlier", view()?.hiddenBefore ?? 0)}</div>
              </Show>
              <For each={shown()}>
                {(todo: TodoItem) => (
                  <TodoCheckbox checked={todo.status === "completed"} done={todo.done} started={todo.started}>
                    <span
                      data-slot="message-part-todo-content"
                      data-completed={todo.status === "completed" ? "completed" : undefined}
                      data-changed={todo.changed ? "changed" : undefined}
                    >
                      {todo.content}
                    </span>
                  </TodoCheckbox>
                )}
              </For>
              <Show when={view()?.mode === "compact" && (view()?.hiddenAfter ?? 0) > 0}>
                <div data-slot="message-part-todo-hidden">{hiddenText("later", view()?.hiddenAfter ?? 0)}</div>
              </Show>
            </div>
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "question",
    render(props) {
      const i18n = useI18n()
      const questions = createMemo(() => (props.input.questions ?? []) as QuestionInfo[])
      const answers = createMemo(() => (props.metadata.answers ?? []) as QuestionAnswer[])
      const dismissed = createMemo(() => props.metadata.dismissed === true || props.status === "error")
      const completed = createMemo(() => answers().length > 0)
      const pending = createMemo(() => busy(props.status))
      const hasContent = createMemo(() => completed() || dismissed())

      const subtitle = createMemo(() => {
        const count = questions().length
        if (count === 0) return ""
        if (dismissed()) return i18n.t("ui.question.subtitle.dismissed", { count })
        if (completed()) return i18n.t("ui.question.subtitle.answered", { count })
        return `${count} ${i18n.t(count > 1 ? "ui.common.question.other" : "ui.common.question.one")}`
      })

      return (
        <BasicTool
          {...props}
          defaultOpen={completed() && !dismissed()}
          icon="bubble-5"
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.questions")} pending={pending()} subtitle={subtitle()} />}
        >
          <Show when={hasContent()}>
            <div data-component="question-answers" data-dismissed={dismissed() ? "" : undefined}>
              <For each={questions()}>
                {(q, i) => {
                  const answer = () => answers()[i()] ?? []
                  const answerText = () => {
                    if (dismissed()) return i18n.t("ui.question.answer.dismissed")
                    return answer().join(", ") || i18n.t("ui.question.answer.none")
                  }
                  return (
                    <div data-slot="question-answer-item">
                      <div data-slot="question-text">{q.question}</div>
                      <div data-slot="answer-text">{answerText()}</div>
                    </div>
                  )
                }}
              </For>
            </div>
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "skill",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      const name = createMemo(() => {
        const value = props.input.name || props.metadata.name
        if (typeof value === "string") return value
      })
      return (
        <BasicTool
          hideDetails
          icon="brain"
          status={props.status}
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.skill")} pending={pending()} subtitle={name()} />}
          animated
        />
      )
    },
  })

  ToolRegistry.register({
    name: "chart",
    render: ChartTool,
  })
}
