import {
  Component,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  Match,
  onCleanup,
  onMount,
  Show,
  Switch,
  type JSX,
} from "solid-js"
import stripAnsi from "strip-ansi"
import { createResizeObserver } from "@solid-primitives/resize-observer"
import { getSharedHighlighter } from "@pierre/diffs"
import { createStore } from "solid-js/store"
import { Dynamic } from "solid-js/web"
import {
  AgentPart,
  AssistantMessage,
  FilePart,
  Message as MessageType,
  Part as PartType,
  ReasoningPart,
  TextPart,
  ToolPart,
  UserMessage,
  Todo,
  QuestionAnswer,
  QuestionInfo,
} from "@kilocode/sdk/v2"
import { useData } from "../context"
import { useBoardNavigation } from "../context/board-navigation"
import { checkFile } from "../file-link-validator"
import { useFileComponent } from "../context/file"
import { useDialog } from "../context/dialog"
import { useClipboard } from "../context/clipboard"
import { type UiI18n, useI18n } from "../context/i18n"
import { BasicTool, useToolApprovalLine } from "./basic-tool"
import { BoardMessage, BoardParticipantStack, BoardRoute } from "./board-message"
import { preview } from "./board-route"
import { AgentAvatar, taskStatus } from "./agent-avatar"
import { Accordion } from "./accordion"
import { StickyAccordionHeader } from "./sticky-accordion-header"
import { Card } from "./card"
import { Collapsible } from "./collapsible"
import { FileIcon } from "./file-icon"
import { Icon } from "./icon"
import { DiffChanges } from "./diff-changes"
import { Markdown } from "./markdown"
import { ImagePreview } from "./image-preview"
import { getDirectory as _getDirectory, getFilename } from "@opencode-ai/core/util/path"
import { checksum } from "@opencode-ai/core/util/encode"
import { Tooltip } from "./tooltip"
import { IconButton } from "./icon-button"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { ToolApprovalProvider, resolveToolApproval, useToolApproval } from "./tool-approval"
export { ToolApprovalProvider, resolveToolApproval, ToolApprovalVisibilityProvider } from "./tool-approval"
import { GrowBox } from "./grow-box"
import { COLLAPSIBLE_SPRING } from "./motion"
import {
  bashLineUpdate,
  busy,
  createThrottledValue,
  STREAMING_TEXT_RENDER_THROTTLE_MS,
  TEXT_RENDER_THROTTLE_MS,
  useCollapsible,
  useContextToolPending,
} from "./tool-utils"
export { useGrowIn } from "./tool-utils"
import { readToolOpen, toolOpenKey } from "./tool-open-state"
import { ContextToolGroupHeader, ContextToolExpandedList, ContextToolRollingResults } from "./context-tool-results"
import { ShellRollingResults } from "./shell-rolling-results"
import { reasoningHeading, reasoningSummary } from "./reasoning-heading"
import { reasoningOpenState, type ReasoningDisplay } from "./reasoning-open"
export type { ReasoningDisplay } from "./reasoning-open"
import { extractFilePathFromHref } from "@opencode-ai/ui/file-path"
import { normalize } from "./session-diff"
import { deferredHighlight } from "../context/marked"
import { createAutoScroll } from "../hooks/create-auto-scroll"
import { escapeHtml } from "../util/escape-html"
import { buildHighlightedTextSegments, type HighlightSegment } from "./message-highlight"

import type {
  Diagnostic,
  MessageFeedbackControls,
  MessagePartProps,
  PartComponent,
  TodoItem,
  TodoView,
  ToolInfo,
} from "./message-parts/types"
export type { MessageFeedbackControls, MessagePartProps, PartComponent, ToolInfo }
import {
  agentTitle,
  CONTEXT_GROUP_TOOLS,
  getDiagnostics,
  HIDDEN_TOOLS,
  list,
  processCarriageReturns,
  relativizeProjectPath,
  streamedChanges,
  urls,
} from "./message-parts/utils"
export { relativizeProjectPath }
import { DiagnosticsDisplay } from "./message-parts/diagnostics"
import { getToolInfo } from "./message-parts/tool-info"
export { getToolInfo }
import {
  WebfetchMeta,
  TaskLink,
  ToolText,
  ToolLoadedFile,
  ToolTriggerRow,
  ToolMetaLine,
  ToolFileMeta,
  ToolChanges,
  ToolDiffAction,
  ShellText,
  type DiffValue,
} from "./message-parts/tool-primitives"
import { BashHighlightedOutput } from "./message-parts/bash-output"
import { isTodoView, hiddenText } from "./message-parts/todo-helpers"
import { registerBuiltinToolRenderers } from "./message-parts/tool-renderers"
import { McpTool } from "./message-parts/mcp-tool"
import { ReasoningPartDisplay } from "./message-parts/reasoning-part"
import { TextPartDisplay } from "./message-parts/text-part"

