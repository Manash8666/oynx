# Onyx

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Repository](https://img.shields.io/badge/GitHub-Manash8666%2Foynx-181717.svg?logo=github)](https://github.com/Manash8666/oynx.git)

**Onyx** is a high-performance, legally compliant open-source AI IDE platform engineered from the ground up on Bun, TypeScript, and Ollama:
- **Local & Cloud Model Orchestration:** Ollama local offline runner (`qwen2.5-coder:1.5b`), DeepSeek (V3, R1, Coder), Qwen3, Gemma, Kimi K3, GLM-5, Nemotron, and gpt-oss.
- **Cinematic Web Builder & Creative Canvas:** MotionSites UI generation engine with 67+ prompt templates and Sketch.js kinetic canvas particle animation loops.
- **Cloudflare Vibe Sandbox:** Ephemeral sandboxed worker execution, edge AI gateway caching, and live streaming artifact previews.
- **Self-Improving Agents:** Adaptive project memory, continuous reflection loops, and autonomous multi-agent swarm coordinator.
- **Document & Legal Intelligence:** Clean-room document chunking, contract liability analysis, and automated CI/CD legal compliance gating.
- **Generative Media Studio:** Multimodal video, image, and audio generation tools.
- **Clean-Room Email Engine:** Permissive multi-provider transactional delivery (Resend/SendGrid/SES) with RFC 8058 one-click unsubscribe compliance.

For detailed architecture, design specifications, and setup instructions, please see [ONYX_PLATFORM.md](ONYX_PLATFORM.md).

## 📄 Licensing, Compliance & EULA
- **Open-Source Community:** Licensed under the **[GNU Affero General Public License v3.0 (AGPL-3.0)](LICENSE)**. Free to use, self-host, and inspect.
- **Enterprise Commercial EULA:** Closed-source enterprise licenses waiving copyleft requirements are governed by the **[End User License Agreement (EULA.md)](EULA.md)**.
- **Regulatory Compliances:** Detailed regulatory, privacy, EAR, and model AUP compliance standards are documented in **[COMPLIANCE.md](COMPLIANCE.md)**.
- **Customer Code Ownership:** Under both AGPL and EULA, the customer retains **100% exclusive copyright and ownership** of all generated and assisted code.

## Fresh-Clone Setup (Offline-Ready)

All default test harnesses run against local loopback servers (`127.0.0.1:3000` and `127.0.0.1:4173`) with zero live production dependencies.

### Option A: Local Toolchain
Prerequisites: Node.js 22+, pnpm 9+, Bun 1.4.4+, and (optionally) Go 1.23+ for the Windows installer.

```bash
# 1. Copy environment template (all cloud/telemetry keys are optional & blank by default)
cp .env.example .env

# 2. Install locked dependencies per workspace
npm ci
(cd website && pnpm install --frozen-lockfile)
(cd onyx && bun install --frozen-lockfile)

# 3. Build workspace bundles
(cd website && pnpm run build)
(cd onyx/packages/onyx-console && bun run build)

# 4. Lint, format check, and typecheck
npm run lint
npm run format:check
npm run typecheck
npx tsc -p website/tsconfig.json --noEmit
(cd onyx/packages/onyx-console && bun run typecheck)
(cd onyx/packages/kilo-vscode && bun run check-types && bun run lint)

# 5. Run isolated offline tests
npm run test:unit
(cd onyx/packages/onyx-console && bun test src)
npx playwright test --workers=2 --reporter=list
```

### Option B: Docker & Docker Compose
```bash
docker compose up --build
# Website & API Dev Server: http://127.0.0.1:3000
# Local Console Harness:    http://127.0.0.1:4173
```

### Option C: VS Code Dev Container
Open the repository in VS Code or GitHub Codespaces and select **Reopen in Container**. `.devcontainer/devcontainer.json` installs locked dependencies, configures Prettier and Oxlint extensions, sets `ONYX_AIRGAPPED_MODE=true`, and forwards ports `3000`, `4173`, and `5173`.

### Package Quick Reference
| Workspace | Build | Typecheck | Lint / Format | Tests |
| :--- | :--- | :--- | :--- | :--- |
| Root (`./`) | `npm run build` | `npm run typecheck` | `npm run lint` / `npm run format:check` | `npm run test:unit` / `npx playwright test` |
| Website (`website/`) | `pnpm run build` | `npx tsc -p website/tsconfig.json --noEmit` | Prettier (root config) | `npx playwright test tests/smoke.spec.ts` |
| Console (`onyx/packages/onyx-console/`) | `bun run build` | `bun run typecheck` | `onyx/.oxlintrc.json` | `bun test src` |
| VS Code Extension (`onyx/packages/kilo-vscode/`) | `bun run bundle:production` | `bun run check-types` | `bun run lint` | `bun test` |
| Core (`onyx/packages/core/`) | — | `bun run typecheck` | `onyx/.oxlintrc.json` | `bun test test/` |

### Legacy Quickstart
```bash
# 1. Run Automated Legal Compliance Gate (0 Violations Verified)
cd onyx
bun run check:legal

# 2. Run Comprehensive Core Test Suite (100% Passing)
bun test packages/core/test/clean-room-legal-engine.test.ts \
         packages/core/test/clean-room-email-engine.test.ts \
         packages/core/test/cloudflare-vibe-sandbox.test.ts \
         packages/core/test/sketch-canvas-engine.test.ts \
         packages/core/test/cybersecurity-skills.test.ts \
         packages/core/test/gtm-growth-engine.test.ts

# 3. Launch Onyx Dev Server & Commercial Website Studio
bun run onyx-dev-server.ts
```

## 🌐 Commercial Website & Modern React Platform
The Onyx commercial web platform is engineered with a modern **React 19 + TypeScript + Vite + Tailwind CSS** stack:
- **Architecture:** Modular component design in [`website/src/components/`](website/src/components/) (Navbar, Hero, Metrics, Marquee, Pillars, ParallaxShowcase, WorkflowLoop, Battlecard, LiveStudio, Pricing, EnterpriseContact, Footer).
- **Dual Presentation Engine:** Seamlessly toggle between **Standard High-Converting Agency View** and **Full-Screen Kinetic Parallax Showcase** without page reloads.
- **Interactive Dev Studio:** Live terminal connected to Onyx Hybrid Router, multi-model switcher, kinetic HTML5 particle canvas, and automated legal compliance auditor.
- **Production & Development Workflows:**
  ```bash
  # Start live dev server (serves compiled React 19 SPA + all backend APIs)
  bun run onyx-dev-server.ts

  # Or run Vite HMR live development inside website/
  cd website
  bun run dev
  bun run build
  ```
