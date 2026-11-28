#!/usr/bin/env bash
# ==============================================================================
# Queue Service — deploy.sh  (adapted from lab5-starter-kit s4ea94b90)
# ==============================================================================
# Usage:
#   DRY_RUN=1 bash deploy/deploy.sh           # preview — no GCP calls
#   bash deploy/deploy.sh                     # first-time setup (manual)
#   bash deploy/deploy.sh --demo              # setup + seed demo accounts
#
# ⭐ Infrastructure (Cloud SQL, secrets, IAM, service account, Artifact Registry,
#    Cloud Run service/job) is provisioned by the PORTAL / TA.
#    This script only BUILDS the image and UPDATES the existing resources.
#    DO NOT add gcloud sql, gcloud secrets create, or gcloud iam here.
#
# CHANGE ME points (marked below):
#   PORT, migration/seed command — already set for this app.
# ==============================================================================
set -euo pipefail

# --- Settings -----------------------------------------------------------------
DRY_RUN="${DRY_RUN:-1}"
REGION="${REGION:-asia-southeast1}"
SEED_DEMO_DATA="false"

for arg in "$@"; do
  case "$arg" in
    --demo) SEED_DEMO_DATA="true" ;;
    *) echo "Unknown argument: $arg" >&2; echo "Usage: $0 [--demo]" >&2; exit 1 ;;
  esac
done

# Helper: print (DRY_RUN) or print-then-execute; redact --password=
run_cmd() {
  local arg
  if [ "$DRY_RUN" = "1" ]; then printf '[DRY_RUN] '; else printf '+ '; fi
  for arg in "$@"; do
    case "$arg" in
      --password=*) printf '%s ' '--password=<REDACTED>' ;;
      *) printf '%q ' "$arg" ;;
    esac
  done
  printf '\n'
  if [ "$DRY_RUN" != "1" ]; then "$@"; fi
}

# --- Shared course project (locked by portal) ---------------------------------
PROJECT_ID="${PROJECT_ID:-cpe-se-course-2026}"
[[ "$PROJECT_ID" == "cpe-se-course-2026" ]] || { echo 'Wrong course project' >&2; exit 1; }
[[ "$REGION"     == "asia-southeast1"    ]] || { echo 'Wrong assigned region' >&2; exit 1; }

# --- Resource names (team prefix s4ea94b90, set by portal) -------------------
REPO_NAME="s4ea94b90"
SQL_INSTANCE="s4ea94b90-pg"
DB_NAME="s4ea94b90"
DB_USER="s4ea94b90"
SERVICE_NAME="s4ea94b90"
MIGRATE_JOB_NAME="s4ea94b90-migrate"
SA_NAME="s4ea94b90-runner"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"
SQL_CONN_NAME="${PROJECT_ID}:${REGION}:${SQL_INSTANCE}"

# Secret names (created by portal/TA — never write values here)
SECRET_DB_URL="${SERVICE_NAME}-db-url"
SECRET_JWT="${SERVICE_NAME}-jwt-secret"
SECRET_ADMIN_PASS="${SERVICE_NAME}-admin-password"
SECRET_DEMO_PASS="${SERVICE_NAME}-demo-password"

# --- Image tag ----------------------------------------------------------------
if [ "$DRY_RUN" = "1" ]; then
  IMAGE_TAG="${IMAGE_TAG:-0000000000000000000000000000000000000000}"
else
  IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse HEAD)}"
  [[ "$(git branch --show-current)" == "main" ]] || { echo 'Deploy from main only' >&2; exit 1; }
fi
[[ "$IMAGE_TAG" =~ ^[0-9a-f]{40}$ ]] || { echo 'Use full commit SHA' >&2; exit 1; }

IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:${IMAGE_TAG}"

# Secrets string for the migrate job
JOB_SECRETS="DATABASE_URL=${SECRET_DB_URL}:latest,JWT_SECRET=${SECRET_JWT}:latest"
if [ "$SEED_DEMO_DATA" = "true" ]; then
  JOB_SECRETS="${JOB_SECRETS},DEMO_USER_PASSWORD=${SECRET_DEMO_PASS}:latest"
fi

