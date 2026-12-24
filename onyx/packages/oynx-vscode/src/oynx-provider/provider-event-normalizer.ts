import type { Agent, KiloClient } from "@kilocode/sdk/v2/client"
import { normalize, type SSEPayload } from "../services/cli-backend/sdk-sse-adapter"
import { parseFeedback } from "../shared/browser-feedback"
import { withGlobalSpeechToText, type SpeechToTextConfig } from "../speech-to-text/source"
import { SPEECH_CONFIG_MESSAGES } from "./provider-constants"
import type { LegacySyncEvent, ProviderEvent, RawSyncPayload, SandboxSupportClient } from "./provider-types"

export function feedbackMessage(message: { text: string; review?: unknown; browserFeedback?: unknown }) {
  return parseFeedback({ review: message.review, browserFeedback: message.browserFeedback }, message.text)
}

export function sandboxClient(client: KiloClient | null) {
  const sandbox = client?.sandbox
  return sandbox as (typeof sandbox & SandboxSupportClient) | undefined
}

/** Map agent data to the subset of fields sent to the webview. */
export const mapAgent = (a: Agent) => ({
  name: a.name,
  displayName: a.displayName,
  source: a.source,
  description: a.description,
  mode: a.mode,
  native: a.native,
  hidden: a.hidden,
  color: a.color,
  deprecated: a.deprecated,
  permission: a.permission,
  model: a.model,
})

export function isLegacySyncEvent(event: ProviderEvent): event is LegacySyncEvent {
  if (event.type === "session.updated") return "source" in event && event.source === "sync"
  return (
    event.type === "message.updated" ||
    event.type === "message.removed" ||
    event.type === "message.part.updated" ||
    event.type === "message.part.removed" ||
    event.type === "session.created" ||
    event.type === "session.deleted"
  )
}

export function unwrapSyncEvent(event: SSEPayload | RawSyncPayload): ProviderEvent | undefined {
  if (event.type !== "sync") return event
  const payload = "syncEvent" in event ? normalize(event) : event

  switch (payload.name) {
    case "message.updated.1":
      return { id: payload.id, type: "message.updated", properties: payload.data }
    case "message.removed.1":
      return { id: payload.id, type: "message.removed", properties: payload.data }
    case "message.part.updated.1":
      return { id: payload.id, type: "message.part.updated", properties: payload.data }
    case "message.part.removed.1":
      return { id: payload.id, type: "message.part.removed", properties: payload.data }
    case "session.created.1":
      return { id: payload.id, type: "session.created", properties: payload.data }
    case "session.updated.1":
      return { source: "sync", id: payload.id, seq: payload.seq, type: "session.updated", properties: payload.data }
    case "session.deleted.1":
      return { id: payload.id, type: "session.deleted", properties: payload.data }
    default:
      return undefined
  }
}

/**
 * A project overlay must not enable or redirect custom voice input. The webview
 * only sees the global speech-to-text values, matching what the host resolves.
 */
export function withGlobalSpeechToTextMessage(message: unknown): unknown {
  if (!message || typeof message !== "object") return message
  const msg = message as { type?: unknown; config?: unknown; globalConfig?: unknown }
  if (typeof msg.type !== "string" || !SPEECH_CONFIG_MESSAGES.has(msg.type)) return message
  if (!msg.config || typeof msg.config !== "object") return message
  const global =
    msg.globalConfig && typeof msg.globalConfig === "object" ? (msg.globalConfig as SpeechToTextConfig) : undefined
  return { ...msg, config: withGlobalSpeechToText(msg.config as SpeechToTextConfig, global) }
}
