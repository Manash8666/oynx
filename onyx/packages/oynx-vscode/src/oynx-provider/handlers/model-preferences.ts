import type * as vscode from "vscode"
import { validateFavorites, validateRecents } from "../../provider-actions"

export interface ModelPreferencesContext {
  extensionContext: vscode.ExtensionContext | undefined
  postMessage(message: Record<string, unknown>): void
  notifyFavoritesChanged(favorites: { providerID: string; modelID: string }[]): void
}

export interface ModelPreferencesMessage {
  type?: string
  key?: string
  value?: string
  recents?: unknown
  action?: "add" | "remove"
  providerID?: string
  modelID?: string
}

async function persistVariant(ctx: ModelPreferencesContext, key?: string, value?: string): Promise<void> {
  if (typeof key !== "string" || typeof value !== "string") return
  const stored = ctx.extensionContext?.globalState.get<Record<string, string>>("variantSelections") ?? {}
  stored[key] = value
  await ctx.extensionContext?.globalState.update("variantSelections", stored)
}

async function toggleFavorite(ctx: ModelPreferencesContext, message: ModelPreferencesMessage): Promise<void> {
  if (!message.action || typeof message.providerID !== "string" || typeof message.modelID !== "string") return
  const current = validateFavorites(ctx.extensionContext?.globalState.get("favoriteModels"))
  const key = `${message.providerID}/${message.modelID}`
  const exists = current.some((f) => `${f.providerID}/${f.modelID}` === key)
  const favorites =
    message.action === "add" && !exists
      ? [...current, { providerID: message.providerID, modelID: message.modelID }]
      : message.action === "remove" && exists
        ? current.filter((f) => `${f.providerID}/${f.modelID}` !== key)
        : current
  await ctx.extensionContext?.globalState.update("favoriteModels", favorites)
  ctx.notifyFavoritesChanged(favorites)
}

export async function handleModelPreferencesMessage(
  ctx: ModelPreferencesContext,
  message: ModelPreferencesMessage,
): Promise<boolean> {
  switch (message.type) {
    case "persistVariant":
      await persistVariant(ctx, message.key, message.value)
      return true
    case "requestVariants":
      ctx.postMessage({
        type: "variantsLoaded",
        variants: ctx.extensionContext?.globalState.get<Record<string, string>>("variantSelections") ?? {},
      })
      return true
    case "persistRecents":
      await ctx.extensionContext?.globalState.update("recentModels", validateRecents(message.recents))
      return true
    case "requestRecents":
      ctx.postMessage({
        type: "recentsLoaded",
        recents: validateRecents(ctx.extensionContext?.globalState.get("recentModels")),
      })
      return true
    case "toggleFavorite":
      await toggleFavorite(ctx, message)
      return true
    case "requestFavorites":
      ctx.postMessage({
        type: "favoritesLoaded",
        favorites: validateFavorites(ctx.extensionContext?.globalState.get("favoriteModels")),
      })
      return true
    default:
      return false
  }
}