export const PART_MAPPING: Record<string, PartComponent | undefined> = {}

function getDirectory(path: string | undefined) {
  const data = useData()
  return relativizeProjectPath(_getDirectory(path), data.directory)
}

function createGroupOpenState() {
  const [state, setState] = createStore<Record<string, boolean>>({})
  const read = (key?: string, collapse?: boolean) => {
    if (!key) return true
    const value = state[key]
    if (value !== undefined) return value
    return !collapse
  }
  const controlled = (key?: string) => {
    if (!key) return false
    return state[key] !== undefined
  }
  const write = (key: string, value: boolean) => {
    setState(key, value)
  }
  return { read, controlled, write }
}

function renderable(part: PartType, showReasoningSummaries = true) {
  if (part.type === "tool") {
    if (HIDDEN_TOOLS.has(part.tool)) return false
    if (part.tool === "question") return part.state.status !== "pending" && part.state.status !== "running"
    return true
  }
  if (part.type === "text") return !!part.text?.trim()
  if (part.type === "reasoning") return showReasoningSummaries && !!part.text?.trim()
  return !!PART_MAPPING[part.type]
}

function toolDefaultOpen(tool: string, shell = false, edit = false, mcp?: boolean) {
  if (tool === "bash" || tool === "background_process") return shell
  if (tool === "edit" || tool === "write" || tool === "apply_patch") return edit
  if (mcp !== undefined && !ToolRegistry.render(tool)) return mcp
}

function partDefaultOpen(part: PartType, shell = false, edit = false, mcp?: boolean) {
  if (part.type !== "tool") return
  return toolDefaultOpen(part.tool, shell, edit, mcp)
}

function PartGrow(props: {
  children: JSX.Element
  animate?: boolean
  animateToggle?: boolean
  gap?: number
  fade?: boolean
  edge?: boolean
  edgeHeight?: number
  edgeOpacity?: number
  edgeIdle?: number
  edgeFade?: number
  edgeRise?: number
  grow?: boolean
  watch?: boolean
  open?: boolean
  spring?: import("./motion").SpringConfig
  toggleSpring?: import("./motion").SpringConfig
}) {
  return (
    <GrowBox
      animate={props.animate !== false}
      animateToggle={props.animateToggle}
      fade={props.fade}
      edge={props.edge}
      edgeHeight={props.edgeHeight}
      edgeOpacity={props.edgeOpacity}
      edgeIdle={props.edgeIdle}
      edgeFade={props.edgeFade}
      edgeRise={props.edgeRise}
      gap={props.gap}
      grow={props.grow}
      watch={props.watch}
      open={props.open}
      spring={props.spring}
      toggleSpring={props.toggleSpring}
      slot="assistant-part-grow"
    >
      {props.children}
    </GrowBox>
  )
}