# Verify resources exist (skip on dry-run)
if [ "$DRY_RUN" != "1" ]; then
  gcloud run services describe "$SERVICE_NAME" --project "$PROJECT_ID" --region "$REGION" >/dev/null
  gcloud run jobs    describe "$MIGRATE_JOB_NAME" --project "$PROJECT_ID" --region "$REGION" >/dev/null
fi

# --- 9. Build & push image ----------------------------------------------------
run_cmd gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet
# CHANGE ME: build from repo root (the Dockerfile is at root, not in server/)
run_cmd docker build --platform linux/amd64 --tag "$IMAGE_URI" .
run_cmd docker push "$IMAGE_URI"

if [ "$DRY_RUN" != "1" ]; then
  IMAGE_URI="$(gcloud artifacts docker images describe "$IMAGE_URI" \
    --project "$PROJECT_ID" \
    --format='value(image_summary.fully_qualified_digest)')"
  [[ "$IMAGE_URI" == "${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}@sha256:"* ]] \
    || { echo 'Missing image digest' >&2; exit 1; }
fi

# --- 10. Update & execute migration + seed job --------------------------------
# CHANGE ME (already correct for this app):
#   sh -c "npx prisma migrate deploy && npx ts-node prisma/seed.ts"
#   The job runs inside /app/server so relative paths work.
run_cmd gcloud run jobs update "$MIGRATE_JOB_NAME" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --service-account "$SA_EMAIL" \
  --set-cloudsql-instances "$SQL_CONN_NAME" \
  --set-secrets "$JOB_SECRETS" \
  --set-env-vars "NODE_ENV=production,TZ=Asia/Bangkok,SEED_DEMO_DATA=${SEED_DEMO_DATA}" \
  --command "sh" \
  --args "-c,cd /app/server && npx prisma migrate deploy && npx ts-node prisma/seed.ts" \
  --max-retries 1 \
  --task-timeout 300s \
  --project "$PROJECT_ID"

if ! run_cmd gcloud run jobs execute "$MIGRATE_JOB_NAME" \
  --region "$REGION" \
  --wait \
  --project "$PROJECT_ID"; then
  echo "ERROR: Migration job failed. Aborting." >&2
  echo "  gcloud logging read \"resource.type=cloud_run_job AND resource.labels.job_name=${MIGRATE_JOB_NAME}\" --project ${PROJECT_ID} --limit 50" >&2
  exit 1
fi

# --- 11. Update Cloud Run service ---------------------------------------------
# CHANGE ME (already correct):
#   --port 3001  matches server/src/index.ts (process.env.PORT || 3001)
run_cmd gcloud run services update "$SERVICE_NAME" \
  --image "$IMAGE_URI" \
  --region "$REGION" \
  --service-account "$SA_EMAIL" \
  --add-cloudsql-instances "$SQL_CONN_NAME" \
  --set-secrets "DATABASE_URL=${SECRET_DB_URL}:latest,JWT_SECRET=${SECRET_JWT}:latest" \
  --set-env-vars "NODE_ENV=production,TZ=Asia/Bangkok" \
  --min-instances 0 \
  --max-instances 1 \
  --memory 512Mi \
  --cpu 1 \
  --port 3001 \
  --project "$PROJECT_ID"

run_cmd gcloud run services update-traffic "$SERVICE_NAME" \
  --to-latest \
  --project "$PROJECT_ID" \
  --region "$REGION" \
  --quiet

if [ "$DRY_RUN" = "1" ]; then
  SERVICE_URL="https://${SERVICE_NAME}-<hash>-as.a.run.app"
else
  SERVICE_URL="$(gcloud run services describe "$SERVICE_NAME" \
    --region "$REGION" --project "$PROJECT_ID" \
    --format='value(status.url)')"
fi

printf '\n'
printf '%s\n' "=================================================================="
printf '%s\n' "Deployment complete!"
printf '%s\n' "Service URL   : ${SERVICE_URL}"
printf '%s\n' "Health        : ${SERVICE_URL}/api/health"
printf '%s\n' "Readiness+DB  : ${SERVICE_URL}/api/ready"
printf '%s\n' "Login endpoint: ${SERVICE_URL}/api/auth/login"
printf '%s\n' "Demo accounts : customer1@test.com / password123"
printf '%s\n' "              : operator1@test.com / password123"
printf '%s\n' "=================================================================="
