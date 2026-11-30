import type { SlopRule, DesignPreset } from './types.js';

export const UNSLOP_RULES: SlopRule[] = [
  // --- Heydamir 9-Pass UI Craft Rules ---
  {
    id: 'damir-color-glow',
    category: 'color',
    severity: 'error',
    source: 'heydamir',
    title: 'Neon dropshadow or ambient colored glow',
    description: 'Neon glows, ambient backlights, and colored drop shadows degrade interface clarity.',
    remediation: 'Use subtle 1px hairline borders (border-white/[0.08]) and crisp neutral surface steps.',
    pattern: /shadow-\[[^\]]*(?:#[0-9a-fA-F]{3,8}|rgba\([^)]+\)|hsl\([^)]+\))[^\]]*\]/g,
  },
  {
    id: 'damir-color-gradient-text',
    category: 'color',
    severity: 'error',
    source: 'heydamir',
    title: 'Gradient text mask',
    description: 'Rainbow or multi-stop gradient text (bg-clip-text text-transparent) creates visual fatigue.',
    remediation: 'Use solid high-contrast foreground typography (text-white or text-zinc-100).',
    pattern: /bg-clip-text\s+text-transparent/g,
  },
  {
    id: 'damir-radii-pill-container',
    category: 'radii',
    severity: 'warning',
    source: 'heydamir',
    title: 'Pill radius on rectangular container or card',
    description: 'rounded-full on structural cards or rectangular containers looks generic and consumes extra whitespace.',
    remediation: 'Use 8px (rounded-lg) for controls, 12px (rounded-xl) for cards, and 16px (rounded-2xl) for large modal viewports.',
    pattern: /(?:card|container|panel)[^"'>]*rounded-full/g,
  },
  {
    id: 'damir-motion-looping',
    category: 'motion',
    severity: 'warning',
    source: 'heydamir',
    title: 'Looping animation on static status element',
    description: 'Constant animate-pulse or animate-bounce creates visual distraction without providing new information.',
    remediation: 'Reserve animation for active asynchronous loading states or user interaction responses.',
    pattern: /animate-(?:pulse|bounce|spin)/g,
  },
  {
    id: 'damir-typography-allcaps',
    category: 'typography',
    severity: 'warning',
    source: 'heydamir',
    title: 'All-caps tracked shouting',
    description: 'UPPERCASE text with tracking-widest reduces reading speed and creates unnecessary visual volume.',
    remediation: 'Use sentence case for headings, buttons, and badges. Reserve uppercase only for standard acronyms.',
    pattern: /(?:tracking-widest|tracking-wider)\s+uppercase/g,
  },

  // --- Erkamyaman Unslop Anything Tells ---
  {
    id: 'erkam-emoji-labels',
    category: 'emoji',
    severity: 'error',
    source: 'erkamyaman',
    title: 'Emoji in interface label, button, or file tree',
    description: 'Decorative emojis (⚡, 🚀, 🛡️, 🧪, 📂, 🧠) look informal and degrade professional tooling credibility.',
    remediation: 'Replace emojis with semantic 14-16px line icons from Lucide or quiet typography.',
    pattern: /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu,
  },
  {
    id: 'erkam-purple-gradient-template',
    category: 'color',
    severity: 'error',
    source: 'erkamyaman',
    title: 'Indigo/Violet generic AI template gradient',
    description: 'Generic purple/violet gradients (from-indigo-500 to-purple-600) signal unstyled AI boilerplate.',
    remediation: 'Use a monochrome graphite ramp with a single intentional accent (#d8ff38 Volt).',
    pattern: /(?:from-indigo-\d+|from-purple-\d+|to-violet-\d+|bg-indigo-600\/30)/g,
  },

  // --- Alex Savvin 19-Category Prose Blacklist ---
  {
    id: 'savvin-hype-adjectives',
    category: 'prose_blacklist',
    severity: 'error',
    source: 'asavvin',
    title: 'Promotional hype adjective or empty buzzword',
    description: 'Hyperbolic marketing fluff undermines technical authority and creates user skepticism.',
    remediation: 'Replace empty adjectives with concrete, verifiable specifications and benchmarks.',
    pattern: /\b(?:game-changing|revolutionary|seamlessly|turbocharge|supercharge|unleash|effortlessly|dive into|delve|powerhouse|bespoke|synergy|paradigm shift|next-gen(?:eration)?|cutting-edge|holistic|world-class|unparalleled)\b/gi,
  },
  {
    id: 'savvin-trailing-periods',
    category: 'prose_structure',
    severity: 'error',
    source: 'asavvin',
    title: 'Trailing period on title, header, or hero headline',
    description: 'Headings, hero titles, and card headers should not end with a period.',
    remediation: 'Remove trailing period from the heading string.',
    pattern: /<h[1-6][^>]*>[^<]*\.\s*<\/h[1-6]>/gi,
  },
  {
    id: 'savvin-negative-parallelism',
    category: 'prose_tone',
    severity: 'warning',
    source: 'asavvin',
    title: 'Negative parallelism phrasing',
    description: 'Formulas like "Not just X, it\'s Y" or "Don\'t just code, craft" sound clichéd and formulaic.',
    remediation: 'State what the product actually does directly without the synthetic contrast setup.',
    pattern: /\b(?:not just|don't just)\s+[^,.]+,\s*(?:it's|we|an?)\b/gi,
  },
  {
    id: 'savvin-fake-empathy',
    category: 'prose_tone',
    severity: 'warning',
    source: 'asavvin',
    title: 'Conversational filler or fake empathy',
    description: 'Phrases like "Whether you are a developer or..." and "Look no further" waste reader attention.',
    remediation: 'Lead immediately with the core technical value proposition or capability.',
    pattern: /\b(?:whether you are|look no further|in today's fast-paced world)\b/gi,
  },
  {
    id: 'savvin-rhetorical-question',
    category: 'prose_structure',
    severity: 'warning',
    source: 'asavvin',
    title: 'Rhetorical question in marketing copy',
    description: 'Asking the reader questions ("Ready to take your code to the next level?") feels like telemarketing.',
    remediation: 'Use direct, declarative statements about features and workflows.',
    pattern: /\b(?:ready to|tired of|want to|looking for)\s+[^?]+\?/gi,
  },

  // --- Aviv Gerz Design System Rules ---
  {
    id: 'aviv-hairline-border',
    category: 'radii',
    severity: 'info',
    source: 'avivgerz',
    title: 'Coarse border opacity',
    description: 'Borders heavier than border-white/[0.1] create boxy visual clutter.',
    remediation: 'Use refined hairline border classes: border-white/[0.08] or border-white/[0.06].',
    pattern: /border-2\s+border-zinc-[6-8]00/g,
  },
];

export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'onyx-craft',
    name: 'Onyx Graphite & Volt',
    source: 'heydamir',
    description: 'Precision engineering aesthetic with an ink/graphite neutral ramp and single #d8ff38 Volt accent.',
    accent: '#d8ff38',
    surface: ['#07080a', '#0b0e14', '#12151d', '#181c26'],
    radii: {
      control: 'rounded-lg', // 8px
      card: 'rounded-xl', // 12px
      panel: 'rounded-2xl', // 16px
    },
    typography: {
      fontSans: 'General Sans, -apple-system, sans-serif',
      fontMono: 'JetBrains Mono, monospace',
    },
  },
  {
    id: 'linear-dark',
    name: 'Linear Dark Precision',
    source: 'avivgerz',
    description: 'Restrained graphite dark mode with micro-borders and zero saturated drop shadows.',
    accent: '#5e6ad2',
    surface: ['#08090a', '#0f1011', '#191a1b', '#222326'],
    radii: {
      control: 'rounded-md',
      card: 'rounded-lg',
      panel: 'rounded-xl',
    },
    typography: {
      fontSans: 'Inter, sans-serif',
      fontMono: 'SF Mono, monospace',
    },
  },
  {
    id: 'vercel-monochrome',
    name: 'Vercel High-Contrast Monochrome',
    source: 'avivgerz',
    description: 'Pure black and white with geometric grid alignment and zero chromatic saturation.',
    accent: '#ffffff',
    surface: ['#000000', '#0a0a0a', '#141414', '#1f1f1f'],
    radii: {
      control: 'rounded-md',
      card: 'rounded-lg',
      panel: 'rounded-xl',
    },
    typography: {
      fontSans: 'Geist Sans, sans-serif',
      fontMono: 'Geist Mono, monospace',
    },
  },
  {
    id: 'teenage-engineering',
    name: 'Teenage Engineering Hardware',
    source: 'heydamir',
    description: 'Industrial hardware design with tabular figures, monospace labels, and tactical contrast.',
    accent: '#ff4400',
    surface: ['#121212', '#1a1a1a', '#242424', '#2e2e2e'],
    radii: {
      control: 'rounded-none',
      card: 'rounded-sm',
      panel: 'rounded-md',
    },
    typography: {
      fontSans: 'IBM Plex Sans, sans-serif',
      fontMono: 'IBM Plex Mono, monospace',
    },
  },
];
