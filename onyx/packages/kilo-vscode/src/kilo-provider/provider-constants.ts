/** Webview messages handled by `KiloProvider.handleMcpMessage`, routed ahead of the main message switch. */
export const MCP_MESSAGE_TYPES = new Set([
  "removeMcp",
  "requestMcpStatus",
  "connectMcp",
  "disconnectMcp",
  "requestMcpAuthState",
  "signInMcp",
  "cancelMcpSignIn",
  "resetMcpAuth",
  "requestMcpBundles",
])

/** message.part.* events are always session-scoped; drop them when the session is unknown. */
export const SESSION_SCOPED_PART_EVENTS = new Set(["message.part.updated", "message.part.delta", "message.part.removed"])

export const isSessionScopedPartEvent = (type: string) => SESSION_SCOPED_PART_EVENTS.has(type)

/** Events that change the activity state of a sidebar row: status, outcome, input requests, and wakeups. */
export const ACTIVITY_EVENTS = new Set<string>([
  "session.status",
  "session.deleted",
  "session.wakeup",
  "session.turn.close",
  "session.error",
  "permission.asked",
  "permission.replied",
  "question.asked",
  "question.replied",
  "question.rejected",
  "suggestion.shown",
  "suggestion.accepted",
  "suggestion.dismissed",
])

export const SPEECH_CONFIG_MESSAGES = new Set(["configLoaded", "configUpdated", "configUpdateFailed"])
