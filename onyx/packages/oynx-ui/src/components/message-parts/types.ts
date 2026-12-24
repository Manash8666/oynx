import type { Component, JSX } from "solid-js"
import type { Message as MessageType, Part as PartType, Todo } from "@kilocode/sdk/v2"
import type { IconProps } from "../icon"
import type { ReasoningDisplay } from "../reasoning-open"

export interface Diagnostic {
  range: {
    start: { line: number; character: number }
    end: { line: number; character: number }
  }
  message: string
  severity?: number
}

export type TodoItem = Todo & {
  changed?: boolean
  done?: boolean
  started?: boolean
}

export type TodoView = {
  mode?: "full" | "compact"
  todos?: TodoItem[]
  hiddenBefore?: number
  hiddenAfter?: number
}

export interface MessageFeedbackControls {
  enabled?: boolean
  rating?: "up" | "down"
  onRate?: (rating: "up" | "down" | null) => void
}

export interface MessagePartProps {
  part: PartType
  message: MessageType
  hideDetails?: boolean
  defaultOpen?: boolean
  /** True when this part contains the transcript search's current match —
   * forces a collapsed tool/reasoning block open so the user can see the
   * highlighted match without manually expanding it first. */
  forceOpen?: boolean
  /** How reasoning blocks render: expanded (open body), preview (capped
   * scrolling viewport), or headline (header only until opened). */
  reasoningDisplay?: ReasoningDisplay
  /** True when the stream has moved past this reasoning part. Encrypted
   * reasoning items hold every summary's `time.end` until the whole item
   * finishes, so the caller settles finished summaries from the part order. */
  settled?: boolean
  showAssistantCopyPartID?: string | null
  showTurnDiffSummary?: boolean
  turnDiffSummary?: () => JSX.Element
  animate?: boolean
  working?: boolean
  feedback?: MessageFeedbackControls
  throughput?: JSX.Element
  /** Finish time and duration for the turn, rendered inline in the assistant
   * copy/feedback action row rather than on its own line. */
  turnMeta?: JSX.Element
  readonly?: boolean
}

export type PartComponent = Component<MessagePartProps>

export type ToolInfo = {
  icon: IconProps["name"]
  title: string
  subtitle?: string
}
