import { createEffect, createMemo, createSignal, onCleanup, Show } from "solid-js"
import { createResizeObserver } from "@solid-primitives/resize-observer"
import type { ReasoningPart } from "@kilocode/sdk/v2"
import { useI18n } from "../../context/i18n"
import { Collapsible } from "../collapsible"
import { Icon } from "../icon"
import { Markdown } from "../markdown"
import { reasoningHeading, reasoningSummary } from "../reasoning-heading"
import { reasoningOpenState } from "../reasoning-open"
import { busy, createThrottledValue, STREAMING_TEXT_RENDER_THROTTLE_MS, TEXT_RENDER_THROTTLE_MS, useCollapsible } from "../tool-utils"
import type { MessagePartProps } from "./types"

// Both modes track explicit user collapses so reactive or virtualized
// remounts do not reopen a block the user closed.
const userCollapsed = new Set<string>()
// Auto-collapse mode: blocks that streamed in this session stay open in the
// capped viewport (nothing moves when reasoning ends), blocks loaded from
// history start collapsed, and manual opens survive later remounts.
const streamed = new Set<string>()
const userOpened = new Set<string>()
const MAX_REASONING_STATE = 1000

function rememberReasoningState(set: Set<string>, id: string) {
  // Remember the most recent manual display choices without growing forever.
  // If an old id is evicted, only its open/collapsed override is forgotten;
  // the reasoning block still renders normally if it appears again.
  if (set.has(id)) set.delete(id)
  set.add(id)
  if (set.size <= MAX_REASONING_STATE) return
  const first = set.values().next().value
  if (first !== undefined) set.delete(first)
}

