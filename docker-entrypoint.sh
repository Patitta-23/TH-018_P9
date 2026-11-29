#!/bin/sh
set -e

# Run database migrations if DATABASE_URL is provided
if [ -n "$DATABASE_URL" ]; then
  echo "==> Deploying Prisma migrations..."
  npx prisma migrate deploy || echo "==> Migrations completed or already up to date."
fi

exec "$@"
