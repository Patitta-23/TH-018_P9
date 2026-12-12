#!/usr/bin/env bash
# ==============================================================================
# Queue Service — setup-daily-reset-scheduler.sh (Issue #32 / BR-05)
# Provisions or updates:
#   1. Cloud Run Job `s4ea94b90-daily-reset` running `node dist/src/daily-reset-job.js`
#   2. Cloud Scheduler job `s4ea94b90-daily-reset-trigger` at `0 0 * * *` (Etc/UTC)
# ==============================================================================
set -euo pipefail

: "${PROJECT_ID:?Required (e.g. cpe-se-course-2026)}"
: "${REGION:?Required (e.g. asia-southeast1)}"
SERVICE_NAME="${SERVICE_NAME:-s4ea94b90}"
DAILY_RESET_JOB_NAME="${DAILY_RESET_JOB_NAME:-s4ea94b90-daily-reset}"
SCHEDULER_JOB_NAME="${SCHEDULER_JOB_NAME:-s4ea94b90-daily-reset-trigger}"
SERVICE_ACCOUNT="${WIF_SERVICE_ACCOUNT:-${SERVICE_NAME}-runner@${PROJECT_ID}.iam.gserviceaccount.com}"

# Reuse the current live service image, Cloud SQL instance, and DATABASE_URL secret
LIVE_IMAGE="$(gcloud run services describe "$SERVICE_NAME" --project="$PROJECT_ID" --region="$REGION" --format='value(spec.template.spec.containers[0].image)')"
CLOUDSQL_INSTANCE="$(gcloud run services describe "$SERVICE_NAME" --project="$PROJECT_ID" --region="$REGION" --format='value(spec.template.metadata.annotations."run.googleapis.com/cloudsql-instances")')"

if gcloud run jobs describe "$DAILY_RESET_JOB_NAME" --project="$PROJECT_ID" --region="$REGION" >/dev/null 2>&1; then
  gcloud run jobs update "$DAILY_RESET_JOB_NAME" \
    --image="$LIVE_IMAGE" \
    --command="node" \
    --args="dist/src/daily-reset-job.js" \
    --max-retries=2 \
    --task-timeout=5m \
    --project="$PROJECT_ID" \
    --region="$REGION" \
    --quiet
else
  CREATE_ARGS=(
    --image="$LIVE_IMAGE"
    --command="node"
    --args="dist/src/daily-reset-job.js"
    --service-account="$SERVICE_ACCOUNT"
    --set-secrets="DATABASE_URL=${SERVICE_NAME}-database-url:latest"
    --max-retries=2
    --task-timeout=5m
    --project="$PROJECT_ID"
    --region="$REGION"
    --quiet
  )
  if [[ -n "$CLOUDSQL_INSTANCE" ]]; then
    CREATE_ARGS+=(--set-cloudsql-instances="$CLOUDSQL_INSTANCE")
  fi
  gcloud run jobs create "$DAILY_RESET_JOB_NAME" "${CREATE_ARGS[@]}"
fi

RUN_URI="https://${REGION}-run.googleapis.com/apis/run.googleapis.com/v1/namespaces/${PROJECT_ID}/jobs/${DAILY_RESET_JOB_NAME}:run"

if gcloud scheduler jobs describe "$SCHEDULER_JOB_NAME" --project="$PROJECT_ID" --location="$REGION" >/dev/null 2>&1; then
  gcloud scheduler jobs update http "$SCHEDULER_JOB_NAME" \
    --location="$REGION" \
    --project="$PROJECT_ID" \
    --schedule="0 0 * * *" \
    --time-zone="Etc/UTC" \
    --uri="$RUN_URI" \
    --http-method="POST" \
    --oauth-service-account-email="$SERVICE_ACCOUNT" \
    --max-retry-attempts=3 \
    --quiet
else
  gcloud scheduler jobs create http "$SCHEDULER_JOB_NAME" \
    --location="$REGION" \
    --project="$PROJECT_ID" \
    --schedule="0 0 * * *" \
    --time-zone="Etc/UTC" \
    --uri="$RUN_URI" \
    --http-method="POST" \
    --oauth-service-account-email="$SERVICE_ACCOUNT" \
    --max-retry-attempts=3 \
    --quiet
fi

echo "Daily reset Cloud Run Job (${DAILY_RESET_JOB_NAME}) and Scheduler (${SCHEDULER_JOB_NAME}) configured."