export function AssistantParts(props: {
  messages: AssistantMessage[]
  showAssistantCopyPartID?: string | null
  showTurnDiffSummary?: boolean
  turnDiffSummary?: () => JSX.Element
  working?: boolean
  showReasoningSummaries?: boolean
  reasoningDisplay?: ReasoningDisplay
  shellToolDefaultOpen?: boolean
  editToolDefaultOpen?: boolean
  mcpToolDefaultOpen?: boolean
  animate?: boolean
}) {
  const data = useData()
  const emptyParts: PartType[] = []
  const groupState = createGroupOpenState()
  const grouped = createMemo(() => {
    const keys: string[] = []
    const items: Record<
      string,
      | {
          type: "part"
          part: PartType
          message: AssistantMessage
          context?: boolean
          groupKey?: string
          afterTool?: boolean
          groupTail?: boolean
          groupParts?: { part: ToolPart; message: AssistantMessage }[]
        }
      | {
          type: "context"
          groupKey: string
          parts: { part: ToolPart; message: AssistantMessage }[]
          tail: boolean
          afterTool: boolean
        }
    > = {}
    const push = (key: string, item: (typeof items)[string]) => {
      keys.push(key)
      items[key] = item
    }
    const id = (part: PartType) => {
      if (part.type === "tool") return part.callID || part.id
      return part.id
    }
    const parts = props.messages.flatMap((message) => {
      const filtered = list(data.store.part?.[message.id], emptyParts).filter((part) =>
        renderable(part, props.showReasoningSummaries ?? true),
      )
      // Ensure reasoning parts appear before text parts within each message.
      // During streaming the reasoning part may arrive after the text part
      // in the store (SSE order), but visually reasoning always precedes text.
      const reasoning: typeof filtered = []
      const rest: typeof filtered = []
      for (const p of filtered) {
        if (p.type === "reasoning") reasoning.push(p)
        else rest.push(p)
      }
      return [...reasoning, ...rest].map((part) => ({ message, part }))
    })

    let start = -1

    const flush = (end: number, tail: boolean, afterTool: boolean) => {
      if (start < 0) return
      const group = parts
        .slice(start, end + 1)
        .filter((entry): entry is { part: ToolPart; message: AssistantMessage } => isContextGroupTool(entry.part))
      if (!group.length) {
        start = -1
        return
      }
      const groupKey = `context:${group[0].message.id}:${id(group[0].part)}`
      push(groupKey, {
        type: "context",
        groupKey,
        parts: group,
        tail,
        afterTool,
      })
      group.forEach((entry) => {
        push(`part:${entry.message.id}:${id(entry.part)}`, {
          type: "part",
          part: entry.part,
          message: entry.message,
          context: true,
          groupKey,
          afterTool,
          groupTail: tail,
          groupParts: group,
        })
      })
      start = -1
    }
    parts.forEach((item, index) => {
      if (isContextGroupTool(item.part)) {
        if (start < 0) start = index
        return
      }

      flush(index - 1, false, (item as { part: PartType }).part.type === "tool")
      push(`part:${item.message.id}:${id(item.part)}`, { type: "part", part: item.part, message: item.message })
    })

    flush(parts.length - 1, true, false)
    return { keys, items }
  })

  const last = createMemo(() => grouped().keys.at(-1))

  return (
    <div data-component="assistant-parts">
      <For each={grouped().keys}>
        {(key) => {
          const item = createMemo(() => grouped().items[key])
          const ctx = createMemo(() => {
            const value = item()
            if (!value) return
            if (value.type !== "context") return
            return value
          })
          const part = createMemo(() => {
            const value = item()
            if (!value) return
            if (value.type !== "part") return
            return value
          })
          const tail = createMemo(() => last() === key)
          const tool = createMemo(() => {
            const value = part()
            if (!value) return false
            return value.part.type === "tool"
          })
          const context = createMemo(() => !!part()?.context)
          const contextSpring = createMemo(() => {
            const entry = part()
            if (!entry?.context) return undefined
            if (!groupState.controlled(entry.groupKey)) return undefined
            return COLLAPSIBLE_SPRING
          })
          const contextOpen = createMemo(() => {
            const value = ctx()
            if (value) return groupState.read(value.groupKey, true)
            return groupState.read(part()?.groupKey, true)
          })
          const visible = createMemo(() => {
            if (!context()) return true
            if (ctx()) return true
            return false
          })

          const turnSummary = createMemo(() => {
            const value = part()
            if (!value) return false
            if (value.part.type !== "text") return false
            if (!props.showTurnDiffSummary) return false
            return props.showAssistantCopyPartID === value.part.id
          })
          const fade = createMemo(() => {
            if (ctx()) return true
            return tool()
          })
          const edge = createMemo(() => {
            const entry = part()
            if (!entry) return false
            if (entry.part.type !== "text") return false
            if (!props.working) return false
            return tail()
          })
          const watch = createMemo(() => !context() && !tool() && tail() && !turnSummary())
          const ctxPartsCache = new Map<string, ToolPart>()
          let ctxPartsPrev: ToolPart[] = []
          const ctxParts = createMemo(() => {
            const parts = ctx()?.parts ?? []
            if (parts.length === 0 && ctxPartsPrev.length > 0) return ctxPartsPrev
            const result: ToolPart[] = []
            for (const item of parts) {
              const k = item.part.callID || item.part.id
              const cached = ctxPartsCache.get(k)
              if (cached) {
                result.push(cached)
              } else {
                ctxPartsCache.set(k, item.part)
                result.push(item.part)
              }
            }
            ctxPartsPrev = result
            return result
          })
          const ctxPending = useContextToolPending(ctxParts, () => !!(props.working && ctx()?.tail))
          const shell = createMemo(() => {
            const value = part()
            if (!value) return
            if (value.part.type !== "tool") return
            if (value.part.tool !== "bash") return
            return value.part
          })
          const kind = createMemo(() => {
            if (ctx()) return "context"
            if (shell()) return "shell"
            const value = part()
            if (!value) return "part"
            return value.part.type
          })
          const shown = createMemo(() => {
            if (ctx()) return true
            if (shell()) return true
            const entry = part()
            if (!entry) return false
            return !entry.context
          })
          const partGrowProps = () => ({
            animate: props.animate,
            gap: 0,
            fade: fade(),
            edge: edge(),
            edgeHeight: 20,
            edgeOpacity: 0.95,
            edgeIdle: 100,
            edgeFade: 0.6,
            edgeRise: 0.1,
            grow: true,
            watch: watch(),
            animateToggle: true,
            open: visible(),
            toggleSpring: contextSpring(),
          })
          return (
            <Show when={shown()}>
              <div data-component="assistant-part-item" data-kind={kind()} data-last={tail() ? "true" : "false"}>
                <Show when={ctx()}>
                  {(entry) => (
                    <>
                      <PartGrow {...partGrowProps()}>
                        <ContextToolGroupHeader
                          parts={ctxParts()}
                          pending={ctxPending()}
                          open={contextOpen()}
                          onOpenChange={(value: boolean) => groupState.write(entry().groupKey, value)}
                        />
                      </PartGrow>
                      <ContextToolExpandedList parts={ctxParts()} expanded={contextOpen() && !ctxPending()} />
                      <ContextToolRollingResults parts={ctxParts()} pending={contextOpen() && ctxPending()} />
                    </>
                  )}
                </Show>
                <Show when={shell()}>
                  {(value) => (
                    <ShellRollingResults
                      part={value()}
                      animate={props.animate}
                      defaultOpen={props.shellToolDefaultOpen}
                    />
                  )}
                </Show>
                <Show when={!shell() ? part() : undefined}>
                  {(entry) => (
                    <Show when={!entry().context}>
                      <PartGrow {...partGrowProps()}>
                        <div>
                          <Part
                            part={entry().part}
                            message={entry().message}
                            showAssistantCopyPartID={props.showAssistantCopyPartID}
                            showTurnDiffSummary={props.showTurnDiffSummary}
                            turnDiffSummary={props.turnDiffSummary}
                            defaultOpen={partDefaultOpen(
                              entry().part,
                              props.shellToolDefaultOpen,
                              props.editToolDefaultOpen,
                              props.mcpToolDefaultOpen,
                            )}
                            reasoningDisplay={props.reasoningDisplay}
                            hideDetails={false}
                            animate={props.animate}
                            working={props.working}
                          />
                        </div>
                      </PartGrow>
                    </Show>
                  )}
                </Show>
              </div>
            </Show>
          )
        }}
      </For>
    </div>
  )
}

