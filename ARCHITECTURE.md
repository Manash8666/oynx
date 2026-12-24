# Oynx Monorepo Architecture

## Workspace Layout
| Workspace | Stack | Responsibility |
| :--- | :--- | :--- |
| Root (`./`) | TypeScript, Bun, Vitest, Playwright | Dev server (`onyx-dev-server.ts`), core subsystems (`src/`), offline harness (`scripts/serve-console-local.ts`), E2E & core unit tests (`tests/`) |
| `website/` | React 19, Vite, Tailwind CSS | Commercial marketing site, interactive demos, SEO/GEO suite, downloadable installers |
| `onyx/packages/onyx-console` | SolidJS, Vite | Cloud Agent & Desktop IDE web console (tested offline on `127.0.0.1:4173`) |
| `onyx/packages/kilo-vscode` | TypeScript, VS Code API | IDE extension (target rename: `oynx-vscode` in Phase 0) |
| `onyx/packages/oynx-ui` | SolidJS | Shared chat/tool rendering UI library (target rename: `oynx-ui` in Phase 0) |
| `onyx/packages/core` | TypeScript, Bun | Agent runtime, memory, AST/LSP, security & compliance engines |
| `onyx/packages/llm` | TypeScript | Provider adapters, hybrid router, circuit breakers |
| `onyx/packages/opencode` | TypeScript, Bun | CLI binary (`@onyx/cli`), server, ACP/MCP tooling |
| `installer/` | Go (Windows GUI) | Signed Windows installer (`onyx-windows-x64.exe`) |

## Module Decomposition Rules
1. **File size guideline:** Keep new source modules under **400–500 LOC** with a single clear responsibility.
2. **God-file refactoring pattern (facade + submodules):**
   - `KiloProvider.ts` (target: `OynxProvider.ts`) extracts types (`kilo-provider/provider-types.ts`), event/message sets (`kilo-provider/provider-constants.ts`), and pure event normalizers (`kilo-provider/provider-event-normalizer.ts`), keeping the provider class as a facade.
   - `message-part.tsx` extracts shared types (`message-parts/types.ts`), pure utilities (`message-parts/utils.ts`), and part renderers (`message-parts/diagnostics.tsx`, with additional per-part renderers migrated incrementally).
3. **No global suppressions:** Do not add file-wide `eslint-disable` or `@ts-nocheck` comments to silence CI gates.

## Security & Offline Test Invariants
1. **Zero hardcoded secret-like strings:** Use `<YOUR_*>` placeholders in docs/UI and assemble synthetic test tokens dynamically in redaction tests. Enforced by `.gitleaks.toml`.
2. **Zero live defaults in tests:** Playwright and integration suites must default to loopback servers (`127.0.0.1:3000` and `127.0.0.1:4173`), started automatically via `playwright.config.ts` `webServer`.
3. **Strict local server boundaries:** `onyx-dev-server.ts` binds to `127.0.0.1`, requires CSPRNG Bearer/cookie auth on privileged routes, validates `Host`/`Origin`, and uses argument-array spawning.

## Phase 0 Branding & Dependency Migration (`kilo` → `oynx`)
Renaming legacy `kilo` / `@kilocode/*` identifiers must execute as a staged series of atomic commits with lockfile regeneration and package-by-package verification (not an unverified global find-replace):
1. Rename leaf packages first (`kilo-telemetry`, `kilo-i18n`, `kilo-sandbox`, `kilo-memory`, `kilo-indexing`, `kilo-gateway`).
2. Rename UI & runtime packages (`kilo-ui`, `kilo-web-ui`, `kilo-docs`).
3. Rename IDE extensions (`kilo-vscode`, `kilo-jetbrains`) and update extension manifest IDs, commands, views, and icons.
4. Rename `core`/`opencode` internal `kilocode` directories, `KILO_*` env vars (with deprecation docs), and SQLite migrations (preserving migration order/checksums).
5. Regenerate `onyx/bun.lock`, verify every workspace typecheck & test suite, then flip the CI `no-kilo-gate` job to strictly fail on any match.