// Overrides upstream flat markdown render with streaming reasoning block.
// Also filters encrypted reasoning data from OpenRouter that appears as [REDACTED].
export function ReasoningPartDisplay(props: MessagePartProps) {
  const i18n = useI18n()

  const text = () => {
    const p = props.part as unknown as ReasoningPart
    return (p.text ?? "").replace("[REDACTED]", "").trim()
  }

  // time.end is set by the processor on reasoning-end. The caller marks a part
  // settled once a later part started. v1 parts lack time entirely → historical.
  const done = () => {
    if (props.settled) return true
    const t = (props.part as any).time
    return !t || !!t.end
  }

  // Throttle markdown re-renders during streaming
  const display = createThrottledValue(text, () => (done() ? TEXT_RENDER_THROTTLE_MS : STREAMING_TEXT_RENDER_THROTTLE_MS))
  const view = createMemo(() => reasoningHeading(display(), !done()))

  const id = (props.part as any).id as string
  if (!done()) rememberReasoningState(streamed, id)

  // Three display modes. Preview streams open in a capped viewport, historical
  // blocks collapse. Headline shows only the header until the user opens it.
  // Expanded opens the full body unless the user collapsed it.
  const mode = () => props.reasoningDisplay ?? "expanded"
  const capped = () => mode() === "preview"
  const headline = () => mode() === "headline"
  const trackable = () => capped() || headline()
  const derive = () =>
    reasoningOpenState({
      mode: mode(),
      streamed: streamed.has(id),
      userOpened: userOpened.has(id),
      userCollapsed: userCollapsed.has(id),
    })
  const seed = () => derive() || !!props.forceOpen
  const [open, setOpen] = createSignal(seed())
  // Mount-time value for the inline content styles and lazy body mount, before
  // the re-derive effect can run. useCollapsible owns later transitions.
  const start = open()
  // Re-derive when the resolved mode changes (config arriving after the part
  // mounted), unless the user already made an explicit open/close choice.
  createEffect(() => {
    if (userOpened.has(id) || userCollapsed.has(id)) return
    setOpen(derive())
  })
  const [manual, setManual] = createSignal(capped() && userOpened.has(id))
  const title = createMemo(() => {
    const value = view().title
    if (value) return value
    if (headline() && !open()) return reasoningSummary(view().body)
    if (!done() || open()) return ""
    return reasoningSummary(view().body)
  })

  const Header = () => (
    <div data-slot="reasoning-header">
      <Icon name="brain" size="small" />
      <span data-slot="reasoning-label">{i18n.t("ui.reasoning.label" as never)}</span>
      <Show when={title()}>{(value) => <span data-slot="reasoning-title">{value()}</span>}</Show>
    </div>
  )

  const track = (value: boolean) => {
    if (value) userCollapsed.delete(id)
    else rememberReasoningState(userCollapsed, id)
    if (trackable()) {
      if (value) rememberReasoningState(userOpened, id)
      else userOpened.delete(id)
      setManual(value)
    }
    setOpen(value)
  }

  // Reasoning has no built-in "force open" hook (unlike BasicTool's forceOpen
  // ratchet) - mirror that one-way-open behavior here so jumping a chat
  // search match to a collapsed reasoning block reveals it, the same as it
  // does for tool calls. Recorded into userOpened/userCollapsed the same way
  // a manual open would be, so it stays open across remounts/re-renders.
  createEffect(() => {
    if (!props.forceOpen) return
    userCollapsed.delete(id)
    if (trackable()) {
      rememberReasoningState(userOpened, id)
      setManual(true)
    }
    if (!open()) setOpen(true)
  })

  // Auto-scroll the content container while streaming.
  // Use a plain mutable flag rather than checking dist inside the reactive
  // effect: by the time the effect runs the DOM has already grown, so reading
  // scrollHeight post-update incorrectly reports the user as scrolled away
  // whenever a streaming chunk is > 10px tall.
  let content: HTMLDivElement | undefined
  let frame: HTMLDivElement | undefined
  let ref: HTMLDivElement | undefined
  let body: HTMLDivElement | undefined
  let scrolled = false
  let last = 0
  let follow: number | undefined

  const stop = () => {
    if (follow === undefined) return
    cancelAnimationFrame(follow)
    follow = undefined
  }

  const [mounted, setMounted] = createSignal(start)
  createEffect(() => {
    if (open()) setMounted(true)
  })

  // The content mounts in its initial state without an animation so streaming
  // blocks are not clipped at a stale measured height and historical blocks
  // do not animate in on every virtualized remount. The measured close runs
  // from the live (capped) height, so the auto-collapse never jumps.
  useCollapsible({
    content: () => content,
    body: () => frame,
    open,
    defer: true,
  })

  const onScroll = (e: Event) => {
    const el = e.currentTarget as HTMLDivElement
    const top = el.scrollTop
    if (el.scrollHeight - el.clientHeight - top < 10) scrolled = false
    else if (top < last - 1) scrolled = true
    last = top
  }

  const onWheel = (e: WheelEvent) => {
    if (e.deltaY < 0) {
      scrolled = true
      stop()
    }
  }

  const bottom = () => (ref ? Math.max(0, ref.scrollHeight - ref.clientHeight) : 0)

  const tick = () => {
    follow = undefined
    if (done() || scrolled || !ref) return
    const target = bottom()
    const rest = target - ref.scrollTop
    if (Math.abs(rest) < 0.5) {
      ref.scrollTop = target
      return
    }
    ref.scrollTop += rest * 0.25
    follow = requestAnimationFrame(tick)
  }

  // Streaming follows the growing text with a short animation. Once the block
  // is done nothing resumes that loop, so a Markdown rebuild on the streaming
  // flip, or a fresh remount, would leave the capped viewport resting at the
  // top. Snap the finished block synchronously here instead: ResizeObserver
  // runs after layout and before paint, so no top frame is ever painted. The
  // expanded body has no overflow and a manual open removes the cap, where the
  // snap is a harmless no-op.
  createResizeObserver(
    () => body,
    () => {
      if (!capped() || scrolled || !ref) return
      if (!done()) {
        if (follow !== undefined) return
        follow = requestAnimationFrame(tick)
        return
      }
      ref.scrollTop = bottom()
    },
  )

  onCleanup(() => {
    stop()
  })

  return (
    <Show when={view().title || view().body}>
      <div
        data-component="reasoning-part"
        data-streaming={!done() ? "" : undefined}
        data-auto-collapse={capped() ? "" : undefined}
        data-headline={headline() ? "" : undefined}
        data-manual={manual() ? "" : undefined}
      >
        <Show
          when={view().body || !done()}
          fallback={
            <div data-slot="collapsible-trigger" data-static="">
              <Header />
            </div>
          }
        >
          {/* forceMount keeps the content mounted so useCollapsible can measure
              the live height on close instead of Kobalte presence unmounting it. */}
          <Collapsible open={open()} onOpenChange={track} forceMount class="tool-collapsible">
            <Collapsible.Trigger>
              <Header />
              <Collapsible.Arrow />
            </Collapsible.Trigger>
            <Collapsible.Content>
              <div
                ref={content}
                style={{ overflow: "clip", height: start ? "auto" : "0px", display: start ? "" : "none" }}
              >
                <div ref={frame} data-slot="reasoning-details">
                  <div data-slot="reasoning-content" ref={ref} onScroll={onScroll} onWheel={onWheel}>
                    <div data-slot="reasoning-body" ref={body}>
                      <Show when={mounted()}>
                        <Markdown text={view().body} cacheKey={id} streaming={!done()} />
                      </Show>
                    </div>
                  </div>
                </div>
              </div>
            </Collapsible.Content>
          </Collapsible>
        </Show>
      </div>
    </Show>
  )
}