function isContextGroupTool(part: PartType): part is ToolPart {
  return part.type === "tool" && CONTEXT_GROUP_TOOLS.has(part.tool)
}

function ExaOutput(props: { output?: string }) {
  const links = createMemo(() => urls(props.output))
  const data = useData()

  const open = (url: string, event: MouseEvent) => {
    event.stopPropagation()
    event.preventDefault()
    const handler = data.openUrl
    if (handler) return handler(url)
    window.open(url, "_blank", "noopener,noreferrer")
  }

  return (
    <Show when={links().length > 0}>
      <div data-component="exa-tool-output">
        <div data-slot="exa-tool-links">
          <For each={links()}>
            {(url) => (
              <a data-slot="exa-tool-link" href={url} target="_blank" rel="noopener noreferrer" onClick={[open, url]}>
                {url}
              </a>
            )}
          </For>
        </div>
      </div>
    </Show>
  )
}

export function registerPartComponent(type: string, component: PartComponent) {
  PART_MAPPING[type] = component
}

export function UserMessageDisplay(props: {
  message: UserMessage
  parts: PartType[]
  interrupted?: boolean
  animate?: boolean
  queued?: boolean
  text?: string
  copyText?: string
  header?: JSX.Element
  bubbleHeader?: JSX.Element
  edit?: { label: string; onClick: () => void; disabled?: boolean }
  queuedDisabled?: boolean
  onDelete?: () => void
  onFork?: () => void
  onRevert?: () => void
  revertDisabled?: boolean
  onImageClick?: (url: string, filename?: string) => boolean
}) {
  const data = useData()
  const dialog = useDialog()
  const i18n = useI18n()
  const clipboard = useClipboard()
  const [copied, setCopied] = createSignal(false)

  const textPart = createMemo(
    () => props.parts?.find((p) => p.type === "text" && !(p as TextPart).synthetic) as TextPart | undefined,
  )

  const text = createMemo(() => props.text ?? textPart()?.text ?? "")

  const files = createMemo(() => (props.parts?.filter((p) => p.type === "file") as FilePart[]) ?? [])

  const attachments = createMemo(() =>
    files()?.filter((f) => {
      const mime = f.mime
      return mime.startsWith("image/") || mime === "application/pdf"
    }),
  )

  const inlineFiles = createMemo(() =>
    files().filter((f) => {
      const mime = f.mime
      return !mime.startsWith("image/") && mime !== "application/pdf" && f.source?.text?.start !== undefined
    }),
  )

  const agents = createMemo(() => (props.parts?.filter((p) => p.type === "agent") as AgentPart[]) ?? [])

  const model = createMemo(() => {
    const providerID = props.message.model?.providerID
    const modelID = props.message.model?.modelID
    if (!providerID || !modelID) return ""
    const match = data.store.provider?.all?.get(providerID)
    return match?.models?.[modelID]?.name ?? modelID
  })

  const stamp = createMemo(() => {
    const created = props.message.time?.created
    if (typeof created !== "number") return ""
    return new Intl.DateTimeFormat(i18n.locale(), { timeStyle: "short" }).format(new Date(created))
  })

  const metaHead = createMemo(() => {
    const agent = props.message.agent
    const items = [agent ? agent[0]?.toUpperCase() + agent.slice(1) : "", model()]
    return items.filter((x) => !!x).join("\u00A0\u00B7\u00A0")
  })

  const metaTail = createMemo(() => {
    const items = [stamp(), props.interrupted ? i18n.t("ui.message.interrupted") : ""]
    return items.filter((x) => !!x).join("\u00A0\u00B7\u00A0")
  })

  const openImagePreview = (url: string, alt?: string) => {
    if (props.onImageClick?.(url, alt)) return
    dialog.show(() => <ImagePreview src={url} alt={alt} />)
  }

  const handleCopy = async () => {
    const content = props.copyText ?? text()
    if (!content) return
    await clipboard.write(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const Delete = () => (
    <Show when={props.onDelete}>
      <Tooltip value={i18n.t("ui.message.deleteQueued")} placement="right" gutter={4}>
        <IconButton
          data-slot="user-message-delete"
          icon="close-small"
          size="normal"
          variant="ghost"
          disabled={props.queuedDisabled}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(event) => {
            event.stopPropagation()
            props.onDelete?.()
          }}
          aria-label={i18n.t("ui.message.deleteQueued")}
        />
      </Tooltip>
    </Show>
  )

  const Edit = () => (
    <Show when={props.edit}>
      {(edit) => (
        <Tooltip value={edit().label} placement="right" gutter={4}>
          <IconButton
            data-slot="user-message-edit"
            icon="edit"
            size="small"
            variant="ghost"
            disabled={props.queuedDisabled || edit().disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation()
              edit().onClick()
            }}
            aria-label={edit().label}
          />
        </Tooltip>
      )}
    </Show>
  )

  return (
    <GrowBox animate={!!props.animate} fade class="w-full min-w-0 self-stretch max-w-full">
      <div data-component="user-message" data-interrupted={props.interrupted ? "" : undefined}>
        <Show when={attachments().length > 0}>
          <div data-slot="user-message-attachments">
            <For each={attachments()}>
              {(file) => (
                <div
                  data-slot="user-message-attachment"
                  data-type={file.mime.startsWith("image/") ? "image" : "file"}
                  data-queued={props.queued ? "" : undefined}
                  onClick={() => {
                    if (file.mime.startsWith("image/") && file.url) {
                      openImagePreview(file.url, file.filename)
                    }
                  }}
                >
                  <Show
                    when={file.mime.startsWith("image/") && file.url}
                    fallback={
                      <div data-slot="user-message-attachment-icon">
                        <Icon name="folder" />
                      </div>
                    }
                  >
                    <img
                      data-slot="user-message-attachment-image"
                      src={file.url}
                      alt={file.filename ?? i18n.t("ui.message.attachment.alt")}
                    />
                  </Show>
                </div>
              )}
            </For>
          </div>
        </Show>
        <Show when={!text() && !props.header && !props.bubbleHeader && props.queued}>
          <div data-slot="user-message-queued-indicator">
            <TextShimmer text={i18n.t("ui.message.queued")} />
            <Edit />
            <Delete />
          </div>
        </Show>
        <Show when={text() || props.header || props.bubbleHeader}>
          <>
            <div data-slot="user-message-body">
              {props.header}
              <Show when={text() || props.bubbleHeader}>
                <div data-slot="user-message-text" dir="auto" data-queued={props.queued ? "" : undefined}>
                  {props.bubbleHeader}
                  <HighlightedText text={text()} references={inlineFiles()} agents={agents()} />
                </div>
              </Show>
            </div>

            {/* Queued controls live in the same reserved action row as the
                hover actions, so unqueueing swaps content without a height change. */}
            <div
              data-slot="user-message-copy-wrapper"
              data-interrupted={props.interrupted ? "" : undefined}
              data-queued={props.queued ? "" : undefined}
            >
              <Show when={props.queued}>
                <div data-slot="user-message-queued-indicator">
                  <TextShimmer text={i18n.t("ui.message.queued")} />
                  <Edit />
                  <Delete />
                </div>
              </Show>
              <Show when={!props.queued && (metaHead() || metaTail())}>
                <span data-slot="user-message-meta-wrap">
                  <Show when={metaHead()}>
                    <span data-slot="user-message-meta" class="text-12-regular text-text-weak cursor-default">
                      {metaHead()}
                    </span>
                  </Show>
                  <Show when={metaHead() && metaTail()}>
                    <span data-slot="user-message-meta-sep" class="text-12-regular text-text-weak cursor-default">
                      {"\u00A0\u00B7\u00A0"}
                    </span>
                  </Show>
                  <Show when={metaTail()}>
                    <span data-slot="user-message-meta-tail" class="text-12-regular text-text-weak cursor-default">
                      {metaTail()}
                    </span>
                  </Show>
                </span>
              </Show>
              <Show when={props.onFork}>
                <Tooltip value={i18n.t("ui.message.forkMessage")} placement="right" gutter={4}>
                  <IconButton
                    icon="fork"
                    size="normal"
                    variant="ghost"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(event) => {
                      event.stopPropagation()
                      props.onFork?.()
                    }}
                    aria-label={i18n.t("ui.message.forkMessage")}
                  />
                </Tooltip>
              </Show>
              <Show when={props.onRevert}>
                <Tooltip value={i18n.t("ui.message.revertMessage")} placement="right" gutter={4}>
                  <IconButton
                    icon="arrow-left"
                    size="normal"
                    variant="ghost"
                    disabled={props.revertDisabled}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(event) => {
                      event.stopPropagation()
                      props.onRevert?.()
                    }}
                    aria-label={i18n.t("ui.message.revertMessage")}
                  />
                </Tooltip>
              </Show>
              <Show when={!props.queued}>
                <Tooltip
                  value={copied() ? i18n.t("ui.message.copied") : i18n.t("ui.message.copyMessage")}
                  placement="right"
                  gutter={4}
                >
                  <IconButton
                    icon={copied() ? "check" : "copy"}
                    size="normal"
                    variant="ghost"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(event) => {
                      event.stopPropagation()
                      handleCopy()
                    }}
                    aria-label={copied() ? i18n.t("ui.message.copied") : i18n.t("ui.message.copyMessage")}
                  />
                </Tooltip>
              </Show>
            </div>
          </>
        </Show>
      </div>
    </GrowBox>
  )
}

