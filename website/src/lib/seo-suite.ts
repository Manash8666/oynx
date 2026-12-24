export type GlobalMarket = 'en-US' | 'en-GB' | 'de-DE' | 'ja-JP' | 'es-ES'

export interface RouteSeoEntry {
  path: string
  title: string
  description: string
  keywords: string
  schemaType: 'SoftwareApplication' | 'TechArticle' | 'Product' | 'WebPage'
}

export const ROUTE_SEO_MANIFEST: Record<string, RouteSeoEntry> = {
  '/': {
    path: '/',
    title: 'Onyx — Autonomous AI Engineering IDE with AST Verification',
    description:
      'Onyx compiles and verifies code through 37 embedded Tree-Sitter grammars before writing to disk. Open-source core with local GPU inference and isolated cloud microVMs.',
    keywords: 'Onyx, AI IDE, autonomous coding agent, Tree-Sitter AST, BYOAI, zero token markup, PentAGI AppSec, SEO GEO',
    schemaType: 'SoftwareApplication',
  },
  '/what-is-onyx': {
    path: '/what-is-onyx',
    title: 'What is Onyx? — Enterprise Architecture, ROI & Live Walkthrough',
    description:
      'Explore Onyx enterprise engineering architecture: 37-language AST guards, wholesale BYOAI routing, Colibri local MoE inference, and interactive ROI telemetry.',
    keywords: 'What is Onyx, Onyx architecture, enterprise AI IDE, BYOAI savings, Colibri MoE, Agent Lucifer',
    schemaType: 'TechArticle',
  },
  '/security-agent': {
    path: '/security-agent',
    title: 'Onyx Zero-Trust Security & PentAGI Authorized AppSec',
    description:
      'Zero-trust localhost runtime, DNS rebinding guards, CSWSH-proof ticketed PTYs, worker-isolated ShadowVm, and PentAGI-aligned authorized OWASP/CWE auditing.',
    keywords: 'Onyx security agent, PentAGI AppSec, zero-trust runtime, CWE-78, CWE-22, SAST, ShadowVm isolation',
    schemaType: 'TechArticle',
  },
  '/seo-suite': {
    path: '/seo-suite',
    title: 'Onyx Global SEO & GEO Suite — Technical SEO & AI Search Optimization',
    description:
      'Global SEO & Generative Engine Optimization (GEO) workbench powered by everyinfra/seo-skills (Apache-2.0): Core Web Vitals, JSON-LD schemas, hreflang, and llms.txt.',
    keywords: 'Onyx SEO suite, GEO optimization, everyinfra seo-skills, JSON-LD schema, llms.txt, hreflang',
    schemaType: 'SoftwareApplication',
  },
  '/code-reviewer': {
    path: '/code-reviewer',
    title: 'Onyx AST Code Reviewer — Deterministic Multi-Language Guardrails',
    description:
      'In-process Tree-Sitter syntax validation, cyclomatic analysis, and automated diff review across TypeScript, Python, Rust, Go, and C++.',
    keywords: 'AST code review, Tree-Sitter verifier, automated diff patch, Onyx code reviewer',
    schemaType: 'SoftwareApplication',
  },
  '/colibri': {
    path: '/colibri',
    title: 'Colibri MoE Engine — Air-Gapped Pure-C Local AI Inference',
    description:
      'Colibri hierarchical MoE NVMe engine streams 100B–700B open-weight models locally with System One micro-decision routing and zero external egress.',
    keywords: 'Colibri MoE, local LLM inference, pure C MoE, air-gapped AI coding',
    schemaType: 'TechArticle',
  },
  '/pricing': {
    path: '/pricing',
    title: 'Onyx Pricing — Free AGPL-3.0 Core & Zero-Markup BYOAI',
    description:
      'Eliminate per-seat AI subscription taxes. Run open-source AGPL-3.0 core free with wholesale BYOAI routing or license the commercial Enterprise EULA.',
    keywords: 'Onyx pricing, zero markup AI IDE, commercial EULA, AGPL-3.0 open core',
    schemaType: 'Product',
  },
  '/docs': {
    path: '/docs',
    title: 'Onyx Documentation — CLI, Desktop IDE, Cloud Agent & Security Specs',
    description:
      'Complete technical documentation for onyx.exe CLI, VS Code VSIX, Desktop IDE, Cloud MicroVMs, Tree-Sitter guards, and PentAGI AppSec workflows.',
    keywords: 'Onyx docs, onyx CLI manual, VS Code extension, Tree-Sitter configuration',
    schemaType: 'TechArticle',
  },
  '/vpc': {
    path: '/vpc',
    title: 'Onyx Air-Gapped VPC Deployment — Self-Hosted Enterprise Stack',
    description:
      'Deploy Onyx inside your own AWS, GCP, Azure, or on-prem Kubernetes VPC with zero external telemetry egress and full IP control.',
    keywords: 'Onyx VPC deployment, self-hosted AI IDE, air-gapped developer platform',
    schemaType: 'TechArticle',
  },
  '/compliance': {
    path: '/compliance',
    title: 'Onyx Legal & Compliance — Permissive Dependency & IP Ownership Audit',
    description:
      'Clean-room MIT/Apache-2.0 architecture, EU AI sovereignty readiness, and guaranteed customer intellectual property ownership.',
    keywords: 'Onyx compliance, clean room legal audit, EU AI sovereignty, customer IP ownership',
    schemaType: 'WebPage',
  },
}

