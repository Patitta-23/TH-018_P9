#!/usr/bin/env bash
# ==============================================================================
# Queue Service — release.sh (used by .github/workflows/deploy.yml)
# ==============================================================================
set -euo pipefail

: "${PROJECT_ID:?Required}" "${REGION:?Required}" "${IMAGE_TAG:?Required}"
SERVICE_NAME="${SERVICE_NAME:-s4ea94b90}"
MIGRATE_JOB_NAME="${MIGRATE_JOB_NAME:-s4ea94b90-migrate}"
DAILY_RESET_JOB_NAME="${DAILY_RESET_JOB_NAME:-s4ea94b90-daily-reset}"
ROLLBACK="${ROLLBACK:-false}"
[[ "$IMAGE_TAG" =~ ^[0-9a-f]{40}$ ]] || { echo 'Invalid image tag.' >&2; exit 1; }
[[ "$ROLLBACK" == true || "$ROLLBACK" == false ]] || { echo 'Invalid rollback mode.' >&2; exit 1; }

IMAGE="$REGION-docker.pkg.dev/$PROJECT_ID/s4ea94b90/s4ea94b90:$IMAGE_TAG"
DIGEST_IMAGE="$(gcloud artifacts docker images describe "$IMAGE" --project="$PROJECT_ID" --format='value(image_summary.fully_qualified_digest)')"
[[ "$DIGEST_IMAGE" == "$REGION-docker.pkg.dev/$PROJECT_ID/s4ea94b90/s4ea94b90@sha256:"* ]] || { echo 'Image digest not found.' >&2; exit 1; }

if [[ "$ROLLBACK" == false ]]; then
  gcloud run jobs update "$MIGRATE_JOB_NAME" --image="$DIGEST_IMAGE" --project="$PROJECT_ID" --region="$REGION" --quiet
  if ! gcloud run jobs execute "$MIGRATE_JOB_NAME" --wait --project="$PROJECT_ID" --region="$REGION" --quiet; then
    echo "::error::Migration job $MIGRATE_JOB_NAME failed. Fetching latest execution logs..."
    LATEST_EXEC="$(gcloud run jobs executions list --job="$MIGRATE_JOB_NAME" --project="$PROJECT_ID" --region="$REGION" --limit=1 --format='value(metadata.name)' || true)"
    if [[ -n "$LATEST_EXEC" ]]; then
      echo "Latest execution: $LATEST_EXEC"
      gcloud logging read "resource.type=\"cloud_run_job\" AND labels.\"run.googleapis.com/execution_name\"=\"$LATEST_EXEC\"" \
        --project="$PROJECT_ID" --limit=50 --format='value(textPayload)' || true
    fi
    exit 1
  fi
  if gcloud run jobs describe "$DAILY_RESET_JOB_NAME" --project="$PROJECT_ID" --region="$REGION" >/dev/null 2>&1; then
    gcloud run jobs update "$DAILY_RESET_JOB_NAME" --image="$DIGEST_IMAGE" --project="$PROJECT_ID" --region="$REGION" --quiet
  else
    echo "Notice: $DAILY_RESET_JOB_NAME not provisioned yet; run deploy/setup-daily-reset-scheduler.sh."
  fi
else
  echo 'Rollback: reuse existing image; skip tests, build, migration and seed.'
fi

gcloud run services update "$SERVICE_NAME" --image="$DIGEST_IMAGE" --project="$PROJECT_ID" --region="$REGION" --quiet
gcloud run services update-traffic "$SERVICE_NAME" --to-latest --project="$PROJECT_ID" --region="$REGION" --quiet

SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" --project="$PROJECT_ID" --region="$REGION" --format='value(status.url)')"
echo "Service URL: $SERVICE_URL"
if [[ -n "${GITHUB_ENV:-}" ]]; then
  printf 'SERVICE_URL=%s\nDEPLOYED_IMAGE=%s\n' "$SERVICE_URL" "$DIGEST_IMAGE" >> "$GITHUB_ENV"
fi
