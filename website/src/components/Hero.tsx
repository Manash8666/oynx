import React, { useState } from 'react'
import { Terminal, Shield, Zap, ArrowRight, Copy, Check, Download, Layers, Monitor, Cpu, Laptop, Box, RefreshCw, FileCode } from 'lucide-react'
import { GithubIcon } from './icons'

export const Hero: React.FC = () => {
  const [copied, setCopied] = useState(false)
  const [activeTab, setActiveTab] = useState<'compiler' | 'swarm' | 'terminal'>('compiler')
  const [installOs, setInstallOs] = useState<'windows' | 'posix'>('windows')

  const installCmd = installOs === 'windows'
    ? 'irm https://oynx.si/install.ps1 | iex'
    : 'curl -fsSL https://oynx.si/install.sh | sh'

  const copyToClipboard = () => {
    navigator.clipboard.writeText(installCmd)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const platforms = [
    { name: 'VS Code', desc: 'Native extension for VS Code, Cursor & Windsurf', badge: 'Ready', icon: Box, active: true, href: '/download/onyx-code-1.0.0.vsix' },
    { name: 'Terminal CLI', desc: 'Autonomous agent in any terminal or CI pipeline', badge: 'Active', icon: Terminal, active: true, href: '/download/onyx-windows-x64.zip' },
    { name: 'Desktop App', desc: 'Standalone IDE with shadow worktree isolation', badge: 'v1.0', icon: Monitor, active: true, href: '/download/onyx-windows-x64.exe' },
    { name: 'Local Ollama', desc: '153 tok/s GPU inference with zero data egress', badge: 'Offline', icon: Cpu, active: true, href: '#byoai' },
    { name: 'Agent Swarms', desc: 'Autonomous planning, coding, and review swarms', badge: 'Multi-Agent', icon: Layers, active: true, href: '#live-studio' },
    { name: 'Living Templates', desc: 'Component architectures and interactive UI layouts', badge: '70 Presets', icon: FileCode, active: true, href: '/templates' },
  ]

  return (
    <section className="pt-28 sm:pt-32 pb-16 sm:pb-20 px-3 sm:px-6 lg:px-8 relative overflow-hidden grid-lines w-full max-w-full">
      <div className="max-w-6xl mx-auto flex flex-col items-center text-center w-full">

        {/* Eyebrow Announcement Pill & Retina Ready Indicator */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-6 sm:mb-8 w-full max-w-full px-1">
          <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-md bg-[#111318] border border-white/[0.08] text-zinc-300 font-sans text-xs font-normal">
            <span className="w-1.5 h-1.5 rounded-full bg-[#d8ff38] shrink-0" />
            <span className="text-zinc-200 font-medium">Dual-Cortex Engine:</span>
            <span className="text-zinc-400">DeepSeek R1 + Qwen 2.5 • Open core AGPL-3.0</span>
          </div>
          <a
            href="/retina-ready"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0e1713] border border-[#22c55e]/25 text-[11px] font-mono text-[#4ade80] hover:bg-[#13221b] transition-colors"
            title="Calibrated for Apple Retina and 4K/5K displays"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            <span className="font-medium">Retina calibrated</span>
          </a>
        </div>

        {/* Hero Title */}
        <h1 className="font-sans text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white max-w-4xl leading-[1.1] mb-5 sm:mb-6 text-balance">
          Autonomous engineering IDE <br className="hidden sm:inline" />
          with in-process compiler verification
        </h1>

        {/* Lead Text */}
        <p className="font-sans text-base sm:text-lg font-normal leading-[1.6] text-zinc-400 max-w-2xl mb-8 sm:mb-10 text-balance px-2">
          Onyx parses and verifies code through 37 embedded Tree-Sitter grammars before writing to disk. Run open-weight models locally on GPU or dispatch to isolated cloud microVMs with zero token markup.
        </p>

        {/* Primary Call-to-Action Group */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 mb-4 w-full sm:w-auto max-w-full px-2">
          <a
            href="https://app.oynx.si/cloud-agent"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-6 sm:px-8 py-3.5 rounded-lg btn-volt text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors min-h-[44px]"
          >
            <span>Launch cloud agent</span>
            <ArrowRight className="w-4 h-4 text-[#07080a]" />
          </a>

          <a
            href="/download/onyx-windows-x64.exe"
            download="onyx-windows-x64.exe"
            className="w-full sm:w-auto px-5 sm:px-6 py-3.5 rounded-lg bg-[#141720] hover:bg-[#1b202c] border border-white/[0.12] text-white text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors min-h-[44px]"
          >
            <Download className="w-4 h-4 text-zinc-300" />
            <span>Windows installer (.exe)</span>
          </a>

          {/* Quick Install Copy Pill with OS Selector */}
          <div className="w-full sm:w-auto flex items-center justify-between bg-[#111318] rounded-lg border border-white/[0.08] px-3 py-2 text-xs font-mono-code text-zinc-300 gap-2 max-w-full overflow-hidden min-h-[44px]">
            <div className="flex items-center gap-1 bg-[#181c26] p-0.5 rounded border border-white/[0.04] shrink-0">
              <button
                type="button"
                onClick={() => setInstallOs('windows')}
                className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] font-sans transition-colors ${installOs === 'windows' ? 'bg-[#d8ff38] text-[#07080a] font-semibold' : 'text-zinc-400 hover:text-white'
                  }`}
              >
                Win
              </button>
              <button
                type="button"
                onClick={() => setInstallOs('posix')}
                className={`px-1.5 sm:px-2 py-0.5 rounded text-[10px] font-sans transition-colors ${installOs === 'posix' ? 'bg-[#d8ff38] text-[#07080a] font-semibold' : 'text-zinc-400 hover:text-white'
                  }`}
              >
                mac/sh
              </button>
            </div>
            <span className="text-zinc-500 font-mono shrink-0">$</span>
            <span className="text-zinc-200 select-all text-[11px] truncate">{installCmd}</span>
            <button
              onClick={copyToClipboard}
              className="p-1.5 rounded bg-[#181c26] hover:bg-[#202534] text-zinc-300 hover:text-white transition-colors flex items-center gap-1 shrink-0 border border-white/[0.06]"
              title="Copy install command"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#22c55e]" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="text-[10px] hidden xs:inline">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <a
            href="https://github.com/Manash8666/oynx"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-4 sm:px-5 py-3 rounded-lg bg-[#111318] hover:bg-[#181c26] text-zinc-300 hover:text-white font-medium text-xs border border-white/[0.08] transition-colors flex items-center justify-center gap-2 min-h-[44px]"
          >
            <GithubIcon className="w-4 h-4" />
            <span>GitHub</span>
          </a>
        </div>

      {/* Secondary Direct Download Links */}
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4 text-xs text-zinc-400 mb-10 font-mono-code px-2">
        <span className="text-zinc-500 hidden sm:inline">Direct downloads:</span>
        <a href="/download/onyx-windows-x64.zip" download="onyx-windows-x64.zip" className="text-zinc-300 hover:text-white transition-colors underline underline-offset-4">
          Windows (.zip)
        </a>
        <span className="text-zinc-700">•</span>
        <a href="/download/onyx-code-1.0.0.vsix" download="onyx-code-1.0.0.vsix" className="text-zinc-300 hover:text-white transition-colors underline underline-offset-4">
          VS Code extension (.vsix)
        </a>
        <span className="text-zinc-700">•</span>
        <a href="/what-is-onyx" className="text-zinc-200 font-medium hover:text-white hover:underline underline-offset-4 flex items-center gap-1">
          <span>Interactive demo cockpit</span>
          <ArrowRight className="w-3 h-3 text-[#d8ff38]" />
        </a>
        <span className="text-zinc-700">•</span>
        <a href="/templates/" target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-white hover:underline underline-offset-4 flex items-center gap-1">
          <span>UI templates</span>
          <ArrowRight className="w-3 h-3 text-zinc-500" />
        </a>
      </div>

      {/* Platform Availability Grid */}
      <div id="platforms" className="w-full max-w-6xl mt-2 mb-14 text-left px-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 mb-4 px-1">
          <span className="text-xs font-mono-code text-zinc-400">
            Supported environments
          </span>
          <span className="text-xs font-mono-code text-zinc-400">
            Local GPU and self-hosted cloud execution
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          {platforms.map((p, idx) => {
            const Icon = p.icon
            return (
              <a
                key={idx}
                href={p.href || '#'}
                className={`p-3 sm:p-4 rounded-xl anthracite-card border transition-all block ${p.active
                    ? 'border-white/[0.08] hover:border-volt/40 hover:bg-anthracite-elevated cursor-pointer'
                    : 'border-white/[0.04] opacity-60'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Icon className="w-4 h-4 text-[#d8ff38]" />
                  <span className="text-[9px] font-mono-code px-1.5 py-0.5 rounded bg-anthracite-surface text-zinc-300 border border-white/[0.06]">
                    {p.badge}
                  </span>
                </div>
                <h4 className="font-semibold text-white text-xs sm:text-sm mb-1 truncate">{p.name}</h4>
                <p className="text-[10px] sm:text-[11px] text-zinc-400 leading-tight line-clamp-2">{p.desc}</p>
              </a>
            )
          })}
        </div>
      </div>

      {/* Clean Developer IDE Product Window Preview */}
      <div className="w-full max-w-5xl bg-anthracite-charcoal rounded-2xl overflow-hidden border border-white/[0.08] shadow-2xl text-left">

        {/* macOS Window Controls & Tabs Bar */}
        <div className="bg-anthracite-surface/90 px-3 sm:px-4 py-2.5 sm:py-3 border-b border-white/[0.08] flex items-center justify-between gap-3 text-xs font-mono-code overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#ef4444]"></div>
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#eab308]"></div>
              <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-[#22c55e]"></div>
            </div>
            <div className="flex items-center gap-1 ml-1 sm:ml-2 shrink-0">
              <button
                onClick={() => setActiveTab('compiler')}
                className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs transition-colors shrink-0 ${activeTab === 'compiler'
                    ? 'bg-anthracite-charcoal text-[#d8ff38] font-semibold border border-white/[0.08]'
                    : 'text-zinc-400 hover:text-white'
                  }`}
              >
                compiler-guard.ts
              </button>
              <button
                onClick={() => setActiveTab('swarm')}
                className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs transition-colors shrink-0 ${activeTab === 'swarm'
                    ? 'bg-anthracite-charcoal text-[#d8ff38] font-semibold border border-white/[0.08]'
                    : 'text-zinc-400 hover:text-white'
                  }`}
              >
                agent-swarm.ts
              </button>
              <button
                onClick={() => setActiveTab('terminal')}
                className={`px-2.5 sm:px-3 py-1 rounded-md text-[11px] sm:text-xs transition-colors shrink-0 ${activeTab === 'terminal'
                    ? 'bg-anthracite-charcoal text-[#d8ff38] font-semibold border border-white/[0.08]'
                    : 'text-zinc-400 hover:text-white'
                  }`}
              >
                live-pty.log
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#22c55e] animate-pulse"></span>
            <span className="text-[#22c55e] font-medium text-[10px] sm:text-[11px] whitespace-nowrap">0 Diagnostics • AST Clean</span>
          </div>
        </div>

        {/* Interactive Code & Output Area */}
        <div className="p-6 font-mono-code text-xs bg-anthracite-base overflow-x-auto text-zinc-300 space-y-2">
          {activeTab === 'compiler' && (
            <>
              <p className="text-zinc-500">// Onyx In-Process LSP Verification Loop (Zero-Broken-Code Guarantee)</p>
              <p><span className="text-[#d8ff38]">import</span> &#123; <span className="text-white">LspCompilerGuard</span> &#125; <span className="text-[#d8ff38]">from</span> <span className="text-zinc-300">'@onyx/core/lsp'</span></p>
              <p><span className="text-[#d8ff38]">import</span> &#123; <span className="text-white">PtyGitCheckpoint</span> &#125; <span className="text-[#d8ff38]">from</span> <span className="text-zinc-300">'@onyx/core/terminal'</span></p>
              <p className="pt-2"><span className="text-[#d8ff38]">export async function</span> <span className="text-white font-semibold">applySynthesizedPatch</span>(patch: <span className="text-[#22c55e]">AstMicroPatch</span>) &#123;</p>
              <p className="pl-4 text-zinc-400">// 1. Pre-verify in-memory before writing physical disk</p>
              <p className="pl-4"><span className="text-[#d8ff38]">const</span> diagnostics = <span className="text-[#d8ff38]">await</span> LspCompilerGuard.<span className="text-white">verifyAstNode</span>(patch.ast)</p>
              <p className="pl-4"><span className="text-[#d8ff38]">if</span> (diagnostics.length &gt; 0) &#123;</p>
              <p className="pl-8"><span className="text-[#d8ff38]">return await</span> SelfHealingRuntime.<span className="text-white">autoCorrect</span>(diagnostics, patch)</p>
              <p className="pl-4">&#125;</p>
              <p className="pl-4 text-zinc-400">// 2. Create reversible atomic git checkpoint</p>
              <p className="pl-4"><span className="text-[#d8ff38]">const</span> checkpoint = <span className="text-[#d8ff38]">await</span> PtyGitCheckpoint.<span className="text-white">snapshot</span>(patch.summary)</p>
              <p className="pl-4"><span className="text-[#d8ff38]">return</span> &#123; success: <span className="text-[#22c55e]">true</span>, checkpointId: checkpoint.hash, latencyMs: <span className="text-[#d8ff38]">14</span> &#125;</p>
              <p>&#125;</p>
            </>
          )}

          {activeTab === 'swarm' && (
            <>
              <p className="text-zinc-500">// Autonomous Multi-Agent Swarm Coordinator</p>
              <p><span className="text-[#d8ff38]">const</span> swarm = <span className="text-[#d8ff38]">new</span> <span className="text-white">AgentSwarmCoordinator</span>(&#123;</p>
              <p className="pl-4">planner: <span className="text-zinc-300">'deepseek-r1-reasoning'</span>, <span className="text-zinc-500">// Architectural Blueprint</span></p>
              <p className="pl-4">coder: <span className="text-zinc-300">'qwen2.5-coder:1.5b-local'</span>, <span className="text-zinc-500">// 153 tok/s Air-Gapped Local</span></p>
              <p className="pl-4">sentry: <span className="text-zinc-300">'onyx-ast-guard'</span>, <span className="text-zinc-500">// Zero Broken Imports</span></p>
              <p>&#125;)</p>
              <p className="pt-2"><span className="text-[#22c55e]">✓ Swarm initialized.</span> 4 agents ready with isolated context sandboxes.</p>
            </>
          )}

          {activeTab === 'terminal' && (
            <>
              <p><span className="text-[#d8ff38]">[ast:patch]</span> Synthesizing surgical micro-patch for <code className="text-zinc-200 bg-anthracite-surface px-1.5 py-0.5 rounded">packages/core/src/runtime.ts</code></p>
              <p><span className="text-[#22c55e]">[lsp:verify]</span> In-process TypeScript 5.8 compiler invoked: <span className="text-[#22c55e]">0 diagnostics (AST clean)</span></p>
              <p><span className="text-zinc-400">[graph:rag]</span> Calculating topological ripple: <span className="text-zinc-300">3 dependent modules verified</span></p>
              <p><span className="text-zinc-400">[pty:guard]</span> Checkpoint created: <span className="text-zinc-300">commit_7d9e4a (1-click atomic rollback ready)</span></p>
              <p className="text-zinc-400 pt-2 border-t border-white/[0.06]"><span className="text-[#22c55e] font-semibold">✓ Patch committed to disk</span> in 14ms with zero broken imports.</p>
            </>
          )}
        </div>

        {/* Terminal Footer Strip */}
        <div className="bg-anthracite-charcoal px-3 sm:px-4 py-2 sm:py-2.5 border-t border-white/[0.08] flex flex-col xs:flex-row items-start xs:items-center justify-between gap-1.5 text-[10px] sm:text-[11px] font-mono-code text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="text-[#d8ff38]">$</span>
            <span>onyx status --live</span>
          </div>
          <span className="text-zinc-400 truncate max-w-full">qwen2.5-coder:1.5b (Local GPU • 153 tok/s)</span>
        </div>

      </div>

    </div>
    </section >
  )
}
