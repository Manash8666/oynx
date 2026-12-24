import { createEffect, createSignal, onCleanup, Show } from "solid-js"
import { getSharedHighlighter } from "@pierre/diffs"
import { useData } from "../../context"
import { useI18n } from "../../context/i18n"
import { deferredHighlight } from "../../context/marked"
import { createAutoScroll } from "../../hooks/create-auto-scroll"
import { escapeHtml } from "../../util/escape-html"
import { IconButton } from "../icon-button"
import { bashLineUpdate } from "../tool-utils"
import { Tooltip } from "../tooltip"

export function BashCopyButton(props: { value: () => string; label: string }) {
  const i18n = useI18n()
  const [copied, setCopied] = createSignal(false)
  const handler = async () => {
    const text = props.value()
    if (!text) return
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <Tooltip value={copied() ? i18n.t("ui.message.copied") : i18n.t("ui.message.copy")} placement="bottom" gutter={4}>
      <IconButton
        icon={copied() ? "check" : "copy"}
        size="small"
        variant="ghost"
        onClick={handler}
        aria-label={props.label}
      />
    </Tooltip>
  )
}

const BASH_OUTPUT_LANG = "log"

let bashHighlighter: ReturnType<typeof getSharedHighlighter> | undefined

const loadBashHighlighter = () => {
  bashHighlighter ??= getSharedHighlighter({ themes: ["Kilo"], langs: [] }).catch((err) => {
    bashHighlighter = undefined
    throw err
  })
  return bashHighlighter
}

async function highlightBashFragment(text: string): Promise<string | undefined> {
  try {
    const highlighter = await loadBashHighlighter()
    if (!highlighter.getLoadedLanguages().includes(BASH_OUTPUT_LANG)) {
      await highlighter.loadLanguage(BASH_OUTPUT_LANG)
    }
    const html = highlighter.codeToHtml(text, { lang: BASH_OUTPUT_LANG, theme: "Kilo", tabindex: false })
    const probe = document.createElement("div")
    probe.innerHTML = html
    return probe.querySelector("code")?.innerHTML
  } catch (err) {
    console.warn("Bash output highlight failed", err)
    return undefined
  }
}

function markBashHighlighted(container: HTMLElement) {
  container.querySelector("code")?.removeAttribute("data-lang")
}

export function BashHighlightedOutput(props: {
  cmd: string
  output: string
  outputPath?: string
  active?: boolean
  running?: boolean
}) {
  const data = useData()
  const i18n = useI18n()
  const cmdState = { signal: { aborted: false } }
  let cmdRef: HTMLDivElement | undefined
  let outRef: HTMLDivElement | undefined
  let renderedLines: string[] = []
  let version = 0

  const autoScroll = createAutoScroll({ working: () => !!props.running })

  const bindOutput = (el: HTMLDivElement) => {
    outRef = el
    autoScroll.scrollRef(el)
    autoScroll.contentRef(el)
  }

  const dropLeading = (code: Element, count: number) => {
    const first = code.children.item(count)
    const range = document.createRange()
    range.setStart(code, 0)
    if (first) range.setEndBefore(first)
    else if (code.lastChild) range.setEndAfter(code.lastChild)
    range.deleteContents()
  }

  const dropTail = (code: Element, start: number) => {
    const first = code.children.item(start)
    if (!first || !code.lastChild) return
    const range = document.createRange()
    range.setStartBefore(first)
    range.setEndAfter(code.lastChild)
    range.deleteContents()
  }

  const paintOutput = async (container: HTMLDivElement, out: string, id: number) => {
    const lines = out.split("\n")
    const plan = container.querySelector("code")
      ? bashLineUpdate(renderedLines, lines)
      : { start: 0, skip: false, shift: 0 }
    if (plan.skip) return
    const inner = await highlightBashFragment(lines.slice(plan.start).join("\n"))
    if (id !== version || !container.isConnected) return
    if (inner === undefined) {
      renderedLines = []
      container.innerHTML = `<pre data-slot="bash-pre"><code data-lang="log">${escapeHtml(out)}</code></pre>`
      markBashHighlighted(container)
      return
    }
    const code = container.querySelector("code")
    if (!code) {
      container.innerHTML = `<pre data-slot="bash-pre"><code data-lang="log">${inner}</code></pre>`
      markBashHighlighted(container)
      renderedLines = lines.slice(plan.start)
      return
    }
    if (plan.start === 0) {
      code.textContent = ""
    } else {
      if (plan.shift > 0) dropLeading(code, plan.shift)
      if (code.children.length > plan.start) dropTail(code, plan.start)
    }
    const tail = code.lastChild
    const separator =
      code.childNodes.length > 0 && !(tail?.nodeType === Node.TEXT_NODE && tail.textContent === "\n") ? "\n" : ""
    code.insertAdjacentHTML("beforeend", separator + inner)
    renderedLines = lines
  }

  createEffect(() => {
    cmdState.signal.aborted = true
    if (!props.active) return
    const cmd = props.cmd
    if (!cmdRef || !cmd) return
    const signal = { aborted: false }
    cmdState.signal = signal
    cmdRef.innerHTML = `<pre data-slot="bash-pre"><code data-lang="shellscript">${escapeHtml(cmd)}</code></pre>`
    void deferredHighlight(cmdRef, undefined, signal)
  })

  createEffect(() => {
    const active = props.active
    const out = props.output
    const container = outRef
    if (!container) return
    if (!active || !out) {
      version++
      renderedLines = []
      if (!out) container.innerHTML = ""
      return
    }
    void paintOutput(container, out, ++version)
  })

  onCleanup(() => {
    cmdState.signal.aborted = true
    version++
  })

  const openInEditor = () => {
    if (props.outputPath && data.openFile) {
      data.openFile(props.outputPath)
      return
    }
    if (!data.openContent) return
    data.openContent(props.output, "log")
  }

  return (
    <div data-component="bash-output">
      <Show when={props.cmd}>
        <div data-slot="bash-terminal" data-kind="command">
          <div data-slot="bash-section" data-kind="command">
            <span data-slot="bash-prompt" aria-hidden="true">
              $
            </span>
            <div data-slot="bash-section-code" data-scrollable ref={cmdRef} />
            <div data-slot="bash-section-actions">
              <BashCopyButton value={() => props.cmd} label={i18n.t("ui.message.copy")} />
            </div>
          </div>
        </div>
      </Show>
      <Show when={props.output}>
        <div data-slot="bash-terminal" data-kind="output">
          <div data-slot="bash-section" data-kind="output">
            <div data-slot="bash-section-code" data-scrollable ref={bindOutput} />
            <div data-slot="bash-section-actions">
              <Show when={data.openContent || (props.outputPath && data.openFile)}>
                <Tooltip value={i18n.t("ui.messagePart.openInEditor")} placement="bottom" gutter={4}>
                  <IconButton
                    icon="square-arrow-top-right"
                    size="small"
                    variant="ghost"
                    onClick={openInEditor}
                    aria-label={i18n.t("ui.messagePart.openInEditor")}
                  />
                </Tooltip>
              </Show>
              <BashCopyButton value={() => props.output} label={i18n.t("ui.message.copy")} />
            </div>
          </div>
        </div>
      </Show>
    </div>
  )
}