export function resolveRouteSeo(pathname: string): RouteSeoEntry {
  const clean = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/'
  if (ROUTE_SEO_MANIFEST[clean]) return ROUTE_SEO_MANIFEST[clean]
  for (const key of Object.keys(ROUTE_SEO_MANIFEST)) {
    if (key !== '/' && clean.startsWith(key)) return ROUTE_SEO_MANIFEST[key]
  }
  return ROUTE_SEO_MANIFEST['/']
}

function upsertMeta(attrName: 'name' | 'property', key: string, content: string) {
  if (typeof document === 'undefined') return
  let el = document.querySelector(`meta[${attrName}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

export function applyRouteSeoHead(pathname: string): RouteSeoEntry {
  const entry = resolveRouteSeo(pathname)
  if (typeof document === 'undefined') return entry

  const canonicalUrl = `https://oynx.si${entry.path === '/' ? '/' : entry.path}`
  document.title = entry.title
  upsertMeta('name', 'title', entry.title)
  upsertMeta('name', 'description', entry.description)
  upsertMeta('name', 'keywords', entry.keywords)
  upsertMeta('property', 'og:url', canonicalUrl)
  upsertMeta('property', 'og:title', entry.title)
  upsertMeta('property', 'og:description', entry.description)
  upsertMeta('name', 'twitter:url', canonicalUrl)
  upsertMeta('name', 'twitter:title', entry.title)
  upsertMeta('name', 'twitter:description', entry.description)

  let canonical = document.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', canonicalUrl)
  return entry
}

export interface SeoAuditInput {
  title: string
  description: string
  url: string
  h1: string
  bodyCopy: string
  hasSchemaJsonLd: boolean
  hasLlmsTxt: boolean
  hasHreflang: boolean
  market: GlobalMarket
}

export interface SeoCheckItem {
  id: string
  category: 'SEO' | 'GEO' | 'INTL'
  label: string
  passed: boolean
  detail: string
}

export interface SeoAuditReport {
  seoScore: number
  geoScore: number
  combinedScore: number
  checks: SeoCheckItem[]
  generatedMetaPack: string
}

const MARKET_LANG_MAP: Record<GlobalMarket, { lang: string; hreflang: string; locale: string }> = {
  'en-US': { lang: 'en', hreflang: 'en-US', locale: 'en_US' },
  'en-GB': { lang: 'en', hreflang: 'en-GB', locale: 'en_GB' },
  'de-DE': { lang: 'de', hreflang: 'de-DE', locale: 'de_DE' },
  'ja-JP': { lang: 'ja', hreflang: 'ja-JP', locale: 'ja_JP' },
  'es-ES': { lang: 'es', hreflang: 'es-ES', locale: 'es_ES' },
}

export function auditSeoAndGeo(input: SeoAuditInput): SeoAuditReport {
  const titleLen = input.title.trim().length
  const descLen = input.description.trim().length
  const hasCanonicalHttps = /^https:\/\/[^\s]+$/i.test(input.url.trim())
  const hasH1 = input.h1.trim().length >= 8
  const hasConcreteNumbers = /\b(\d+|100%|zero|37|cwe|agpl|mit|apache)\b/i.test(input.bodyCopy)
  const hasZeroFluff = !/\b(revolutionary|game-?changing|synergy|magical|unleash)\b/i.test(
    `${input.title} ${input.description} ${input.bodyCopy}`
  )

  const checks: SeoCheckItem[] = [
    {
      id: 'title-length',
      category: 'SEO',
      label: 'Title Tag Length (30–65 chars)',
      passed: titleLen >= 30 && titleLen <= 65,
      detail: `Current length: ${titleLen} chars`,
    },
    {
      id: 'meta-desc',
      category: 'SEO',
      label: 'Meta Description Length (110–165 chars)',
      passed: descLen >= 110 && descLen <= 165,
      detail: `Current length: ${descLen} chars`,
    },
    {
      id: 'canonical-https',
      category: 'SEO',
      label: 'HTTPS Canonical URL Target',
      passed: hasCanonicalHttps,
      detail: hasCanonicalHttps ? input.url : 'Provide a valid https:// canonical URL',
    },
    {
      id: 'primary-h1',
      category: 'SEO',
      label: 'Semantic Primary H1 Heading',
      passed: hasH1,
      detail: hasH1 ? input.h1 : 'H1 should clearly name the entity and value proposition',
    },
    {
      id: 'schema-jsonld',
      category: 'GEO',
      label: 'Structured JSON-LD Schema Graph',
      passed: input.hasSchemaJsonLd,
      detail: input.hasSchemaJsonLd
        ? 'SoftwareApplication + FAQPage schema active'
        : 'Missing JSON-LD schema for AI answer engine grounding',
    },
    {
      id: 'llms-txt',
      category: 'GEO',
      label: 'AI Crawler llms.txt & Directives',
      passed: input.hasLlmsTxt,
      detail: input.hasLlmsTxt
        ? '/llms.txt & GPTBot/ClaudeBot/PerplexityBot allowlisted'
        : 'Add /llms.txt index manifest for generative search engines',
    },
    {
      id: 'citation-density',
      category: 'GEO',
      label: 'Verifiable Quantitative Claims & Zero Hype Slop',
      passed: hasConcreteNumbers && hasZeroFluff,
      detail:
        hasConcreteNumbers && hasZeroFluff
          ? 'Fact-dense copy without buzzword inflation'
          : 'Replace vague adjectives with verifiable metrics',
    },
    {
      id: 'hreflang-intl',
      category: 'INTL',
      label: `International Market (${input.market}) Hreflang Readiness`,
      passed: input.hasHreflang,
      detail: input.hasHreflang
        ? `x-default + ${MARKET_LANG_MAP[input.market].hreflang} alternates emitted`
        : 'Add hreflang alternates for multi-market indexing',
    },
  ]

  const seoChecks = checks.filter((c) => c.category === 'SEO')
  const geoChecks = checks.filter((c) => c.category === 'GEO' || c.category === 'INTL')
  const seoScore = Math.round((seoChecks.filter((c) => c.passed).length / seoChecks.length) * 100)
  const geoScore = Math.round((geoChecks.filter((c) => c.passed).length / geoChecks.length) * 100)
  const combinedScore = Math.round((seoScore + geoScore) / 2)

  const mInfo = MARKET_LANG_MAP[input.market]
  const safeUrl = hasCanonicalHttps ? input.url.trim() : 'https://oynx.si/'
  const generatedMetaPack = [
    `<title>${input.title.trim()}</title>`,
    `<meta name="description" content="${input.description.trim()}" />`,
    `<link rel="canonical" href="${safeUrl}" />`,
    `<link rel="alternate" hreflang="x-default" href="https://oynx.si/" />`,
    `<link rel="alternate" hreflang="${mInfo.hreflang}" href="${safeUrl}" />`,
    `<meta property="og:locale" content="${mInfo.locale}" />`,
    `<meta property="og:title" content="${input.title.trim()}" />`,
    `<meta property="og:description" content="${input.description.trim()}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">`,
    JSON.stringify(
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: 'Onyx',
        url: safeUrl,
        applicationCategory: 'DeveloperApplication',
        inLanguage: mInfo.lang,
        description: input.description.trim(),
      },
      null,
      2
    ),
    `</script>`,
  ].join('\n')

  return {
    seoScore,
    geoScore,
    combinedScore,
    checks,
    generatedMetaPack,
  }
}
