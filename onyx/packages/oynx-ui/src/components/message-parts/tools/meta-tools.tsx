import { createMemo, createUniqueId, For, Show, type JSX } from "solid-js"
import type { QuestionAnswer, QuestionInfo, Todo } from "@kilocode/sdk/v2"
import { useI18n } from "../../../context/i18n"
import { BasicTool } from "../../basic-tool"
import { Card } from "../../card"
import { ChartTool } from "../../chart"
import { Icon } from "../../icon"
import { Markdown } from "../../markdown"
import { busy } from "../../tool-utils"
import { hiddenText, isTodoView } from "../todo-helpers"
import type { BuiltinToolRendererDeps } from "../tool-renderers"
import { ToolText, ToolTriggerRow } from "../tool-primitives"
import type { TodoItem, TodoView } from "../types"

function TodoCheckbox(props: { checked: boolean; done?: boolean; started?: boolean; children: JSX.Element }) {
  const id = createUniqueId()
  const state = () => (props.checked ? "" : undefined)
  return (
    <div
      role="group"
      data-component="checkbox"
      data-readonly=""
      data-checked={state()}
      data-done={props.done ? "" : undefined}
      data-started={props.started ? "" : undefined}
    >
      <input
        type="checkbox"
        id={`${id}-input`}
        data-slot="checkbox-checkbox-input"
        data-readonly=""
        data-checked={state()}
        checked={props.checked}
        readOnly
        aria-readonly="true"
        aria-labelledby={`${id}-label`}
        onChange={(event) => {
          event.currentTarget.checked = props.checked
        }}
      />
      <div data-slot="checkbox-checkbox-control" data-readonly="" data-checked={state()}>
        <Show when={props.checked}>
          <div data-slot="checkbox-checkbox-indicator" data-readonly="" data-checked="">
            <svg viewBox="0 0 12 12" fill="none" width="10" height="10" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M3 7.17905L5.02703 8.85135L9 3.5"
                pathLength="1"
                stroke="currentColor"
                stroke-width="1.5"
                stroke-linecap="square"
              />
            </svg>
          </div>
        </Show>
      </div>
      <div data-slot="checkbox-checkbox-content">
        <label
          id={`${id}-label`}
          for={`${id}-input`}
          data-slot="checkbox-checkbox-label"
          data-readonly=""
          data-checked={state()}
        >
          {props.children}
        </label>
      </div>
    </div>
  )
}

export function registerMetaToolRenderers(deps: Pick<BuiltinToolRendererDeps, "ToolRegistry">) {
  const { ToolRegistry } = deps

  ToolRegistry.register({
    name: "todowrite",
    render(props) {
      const i18n = useI18n()
      const view = createMemo(() => (isTodoView(props.metadata?.view) ? props.metadata.view : undefined))
      const todos = createMemo(() => {
        const meta = props.metadata?.todos
        if (Array.isArray(meta)) return meta

        const input = props.input.todos
        if (Array.isArray(input)) return input

        return []
      })
      const shown = createMemo(() => view()?.todos ?? todos())
      const pending = createMemo(() => busy(props.status))

      const subtitle = createMemo(() => {
        const list = todos()
        if (list.length === 0) return ""
        return `${list.filter((t: Todo) => t.status === "completed").length}/${list.length}`
      })

      return (
        <BasicTool
          {...props}
          defaultOpen
          approvalPlacement="hidden"
          icon="checklist"
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.todos")} pending={pending()} subtitle={subtitle()} />}
        >
          <Show when={shown().length}>
            <div data-component="todos">
              <Show when={view()?.mode === "compact" && (view()?.hiddenBefore ?? 0) > 0}>
                <div data-slot="message-part-todo-hidden">{hiddenText("earlier", view()?.hiddenBefore ?? 0)}</div>
              </Show>
              <For each={shown()}>
                {(todo: TodoItem) => (
                  <TodoCheckbox checked={todo.status === "completed"} done={todo.done} started={todo.started}>
                    <span
                      data-slot="message-part-todo-content"
                      data-completed={todo.status === "completed" ? "completed" : undefined}
                      data-changed={todo.changed ? "changed" : undefined}
                    >
                      {todo.content}
                    </span>
                  </TodoCheckbox>
                )}
              </For>
              <Show when={view()?.mode === "compact" && (view()?.hiddenAfter ?? 0) > 0}>
                <div data-slot="message-part-todo-hidden">{hiddenText("later", view()?.hiddenAfter ?? 0)}</div>
              </Show>
            </div>
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "question",
    render(props) {
      const i18n = useI18n()
      const questions = createMemo(() => (props.input.questions ?? []) as QuestionInfo[])
      const answers = createMemo(() => (props.metadata.answers ?? []) as QuestionAnswer[])
      const dismissed = createMemo(() => props.metadata.dismissed === true || props.status === "error")
      const completed = createMemo(() => answers().length > 0)
      const pending = createMemo(() => busy(props.status))
      const hasContent = createMemo(() => completed() || dismissed())

      const subtitle = createMemo(() => {
        const count = questions().length
        if (count === 0) return ""
        if (dismissed()) return i18n.t("ui.question.subtitle.dismissed", { count })
        if (completed()) return i18n.t("ui.question.subtitle.answered", { count })
        return `${count} ${i18n.t(count > 1 ? "ui.common.question.other" : "ui.common.question.one")}`
      })

      return (
        <BasicTool
          {...props}
          defaultOpen={completed() && !dismissed()}
          icon="bubble-5"
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.questions")} pending={pending()} subtitle={subtitle()} />}
        >
          <Show when={hasContent()}>
            <div data-component="question-answers" data-dismissed={dismissed() ? "" : undefined}>
              <For each={questions()}>
                {(q, i) => {
                  const answer = () => answers()[i()] ?? []
                  const answerText = () => {
                    if (dismissed()) return i18n.t("ui.question.answer.dismissed")
                    return answer().join(", ") || i18n.t("ui.question.answer.none")
                  }
                  return (
                    <div data-slot="question-answer-item">
                      <div data-slot="question-text">{q.question}</div>
                      <div data-slot="answer-text">{answerText()}</div>
                    </div>
                  )
                }}
              </For>
            </div>
          </Show>
        </BasicTool>
      )
    },
  })

  ToolRegistry.register({
    name: "skill",
    render(props) {
      const i18n = useI18n()
      const pending = createMemo(() => busy(props.status))
      const name = createMemo(() => {
        const value = props.input.name || props.metadata.name
        if (typeof value === "string") return value
      })
      return (
        <BasicTool
          hideDetails
          icon="brain"
          status={props.status}
          trigger={<ToolTriggerRow title={i18n.t("ui.tool.skill")} pending={pending()} subtitle={name()} />}
          animated
        />
      )
    },
  })

  ToolRegistry.register({
    name: "chart",
    render: ChartTool,
  })
}
