import { createMemo, Show, type JSX } from "solid-js"
import { getDirectory as _getDirectory, getFilename } from "@opencode-ai/core/util/path"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { useData } from "../../context"
import { useI18n } from "../../context/i18n"
import { DiffChanges } from "../diff-changes"
import { Icon } from "../icon"
import { IconButton } from "../icon-button"
import { Tooltip } from "../tooltip"
import { relativizeProjectPath } from "./utils"

export type DiffValue = { additions: number; deletions: number } | { additions: number; deletions: number }[]

function getDirectory(path: string | undefined) {
  const data = useData()
  return relativizeProjectPath(_getDirectory(path), data.directory)
}

export function WebfetchMeta(props: { url: string }) {
  const data = useData()

  const open = (event: MouseEvent) => {
    event.stopPropagation()
    event.preventDefault()
    const handler = data.openUrl
    if (handler) return handler(props.url)
    window.open(props.url, "_blank", "noopener,noreferrer")
  }

  return (
    <span data-slot="webfetch-meta">
      <a
        data-slot="basic-tool-tool-subtitle"
        class="clickable subagent-link"
        title={props.url}
        href={props.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={open}
      >
        {props.url}
      </a>
      <div data-component="tool-action" onClick={open} style={{ cursor: "pointer" }}>
        <Icon name="square-arrow-top-right" size="small" />
      </div>
    </span>
  )
}

export function TaskLink(props: { href: string; text: string; onClick: (e: MouseEvent) => void }) {
  return (
    <a data-slot="basic-tool-tool-subtitle" class="clickable subagent-link" href={props.href} onClick={props.onClick}>
      {props.text}
    </a>
  )
}

export function ToolText(props: { text: string; onClick?: (event: MouseEvent) => void }) {
  return (
    <span data-slot="basic-tool-tool-subtitle" classList={{ clickable: !!props.onClick }} onClick={props.onClick}>
      {props.text}
    </span>
  )
}

export function ToolLoadedFile(props: { text: string; onClick?: () => void }) {
  return (
    <div class="w-full min-w-0">
      <div data-component="tool-loaded-file" classList={{ clickable: !!props.onClick }} onClick={props.onClick}>
        <Icon name="enter" size="small" />
        <span>{props.text}</span>
      </div>
    </div>
  )
}

export function ToolTriggerRow(props: {
  title: string
  pending: boolean
  subtitle?: string
  args?: string[]
  action?: JSX.Element
  onClick?: (event: MouseEvent) => void
}) {
  const detail = createMemo(() => [props.subtitle, ...(props.args ?? [])].filter((x): x is string => !!x).join(" "))

  return (
    <div data-slot="basic-tool-tool-info-structured">
      <div data-slot="basic-tool-tool-info-main">
        <span data-slot="basic-tool-tool-title">
          <TextShimmer text={props.title} active={props.pending} />
        </span>
        <Show when={detail()}>{(text) => <ToolText text={text()} onClick={props.onClick} />}</Show>
      </div>
      <Show when={props.action}>{props.action}</Show>
    </div>
  )
}

export function ToolMetaLine(props: {
  filename: string
  path?: string
  changes?: DiffValue
  soft?: boolean
  onClick?: (e: MouseEvent) => void
}) {
  return (
    <span
      title={props.path ? `${props.filename} ${props.path}` : props.filename}
      data-slot={props.soft ? "basic-tool-tool-subtitle" : "message-part-meta-line"}
      classList={{
        "message-part-meta-line": !!props.soft,
        soft: !!props.soft,
        clickable: !!props.onClick,
      }}
      onClick={props.onClick}
    >
      <span data-slot="message-part-title-filename">{props.filename}</span>
      <Show when={props.path}>
        <span data-slot="message-part-directory-inline">{`\u2066${props.path}\u2069`}</span>
      </Show>
      <Show when={props.changes}>{(changes) => <DiffChanges changes={changes()} />}</Show>
    </span>
  )
}

export function ToolFileMeta(props: { filePath?: string; changes?: DiffValue; fallback?: JSX.Element }) {
  const filename = () => getFilename(props.filePath ?? "")
  return (
    <Show when={filename()} fallback={props.fallback}>
      {(name) => (
        <ToolMetaLine
          filename={name()}
          path={props.filePath?.includes("/") ? getDirectory(props.filePath!) : undefined}
          changes={props.changes}
        />
      )}
    </Show>
  )
}

export function ToolChanges(props: { changes: DiffValue; slot?: string }) {
  return (
    <div data-slot={props.slot}>
      <DiffChanges changes={props.changes} />
    </div>
  )
}

export function ToolDiffAction(props: { when: boolean; onClick: (e: MouseEvent) => void }) {
  const i18n = useI18n()
  return (
    <Show when={props.when}>
      <span data-slot="tool-trigger-actions">
        <Tooltip value={i18n.t("ui.messagePart.openInDiffViewer")} placement="top" gutter={4}>
          <IconButton
            icon="square-arrow-top-right"
            size="small"
            variant="ghost"
            onMouseDown={(e) => e.preventDefault()}
            onClick={props.onClick}
            aria-label={i18n.t("ui.messagePart.openInDiffViewer")}
          />
        </Tooltip>
      </span>
    </Show>
  )
}

export function ShellText(props: { text: string }) {
  return (
    <span data-component="shell-submessage">
      <span data-slot="basic-tool-tool-subtitle">
        <span data-slot="shell-submessage-value">{props.text}</span>
      </span>
    </span>
  )
}
