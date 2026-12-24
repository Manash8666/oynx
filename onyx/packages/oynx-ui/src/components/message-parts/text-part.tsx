import { createEffect, createMemo, createSignal, For, Match, onCleanup, onMount, Show, Switch } from "solid-js"
import type { AssistantMessage, TextPart } from "@kilocode/sdk/v2"
import { extractFilePathFromHref } from "@opencode-ai/ui/file-path"
import { useData } from "../../context"
import { useClipboard } from "../../context/clipboard"
import { useI18n } from "../../context/i18n"
import { deferredHighlight } from "../../context/marked"
import { checkFile } from "../../file-link-validator"
import { escapeHtml } from "../../util/escape-html"
import { GrowBox } from "../grow-box"
import { Icon } from "../icon"
import { IconButton } from "../icon-button"
import { Markdown } from "../markdown"
import { Tooltip } from "../tooltip"
import { createThrottledValue, STREAMING_TEXT_RENDER_THROTTLE_MS, TEXT_RENDER_THROTTLE_MS } from "../tool-utils"
import type { MessagePartProps } from "./types"
import { relativizeProjectPath } from "./utils"

export function TextPartDisplay(props: MessagePartProps) {
  const data = useData()
  const i18n = useI18n()
  const clipboard = useClipboard()
  const part = () => props.part as TextPart

  const displayText = () => (part().text ?? "").trim()

  // Assistant message is still in-flight when `time.completed` hasn't been set.
  // Used as a render guard for synthetic status parts so stale ones don't
  // linger in the scrollback after a hard-kill of the host process.
  const streaming = createMemo(
    () => props.message.role === "assistant" && typeof (props.message as AssistantMessage).time.completed !== "number",
  )

  // Repaint at frame cadence while text is arriving, and fall back to the slow
  // throttle once the part settles so static history stays cheap.
  const throttledText = createThrottledValue(displayText, () =>
    streaming() ? STREAMING_TEXT_RENDER_THROTTLE_MS : TEXT_RENDER_THROTTLE_MS,
  )
  const summary = createMemo(() => {
    if (props.message.role !== "assistant") return
    if (!props.showTurnDiffSummary) return
    if (props.showAssistantCopyPartID !== part().id) return
    return props.turnDiffSummary
  })

  // Synthetic text parts (e.g. "Initializing snapshot…" from the slow-repo
  // guard) are transient status indicators. Hide them once the owning message
  // stops streaming so a hard-killed turn doesn't leave a stuck spinner line
  // in the chat history on the next reload.
  const showSyntheticPart = createMemo(() => !part().synthetic || streaming())

  const showCopy = createMemo(() => {
    // Synthetic text parts (e.g. "Initializing snapshot…" from the slow-repo
    // guard) are transient status indicators, not assistant output — they
    // must never carry the copy button.
    if (part().synthetic) return false
    if (props.message.role !== "assistant") return false
    if (props.showAssistantCopyPartID === null) return false
    return props.showAssistantCopyPartID === part().id
  })
  const [copied, setCopied] = createSignal(false)

  const handleCopy = async () => {
    const content = displayText()
    if (!content) return
    await clipboard.write(content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Post-render: validate file-link candidates against the filesystem.
  // Candidates that exist as files get promoted to .file-link; others stay
  // plain code. Caching, in-flight de-duplication, and cross-request batching
  // all live in file-link-validator.ts's module-level singleton rather than
  // here — a per-component cache would be discarded every time virtualization
  // unmounts and remounts this row.
  let bodyRef: HTMLDivElement | undefined

  const promote = (el: HTMLElement, path: string, exists: boolean) => {
    if (!exists) {
      el.classList.remove("file-link-candidate")
      el.classList.remove("file-link")
      el.classList.remove("plan-document-link")
      el.removeAttribute("data-file-candidate")
      el.removeAttribute("data-file-path")
      el.removeAttribute("data-file-kind")
      el.removeAttribute("data-file-line")
      el.removeAttribute("data-file-col")
      el.removeAttribute("title")
      return
    }
    // Strip ./ prefix for the click handler — VS Code resolves relative
    // paths against the workspace root, so "./LICENSE" → "LICENSE".
    const clean = path.startsWith("./") ? path.slice(2) : path
    el.classList.remove("file-link-candidate")
    el.classList.add("file-link")
    el.setAttribute("data-file-path", clean)
    el.removeAttribute("data-file-candidate")
    // A plan document gets a document glyph and a localized kind hint instead of
    // an inline badge, so the reference stays readable inside a sentence.
    el.classList.remove("plan-document-link")
    el.removeAttribute("data-file-kind")
    el.removeAttribute("title")
    if (/(?:^|\/)(?:plans|\.plans?)\/.*\.md$/i.test(clean)) {
      el.classList.add("plan-document-link")
      el.setAttribute("data-file-kind", "plan")
      el.setAttribute("title", i18n.t("ui.patch.action.plan"))
    }
  }

  const dispatch = (el: HTMLElement, p: string) => {
    if (!data.validateFiles) return
    void checkFile(props.message.sessionID, p, data.validateFiles).then((exists) => {
      // `undefined` means validation could not be confirmed (e.g. every retry
      // timed out) — leave the candidate untouched so a later pass can retry it
      // instead of demoting a possibly-real file to plain text.
      if (exists === undefined) return
      // Guard against a stale response racing a newer candidate: morphdom can
      // rewrite this same <code> node in place during streaming (e.g. "src/fo"
      // -> "src/foo.ts"), so only apply the result if the element is still
      // mounted and still represents the path we validated.
      if (!el.isConnected) return
      if (!el.classList.contains("file-link-candidate")) return
      if (el.getAttribute("data-file-candidate") !== p) return
      promote(el, p, exists)
    })
  }

  // The Markdown component writes its DOM asynchronously (rAF-coalesced
  // morphdom), so scanning for candidates synchronously misses them. Drive
  // validation from a MutationObserver, coalescing bursts into one pass per
  // frame. Links are created *during* streaming, but a candidate is only probed
  // once its path has settled: because morphdom keeps the same <code> node as a
  // streamed path grows (`src/fo` -> `src/foo.ts`), we track a per-element
  // debounce and re-arm it whenever that element's path changes. Intermediate
  // partials are superseded (their timer cleared) before they ever hit the
  // filesystem, so a growing token costs one probe for its final value, not one
  // per frame — while settled paths behind the streaming frontier light up
  // without waiting for the whole message. On completion we flush immediately.
  onMount(() => {
    if (!bodyRef) return
    const SETTLE_MS = 400
    const pending = new Map<HTMLElement, { path: string; timer: ReturnType<typeof setTimeout> }>()

    // Arm (or flush) validation for one candidate. `immediate` skips the
    // settle delay — used once the message is no longer streaming, so completed
    // history and just-finished messages validate without a 400ms lag.
    const arm = (el: HTMLElement, p: string, immediate: boolean) => {
      const prior = pending.get(el)
      if (immediate) {
        if (prior) clearTimeout(prior.timer)
        pending.delete(el)
        dispatch(el, p)
        return
      }
      // Already counting down for this exact path — don't reset, or a candidate
      // behind the streaming frontier would never settle while others mutate.
      if (prior && prior.path === p) return
      if (prior) clearTimeout(prior.timer)
      pending.set(el, {
        path: p,
        timer: setTimeout(() => {
          pending.delete(el)
          dispatch(el, p)
        }, SETTLE_MS),
      })
    }

    const scan = (immediate: boolean) => {
      if (!bodyRef || !data.validateFiles) return
      for (const el of bodyRef.querySelectorAll<HTMLElement>("code.file-link-candidate")) {
        const p = el.getAttribute("data-file-candidate") ?? ""
        if (p) arm(el, p, immediate)
      }
    }

    let scheduled = false
    let frame: number | undefined
    const schedule = () => {
      if (scheduled) return
      scheduled = true
      frame = requestAnimationFrame(() => {
        scheduled = false
        frame = undefined
        scan(!streaming())
      })
    }
    // Ignore mutations promote() causes itself: a promoted/demoted node loses
    // the file-link-candidate class, so an attribute-only change on a node
    // that's no longer a candidate is our own write and must not schedule
    // another (no-op) pass. Real new/changed candidates arrive via childList
    // or characterData, or as attribute changes on still-candidate nodes.
    const observer = new MutationObserver((records) => {
      const relevant = records.some(
        (r) =>
          r.type !== "attributes" ||
          (r.target instanceof HTMLElement && r.target.classList.contains("file-link-candidate")),
      )
      if (relevant) schedule()
    })
    observer.observe(bodyRef, {
      attributes: true,
      attributeFilter: ["class", "data-file-candidate", "data-file-line", "data-file-col"],
      characterData: true,
      childList: true,
      subtree: true,
    })
    schedule()
    // When streaming stops, flush any still-pending candidate immediately (and
    // validate on mount for completed history). Also rescues a candidate left
    // "unknown" after a mid-render validation timeout once mutations stop.
    createEffect(() => {
      if (!streaming()) schedule()
    })
    onCleanup(() => {
      observer.disconnect()
      if (frame !== undefined) cancelAnimationFrame(frame)
      for (const entry of pending.values()) clearTimeout(entry.timer)
      pending.clear()
    })
  })

  const handleMarkdownClick = (e: MouseEvent) => {
    if (!data.openFile) return
    const target = e.target
    if (!(target instanceof HTMLElement)) return
    // Handle .file-link code spans (confirmed by filesystem validation)
    const fileLink = target.closest(".file-link[data-file-path]")
    if (fileLink) {
      const path = fileLink.getAttribute("data-file-path")
      if (!path) return
      const lineAttr = fileLink.getAttribute("data-file-line")
      const colAttr = fileLink.getAttribute("data-file-col")
      const line = lineAttr ? parseInt(lineAttr, 10) : undefined
      const column = colAttr ? parseInt(colAttr, 10) : undefined
      // Scope the open to the session this message was rendered for, matching
      // how the candidate was validated — see checkFile / validateFiles.
      data.openFile(path, line, column, props.message.sessionID)
      return
    }
    // Handle markdown links whose href looks like a relative file path
    const anchor = target.closest("a.external-link") as HTMLAnchorElement | null
    if (anchor) {
      const href = anchor.getAttribute("href")
      if (!href) return
      const result = extractFilePathFromHref(href)
      if (!result) return
      e.preventDefault()
      data.openFile(result.path, result.line, result.column, props.message.sessionID)
    }
  }

  return (
    <Show when={throttledText() && showSyntheticPart()}>
      <div data-component="text-part">
        <div data-slot="text-part-body" ref={bodyRef}>
          <Markdown text={throttledText()} cacheKey={part().id} streaming={streaming()} onClick={handleMarkdownClick} />
        </div>
        <Show when={showCopy()}>
          <div data-slot="assistant-copy-wrapper">
            <Tooltip
              value={copied() ? i18n.t("ui.message.copied") : i18n.t("ui.message.copyResponse")}
              placement="top"
              gutter={4}
            >
              <IconButton
                icon={copied() ? "check" : "copy"}
                size="normal"
                variant="ghost"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleCopy}
                aria-label={copied() ? i18n.t("ui.message.copied") : i18n.t("ui.message.copyResponse")}
              />
            </Tooltip>
            <Show when={props.feedback?.enabled}>
              <Tooltip
                value={
                  props.feedback?.rating === "up"
                    ? i18n.t("ui.message.feedback.clearRating")
                    : i18n.t("ui.message.feedback.helpful")
                }
                placement="top"
                gutter={4}
              >
                <IconButton
                  icon={props.feedback?.rating === "up" ? "thumbs-up-filled" : "thumbs-up"}
                  size="normal"
                  variant="ghost"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const next = props.feedback?.rating === "up" ? null : "up"
                    props.feedback?.onRate?.(next)
                  }}
                  aria-pressed={props.feedback?.rating === "up"}
                  aria-label={i18n.t("ui.message.feedback.helpful")}
                />
              </Tooltip>
              <Tooltip
                value={
                  props.feedback?.rating === "down"
                    ? i18n.t("ui.message.feedback.clearRating")
                    : i18n.t("ui.message.feedback.notHelpful")
                }
                placement="top"
                gutter={4}
              >
                <IconButton
                  icon={props.feedback?.rating === "down" ? "thumbs-down-filled" : "thumbs-down"}
                  size="normal"
                  variant="ghost"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const next = props.feedback?.rating === "down" ? null : "down"
                    props.feedback?.onRate?.(next)
                  }}
                  aria-pressed={props.feedback?.rating === "down"}
                  aria-label={i18n.t("ui.message.feedback.notHelpful")}
                />
              </Tooltip>
            </Show>
            <Show when={props.throughput}>{(el) => <span data-slot="assistant-throughput-inline">{el()}</span>}</Show>
            <Show when={props.turnMeta}>
              {(el) => (
                <span data-slot="assistant-turn-meta" class="cursor-default">
                  {el()}
                </span>
              )}
            </Show>
          </div>
        </Show>
        <Show when={summary()}>
          {(render) => (
            <GrowBox animate={!!props.animate} fade gap={4} class="w-full min-w-0">
              <div data-slot="text-part-turn-summary">{render()()}</div>
            </GrowBox>
          )}
        </Show>
      </div>
    </Show>
  )
}
