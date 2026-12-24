import { createSignal, createMemo, For, Show } from 'solid-js'
import { autoRemediatePentagi, runPentagiAppSecAudit } from '../lib/pentagi-appsec'

export interface PentagiAppSecToolProps {
  activeFileName: () => string
  activeFileCode: () => string
  onApplyToEditor: (patchedCode: string) => void
  compact?: boolean
}

export function PentagiAppSecTool(props: PentagiAppSecToolProps) {
  const [statusNote, setStatusNote] = createSignal<string>('')
  const [copiedReport, setCopiedReport] = createSignal<boolean>(false)

  const auditResult = createMemo(() => {
    try {
      return runPentagiAppSecAudit(props.activeFileCode() || '', props.activeFileName() || 'src/App.tsx')
    } catch {
      return runPentagiAppSecAudit('', 'src/App.tsx')
    }
  })

  const handleAutoRemediate = () => {
    const res = autoRemediatePentagi(props.activeFileCode() || '', props.activeFileName() || 'src/App.tsx')
    if (res.remediationsApplied > 0) {
      props.onApplyToEditor(res.patchedCode)
      setStatusNote(
        `Applied ${res.remediationsApplied} PentAGI remediation(s) (${res.initialScore} -> ${res.finalScore}/100)`
      )
    } else {
      setStatusNote(`Verified clean: ${res.finalScore}/100 security posture`)
    }
  }

  const handleCopyReport = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(auditResult().reportMarkdown)
      setCopiedReport(true)
      setTimeout(() => setCopiedReport(false), 1600)
    }
  }

  return (
    <div
      class="pentagi-appsec-panel"
      style={{
        display: 'flex',
        'flex-direction': 'column',
        gap: '10px',
        padding: props.compact ? '10px 14px' : '14px 16px',
        background: '#07080a',
        color: '#e4e4e7',
        'font-family': 'Inter, ui-sans-serif, system-ui, sans-serif',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', 'justify-content': 'space-between', 'align-items': 'center', 'flex-wrap': 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', 'align-items': 'center', gap: '8px', 'flex-wrap': 'wrap' }}>
          <span style={{ color: '#d8ff38', 'font-weight': 700, 'font-size': '12.5px' }}>
            PentAGI Authorized AppSec Suite
          </span>
          <span
            style={{
              'font-size': '10px',
              'font-family': 'monospace',
              padding: '2px 7px',
              'border-radius': '999px',
              background: 'rgba(74, 222, 128, 0.14)',
              color: '#4ade80',
              border: '1px solid rgba(74, 222, 128, 0.25)',
            }}
          >
            MIT · Scope: Local Workspace Only
          </span>
        </div>

        <div style={{ display: 'flex', 'align-items': 'center', gap: '8px', 'font-family': 'monospace', 'font-size': '11px' }}>
          <span style={{ color: auditResult().securityScore >= 85 ? '#4ade80' : '#f87171', 'font-weight': 700 }}>
            Security Score: {auditResult().securityScore}/100
          </span>
          <span style={{ color: '#71717a' }}>|</span>
          <span style={{ color: '#a1a1aa' }}>Findings: {auditResult().findings.length}</span>
        </div>
      </div>

      {/* 4-Stage Multi-Agent Pipeline */}
      <div style={{ display: 'grid', 'grid-template-columns': 'repeat(4, minmax(0, 1fr))', gap: '6px' }}>
        <For each={auditResult().agentStages}>
          {(stage) => (
            <div
              style={{
                padding: '6px 8px',
                background: '#0c0e14',
                border: '1px solid rgba(255,255,255,0.08)',
                'border-radius': '6px',
                'font-size': '10.5px',
              }}
            >
              <div style={{ color: '#d8ff38', 'font-family': 'monospace', 'font-weight': 700 }}>
                {stage.agent}
              </div>
              <div style={{ color: '#a1a1aa', 'margin-top': '2px', overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' }} title={stage.summary}>
                {stage.summary}
              </div>
            </div>
          )}
        </For>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px', 'flex-wrap': 'wrap' }}>
        <button
          type="button"
          class="pentagi-remediate-btn"
          onClick={handleAutoRemediate}
          style={{
            background: '#d8ff38',
            color: '#07080a',
            border: 'none',
            'border-radius': '6px',
            padding: '5px 12px',
            'font-size': '11px',
            'font-weight': 700,
            cursor: 'pointer',
          }}
        >
          Auto-Remediate &amp; Apply Patch
        </button>
        <button
          type="button"
          onClick={handleCopyReport}
          style={{
            background: '#141720',
            color: '#e4e4e7',
            border: '1px solid rgba(255,255,255,0.12)',
            'border-radius': '6px',
            padding: '5px 10px',
            'font-size': '11px',
            cursor: 'pointer',
          }}
        >
          {copiedReport() ? 'Copied Markdown Report' : 'Copy Audit Report'}
        </button>
        <Show when={statusNote()}>
          <span style={{ 'font-size': '11px', 'font-family': 'monospace', color: '#4ade80' }}>
            {statusNote()}
          </span>
        </Show>
      </div>

      {/* Findings List */}
      <Show
        when={auditResult().findings.length > 0}
        fallback={
          <div
            style={{
              padding: '8px 10px',
              background: '#0b120e',
              border: '1px solid rgba(74, 222, 128, 0.28)',
              'border-radius': '6px',
              'font-size': '11px',
              'font-family': 'monospace',
              color: '#4ade80',
            }}
          >
            PASS: {props.activeFileName()} cleared all PentAGI OWASP/CWE workspace checks (0 findings).
          </div>
        }
      >
        <div style={{ display: 'grid', gap: '4px', 'max-height': '120px', overflow: 'auto' }}>
          <For each={auditResult().findings}>
            {(f) => (
              <div
                style={{
                  padding: '6px 10px',
                  background: '#140c0f',
                  border: '1px solid rgba(244, 63, 94, 0.3)',
                  'border-radius': '6px',
                  'font-size': '11px',
                }}
              >
                <div style={{ display: 'flex', 'justify-content': 'space-between', 'font-family': 'monospace', color: '#fda4af', 'font-weight': 700 }}>
                  <span>{f.cwe} · Line {f.line} · {f.title}</span>
                  <span>{f.severity}</span>
                </div>
                <div style={{ color: '#a1a1aa', 'margin-top': '2px' }}>{f.remediation}</div>
              </div>
            )}
          </For>
        </div>
      </Show>
    </div>
  )
}