function HighlightedText(props: { text: string; references: FilePart[]; agents: AgentPart[] }) {
  const segments = createMemo(() => {
    return buildHighlightedTextSegments(props.text, props.references, props.agents)
  })

  const data = useData()

  const session = (segment: HighlightSegment) => {
    const ref = props.references.find((ref) => ref.source?.text?.value === segment.text)
    const url = (ref as { url?: unknown } | undefined)?.url
    if (typeof url !== "string" || !url.startsWith("session:")) return
    return url.slice("session:".length)
  }

  const click = (segment: HighlightSegment, e: MouseEvent) => {
    if (segment.type !== "file") return
    e.preventDefault()
    // Past-chat mentions carry a session: URL — open that session instead of a file.
    const id = session(segment)
    if (id) {
      data.navigateToSession?.(id)
      return
    }
    if (!data.openFile) return
    const path = segment.text.replace(/^@/, "")
    if (path) data.openFile(path)
  }

  return (
    <For each={segments()}>
      {(segment) => (
        <span
          data-highlight={segment.type}
          data-clickable={
            segment.type === "file" && (session(segment) ? data.navigateToSession : data.openFile) ? "" : undefined
          }
          onClick={[click, segment]}
        >
          {segment.text}
        </span>
      )}
    </For>
  )
}

