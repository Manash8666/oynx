import React, { useState } from 'react';
import {
  Shield,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Copy,
  Check,
  Code2,
  FileText,
  Sliders,
  ExternalLink,
  ArrowRight,
} from 'lucide-react';
import {
  auditSlop,
  refactorSlop,
  DESIGN_PRESETS,
  type UnslopAuditReport,
  type UnslopRefactorResult,
} from '../lib/unslop';

const SAMPLE_PRESETS: Record<string, { title: string; mode: 'ui' | 'prose' | 'all'; code: string }> = {
  landing: {
    title: 'Slopped AI Landing Hero',
    mode: 'ui',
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
  <button className="rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 shadow-[0_0_15px_rgba(168,85,247,0.4)] px-6 py-3 text-white font-bold animate-pulse">
    ⚡ Get Started Now 🚀
  </button>
</section>`,
  },
  marketing: {
    title: 'Hype Marketing Copy (Prose)',
    mode: 'prose',
    code: `# The Next-Generation Engineering Paradigm Shift.

Whether you are a solo developer or an enterprise CTO, look no further. In today's fast-paced world, software teams need a game-changing, revolutionary solution. 

Don't just code, craft bespoke digital experiences with our holistic powerhouse. Our cutting-edge AI engine effortlessly supercharges development and seamlessly unleashes developer potential.

Ready to take your development to the next level?`,
  },
  component: {
    title: 'Slopped React Component Card',
    mode: 'ui',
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
};

export const UnslopTool: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState<string>('landing');
  const [inputCode, setInputCode] = useState<string>(SAMPLE_PRESETS.landing.code);
  const [mode, setMode] = useState<'all' | 'ui' | 'prose'>('all');
  const [activePresetStyle, setActivePresetStyle] = useState<string>('onyx-craft');
  const [auditReport, setAuditReport] = useState<UnslopAuditReport | null>(() =>
    auditSlop(SAMPLE_PRESETS.landing.code)
  );
  const [refactorResult, setRefactorResult] = useState<UnslopRefactorResult | null>(null);
  const [viewTab, setViewTab] = useState<'editor' | 'diff' | 'violations'>('violations');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  const handleSelectPreset = (key: string) => {
    setSelectedPreset(key);
    const p = SAMPLE_PRESETS[key];
    setInputCode(p.code);
    setMode(p.mode);
    const report = auditSlop(p.code);
    setAuditReport(report);
    setRefactorResult(null);
    setViewTab('violations');
  };

  const handleRunAudit = () => {
    const report = auditSlop(inputCode);
    setAuditReport(report);
    setViewTab('violations');
  };

  const handleAutoUnslop = () => {
    const result = refactorSlop(inputCode, mode);
    setRefactorResult(result);
    setAuditReport(auditSlop(result.refactored));
    setViewTab('diff');
  };

  const handleApplyCleanCode = () => {
    if (refactorResult) {
      setInputCode(refactorResult.refactored);
      setAuditReport(auditSlop(refactorResult.refactored));
      setViewTab('editor');
    }
  };

  const handleCopy = () => {
    const textToCopy = refactorResult ? refactorResult.refactored : inputCode;
    navigator.clipboard.writeText(textToCopy);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="space-y-5 text-xs font-mono-code">
      {/* Tool Header & Repository Synthesis Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#d8ff38]" />
            <span className="text-white font-semibold text-sm">Unslop Craft &amp; Linter Tool</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-white/[0.04] text-[#d8ff38] border border-white/[0.08]">
              v2.0 Subsystem
            </span>
          </div>
          <p className="text-[11px] text-zinc-400 font-sans mt-0.5">
            4-Repository synthesis: Damir Sokolovsky (9-Pass UI), Erkam Yaman (Tells), Alex Savvin (19-Prose Blacklist), and Aviv Gerz (Design Tokens).
          </p>
        </div>

        {/* Source Repo Links */}
        <div className="flex items-center gap-2 text-[10px] text-zinc-400">
          <span className="px-2 py-1 rounded bg-white/[0.03] border border-white/[0.06]">heydamir/unslop</span>
          <span className="px-2 py-1 rounded bg-white/[0.03] border border-white/[0.06]">erkamyaman/unslop</span>
          <span className="px-2 py-1 rounded bg-white/[0.03] border border-white/[0.06]">asavvin/unslop</span>
          <span className="px-2 py-1 rounded bg-white/[0.03] border border-white/[0.06]">avivgerz/unslop</span>
        </div>
      </div>

      {/* Control Bar: Mode, Presets, and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[#090b10] border border-white/[0.08]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Sample Presets */}
          <span className="text-zinc-500 text-[10px] uppercase font-mono mr-1">Sample:</span>
          {Object.entries(SAMPLE_PRESETS).map(([key, val]) => (
            <button
              key={key}
              onClick={() => handleSelectPreset(key)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all ${
                selectedPreset === key
                  ? 'bg-white/[0.1] text-white border border-white/[0.15]'
                  : 'bg-white/[0.02] text-zinc-400 hover:text-white border border-white/[0.06]'
              }`}
            >
              {val.title}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {/* Mode Switcher */}
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as any)}
            className="bg-[#12151d] text-zinc-200 border border-white/[0.1] rounded-lg px-2 py-1 text-[11px] font-mono"
          >
            <option value="all">Full Audit (UI + Prose)</option>
            <option value="ui">UI Code Craft (9-Pass)</option>
            <option value="prose">Technical Copy (19-Blacklist)</option>
          </select>

          {/* Preset Theme Switcher */}
          <select
            value={activePresetStyle}
            onChange={(e) => setActivePresetStyle(e.target.value)}
            className="bg-[#12151d] text-zinc-200 border border-white/[0.1] rounded-lg px-2 py-1 text-[11px] font-mono"
          >
            {DESIGN_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                Theme: {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Craft Score & Statistics Metric Row */}
      {auditReport && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {/* Craft Score Card */}
          <div className="p-3 rounded-xl bg-[#090b10] border border-white/[0.08] flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 uppercase font-mono">Craft Score</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span
                className={`text-2xl font-bold font-mono tabular-nums ${
                  auditReport.score >= 90
                    ? 'text-[#22c55e]'
                    : auditReport.score >= 60
                    ? 'text-[#eab308]'
                    : 'text-rose-400'
                }`}
              >
                {auditReport.score}
              </span>
              <span className="text-zinc-500 text-xs">/100</span>
            </div>
            <span className="text-[10px] text-zinc-400 mt-1">
              {auditReport.clean ? 'Spotless Craft' : `${auditReport.violations.length} Slop Violations`}
            </span>
          </div>

          {/* Emojis In Labels */}
          <div className="p-3 rounded-xl bg-[#090b10] border border-white/[0.08] flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 uppercase font-mono">Emojis In UI</span>
            <div className="text-2xl font-bold font-mono text-white tabular-nums mt-1">
              {auditReport.stats.emojisFound}
            </div>
            <span className="text-[10px] text-zinc-400 mt-1">
              {auditReport.stats.emojisFound === 0 ? '✓ Zero emojis' : 'Degrades tooling'}
            </span>
          </div>

          {/* Neon Dropshadows */}
          <div className="p-3 rounded-xl bg-[#090b10] border border-white/[0.08] flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 uppercase font-mono">Neon Glows</span>
            <div className="text-2xl font-bold font-mono text-white tabular-nums mt-1">
              {auditReport.stats.neonGlowsFound}
            </div>
            <span className="text-[10px] text-zinc-400 mt-1">
              {auditReport.stats.neonGlowsFound === 0 ? '✓ Hairline chrome' : 'Excessive saturation'}
            </span>
          </div>

          {/* Hype Words */}
          <div className="p-3 rounded-xl bg-[#090b10] border border-white/[0.08] flex flex-col justify-between">
            <span className="text-[10px] text-zinc-500 uppercase font-mono">Hype Words</span>
            <div className="text-2xl font-bold font-mono text-white tabular-nums mt-1">
              {auditReport.stats.buzzwordsFound}
            </div>
            <span className="text-[10px] text-zinc-400 mt-1">
              {auditReport.stats.buzzwordsFound === 0 ? '✓ Direct technical prose' : 'Empty marketing buzz'}
            </span>
          </div>

          {/* Formatting Errors */}
          <div className="p-3 rounded-xl bg-[#090b10] border border-white/[0.08] flex flex-col justify-between col-span-2 sm:col-span-1">
            <span className="text-[10px] text-zinc-500 uppercase font-mono">Formatting</span>
            <div className="text-2xl font-bold font-mono text-white tabular-nums mt-1">
              {auditReport.stats.typographyIssues + auditReport.stats.radiiIssues}
            </div>
            <span className="text-[10px] text-zinc-400 mt-1">All-caps &amp; radii</span>
          </div>
        </div>
      )}

      {/* Main Workbench View: Tabs & Content */}
      <div className="rounded-xl border border-white/[0.08] bg-[#07080a] overflow-hidden">
        {/* View Switcher Bar */}
        <div className="flex items-center justify-between px-3 py-2 bg-[#0c0e14] border-b border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setViewTab('violations')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                viewTab === 'violations'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Slop Violations ({auditReport?.violations.length ?? 0})
            </button>
            <button
              onClick={() => setViewTab('editor')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                viewTab === 'editor'
                  ? 'bg-white/[0.1] text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Source Input Editor
            </button>
            {refactorResult && (
              <button
                onClick={() => setViewTab('diff')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  viewTab === 'diff'
                    ? 'bg-[#d8ff38] text-[#07080a] font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Clean Output Diff ({refactorResult.diffsApplied} passes)
              </button>
            )}
          </div>

          {/* Action Trigger Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleRunAudit}
              className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-white border border-white/[0.08] text-[11px] font-medium transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Audit Slop</span>
            </button>
            <button
              onClick={handleAutoUnslop}
              className="px-3 py-1.5 rounded-lg btn-volt text-[11px] font-semibold transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3 h-3 text-[#07080a]" />
              <span>Auto-Unslop Code</span>
            </button>
            {refactorResult && (
              <button
                onClick={handleCopy}
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] text-zinc-300 hover:text-white border border-white/[0.08] text-[11px] flex items-center gap-1"
                title="Copy clean code"
              >
                {isCopied ? <Check className="w-3 h-3 text-[#22c55e]" /> : <Copy className="w-3 h-3" />}
                <span>{isCopied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Violations List */}
        {viewTab === 'violations' && (
          <div className="p-4 space-y-2.5 max-h-[380px] overflow-y-auto">
            {auditReport && auditReport.violations.length === 0 ? (
              <div className="py-12 text-center text-zinc-400">
                <CheckCircle2 className="w-8 h-8 text-[#22c55e] mx-auto mb-2" />
                <p className="text-white font-medium">Spotless Craft Certified</p>
                <p className="text-zinc-500 text-[11px] mt-1">
                  Zero emojis in labels, zero neon glows, zero hype buzzwords, and proper 4px grid spacing.
                </p>
              </div>
            ) : (
              auditReport?.violations.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-lg bg-[#0b0e14] border border-white/[0.06] flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono uppercase ${
                          v.severity === 'error'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {v.severity}
                      </span>
                      <span className="text-white font-semibold">{v.title}</span>
                      <span className="text-zinc-500 text-[10px]">
                        Line {v.line}:{v.column}
                      </span>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/[0.04] text-zinc-400 border border-white/[0.06]">
                      Source: {v.source}
                    </span>
                  </div>

                  <p className="text-zinc-400 text-[11px] leading-relaxed">{v.message}</p>

                  <div className="mt-1 p-2 rounded bg-black/40 border border-white/[0.04] text-[10px] text-zinc-300 font-mono flex items-center justify-between">
                    <span>
                      <span className="text-zinc-500 mr-2">Remediation:</span>
                      <span className="text-[#d8ff38]">{v.replacementSuggestion}</span>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Source Input Editor */}
        {viewTab === 'editor' && (
          <div className="p-3 bg-[#07080a]">
            <textarea
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              rows={14}
              className="w-full bg-[#0a0c10] border border-white/[0.08] rounded-lg p-3 text-zinc-200 font-mono text-[11px] leading-relaxed focus:outline-none focus:border-[#d8ff38]/50 resize-y"
              placeholder="Paste TSX/JSX, HTML, CSS, or marketing copywriting here..."
            />
          </div>
        )}

        {/* Tab 3: Clean Output Diff */}
        {viewTab === 'diff' && refactorResult && (
          <div className="p-4 space-y-3">
            {/* Diff Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#0e1219] border border-[#d8ff38]/20">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#22c55e]" />
                <span className="text-white font-medium text-[11px]">
                  Refactored via 9-Pass Craft Engine: Score improved from{' '}
                  <span className="text-rose-400">{refactorResult.initialScore}</span> to{' '}
                  <span className="text-[#22c55e] font-bold">{refactorResult.finalScore}</span>
                </span>
              </div>
              <button
                onClick={handleApplyCleanCode}
                className="px-3 py-1 rounded bg-[#d8ff38] text-[#07080a] text-[10px] font-bold hover:bg-[#cbf52b] transition-colors"
              >
                Apply to Source
              </button>
            </div>

            {/* Transformations List */}
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono text-zinc-500">Transformations Applied:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px] text-zinc-300">
                {refactorResult.changes.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5 p-1.5 rounded bg-white/[0.02] border border-white/[0.04]">
                    <Check className="w-3 h-3 text-[#22c55e] shrink-0" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Code Output Window */}
            <div className="p-3 bg-[#0a0c10] border border-white/[0.08] rounded-lg max-h-[260px] overflow-y-auto">
              <pre className="m-0 text-[11px] font-mono text-zinc-200 leading-relaxed">
                <code>{refactorResult.refactored}</code>
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
