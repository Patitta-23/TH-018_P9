# Multi-stage Dockerfile for Queue and Service Management System
# CPE 334 Lab 5: Cloud Deployment and CI/CD Pipeline on GCP (R-01, R-02, C-03)

# ── Stage 1: Build Frontend ───────────────────────────────
FROM node:20-slim AS client-builder
WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

# ── Stage 2: Build Backend & Generate Prisma ──────────────
FROM node:20-slim AS server-builder
WORKDIR /app/server

# Install OpenSSL for Prisma CLI engine
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

COPY server/package*.json ./
RUN npm ci

COPY server/prisma ./prisma
RUN npx prisma generate

COPY server/ ./
RUN npm run build

# ── Stage 3: Production Runner ────────────────────────────
FROM node:20-slim AS runner
WORKDIR /app

# Install OpenSSL and dumb-init for proper process & signal management
RUN apt-get update -y && apt-get install -y openssl dumb-init && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV PORT=8080

# Setup server working directory
WORKDIR /app/server

COPY server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy generated Prisma artifacts & compiled code
COPY --from=server-builder /app/server/node_modules/.prisma ./node_modules/.prisma
COPY --from=server-builder /app/server/node_modules/@prisma ./node_modules/@prisma
COPY --from=server-builder /app/server/prisma ./prisma
COPY --from=server-builder /app/server/dist ./dist

# Copy frontend static build assets to /app/client/dist
COPY --from=client-builder /app/client/dist /app/client/dist

# Entrypoint script for database migration & runtime startup
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh

EXPOSE 8080

ENTRYPOINT ["dumb-init", "--", "/app/docker-entrypoint.sh"]
CMD ["node", "dist/src/index.js"]
