import * as vscode from "vscode"
import type { KiloClient } from "@kilocode/sdk/v2/client"
import { normalizeEnhancePromptErrorMessage } from "../../enhance-prompt-error"
import { getErrorMessage } from "../../oynx-provider-utils"

export interface EnhancePromptContext {
  client: KiloClient | null
  postMessage(message: Record<string, unknown>): void
}

export function handleEnhancePromptMessage(
  ctx: EnhancePromptContext,
  message: { text: string; requestId: string },
): void {
  const sdkClient = ctx.client
  if (!sdkClient) {
    ctx.postMessage({
      type: "enhancePromptError",
      error: "Not connected to CLI backend",
      requestId: message.requestId,
    })
    return
  }
  void sdkClient.enhancePrompt
    .enhance({ text: message.text }, { throwOnError: true })
    .then(({ data }) => {
      ctx.postMessage({ type: "enhancePromptResult", text: data.text, requestId: message.requestId })
    })
    .catch((err: unknown) => {
      const raw = getErrorMessage(err) || "Failed to enhance prompt"
      const msg = normalizeEnhancePromptErrorMessage(raw)
      console.error("[Oynx] OynxProvider: Failed to enhance prompt:", err)
      vscode.window.showErrorMessage(`Enhance prompt failed: ${msg}`)
      ctx.postMessage({
        type: "enhancePromptError",
        error: msg,
        requestId: message.requestId,
      })
    })
}
