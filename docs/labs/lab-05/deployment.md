# Lab 5: Cloud Deployment and Reproducible Configuration

> **CPE 334 Introduction to Software Engineering in the Age of AI Agents**  
> Group Project: **Queue and Service Management System (ระบบจัดการคิวและบริการ)**  
> Team: **TH-018_P9** (Team Resource ID: `s4ea94b90`)  
> Members: Patitta Daensikaew (67070505221), Nannaphat Kaenphanao (67070505219)  
> Public Repository: [https://github.com/Patitta-23/TH-018_P9](https://github.com/Patitta-23/TH-018_P9)

---

## 1. System Architecture & Tech Stack

The application is containerized as a single, self-contained container image deployed to Google Cloud Platform (GCP) Cloud Run, connecting to a managed Cloud SQL PostgreSQL database instance.

| Component | Technology | Role / Purpose |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite, Bootstrap 5 | Single Page Application (SPA) serving Customer, Operator, and Public Board UIs |
| **Backend** | Node.js 20, Express, TypeScript | REST API, authentication, queue state transitions, static SPA server |
| **Database & ORM** | PostgreSQL 15, Prisma ORM | Persistent relational storage with schema migrations |
| **Containerization** | Docker (Multi-stage build, `node:20-slim`) | Deterministic build from clean clone, dumb-init signal handling |
| **Container Registry** | GCP Artifact Registry | Stores versioned container images tagged with commit SHA and digest |
| **Compute Platform** | GCP Cloud Run | Autoscaling container service (scales to 0 when idle to control costs) |
| **Managed Database** | GCP Cloud SQL for PostgreSQL | Persistent managed database (tier `db-f1-micro` / enterprise edition) |
| **Secret Management**| GCP Secret Manager & GitHub Secrets | Injects runtime secrets without committing keys into git |
| **CI/CD Pipeline** | GitHub Actions | Workflows for Pull Request checks and automated main release deployment |

---

## 2. Environment Variables Specification (R-02)

All configuration is strictly injected via environment variables. **No credentials, database passwords, or secret keys are committed to Git.**

| Variable Name | Purpose | Secret? | Where Value Comes From | Example / Default |
|---|---|:---:|---|---|
| `DATABASE_URL` | PostgreSQL connection string | **Yes** | GCP Secret Manager (`s4ea94b90-database-url`) / Local `.env` | `postgresql://user:pass@127.0.0.1:5432/queueservice` |
| `PORT` | HTTP port on which Express listens | No | Injected by Cloud Run runtime (`8080`) / Local (`3001`) | `8080` (Prod) / `3001` (Dev) |
| `JWT_SECRET` | Secret key used for signing session JWTs | **Yes** | GCP Secret Manager / Local `.env` | `high-entropy-random-secret-string` |
| `NODE_ENV` | Application environment state | No | Dockerfile ENV / Environment variable | `production` / `development` |
| `TZ` | Container timezone | No | Cloud Run environment variable | `Asia/Bangkok` |
| `ALLOWED_ORIGINS` | Permitted CORS origins (optional) | No | Environment variable / defaults to same-origin | `http://localhost:5173,http://localhost:5174` |

---

## 3. Local Commands & Reproducible Build (R-01, C-03)

### 3.1 Fresh Build & Run with Docker Compose (Recommended)
From a clean repository clone:
```bash
# 1. Copy environment template
cp .env.example .env

# 2. Build and launch database + application containers
docker compose up --build -d

# 3. Verify health status
curl http://localhost:3001/health
curl http://localhost:3001/api/health
curl http://localhost:3001/api/ready

# 4. Open application in browser
open http://localhost:3001
```

### 3.2 Manual Development Setup
```bash
# Install dependencies
cd server && npm ci
cd ../client && npm ci

# Generate Prisma Client & Run Migrations
cd ../server
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed # seeds initial test accounts

# Run automated tests
npm test
cd ../client && npm test
```

---

## 4. GCP Resources & Infrastructure (Team `s4ea94b90`)

All cloud resources are provisioned under the shared course project:

| Resource | GCP Service | Resource Name / Configuration |
|---|---|---|
| **GCP Project** | Cloud Resource Manager | `cpe-se-course-2026` |
| **Region** | Cloud Run / Cloud SQL | `asia-southeast1` (Singapore) |
| **Artifact Registry** | Container Registry | `s4ea94b90` (`asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s4ea94b90`) |
| **Cloud Run Service** | Cloud Run | `s4ea94b90` (Port: 8080, Min: 0, Max: 1, Memory: 512Mi, CPU: 1) |
| **Cloud Run Migration Job** | Cloud Run Jobs | `s4ea94b90-migrate` |
| **Cloud SQL Instance**| Cloud SQL (PostgreSQL 15) | `s4ea94b90-pg` (`cpe-se-course-2026:asia-southeast1:s4ea94b90-pg`) |
| **Service Account** | IAM Service Account | `s4ea94b90-runner@cpe-se-course-2026.iam.gserviceaccount.com` |
| **Secret Manager Secrets** | Secret Manager | `s4ea94b90-database-url`<br>`s4ea94b90-admin-password`<br>`s4ea94b90-demo-password` |

---

## 5. Deployment Scripts & Automation (Sub-issue C & D)

### 5.1 Deployment CLI Scripts
The repository includes automated scripts under the `deploy/` directory:
- `deploy/deploy.sh`: End-to-end deployment script supporting `--demo` seed flag and `DRY_RUN=1` simulation.
- `deploy/release.sh`: Used by CI to inspect the newly pushed image digest, execute the Cloud Run migration job, and update traffic to the latest Cloud Run revision.
- `deploy/smoke_test.py`: Post-deployment validation script checking:
  1. `GET /health` → 200 OK
  2. `GET /api/health` → 200 OK
  3. `GET /api/ready` → 200 OK (verifies live Cloud SQL database connectivity)
  4. `GET /` → 200 OK (serves React SPA HTML)
  5. `GET /api/board` → 200 OK (public service board queue state)

### 5.2 GitHub Actions CD Pipeline (`.github/workflows/deploy.yml`)
When changes are merged into `main`:
1. **Quality Gate (`test`):** Invokes `.github/workflows/ci-docker.yml` via `workflow_call`.
2. **Authenticate (`deploy`):** Uses Workload Identity Federation (keyless auth, no long-lived service account keys stored in GitHub).
3. **Build & Push:** Compiles Docker image tagged with Git commit SHA and pushes to Artifact Registry.
4. **Migrate & Deploy:** Runs `deploy/release.sh` to update database schema and deploy revision to Cloud Run.
5. **Smoke Test:** Runs `deploy/smoke_test.py` against the public Cloud Run URL.

### 5.3 Required GitHub Actions Repository Variables
To allow GitHub Actions to authenticate to GCP via Workload Identity Federation, set these under **Settings > Secrets and variables > Actions > Variables** (or Environment `demo`):
- `GCP_PROJECT_ID`: `cpe-se-course-2026`
- `GCP_REGION`: `asia-southeast1`
- `WIF_SERVICE_ACCOUNT`: `s4ea94b90-runner@cpe-se-course-2026.iam.gserviceaccount.com`
- `WIF_PROVIDER`: Assigned course Workload Identity Pool Provider

---

## 6. Release Procedure & Verification (R-07, R-08, C-06)

1. **Feature Development:** Developers work on `feature/<name>` branched from `sprint1-staging`.
2. **Pull Request to Staging:** Opened against `sprint1-staging`. GitHub Actions runs `.github/workflows/ci-docker.yml` (tests + docker build).
3. **Peer Review:** Teammate performs substantive review. Self-approval is strictly forbidden (R-09).
4. **Release PR to Main:** PR from `sprint1-staging` into `main`.
5. **Continuous Deployment:** On merge to `main`, `.github/workflows/deploy.yml` auto-deploys and smoke-tests.
6. **Finding the Running Commit:**
   - **Via HTTP Header / Endpoint:** `curl https://<SERVICE_URL>/api/health`
   - **Via gcloud CLI:**
     ```bash
     gcloud run services describe s4ea94b90 \
       --region asia-southeast1 \
       --project cpe-se-course-2026 \
       --format='value(spec.template.spec.containers[0].image)'
     ```
   - **Via GCP Console:** Cloud Run → Services → `s4ea94b90` → Revisions → Container image tag.
