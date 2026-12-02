import { Component, createSignal, createMemo, For, Show } from "solid-js"
import {
  auditSlop,
  refactorSlop,
  DESIGN_PRESETS,
  type UnslopRefactorResult,
} from "../lib/unslop"

export interface UnslopToolProps {
  activeFileName?: () => string
  activeFileCode?: () => string
  onApplyToEditor?: (cleanCode: string) => void
  compact?: boolean
}

const SAMPLE_PRESETS: Record<string, { title: string; mode: "ui" | "prose" | "all"; code: string }> = {
  landing: {
    title: "Slopped AI Landing Hero",
    mode: "ui",
    code: `<section className="bg-anthracite py-16 px-4">
  <div className="card rounded-full bg-indigo-600/30 text-indigo-300 tracking-widest uppercase p-2 mb-4">
    ⚡ THE ULTIMATE AUTONOMOUS AI IDE.
  </div>
  <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-500 to-indigo-500 shadow-[0_0_25px_#d8ff38] mb-3">
    🚀 Supercharge Your Engineering Workflows Seamlessly.
  </h1>
  <p className="text-zinc-400">
    Dive into our revolutionary powerhouse platform built to unleash game-changing developer productivity effortlessly.
  </p>
</section>`,
  },
  marketing: {
    title: "Hype Copywriting (Prose)",
    mode: "prose",
    code: `# The Next-Generation Engineering Paradigm Shift.

Whether you are a solo developer or an enterprise CTO, look no further. In today's fast-paced world, software teams need a game-changing, revolutionary solution.

Our cutting-edge AI engine effortlessly supercharges development and seamlessly unleashes developer potential.

Ready to take your development to the next level?`,
  },
  component: {
    title: "Slopped Component Card",
    mode: "ui",
    code: `export const MetricWidget = () => (
  <div className="rounded-full border-2 border-zinc-700 bg-indigo-600/30 p-6 shadow-[0_0_16px_#38bdf8]">
    <div className="flex items-center gap-2 tracking-widest uppercase text-indigo-300 text-xs">
      <span>🔥 LIVE TELEMETRY</span>
      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
    </div>
    <div className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-500">
      ⚡ 99.9% UPTIME.
    </div>
  </div>
);`,
  },
}

