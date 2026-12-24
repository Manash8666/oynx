import React from 'react'
import { Cpu, ShieldCheck, GitFork, Undo2, ArrowUpRight, Scale, Terminal, Layers } from 'lucide-react'

interface PillarItem {
  number: string
  title: string
  subtitle: string
  description: string
  badge: string
  badgeClass: string
  icon: React.ReactNode
  specs: string[]
}

export const Pillars: React.FC = () => {
  const pillars: PillarItem[] = [
    {
      number: '01',
      title: 'Dual-Cortex reasoning engine',
      subtitle: 'DeepSeek R1 and Qwen 2.5',
      description: 'Pairs DeepSeek R1 deep reasoning with Qwen 2.5 code generation. Complex architectural planning runs through verified step-level self-healing.',
      badge: 'Dual-Cortex',
      badgeClass: 'text-[#d8ff38] bg-[#141720] border-white/[0.08]',
      icon: <Cpu className="w-5 h-5 text-[#d8ff38]" />,
      specs: ['AST compiler guard self-healing', 'Multi-role token quota allocation', 'Quant math and logic verification'],
    },
    {
      number: '02',
      title: 'Tree-Sitter syntax verification',
      subtitle: 'Deterministic AST guard',
      description: 'Parses code in-process across 37 languages before disk persistence, flagging syntax violations, null pointer hazards, and security sinks with line-level diffs.',
      badge: 'Syntax guard',
      badgeClass: 'text-[#4ade80] bg-[#141720] border-white/[0.08]',
      icon: <ShieldCheck className="w-5 h-5 text-[#4ade80]" />,
      specs: ['In-process 37-language Tree-Sitter parser', 'Constant-time auth & SSRF endpoint validation', 'Secret scanner with Shannon entropy checks'],
    },
    {
      number: '03',
      title: 'Component registry and generative audio',
      subtitle: 'UI primitives and stem generation',
      description: 'Scaffold accessible design components or generate multi-track audio stems directly within the cloud engineering workbench.',
      badge: 'Multimodal',
      badgeClass: 'text-zinc-300 bg-[#141720] border-white/[0.08]',
      icon: <Layers className="w-5 h-5 text-white" />,
      specs: ['Accessible UI component registry primitives', 'Multi-track step sequencer and BPM controls', 'Exportable watermarked asset pipeline'],
    },
    {
      number: '04',
      title: 'Zero-trust runtime and shadow worktrees',
      subtitle: 'Loopback isolation, PTY & VM boundary',
      description: 'Binds strictly to 127.0.0.1 with Host/Origin anti-rebinding checks, CSWSH-proof WebSocket PTYs, worker-isolated ShadowVm threads, and root-confined workspace paths.',
      badge: 'Zero-trust runtime',
      badgeClass: 'text-[#d8ff38] bg-[#141720] border-white/[0.08]',
      icon: <Undo2 className="w-5 h-5 text-[#d8ff38]" />,
      specs: ['Strict Host/Origin checks + ticketed PTY shell', 'Worker-isolated V8 ShadowVm with CPU/RAM limits', 'Shell-free argv execution & workspace path confinement'],
    },
    {
      number: '05',
      title: 'Wholesale token routing',
      subtitle: 'Zero subscription markup',
      description: 'Route tasks between 500+ models: local GPU inference via Ollama, open-weight endpoints, or private frontier API keys with zero markup.',
      badge: 'Direct routing',
      badgeClass: 'text-[#4ade80] bg-[#141720] border-white/[0.08]',
      icon: <GitFork className="w-5 h-5 text-[#4ade80]" />,
      specs: ['Zero cloud seat subscription tax', 'Bring-your-own-key (BYOK) gateway', 'Local GPU and private endpoint support'],
    },
    {
      number: '06',
      title: 'Dual-license framework',
      subtitle: 'Code ownership and enterprise EULA',
      description: 'Open source core under GNU AGPL-3.0 with commercial exemptions under enterprise EULA. You retain exclusive copyright over all generated assets.',
      badge: '100% IP ownership',
      badgeClass: 'text-[#d8ff38] bg-[#141720] border-white/[0.08]',
      icon: <Scale className="w-5 h-5 text-[#d8ff38]" />,
      specs: ['GNU AGPL-3.0 open core repository', 'Commercial EULA waives copyleft requirements', 'Zero vendor claims on customer code'],
    },
  ]

  return (
    <section id="features" className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <div className="text-xs font-mono text-zinc-400 mb-2">
          Architecture pillars
        </div>
        <h2 className="font-sans text-3xl sm:text-4xl font-semibold leading-[1.15] tracking-tight text-white mb-3 text-balance">
          System architecture
        </h2>
        <p className="font-sans text-base sm:text-lg font-normal leading-[1.6] text-zinc-400 text-balance">
          In-process compiler validation paired with local GPU inference and isolated cloud execution environments.
        </p>
      </div>

      {/* 6-Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pillars.map((p, idx) => (
          <div
            key={idx}
            className="anthracite-card anthracite-card-hover p-7 rounded-xl flex flex-col justify-between group relative overflow-hidden"
          >
            <div>
              <div className="flex items-center justify-between mb-5">
                <span className="font-mono text-2xl font-bold stat-number text-zinc-700 group-hover:text-zinc-300 transition-colors">
                  {p.number}
                </span>
                <span className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${p.badgeClass}`}>
                  {p.badge}
                </span>
              </div>
              <div className="text-[11px] font-mono text-zinc-500 mb-1">
                {p.subtitle}
              </div>
              <h3 className="font-sans text-lg font-semibold leading-[1.3] tracking-snug text-white mb-2.5 flex items-center justify-between">
                <span>{p.title}</span>
                <ArrowUpRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-400" />
              </h3>
              <p className="font-sans text-xs sm:text-sm font-normal leading-[1.6] text-zinc-400 mb-6">
                {p.description}
              </p>
            </div>

            <div className="pt-4 border-t border-white/[0.06] space-y-2 text-xs font-mono-code text-zinc-400">
              {p.specs.map((spec, sIdx) => (
                <div key={sIdx} className="flex items-center gap-2">
                  <span className="text-[#22c55e]">✓</span>
                  <span>{spec}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
