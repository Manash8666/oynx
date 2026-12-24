import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js"
import { useBoardNavigation } from "../../context/board-navigation"
import { useData } from "../../context"
import { useI18n } from "../../context/i18n"
import { BasicTool } from "../basic-tool"
import { BoardMessage, BoardParticipantStack, BoardRoute } from "../board-message"
import { preview } from "../board-route"
import { Icon } from "../icon"
import { Markdown } from "../markdown"
import type { ToolProps } from "../message-part"
import { busy, createThrottledValue, TEXT_RENDER_THROTTLE_MS } from "../tool-utils"
import { ToolText, ToolTriggerRow } from "./tool-primitives"

export function McpTool(props: ToolProps) {
  const i18n = useI18n()
  const navigate = useBoardNavigation()
  const board = () => props.tool === "board_post" || props.tool === "board_read"
  const record = (value: unknown): value is Record<string, unknown> =>
    !!value && typeof value === "object" && !Array.isArray(value)
  const result = createMemo(() => {
    if (!board() || !props.output) return undefined
    try {
      const value: unknown = JSON.parse(props.output)
      return record(value) ? value : undefined
    } catch {
      return undefined
    }
  })
  const messages = createMemo(() => {
    const data = result()
    if (!data) return undefined
    const rows = props.tool === "board_post" ? [data] : data.messages
    if (!Array.isArray(rows)) return undefined
    const items = rows.filter(
      (item): item is Record<string, unknown> & { body: string; from: string; to: string } =>
        record(item) && typeof item.body === "string" && typeof item.from === "string" && typeof item.to === "string",
    )
    return items.length === rows.length ? items : undefined
  })
  // The stored route only arrives with the result. While the model still
  // streams the post, derive the sender and recipient from the session store
  // so the trigger shows the real avatars and titles from the first frame.
  const data = props.tool === "board_post" ? useData() : undefined
  const live = () => props.status === "pending" || props.status === "running"
  const guess = createMemo(() => {
    if (!data || !live() || !props.sessionID) return undefined
    return preview(data.store.session, props.sessionID, props.input.to)
  })
  const participants = createMemo(() => {
    const seen = new Set<string>()
    const ids: string[] = []
    for (const item of messages() ?? []) {
      for (const id of [item.from, item.to]) {
        if (!id || id === "ALL" || seen.has(id)) continue
        seen.add(id)
        ids.push(id)
      }
    }
    const main = ids.indexOf("main")
    if (main > 0) {
      ids.splice(main, 1)
      ids.unshift("main")
    }
    return ids
  })
  const trigger = () => {
    if (props.tool === "board_post")
      return (
        <BoardRoute
          from={props.metadata.from ?? result()?.from ?? guess()?.from}
          to={props.metadata.to ?? result()?.to ?? guess()?.to ?? props.input.to}
          fromLabel={props.metadata.fromLabel ?? result()?.fromLabel ?? guess()?.fromLabel}
          toLabel={props.metadata.toLabel ?? result()?.toLabel ?? guess()?.toLabel}
          pending={live()}
          onSessionClick={navigate}
          semantic={false}
        />
      )
    if (props.tool === "board_read") {
      const rows = messages()
      return { title: i18n.t("ui.messagePart.board.read"), subtitle: rows ? String(rows.length) : undefined }
    }
    return { title: props.tool, subtitle: subtitle(), args: inputArgs() }
  }
  const labelKeys = ["description", "query", "url", "filePath", "path", "pattern", "name"]
  const skipKeys = new Set(labelKeys)

  const subtitle = () =>
    labelKeys
      .map((key) => props.input?.[key])
      .find((value): value is string => typeof value === "string" && value.length > 0)

  const inputArgs = () => {
    if (!props.input) return []
    return Object.entries(props.input)
      .filter(([key]) => !skipKeys.has(key))
      .flatMap(([key, value]) => {
        if (typeof value === "string") return [`${key}=${value}`]
        if (typeof value === "number") return [`${key}=${value}`]
        if (typeof value === "boolean") return [`${key}=${value}`]
        return []
      })
      .slice(0, 1)
  }

  const formatted = createMemo(() => {
    if (!props.input || Object.keys(props.input).length === 0) return ""
    return "```json\n" + JSON.stringify(props.input, null, 2) + "\n```"
  })

  const formattedOutput = createMemo(() => {
    if (messages() || !props.output) return undefined
    try {
      const parsed = JSON.parse(props.output)
      return "```json\n" + JSON.stringify(parsed, null, 2) + "\n```"
    } catch {
      return props.output
    }
  })

  return (
    <Show
      when={!props.hideDetails}
      fallback={
        <BasicTool
          hideDetails
          icon={board() ? "task" : "mcp"}
          iconNode={
            props.tool === "board_read" ? (
              <BoardParticipantStack ids={participants()} onSessionClick={navigate} semantic={false} />
            ) : undefined
          }
          status={props.status}
          trigger={trigger()}
        />
      }
    >
      <BasicTool
        icon={board() ? "task" : "mcp"}
        iconNode={
          props.tool === "board_read" ? (
            <BoardParticipantStack ids={participants()} onSessionClick={navigate} semantic={false} />
          ) : undefined
        }
        defer={board()}
        status={props.status}
        tool={props.tool}
        partID={props.partID}
        callID={props.callID}
        trigger={trigger()}
        defaultOpen={props.defaultOpen}
        forceOpen={props.forceOpen}
        locked={props.locked}
      >
        <Show when={!messages() && formatted()}>
          {(text) => (
            <>
              <div data-slot="mcp-section-label">{i18n.t("ui.messagePart.mcp.input")}</div>
              <div data-component="tool-output" data-scrollable>
                <Markdown text={text()} />
              </div>
            </>
          )}
        </Show>
        <Show when={!messages() && formattedOutput()}>
          {(text) => (
            <>
              <Show when={formatted()}>
                <div data-slot="mcp-tool-divider" />
              </Show>
              <div data-slot="mcp-section-label">{i18n.t("ui.messagePart.mcp.output")}</div>
              <div data-component="tool-output" data-scrollable>
                <Markdown text={text()} />
              </div>
            </>
          )}
        </Show>
        <Show when={messages()}>
          {(rows) => (
            <div data-component="board-messages">
              <Show
                when={rows().length}
                fallback={<span data-slot="board-message-note">{i18n.t("ui.messagePart.board.empty")}</span>}
              >
                <For each={rows()}>
                  {(message) => <BoardMessage {...message} route={props.tool === "board_read"} />}
                </For>
              </Show>
              <Show when={props.tool === "board_post" && props.status === "completed"}>
                <span data-slot="board-message-note">{i18n.t("ui.messagePart.board.stored")}</span>
              </Show>
              <Show when={typeof result()?.warning === "string" && String(result()?.warning)}>
                {(warning) => <span data-slot="board-message-note">{warning()}</span>}
              </Show>
            </div>
          )}
        </Show>
      </BasicTool>
    </Show>
  )
}
