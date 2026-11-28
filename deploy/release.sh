#!/usr/bin/env bash
# ==============================================================================
# Queue Service — release.sh  (called by .github/workflows/deploy.yml)
# ==============================================================================
# Normal release : verify image → migrate+seed → update service
# Rollback       : verify image → update service only (no migration/seed)
#
# Input env vars:
#   PROJECT_ID, REGION, IMAGE_TAG (40-char SHA)  — required
#   SERVICE_NAME, MIGRATE_JOB_NAME               — optional (defaults below)
#   ROLLBACK                                      — true | false
#   GITHUB_ENV                                    — set by GitHub Actions
# ==============================================================================
set -euo pipefail

: "${PROJECT_ID:?Required}" "${REGION:?Required}" "${IMAGE_TAG:?Required}"

# CHANGE ME: resource names (already correct for s4ea94b90)
SERVICE_NAME="${SERVICE_NAME:-s4ea94b90}"
MIGRATE_JOB_NAME="${MIGRATE_JOB_NAME:-s4ea94b90-migrate}"
ROLLBACK="${ROLLBACK:-false}"

[[ "$IMAGE_TAG" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid image tag.' >&2; exit 1; }
[[ "$ROLLBACK" == true || "$ROLLBACK" == false ]] || { echo 'Invalid rollback mode.' >&2; exit 1; }

# Resolve commit-SHA tag to an immutable @sha256 digest
# CHANGE ME: image path s4ea94b90/s4ea94b90 = <registry-repo>/<service>
IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/s4ea94b90/s4ea94b90:$IMAGE_TAG"
DIGEST_IMAGE="$(gcloud artifacts docker images describe "$IMAGE" \
  --project="$PROJECT_ID" \
  --format='value(image_summary.fully_qualified_digest)')"
[[ "$DIGEST_IMAGE" == "$REGION-docker.pkg.dev/$PROJECT_ID/s4ea94b90/s4ea94b90@sha256:"* ]] \
  || { echo 'Image digest not found.' >&2; exit 1; }

# Migration + seed (normal release only)
if [[ "$ROLLBACK" == false ]]; then
  gcloud run jobs update "$MIGRATE_JOB_NAME" \
    --image="$DIGEST_IMAGE" \
    --project="$PROJECT_ID" \
    --region="$REGION" \
    --quiet
  gcloud run jobs execute "$MIGRATE_JOB_NAME" \
    --wait \
    --project="$PROJECT_ID" \
    --region="$REGION" \
    --quiet
else
  echo 'Rollback mode: skip migration and seed.'
fi

# Update Cloud Run service
gcloud run services update "$SERVICE_NAME" \
  --image="$DIGEST_IMAGE" \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --quiet
gcloud run services update-traffic "$SERVICE_NAME" \
  --to-latest \
  --project="$PROJECT_ID" \
  --region="$REGION" \
  --quiet

SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" \
  --project="$PROJECT_ID" --region="$REGION" \
  --format='value(status.url)')"
echo "Service URL: $SERVICE_URL"

if [[ -n "${GITHUB_ENV:-}" ]]; then
  printf 'SERVICE_URL=%s\nDEPLOYED_IMAGE=%s\n' "$SERVICE_URL" "$DIGEST_IMAGE" >> "$GITHUB_ENV"
fi