export function Part(props: MessagePartProps) {
  const component = createMemo(() => PART_MAPPING[props.part.type])
  return (
    <Show when={component()}>
      <Dynamic
        component={component()}
        part={props.part}
        message={props.message}
        hideDetails={props.hideDetails}
        defaultOpen={props.defaultOpen}
        forceOpen={props.forceOpen}
        reasoningDisplay={props.reasoningDisplay}
        settled={props.settled}
        showAssistantCopyPartID={props.showAssistantCopyPartID}
        showTurnDiffSummary={props.showTurnDiffSummary}
        turnDiffSummary={props.turnDiffSummary}
        animate={props.animate}
        working={props.working}
        feedback={props.feedback}
        throughput={props.throughput}
        turnMeta={props.turnMeta}
        readonly={props.readonly}
      />
    </Show>
  )
}

export interface ToolProps {
  input: Record<string, any>
  metadata: Record<string, any>
  partMetadata?: Record<string, any>
  tool: string
  partID?: string
  callID?: string
  sessionID?: string
  output?: string
  status?: string
  attachments?: FilePart[]
  hideDetails?: boolean
  defaultOpen?: boolean
  forceOpen?: boolean
  locked?: boolean
  animate?: boolean
  readonly?: boolean
}

export type ToolComponent = Component<ToolProps>

