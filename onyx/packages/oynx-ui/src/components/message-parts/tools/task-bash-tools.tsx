import { createEffect, createMemo, createSignal, For, Match, Show, Switch } from "solid-js"
import stripAnsi from "strip-ansi"
import { TextShimmer } from "@opencode-ai/ui/text-shimmer"
import { useData } from "../../../context"
import { useI18n } from "../../../context/i18n"
import { AgentAvatar, taskStatus } from "../../agent-avatar"
import { BasicTool, useToolApprovalLine } from "../../basic-tool"
import { ShellRollingResults } from "../../shell-rolling-results"
import { readToolOpen, toolOpenKey } from "../../tool-open-state"
import { busy, createThrottledValue, TEXT_RENDER_THROTTLE_MS } from "../../tool-utils"
import { Tooltip } from "../../tooltip"
import { BashHighlightedOutput } from "../bash-output"
import type { BuiltinToolRendererDeps } from "../tool-renderers"
import { ShellText, TaskLink, ToolText, ToolTriggerRow } from "../tool-primitives"
import { agentTitle, processCarriageReturns } from "../utils"

export function registerTaskBashToolRenderers(deps: Pick<BuiltinToolRendererDeps, "ToolRegistry">) {
  const { ToolRegistry } = deps

  ToolRegistry.register({
    name: "task",
    render(props) {
      const data = useData()
      const i18n = useI18n()
      const childSessionId = () => props.metadata.sessionId as string | undefined
      const type = createMemo(() => {
        const raw = props.input.subagent_type
        if (typeof raw !== "string" || !raw) return undefined
        return raw[0]!.toUpperCase() + raw.slice(1)
      })
      const title = createMemo(() => agentTitle(i18n, type()))
      const description = createMemo(() => {
        const value = props.input.description
        if (typeof value === "string") return value
        return undefined
      })
      const running = createMemo(() => busy(props.status))

      const href = createMemo(() => {
        const sessionId = childSessionId()
        if (!sessionId) return

        const direct = data.sessionHref?.(sessionId)
        if (direct) return direct

        if (typeof window === "undefined") return
        const path = window.location.pathname
        const idx = path.indexOf("/session")
        if (idx === -1) return
        return `${path.slice(0, idx)}/session/${sessionId}`
      })

      const handleLinkClick = (e: MouseEvent) => {
        const sessionId = childSessionId()
        const url = href()
        if (!sessionId || !url) return

        e.stopPropagation()

        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return

        const nav = data.navigateToSession
        if (!nav || typeof window === "undefined") return

        e.preventDefault()
        const before = window.location.pathname + window.location.search + window.location.hash
        nav(sessionId)
        setTimeout(() => {
          const after = window.location.pathname + window.location.search + window.location.hash
          if (after === before) window.location.assign(url)
        }, 50)
      }

      const approvalLine = useToolApprovalLine()

      const trigger = () => (
        <div data-slot="basic-tool-tool-info-structured">
          <div data-slot="basic-tool-tool-info-main">
            <span data-slot="basic-tool-tool-title">
              <TextShimmer text={title()} active={running()} />
            </span>
            <Show when={description()}>
              <Switch>
                <Match when={href()}>
                  {(url) => <TaskLink href={url()} text={description() ?? ""} onClick={handleLinkClick} />}
                </Match>
                <Match when={true}>
                  <ToolText text={description() ?? ""} />
                </Match>
              </Switch>
            </Show>
            {/* Keep the auto-approve line attached to the subagent card instead of forcing a collapsible body. */}
            {approvalLine()}
          </div>
        </div>
      )

      return (
        <BasicTool
          hideDetails
          approvalPlacement="hidden"
          icon="task"
          iconNode={<AgentAvatar id={childSessionId() ?? ""} status={taskStatus(props.status)} />}
          status={props.status}
          trigger={trigger()}
          animated
        />
      )
    },
  })


  ToolRegistry.register({
    name: "bash",
    render(props) {
      const i18n = useI18n()
      const pending = () => busy(props.status)
      const subtitle = () => props.input.description ?? props.metadata.description
      const key = () => toolOpenKey(props)
      const [open, setOpen] = createSignal(readToolOpen(key(), props.defaultOpen ?? true) ?? true)
      const [mounted, setMounted] = createSignal(open())

      // BasicTool's `initialOpen()` forces its own open state to true whenever
      // forceOpen is set, but that's an initial value, not a transition — if
      // it's already mounted open (e.g. after a virtualized remount), there's
      // no open/close change for `onOpenChange={setOpen}` below to fire, so
      // this local `open`/`mounted` pair (seeded independently from
      // readToolOpen) can stay stale and out of sync, leaving the accordion
      // visibly expanded with no output mounted inside it.
      createEffect(() => {
        if (open() || pending() || props.forceOpen) setMounted(true)
      })

      // also apply processCarriageReturns for Windows CLI tools
      const cmd = createMemo(() => {
        const value = props.input.command ?? props.metadata.command
        if (typeof value === "string") return value
        return ""
      })
      const rawOutput = createMemo(() => {
        if (typeof props.output === "string") return props.output
        if (typeof props.metadata.output === "string") return props.metadata.output
        return ""
      })
      const out = createMemo(() => processCarriageReturns(stripAnsi(rawOutput())))

      return (
        <BasicTool
          {...props}
          icon="console"
          hasDetails
          defaultOpen={props.defaultOpen ?? true}
          onOpenChange={setOpen}
          allowPendingToggle
          trigger={
            <div data-slot="basic-tool-tool-info-structured">
              <div data-slot="basic-tool-tool-info-main">
                <span data-slot="basic-tool-tool-title">
                  <TextShimmer text={i18n.t("ui.tool.shell")} active={pending()} />
                </span>
                <Show when={subtitle()}>{(text) => <ShellText text={text()} />}</Show>
              </div>
            </div>
          }
        >
          <Show when={mounted()}>
            <BashHighlightedOutput
              cmd={cmd()}
              output={out()}
              outputPath={props.metadata.outputPath}
              active={open() || !!props.forceOpen}
              running={pending()}
            />
          </Show>
        </BasicTool>
      )
    },
  })

}
