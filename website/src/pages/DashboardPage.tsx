import React from 'react'
import { OnyxLogo } from '../components/icons'
import { Terminal, Cpu, Shield, Layers, HardDrive, Play, ArrowUpRight, Activity } from 'lucide-react'

export const DashboardPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#07080a] text-white flex flex-col font-sans">
      {/* Navigation Header with explicit role="navigation" */}
      <nav role="navigation" className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#07080a]/90 backdrop-blur-md px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <a href="/" className="flex items-center gap-2.5">
            <OnyxLogo className="w-7 h-7 text-[#d8ff38]" />
            <span className="font-semibold text-lg tracking-tight font-mono">Onyx Cloud</span>
          </a>
          <div className="hidden md:flex items-center gap-4 text-xs font-mono text-zinc-400">
            <a href="/dashboard" className="text-white hover:text-[#d8ff38] transition-colors">Overview</a>
            <a href="https://app.oynx.si/cloud-agent" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">Agent Lucifer</a>
            <a href="/settings" className="hover:text-white transition-colors">Settings</a>
            <a href="/docs" className="hover:text-white transition-colors">Documentation</a>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] text-zinc-300 text-xs font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
            <span>Firecracker microVM online</span>
          </div>
          <a
            href="https://app.oynx.si/cloud-agent"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d8ff38] text-[#07080a] text-xs font-semibold font-mono hover:bg-[#cbf52b] transition-all"
          >
            <span>Launch workbench</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Welcome Banner */}
        <div className="p-6 sm:p-8 rounded-xl bg-[#0b0e14] border border-white/[0.08] relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/[0.08] text-zinc-300 text-xs font-mono mb-3">
                <Activity className="w-3.5 h-3.5 text-[#d8ff38]" />
                <span>Workspace: onyx-prod-01</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                Enterprise cloud engineering dashboard
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl leading-relaxed">
                Real-time telemetries across Agent Lucifer quad-cortex execution, in-process Tree-Sitter AST compiler checks, and ephemeral Firecracker microVM execution.
              </p>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="px-3 py-1.5 rounded-lg bg-[#12151d] border border-white/[0.08] text-zinc-300">
                0% token markup
              </span>
              <span className="px-3 py-1.5 rounded-lg bg-[#12151d] border border-white/[0.08] text-[#d8ff38]">
                Local + cloud inference
              </span>
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-[#0b0e14] border border-white/[0.08]">
            <div className="flex items-center justify-between text-zinc-400 mb-2 text-xs font-mono">
              <span>Active model cortex</span>
              <Cpu className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono">Quad-Cortex</div>
            <div className="text-[11px] text-zinc-400 mt-1 font-mono">DeepSeek + Qwen + Nemotron</div>
          </div>
          <div className="p-5 rounded-xl bg-[#0b0e14] border border-white/[0.08]">
            <div className="flex items-center justify-between text-zinc-400 mb-2 text-xs font-mono">
              <span>Compiler pass rate</span>
              <Shield className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums">100.0%</div>
            <div className="text-[11px] text-zinc-400 mt-1 font-mono">0 syntax errors / 37 LSPs</div>
          </div>
          <div className="p-5 rounded-xl bg-[#0b0e14] border border-white/[0.08]">
            <div className="flex items-center justify-between text-zinc-400 mb-2 text-xs font-mono">
              <span>Context compression</span>
              <Layers className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums">-85.0%</div>
            <div className="text-[11px] text-zinc-400 mt-1 font-mono">Repomix + multimodal AST</div>
          </div>
          <div className="p-5 rounded-xl bg-[#0b0e14] border border-white/[0.08]">
            <div className="flex items-center justify-between text-zinc-400 mb-2 text-xs font-mono">
              <span>Connected MCP tools</span>
              <HardDrive className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="text-2xl font-bold text-white font-mono tabular-nums">250+</div>
            <div className="text-[11px] text-zinc-400 mt-1 font-mono">Nango &amp; Activepieces</div>
          </div>
        </div>
      </main>
    </div>
  )
}
