#!/usr/bin/env bun

import { $ } from "bun"

await $`bun run --conditions=browser ./src/oynx/generate-cli-docs.ts`.cwd("packages/opencode")
