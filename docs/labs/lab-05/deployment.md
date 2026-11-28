# Lab 5: Cloud Deployment and Reproducible Configuration

> **CPE 334 Introduction to Software Engineering in the Age of AI Agents**  
> Group Project: **Queue and Service Management System (ระบบจัดการคิวและบริการ)**  
> Team: **TH-018_P9**  
> Members: Patitta Daensikaew (67070505221), Nannaphat Kaenphanao (67070505219)  
> Public Repository: [https://github.com/Patitta-23/TH-018_P9](https://github.com/Patitta-23/TH-018_P9)

---

## 1. System Architecture & Tech Stack

The application is containerized as a single, self-contained container image deployed to Google Cloud Platform (GCP) Cloud Run, connecting to a managed Cloud SQL PostgreSQL database instance.

| Component | Technology | Role / Purpose |
|---|---|---|
| **Frontend** | React 18, TypeScript, Vite, Bootstrap 5 | Single Page Application (SPA) serving Customer and Operator UIs |
| **Backend** | Node.js 20, Express, TypeScript | REST API, authentication, queue state transitions, static file server |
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
| `DATABASE_URL` | PostgreSQL connection string | **Yes** | GCP Secret Manager (Prod) / Local `.env` (Dev) | `postgresql://user:pass@host:5432/queueservice` |
| `PORT` | HTTP port on which Express listens | No | Injected by Cloud Run runtime (default `8080`) / `3001` local | `8080` (Prod) / `3001` (Dev) |
| `JWT_SECRET` | Secret key used for signing session JWTs | **Yes** | GCP Secret Manager (Prod) / Local `.env` (Dev) | `high-entropy-random-secret-string` |
| `NODE_ENV` | Application environment state | No | Dockerfile ENV / Environment variable | `production` / `development` |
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

## 4. GCP Resources & Infrastructure (Lab 5 Setup)

| Resource | GCP Service | Resource Name / Configuration |
|---|---|---|
| **GCP Project** | Cloud Resource Manager | *(To be populated upon GCP project creation)* |
| **Region** | Cloud Run / Cloud SQL | `asia-southeast1` (Singapore) |
| **Artifact Registry** | Container Registry | `queueservice-repo` (Docker format) |
| **Cloud Run Service** | Cloud Run | `queue-service-app` (Min instances: 0, Max: 2) |
| **Cloud SQL Instance**| Cloud SQL (PostgreSQL 15) | `queueservice-db` (Tier: `db-f1-micro`, Storage auto-increase: off) |
| **Secret Manager** | Secret Manager | `DATABASE_URL`, `JWT_SECRET` |

---

## 5. Release Procedure & Verification (R-07, R-08, C-06)

1. **Feature Development:** Developers work on `feature/<name>` branched from `staging`.
2. **Pull Request to Staging:** Opened against `staging`. GitHub Actions runs `.github/workflows/ci-docker.yml` (build + tests + docker build).
3. **Peer Review:** Teammate performs line-by-line review. Self-approval is strictly forbidden (R-09).
4. **Release PR to Main:** PR from `staging` into `main`.
5. **Continuous Deployment:** On merge to `main`, `.github/workflows/deploy.yml`:
   - Builds container tagged with full Git commit SHA `${{ github.sha }}`.
   - Pushes image to Artifact Registry and deploys to Cloud Run by exact digest.
   - Runs post-deployment smoke test (`/health` and `/`).
6. **Finding the Running Commit:**
   - On GCP Console: Cloud Run -> Revisions -> Tag/Image Commit SHA.
   - Via gcloud CLI:
     ```bash
     gcloud run services describe queue-service-app --region asia-southeast1 --format='value(spec.template.spec.containers[0].image)'
     ```
