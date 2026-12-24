import type * as vscode from "vscode"
import type { Config, Event, KiloClient } from "@kilocode/sdk/v2/client"
import type { SyncPayload, WirePayload } from "../services/cli-backend/sdk-sse-adapter"
import type { ConfigTarget } from "./config-bindings"

export type ReviewCommentsHandler = (
  comments: unknown[],
  autoSend: boolean,
  sessionID?: string,
  directory?: string,
) => void

export type MessageLoadMode = "replace" | "prepend" | "focus" | "reconcile"
export type ContextMessage = { contextDirectory?: unknown }
export type TypedWebviewMessage = {
  type: string
  value?: unknown
}

export type WebviewMessage = Parameters<Parameters<vscode.Webview["onDidReceiveMessage"]>[0]>[0]

export type SendWebviewMessage = {
  type: "sendMessage"
  text: string
  messageID?: unknown
  sessionID?: string
  draftID?: unknown
  providerID?: string
  modelID?: string
  agent?: string
  variant?: string
  files?: unknown
  review?: unknown
  browserFeedback?: unknown
  agentManagerContext?: unknown
  contextDirectory?: unknown
  injectedTitle?: unknown
}

export type SandboxSupportClient = {
  support: (
    parameters: { directory?: string },
    options: { throwOnError: true },
  ) => Promise<{ data: { available: boolean; reason?: string } }>
}

export type ConfigSnapshot = {
  effective: Config
  targets: { global: ConfigTarget; project: ConfigTarget }
}

export type RawSyncPayload = Extract<WirePayload, { type: "sync" }>

export type LegacySyncEvent =
  | {
      id: string
      type: "message.updated"
      properties: Extract<SyncPayload, { name: "message.updated.1" }>["data"]
    }
  | {
      id: string
      type: "message.removed"
      properties: Extract<SyncPayload, { name: "message.removed.1" }>["data"]
    }
  | {
      id: string
      type: "message.part.updated"
      properties: Extract<SyncPayload, { name: "message.part.updated.1" }>["data"]
    }
  | {
      id: string
      type: "message.part.removed"
      properties: Extract<SyncPayload, { name: "message.part.removed.1" }>["data"]
    }
  | {
      id: string
      type: "session.created"
      properties: Extract<SyncPayload, { name: "session.created.1" }>["data"]
    }
  | {
      source: "sync"
      id: string
      seq: number
      type: "session.updated"
      properties: Extract<SyncPayload, { name: "session.updated.1" }>["data"]
    }
  | {
      id: string
      type: "session.deleted"
      properties: Extract<SyncPayload, { name: "session.deleted.1" }>["data"]
    }

export type ProviderEvent = Event | LegacySyncEvent

export type ContextRequestMessage =
  | { type: "requestFileSearch"; query: string; requestId: string; sessionID?: string }
  | { type: "requestSessionSearch"; requestId: string; sessionID?: string }
  | { type: "requestFilePicker"; requestId: string }
  | { type: "requestTerminalContext"; requestId: string; sessionID?: string; agentManagerContext?: string }

export type KiloSandboxClient = KiloClient | null
