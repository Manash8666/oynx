# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    git \
    unzip \
  && rm -rf /var/lib/apt/lists/*

ENV BUN_INSTALL=/usr/local/bun
ENV PATH="${BUN_INSTALL}/bin:${PATH}"
RUN curl -fsSL https://bun.sh/install | bash -s "bun-v1.4.4" \
  && npm install -g pnpm@9

WORKDIR /workspace

# 1. Root dependencies (lockfile-pinned)
FROM base AS deps-root
COPY package.json package-lock.json ./
RUN npm ci

# 2. Website build stage
FROM base AS build-website
COPY website/package.json website/pnpm-lock.yaml ./website/
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    cd website && pnpm install --frozen-lockfile
COPY website ./website
RUN cd website && pnpm run build

# 3. Onyx console & workspace build stage
FROM base AS build-console
COPY onyx/package.json onyx/bun.lock ./onyx/
COPY onyx/packages ./onyx/packages
RUN cd onyx && bun install --frozen-lockfile
RUN cd onyx/packages/onyx-console && bun run build

# 4. Isolated offline runtime image
FROM base AS runtime
ENV NODE_ENV=production \
    ONYX_HOST=0.0.0.0 \
    ONYX_PORT=3000 \
    ONYX_AIRGAPPED_MODE=true \
    ONYX_DISABLE_CHANNEL_DB=true \
    KILO_DISABLE_CHANNEL_DB=true \
    KILO_DISABLE_SESSION_INGEST=true

WORKDIR /workspace
COPY --from=deps-root /workspace/node_modules ./node_modules
COPY --from=build-website /workspace/website/dist ./website/dist
COPY --from=build-console /workspace/onyx/packages/onyx-console/dist ./onyx/packages/onyx-console/dist
COPY package.json package-lock.json tsconfig.json onyx-dev-server.ts ./
COPY src ./src
COPY scripts ./scripts
COPY onyx/packages/core ./onyx/packages/core
COPY onyx/packages/llm ./onyx/packages/llm
COPY onyx/packages/oynx-indexing ./onyx/packages/oynx-indexing

RUN useradd --create-home --shell /bin/bash onyx \
  && chown -R onyx:onyx /workspace
USER onyx

EXPOSE 3000 4173

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1

CMD ["bun", "run", "onyx-dev-server.ts"]
