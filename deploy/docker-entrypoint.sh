#!/bin/sh
# ==============================================================================
# docker-entrypoint.sh
# Runs at container start: migrate → (optional seed) → start server
# ==============================================================================
set -e

echo "⏳  Running Prisma migrations..."
cd /app/server
npx prisma migrate deploy

# Seed demo accounts only when explicitly requested
# (deploy.sh passes SEED_DEMO_DATA=true for the first --demo run)
if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
  echo "🌱  Seeding demo data..."
  npx ts-node prisma/seed.ts
fi

echo "🚀  Starting Queue Service API on port ${PORT:-3001}..."
exec node dist/index.js
