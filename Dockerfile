# ==============================================================================
# Queue Service — Multi-stage Dockerfile
# ==============================================================================
# Stage 1: Build client (Vite/React) + server (TypeScript → JS)
# Stage 2: Runtime (lean node:20-slim, no devDependencies)
# ==============================================================================

# ── Stage 1: builder ──────────────────────────────────────────────────────────
FROM node:20-slim AS builder

# Install dependencies for Prisma binary download
RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# --- Server build ---
COPY server/package*.json ./server/
RUN cd server && npm ci

COPY server/ ./server/
RUN cd server && npm run build          # tsc → dist/

# --- Client build ---
COPY client/package*.json ./client/
RUN cd client && npm ci

COPY client/ ./client/
RUN cd client && npm run build          # vite build → dist/

# ── Stage 2: runtime ─────────────────────────────────────────────────────────
FROM node:20-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    openssl ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Server runtime deps only (no devDeps)
COPY server/package*.json ./server/
RUN cd server && npm ci --omit=dev

# Compiled server output
COPY --from=builder /app/server/dist ./server/dist

# Prisma schema + migrations (needed by migrate deploy at runtime)
COPY server/prisma ./server/prisma

# Generate Prisma client for the runtime node version
RUN cd server && npx prisma generate

# Built client assets — served by Express in production
COPY --from=builder /app/client/dist ./client/dist

# Entrypoint script
COPY deploy/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Cloud Run injects $PORT; default to 3001 to match local dev
ENV PORT=3001 \
    NODE_ENV=production \
    TZ=Asia/Bangkok

EXPOSE 3001

ENTRYPOINT ["docker-entrypoint.sh"]