export const UnslopTool: Component<UnslopToolProps> = (props) => {
  const [selectedSample, setSelectedSample] = createSignal<string>("landing")
  const [inputCode, setInputCode] = createSignal<string>(SAMPLE_PRESETS.landing.code)
  const [mode, setMode] = createSignal<"all" | "ui" | "prose">("all")
  const [themePreset, setThemePreset] = createSignal<string>("onyx-craft")
  const [viewTab, setViewTab] = createSignal<"violations" | "editor" | "diff">("violations")
  const [refactorResult, setRefactorResult] = createSignal<UnslopRefactorResult | null>(null)
  const [copied, setCopied] = createSignal<boolean>(false)

  const auditReport = createMemo(() => auditSlop(inputCode()))

  const loadSample = (key: string) => {
    const sample = SAMPLE_PRESETS[key]
    if (!sample) return
    setSelectedSample(key)
    setInputCode(sample.code)
    setMode(sample.mode)
    setRefactorResult(null)
    setViewTab("violations")
  }

  const loadFromActiveFile = () => {
    const code = props.activeFileCode?.()
    if (code !== undefined) {
      setSelectedSample("active-file")
      setInputCode(code)
      setMode("all")
      setRefactorResult(null)
      setViewTab("violations")
    }
  }

  const handleAutoUnslop = () => {
    const res = refactorSlop(inputCode(), mode())
    setRefactorResult(res)
    setViewTab("diff")
  }

  const handleApplyToSource = () => {
    const res = refactorResult()
    if (!res) return
    setInputCode(res.refactored)
    props.onApplyToEditor?.(res.refactored)
  }

  const handleCopy = () => {
    const text = refactorResult()?.refactored ?? inputCode()
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div
      class="unslop-tool-panel"
      style={{
        padding: props.compact ? "10px 12px" : "14px 16px",
        background: "#07080a",
        color: "#e4e4e7",
        "font-family": "ui-monospace, SFMono-Regular, Menlo, monospace",
        "font-size": "11.5px",
        display: "flex",
        "flex-direction": "column",
        gap: "10px",
        overflow: "auto",
        height: "100%",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          "align-items": "center",
          "justify-content": "space-between",
          gap: "8px",
          "padding-bottom": "8px",
          "border-bottom": "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div>
          <div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
            <span style={{ color: "#d8ff38", "font-weight": 700, "font-size": "12.5px" }}>
              Unslop Craft &amp; Linter Tool
            </span>
            <span
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                color: "#d8ff38",
                "font-size": "10px",
                padding: "1px 6px",
                "border-radius": "4px",
              }}
            >
              4-Repo Engine
            </span>
          </div>
          <div style={{ "font-size": "10px", color: "#94a3b8", "margin-top": "2px" }}>
            heydamir/unslop · erkamyaman/unslop-anything · asavvin/unslop · avivgerz/unslop
          </div>
        </div>

        <div style={{ display: "flex", "align-items": "center", gap: "6px", "flex-wrap": "wrap" }}>
          <Show when={props.activeFileCode}>
            <button
              type="button"
              onClick={loadFromActiveFile}
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                color: "#f4f4f5",
                "font-size": "10.5px",
                padding: "4px 8px",
                "border-radius": "6px",
                cursor: "pointer",
              }}
            >
              Inspect {props.activeFileName?.() || "Active File"}
            </button>
          </Show>
          <select
            value={mode()}
            onChange={(e) => setMode((e.target as HTMLSelectElement).value as any)}
            style={{
              background: "#12151d",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#e4e4e7",
              "font-size": "10.5px",
              padding: "4px 6px",
              "border-radius": "6px",
            }}
          >
            <option value="all">Full Audit (UI + Prose)</option>
            <option value="ui">UI Craft (9-Pass)</option>
            <option value="prose">Copywriting (19-Blacklist)</option>
          </select>
          <select
            value={themePreset()}
            onChange={(e) => setThemePreset((e.target as HTMLSelectElement).value)}
            style={{
              background: "#12151d",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#e4e4e7",
              "font-size": "10.5px",
              padding: "4px 6px",
              "border-radius": "6px",
            }}
          >
            <For each={DESIGN_PRESETS}>
              {(p) => <option value={p.id}>Theme: {p.name}</option>}
            </For>
          </select>
        </div>
      </div>

      {/* Controls & Metrics */}
      <div style={{ display: "flex", "flex-wrap": "wrap", gap: "6px", "align-items": "center", "justify-content": "space-between" }}>
        <div style={{ display: "flex", "flex-wrap": "wrap", gap: "4px", "align-items": "center" }}>
          <For each={Object.entries(SAMPLE_PRESETS)}>
            {([key, sample]) => (
              <button
                type="button"
                onClick={() => loadSample(key)}
                style={{
                  background: selectedSample() === key ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  color: selectedSample() === key ? "#ffffff" : "#9ca3af",
                  "font-size": "10px",
                  padding: "3px 8px",
                  "border-radius": "5px",
                  cursor: "pointer",
                }}
              >
                {sample.title}
              </button>
            )}
          </For>
        </div>

        <div style={{ display: "flex", gap: "10px", "align-items": "center", "font-size": "11px" }}>
          <span>
            Craft Score:{" "}
            <strong
              style={{
                color: auditReport().score >= 90 ? "#22c55e" : auditReport().score >= 60 ? "#eab308" : "#f43f5e",
              }}
            >
              {auditReport().score}/100
            </strong>
          </span>
          <span style={{ color: "#94a3b8" }}>
            Emojis: {auditReport().stats.emojisFound} · Glows: {auditReport().stats.neonGlowsFound} · Hype:{" "}
            {auditReport().stats.buzzwordsFound}
          </span>
        </div>
      </div>

      {/* Action Bar */}
      <div
        style={{
          display: "flex",
          "flex-wrap": "wrap",
          "align-items": "center",
          "justify-content": "space-between",
          gap: "8px",
          background: "#0c0e14",
          padding: "6px 10px",
          "border-radius": "8px",
          border: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => setViewTab("violations")}
            style={{
              background: viewTab() === "violations" ? "rgba(255,255,255,0.1)" : "transparent",
              border: "none",
              color: viewTab() === "violations" ? "#ffffff" : "#94a3b8",
              "font-size": "10.5px",
              padding: "4px 8px",
              "border-radius": "5px",
              cursor: "pointer",
            }}
          >
            Violations ({auditReport().violations.length})
          </button>
          <button
            type="button"
            onClick={() => setViewTab("editor")}
            style={{
              background: viewTab() === "editor" ? "rgba(255,255,255,0.1)" : "transparent",
              border: "none",
              color: viewTab() === "editor" ? "#ffffff" : "#94a3b8",
              "font-size": "10.5px",
              padding: "4px 8px",
              "border-radius": "5px",
              cursor: "pointer",
            }}
          >
            Source Input
          </button>
          <Show when={refactorResult()}>
            <button
              type="button"
              onClick={() => setViewTab("diff")}
              style={{
                background: viewTab() === "diff" ? "#d8ff38" : "transparent",
                border: "none",
                color: viewTab() === "diff" ? "#07080a" : "#d8ff38",
                "font-weight": 600,
                "font-size": "10.5px",
                padding: "4px 8px",
                "border-radius": "5px",
                cursor: "pointer",
              }}
            >
              Clean Output ({refactorResult()!.diffsApplied} passes)
            </button>
          </Show>
        </div>

        <div style={{ display: "flex", gap: "6px", "align-items": "center" }}>
          <button
            type="button"
            onClick={() => setViewTab("violations")}
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#ffffff",
              "font-size": "10.5px",
              padding: "4px 10px",
              "border-radius": "6px",
              cursor: "pointer",
            }}
          >
            Audit Slop
          </button>
          <button
            type="button"
            onClick={handleAutoUnslop}
            style={{
              background: "#d8ff38",
              border: "none",
              color: "#07080a",
              "font-weight": 700,
              "font-size": "10.5px",
              padding: "4px 12px",
              "border-radius": "6px",
              cursor: "pointer",
            }}
          >
            Auto-Unslop Code
          </button>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              background: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.08)",
              color: "#d4d4d8",
              "font-size": "10.5px",
              padding: "4px 8px",
              "border-radius": "6px",
              cursor: "pointer",
            }}
          >
            {copied() ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* View Content */}
      <Show when={viewTab() === "violations"}>
        <div style={{ display: "flex", "flex-direction": "column", gap: "6px", overflow: "auto", "max-height": "220px" }}>
          <Show
            when={auditReport().violations.length > 0}
            fallback={
              <div style={{ padding: "18px", "text-align": "center", color: "#4ade80" }}>
                Spotless Craft Certified (100/100) — Zero UI or copywriting slop detected.
              </div>
            }
          >
            <For each={auditReport().violations}>
              {(v) => (
                <div
                  style={{
                    background: "#0b0e14",
                    border: "1px solid rgba(255,255,255,0.06)",
                    "border-radius": "6px",
                    padding: "8px 10px",
                  }}
                >
                  <div style={{ display: "flex", "justify-content": "space-between", "margin-bottom": "3px" }}>
                    <span style={{ color: "#ffffff", "font-weight": 600 }}>
                      [{v.severity.toUpperCase()}] {v.title} (Line {v.line})
                    </span>
                    <span style={{ color: "#94a3b8", "font-size": "10px" }}>{v.source}</span>
                  </div>
                  <div style={{ color: "#a1a1aa", "font-size": "10.5px" }}>{v.message}</div>
                  <div style={{ color: "#d8ff38", "font-size": "10px", "margin-top": "3px" }}>
                    Fix: {v.replacementSuggestion}
                  </div>
                </div>
              )}
            </For>
          </Show>
        </div>
      </Show>

      <Show when={viewTab() === "editor"}>
        <textarea
          value={inputCode()}
          onInput={(e) => setInputCode((e.target as HTMLTextAreaElement).value)}
          rows={9}
          style={{
            width: "100%",
            background: "#0a0c10",
            border: "1px solid rgba(255,255,255,0.08)",
            "border-radius": "6px",
            padding: "8px",
            color: "#e4e4e7",
            "font-family": "inherit",
            "font-size": "11px",
            "line-height": 1.45,
          }}
        />
      </Show>

      <Show when={viewTab() === "diff" && refactorResult()}>
        <div style={{ display: "flex", "flex-direction": "column", gap: "8px" }}>
          <div
            style={{
              display: "flex",
              "align-items": "center",
              "justify-content": "space-between",
              padding: "6px 10px",
              background: "#0e1219",
              border: "1px solid rgba(216,255,56,0.25)",
              "border-radius": "6px",
            }}
          >
            <span>
              Refactored via 9-Pass Craft Engine: {refactorResult()!.initialScore} →{" "}
              <strong style={{ color: "#22c55e" }}>{refactorResult()!.finalScore}/100</strong>
            </span>
            <button
              type="button"
              onClick={handleApplyToSource}
              style={{
                background: "#d8ff38",
                color: "#07080a",
                border: "none",
                "border-radius": "5px",
                padding: "3px 10px",
                "font-weight": 700,
                "font-size": "10.5px",
                cursor: "pointer",
              }}
            >
              {props.onApplyToEditor ? "Apply to Active Editor" : "Apply to Source"}
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              padding: "8px",
              background: "#0a0c10",
              border: "1px solid rgba(255,255,255,0.08)",
              "border-radius": "6px",
              "max-height": "170px",
              overflow: "auto",
              "font-size": "10.5px",
              "line-height": 1.4,
            }}
          >
            <code>{refactorResult()!.refactored}</code>
          </pre>
        </div>
      </Show>
    </div>
  )
}
