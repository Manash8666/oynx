import type { TodoView } from "./types"

export function isTodoView(value: unknown): value is TodoView {
  if (!value || typeof value !== "object") return false
  const view = value as TodoView
  return Array.isArray(view.todos)
}

export function hiddenText(dir: "earlier" | "later", count: number) {
  const noun = count === 1 ? "to-do" : "to-dos"
  return `${count} ${dir} ${noun} hidden`
}