const state: Record<
  string,
  {
    name: string
    render?: ToolComponent
  }
> = {}

export function registerTool(input: { name: string; render?: ToolComponent }) {
  state[input.name] = input
  return input
}

export function getTool(name: string) {
  return state[name]?.render
}

export const ToolRegistry = {
  register: registerTool,
  render: getTool,
}

function ToolFileAccordion(props: { path: string; actions?: JSX.Element; children: JSX.Element }) {
  const value = createMemo(() => props.path || "tool-file")

  return (
    <Accordion
      multiple
      data-scope="apply-patch"
      style={{ "--sticky-accordion-offset": "37px" }}
      defaultValue={[value()]}
    >
      <Accordion.Item value={value()}>
        <StickyAccordionHeader>
          <Accordion.Trigger>
            <div data-slot="apply-patch-trigger-content">
              <div data-slot="apply-patch-file-info">
                <FileIcon node={{ path: props.path, type: "file" }} />
                <div data-slot="apply-patch-file-name-container">
                  <Show when={props.path.includes("/")}>
                    <span data-slot="apply-patch-directory">{`\u2066${getDirectory(props.path)}\u2069`}</span>
                  </Show>
                  <span data-slot="apply-patch-filename">{getFilename(props.path)}</span>
                </div>
              </div>
              <div data-slot="apply-patch-trigger-actions">
                {props.actions}
                <Icon name="chevron-grabber-vertical" size="small" />
              </div>
            </div>
          </Accordion.Trigger>
        </StickyAccordionHeader>
        <Accordion.Content>{props.children}</Accordion.Content>
      </Accordion.Item>
    </Accordion>
  )
}

// GenericTool (upstream) does not render output; this override does.
// When hideDetails is true, render as a row (no content), otherwise as a panel with markdown output.

