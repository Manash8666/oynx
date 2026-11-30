import React, { useState } from 'react';
import { auditSlop } from '../../core/unslop/detector.js';
import { refactorSlop } from '../../core/unslop/refactorer.js';
import { DESIGN_PRESETS } from '../../core/unslop/rules.js';
import type { UnslopAuditReport, UnslopRefactorResult } from '../../core/unslop/types.js';

export interface UnslopPanelProps {
  initialCode?: string;
  onApplyChanges?: (newCode: string) => void;
  onClose?: () => void;
}

export const UnslopPanel: React.FC<UnslopPanelProps> = ({
  initialCode = '',
  onApplyChanges,
  onClose,
}) => {
  const [code, setCode] = useState(initialCode);
  const [mode, setMode] = useState<'all' | 'ui' | 'prose'>('all');
  const [report, setReport] = useState<UnslopAuditReport | null>(() => (initialCode ? auditSlop(initialCode) : null));
  const [refactored, setRefactored] = useState<UnslopRefactorResult | null>(null);

  const handleAudit = () => {
    setReport(auditSlop(code));
  };

  const handleRefactor = () => {
    const res = refactorSlop(code, { mode });
    setRefactored(res);
    setReport(auditSlop(res.refactored));
  };

  const handleApply = () => {
    if (refactored) {
      setCode(refactored.refactored);
      onApplyChanges?.(refactored.refactored);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-zinc-950 text-zinc-100 font-mono text-xs select-none">
      {/* Panel Header */}
      <div className="flex items-center justify-between p-3 border-b border-white/[0.08] bg-zinc-900/60">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#d8ff38]" />
          <span className="font-semibold text-white">Unslop Craft Lens</span>
          <span className="text-[10px] text-zinc-500">4-Repo Engine</span>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as any)}
            className="bg-zinc-800 text-zinc-200 border border-white/[0.08] rounded px-2 py-0.5 text-[11px]"
          >
            <option value="all">Full Audit</option>
            <option value="ui">UI Craft (9-Pass)</option>
            <option value="prose">Content (19-Blacklist)</option>
          </select>
          {onClose && (
            <button onClick={onClose} className="px-2 py-0.5 rounded hover:bg-white/[0.08] text-zinc-400">
              ✕
            </button>
          )}
        </div>
      </div>

      {/* Main Body */}
      <div className="flex-1 flex flex-col p-3 gap-3 overflow-y-auto">
        {/* Metric Bar */}
        {report && (
          <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900 border border-white/[0.08]">
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] text-zinc-400">Craft Score:</span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  report.score >= 90 ? 'text-[#22c55e]' : report.score >= 60 ? 'text-amber-400' : 'text-rose-400'
                }`}
              >
                {report.score}/100
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10px] text-zinc-400">
              <span>Violations: {report.violations.length}</span>
              <span>·</span>
              <span>Emojis: {report.stats.emojisFound}</span>
              <span>·</span>
              <span>Hype: {report.stats.buzzwordsFound}</span>
            </div>
          </div>
        )}

        {/* Textarea */}
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste or edit code/copy to audit slop..."
          className="flex-1 min-h-[160px] p-2.5 bg-black/60 border border-white/[0.08] rounded-lg text-zinc-200 text-[11px] font-mono outline-none focus:border-[#d8ff38]/40 resize-none"
        />

        {/* Action Controls */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={handleAudit}
              className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-white border border-white/[0.08] transition-colors"
            >
              Audit Slop
            </button>
            <button
              onClick={handleRefactor}
              className="px-3 py-1.5 rounded-lg bg-[#d8ff38] text-black font-semibold hover:bg-[#cbf52b] transition-colors"
            >
              Auto-Unslop
            </button>
          </div>
          {refactored && (
            <button
              onClick={handleApply}
              className="px-3 py-1.5 rounded-lg bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/40 transition-colors"
            >
              Apply Changes
            </button>
          )}
        </div>

        {/* Violations */}
        {report && report.violations.length > 0 && (
          <div className="space-y-1.5 pt-2 border-t border-white/[0.06]">
            <span className="text-[10px] text-zinc-500 uppercase">Violations Found:</span>
            {report.violations.slice(0, 5).map((v) => (
              <div key={v.id} className="p-2 rounded bg-zinc-900/60 border border-white/[0.04] text-[10px]">
                <div className="flex justify-between text-zinc-300 font-medium">
                  <span>{v.title}</span>
                  <span className="text-zinc-500">Line {v.line}</span>
                </div>
                <div className="text-[#d8ff38] mt-0.5">{v.replacementSuggestion}</div>
              </div>
            ))}
            {report.violations.length > 5 && (
              <div className="text-[10px] text-zinc-500">+{report.violations.length - 5} more violations</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
