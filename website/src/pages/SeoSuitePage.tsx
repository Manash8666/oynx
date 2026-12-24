import React, { useMemo, useState } from 'react'
import { Globe, CheckCircle2, AlertTriangle, Copy, ArrowRight, FileCode, Search } from 'lucide-react'
import {
  auditSeoAndGeo,
  ROUTE_SEO_MANIFEST,
  type GlobalMarket,
} from '../lib/seo-suite'

export const SeoSuitePage: React.FC = () => {
  const [selectedRoute, setSelectedRoute] = useState<string>('/')
  const [market, setMarket] = useState<GlobalMarket>('en-US')
  const routePreset = ROUTE_SEO_MANIFEST[selectedRoute] || ROUTE_SEO_MANIFEST['/']

  const [title, setTitle] = useState<string>(routePreset.title)
  const [description, setDescription] = useState<string>(routePreset.description)
  const [h1, setH1] = useState<string>('Onyx Autonomous AI Engineering IDE')
  const [bodyCopy, setBodyCopy] = useState<string>(
    '37 embedded Tree-Sitter grammars, 100% customer IP ownership, zero token markup via BYOAI, Apache-2.0 SEO/GEO suite, and MIT PentAGI authorized AppSec.'
  )
  const [hasSchemaJsonLd, setHasSchemaJsonLd] = useState<boolean>(true)
  const [hasLlmsTxt, setHasLlmsTxt] = useState<boolean>(true)
  const [hasHreflang, setHasHreflang] = useState<boolean>(true)
  const [copied, setCopied] = useState<boolean>(false)

  const handleSelectRoute = (path: string) => {
    setSelectedRoute(path)
    const entry = ROUTE_SEO_MANIFEST[path]
    if (entry) {
      setTitle(entry.title)
      setDescription(entry.description)
    }
  }

  const report = useMemo(
    () =>
      auditSeoAndGeo({
        title,
        description,
        url: `https://oynx.si${selectedRoute === '/' ? '/' : selectedRoute}`,
        h1,
        bodyCopy,
        hasSchemaJsonLd,
        hasLlmsTxt,
        hasHreflang,
        market,
      }),
    [title, description, selectedRoute, h1, bodyCopy, hasSchemaJsonLd, hasLlmsTxt, hasHreflang, market]
  )

  const handleCopyPack = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(report.generatedMetaPack)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    }
  }

  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      <div className="space-y-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#12161f] border border-white/[0.08] text-[#d8ff38] text-xs font-mono">
            <Globe className="w-3.5 h-3.5" />
            <span>everyinfra/seo-skills (Apache-2.0) · Onyx Global SEO &amp; GEO Engine</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
            Global SEO &amp; GEO Workbench
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
            Technical SEO verification paired with Generative Engine Optimization (GEO) for Schema.org graphs,
            canonical routing, international hreflang alternates, and <code className="text-zinc-200">/llms.txt</code> readiness.
          </p>
        </div>

        {/* Route Manifest Bar */}
        <div className="p-5 rounded-2xl bg-[#0c0e14] border border-white/[0.08] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-mono text-zinc-400 flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#d8ff38]" />
              <span>Audit Live Route Manifest on oynx.si</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="text-zinc-500">Target Market:</span>
              {(['en-US', 'en-GB', 'de-DE', 'ja-JP', 'es-ES'] as GlobalMarket[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarket(m)}
                  className={`px-2.5 py-1 rounded-md border transition-colors ${
                    market === m
                      ? 'bg-[#d8ff38] text-[#07080a] border-[#d8ff38] font-bold'
                      : 'bg-black/40 text-zinc-400 border-white/[0.08] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.keys(ROUTE_SEO_MANIFEST).map((routePath) => (
              <button
                key={routePath}
                type="button"
                onClick={() => handleSelectRoute(routePath)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs border transition-colors ${
                  selectedRoute === routePath
                    ? 'bg-[#181c26] text-[#d8ff38] border-[#d8ff38]/50 font-semibold'
                    : 'bg-black/40 text-zinc-400 border-white/[0.06] hover:text-white'
                }`}
              >
                {routePath}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Auditor Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Inputs */}
          <div className="p-6 rounded-2xl bg-[#0c0e14] border border-white/[0.08] space-y-4">
            <h2 className="text-sm font-mono font-semibold text-white uppercase tracking-wider">
              Page Signals &amp; Metadata
            </h2>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono text-zinc-400">
                <label>Document Title</label>
                <span>{title.length} chars</span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/[0.1] text-white text-xs font-mono focus:outline-none focus:border-[#d8ff38]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono text-zinc-400">
                <label>Meta Description</label>
                <span>{description.length} chars</span>
              </div>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/[0.1] text-white text-xs font-mono focus:outline-none focus:border-[#d8ff38]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono text-zinc-400">Primary H1 Heading</label>
              <input
                type="text"
                value={h1}
                onChange={(e) => setH1(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/[0.1] text-white text-xs font-mono focus:outline-none focus:border-[#d8ff38]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-mono text-zinc-400">Entity Summary Copy (GEO Density Check)</label>
              <textarea
                rows={2}
                value={bodyCopy}
                onChange={(e) => setBodyCopy(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/[0.1] text-white text-xs font-mono focus:outline-none focus:border-[#d8ff38]"
              />
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-mono text-zinc-300">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSchemaJsonLd}
                  onChange={(e) => setHasSchemaJsonLd(e.target.checked)}
                />
                <span>JSON-LD Schema</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasLlmsTxt}
                  onChange={(e) => setHasLlmsTxt(e.target.checked)}
                />
                <span>/llms.txt Manifest</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasHreflang}
                  onChange={(e) => setHasHreflang(e.target.checked)}
                />
                <span>Hreflang Alternates</span>
              </label>
            </div>
          </div>

          {/* Right: Scores + Checks */}
          <div className="p-6 rounded-2xl bg-[#0c0e14] border border-white/[0.08] space-y-5">
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.06]">
                <div className="text-[11px] font-mono text-zinc-500">Technical SEO</div>
                <div className="text-2xl font-mono font-bold text-[#4ade80] mt-1">{report.seoScore}/100</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.06]">
                <div className="text-[11px] font-mono text-zinc-500">AI Search (GEO)</div>
                <div className="text-2xl font-mono font-bold text-[#d8ff38] mt-1">{report.geoScore}/100</div>
              </div>
              <div className="p-3.5 rounded-xl bg-black/50 border border-white/[0.06]">
                <div className="text-[11px] font-mono text-zinc-500">Combined</div>
                <div className="text-2xl font-mono font-bold text-white mt-1">{report.combinedScore}/100</div>
              </div>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {report.checks.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-black/40 border border-white/[0.06] flex items-start justify-between gap-3 text-xs"
                >
                  <div className="flex items-start gap-2.5">
                    {c.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-zinc-200">{c.label}</div>
                      <div className="text-[11px] font-mono text-zinc-500 mt-0.5">{c.detail}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-zinc-400 shrink-0">
                    {c.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Exportable HTML Head & Schema Pack */}
        <div className="p-6 rounded-2xl bg-[#0c0e14] border border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-white">
              <FileCode className="w-4 h-4 text-[#d8ff38]" />
              <span>Generated Technical SEO + GEO &amp; JSON-LD Head Pack ({market})</span>
            </div>
            <button
              type="button"
              onClick={handleCopyPack}
              className="px-3 py-1.5 rounded-lg bg-[#d8ff38] text-[#07080a] font-mono text-xs font-bold flex items-center gap-1.5 hover:bg-[#cbf52b] transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied Pack' : 'Copy Head Tags'}</span>
            </button>
          </div>
          <pre className="p-4 rounded-xl bg-black/60 border border-white/[0.06] text-[11px] font-mono text-zinc-300 overflow-x-auto leading-relaxed">
            {report.generatedMetaPack}
          </pre>
        </div>

        <div className="flex justify-center">
          <a
            href="/security-agent"
            className="inline-flex items-center gap-2 text-xs font-mono text-[#d8ff38] hover:underline"
          >
            <span>Inspect Onyx Zero-Trust Runtime &amp; PentAGI Security Integration</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