PART_MAPPING["tool"] = function ToolPartDisplay(props) {
  const i18n = useI18n()
  const part = props.part as ToolPart
  const hideQuestion = createMemo(() => part.tool === "question" && busy(part.state.status))
  const isDismissedQuestionError = createMemo(() => {
    if (part.tool !== "question") return false
    if (part.state.status !== "error" || !part.state.error) return false
    const errStr = typeof part.state.error === "string" ? part.state.error : ""
    return errStr.includes("dismissed this question")
  })

  const emptyInput: Record<string, any> = {}
  const emptyMetadata: Record<string, any> = {}

  const input = () => part.state?.input ?? emptyInput
  // @ts-expect-error
  const meta = () => part.state?.metadata ?? emptyMetadata
  const top = () => part.metadata ?? emptyMetadata

  const render = createMemo(() => ToolRegistry.render(part.tool) ?? McpTool)

  return (
    <Show when={!hideQuestion()}>
      <div data-component="tool-part-wrapper" data-part-type="tool" data-tool={part.tool}>
        <Switch>
          <Match when={part.state.status === "error" && part.state.error}>
            {(error) => {
              const cleaned = error().replace("Error: ", "")
              if (isDismissedQuestionError()) {
                return (
                  <Dynamic
                    component={render()}
                    input={input()}
                    tool={part.tool}
                    partID={part.id}
                    callID={part.callID}
                    metadata={meta()}
                    partMetadata={top()}
                    // @ts-expect-error
                    output={part.state.output}
                    status={part.state.status}
                    hideDetails={props.hideDetails}
                    defaultOpen={props.defaultOpen}
                    forceOpen={props.forceOpen}
                    animate
                    readonly={props.readonly}
                  />
                )
              }
              const hint =
                cleaned.includes("before overwriting it. Use the Read tool first") ||
                cleaned.includes("has been modified since it was last read") ||
                cleaned.includes("oldString and newString are identical") ||
                cleaned.includes("must match exactly, including whitespace") ||
                cleaned.includes("Found multiple matches for oldString")
              if (hint) {
                return (
                  <div data-component="tool-hint">
                    <Icon name="arrow-right" size="small" />
                    <span data-slot="tool-hint-message">{cleaned}</span>
                  </div>
                )
              }
              const [title, ...rest] = cleaned.split(": ")
              const message = rest.join(": ")
              const status = message.match(/^(\d{3})(?:\s+|$)/)
              const code = status?.[1]
              const detail = code ? message.slice(code.length).trimStart() : message
              return (
                <Card variant="error">
                  <div data-component="tool-error">
                    <Icon name="circle-ban-sign" size="small" />
                    <Switch>
                      <Match when={title && title.length < 30}>
                        <div data-slot="message-part-tool-error-content">
                          <div data-slot="message-part-tool-error-heading">
                            <div data-slot="message-part-tool-error-title">{title}</div>
                            <Show when={code}>
                              <span data-slot="message-part-tool-error-code">{code}</span>
                            </Show>
                          </div>
                          <Show when={detail}>
                            <span data-slot="message-part-tool-error-message">{detail}</span>
                          </Show>
                        </div>
                      </Match>
                      <Match when={true}>
                        <span data-slot="message-part-tool-error-message">{cleaned}</span>
                      </Match>
                    </Switch>
                  </div>
                </Card>
              )
            }}
          </Match>
          <Match when={true}>
            <ToolApprovalProvider
              value={() =>
                resolveToolApproval(
                  meta(),
                  i18n.t as (k: string, p?: Record<string, string | number | boolean>) => string,
                )
              }
            >
              <Dynamic
                component={render()}
                input={input()}
                tool={part.tool}
                partID={part.id}
                callID={part.callID}
                sessionID={part.sessionID}
                metadata={meta()}
                partMetadata={top()}
                // @ts-expect-error
                output={part.state.output}
                status={part.state.status}
                // @ts-expect-error
                attachments={part.state.attachments}
                hideDetails={props.hideDetails}
                defaultOpen={props.defaultOpen}
                forceOpen={props.forceOpen}
                animate
                readonly={props.readonly}
              />
            </ToolApprovalProvider>
          </Match>
        </Switch>
      </div>
    </Show>
  )
}

PART_MAPPING["compaction"] = function CompactionPartDisplay() {
  const i18n = useI18n()
  return (
    <div data-component="compaction-part">
      <div data-slot="compaction-part-divider">
        <span data-slot="compaction-part-line" />
        <span data-slot="compaction-part-label" class="text-12-regular text-text-weak">
          {i18n.t("ui.messagePart.compaction")}
        </span>
        <span data-slot="compaction-part-line" />
      </div>
    </div>
  )
}

PART_MAPPING["text"] = TextPartDisplay

PART_MAPPING["reasoning"] = ReasoningPartDisplay

registerBuiltinToolRenderers({ ToolRegistry, getDirectory, ExaOutput, ToolFileAccordion })
