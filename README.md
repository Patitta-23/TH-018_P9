# Queue and Service Management System (`TH-018_P9`)

> **CPE 334 Introduction to Software Engineering** — Final Project Delivery (Sprints 1–3)  
> Department of Computer Engineering, King Mongkut's University of Technology Thonburi (KMUTT)  
> **Team:** Patitta Daensikaew (`67070505221`) & Nannaphat Kaenphanao (`67070505219`)

---

## Project Overview

The **Queue and Service Management System** is a multi-counter web application for managing customer walk-in queues across Sprint 1–3 and Lab 5–7 maintenance/hardening cycles:

- **Public Visitors:** View the live Public Queue Board (`/api/board` on `/`) without logging in (`F-07`).
- **Customers:** Authenticate via HTTP-only JWT cookie (`F-04`), join a counter directly (`counterId`) or via **category auto-routing** (`F-09`, fewest `WAITING` tickets with lowest-ID tie-break), view live queue position (`F-02`, 2s refresh), and cancel `WAITING` tickets (`F-03`). Enforces `BR-01` v1.1 (no duplicate active ticket on the same counter and max **2 active queues** across all counters) and `BR-02` (reject `CLOSED` counters).
- **Operators:** Open/close their assigned counter (`F-06`, blocked by `400 CUSTOMER_IN_SERVICE` while a customer is `IN_SERVICE` per `AC-38`), view `waitingCount` & `hasInService`, call next waiting ticket (`F-05`, records `calledAt`), mark `SERVED` (`F-05`), skip absent `IN_SERVICE` customers as `SKIPPED` (`F-08`), trigger manual daily reset (`BR-05`), and view daily counter analytics (`F-10`, `avgWaitMinutes` computed from `calledAt - createdAt`).
- **Scheduled Daily Reset (`BR-05`):** Automatic UTC rollover on join (`ensureCounterServiceDate`), `POST /api/counters/:id/reset-daily`, and standalone job `npm run reset:daily` (`deploy/setup-daily-reset-scheduler.sh`). Same-day cancellations never reuse issued queue numbers, and concurrent joins serialize via PostgreSQL `FOR UPDATE` row locks.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, TypeScript, Vite, Bootstrap 5 (served by Express in production container) |
| **Backend** | Node.js 20+ (CI uses Node 20; tested locally on Node 24), Express, TypeScript |
| **Database & ORM** | PostgreSQL 15+ (GCP Cloud SQL in production), Prisma ORM 6 (`SELECT ... FOR UPDATE`) |
| **Auth** | JWT in HTTP-only cookie (`token`) + `bcryptjs` |
| **Container & Cloud** | Multi-stage `Dockerfile`, `docker-compose.yml`, GitHub Actions CI/CD, GCP Cloud Run + Cloud Scheduler |
| **Testing** | Vitest + Testing Library (Client UI: 29 tests) / Vitest + Supertest (Server API & DB: 77 tests) |

---

## Environment Configuration (No Secrets in Git)

Copy `.env.example` (or `server/.env.example`) to `.env` / `server/.env` locally before running manually:

```bash
cp .env.example .env
cp server/.env.example server/.env
```

Required environment variables (replace placeholders with local or Secret Manager values):

| Variable | Purpose | Example Placeholder |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://<USER>:<PASSWORD>@localhost:5432/queueservice` |
| `TEST_DATABASE_URL` | Isolated test DB (pathname must end in `_test` for `my-counter.test.ts`) | `postgresql://<USER>:<PASSWORD>@127.0.0.1:5432/queueservice_test` |
| `JWT_SECRET` | Secret key for signing session cookies | `<RANDOM_HIGH_ENTROPY_SECRET>` |
| `PORT` | HTTP server port (`3001` local, `8080` Cloud Run) | `3001` |
| `NODE_ENV` | Runtime mode (`development` or `production`) | `development` |

---

## Local Setup, Migration, Seed & Run

### Option 1: Docker Compose (Recommended)
```bash
cp .env.example .env
docker compose up --build -d

curl http://localhost:3001/health
curl http://localhost:3001/api/ready
```
Application runs at `http://localhost:3001`.

### Option 2: Manual Development Setup
```bash
# 1. Install dependencies
cd server && npm ci
cd ../client && npm ci

# 2. Generate Prisma Client, apply migrations & seed synthetic accounts
cd ../server
npx prisma generate
npx prisma migrate deploy
npx prisma db seed

# 3. Start backend (Terminal 1) and frontend (Terminal 2)
npm run dev                  # Backend at http://localhost:3001
cd ../client && npm run dev  # Frontend at http://localhost:5174
```

### Synthetic Test Accounts (Local Seed via `server/prisma/seed.ts`)
- **Customers:** `customer1@test.com`, `customer2@test.com`
- **Operators:** `operator1@test.com` (`Counter A`), `operator2@test.com` (`Counter B`)
- Seed credentials are defined solely in `server/prisma/seed.ts` for disposable local/CI test databases; production Cloud SQL passwords are managed via GCP Secret Manager.

---

## Automated Build, Tests & Daily Reset Job

```bash
# Client production build & UI test suite (29 tests across 3 files)
cd client
npm run build
npm test

# Server TypeScript build & API/DB integration suite (77 tests across 9 files)
# Requires a running PostgreSQL test database ending in _test
cd ../server
npm run build
TEST_DATABASE_URL="postgresql://<USER>:<PASSWORD>@127.0.0.1:5432/queueservice_test" npm test -- --reporter=verbose

# Run standalone BR-05 daily reset job (after server build)
npm run reset:daily
```

---

## Deployment (GCP Cloud Run & Cloud Scheduler)

Merging into `main` triggers `.github/workflows/deploy.yml`:
1. Runs full client + server quality gates and Docker image build (`.github/workflows/ci-docker.yml`).
2. Authenticates to GCP via Workload Identity Federation (`s4ea94b90-runner@cpe-se-course-2026.iam.gserviceaccount.com`).
3. Pushes image tagged with commit SHA to Artifact Registry and executes `deploy/release.sh` (runs Cloud Run migration job `s4ea94b90-migrate`, updates `s4ea94b90`, updates `s4ea94b90-daily-reset` if provisioned, routes traffic to latest).
4. Runs `python3 deploy/smoke_test.py <SERVICE_URL>`.

Provisioning the daily reset Cloud Run Job & Cloud Scheduler (`0 0 * * *` `Etc/UTC`):
```bash
PROJECT_ID=cpe-se-course-2026 REGION=asia-southeast1 bash deploy/setup-daily-reset-scheduler.sh
```

---

## REST API Summary

| Method | Endpoint | Auth | Role | Description |
|---|---|---|---|---|
| `GET` | `/health`, `/api/health`, `/api/ready` | No | Public | Liveness and PostgreSQL DB readiness probes |
| `POST` | `/api/auth/login` | No | Public | Login, sets HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Yes | Any | Clears auth cookie |
| `GET` | `/api/auth/me` | Yes | Any | Returns authenticated user payload |
| `GET` | `/api/board` | No | Public | Public queue board (`?category=` filter supported) |
| `POST` | `/api/queues/join` | Yes | Customer | Join by `counterId` or `category` (`BR-01` v1.1 max 2 active, `BR-02`, `BR-05`) |
| `GET` | `/api/queues/my-ticket` | Yes | Customer | View active tickets and queue positions (`F-02`) |
| `DELETE` | `/api/queues/my-ticket` | Yes | Customer | Cancel own `WAITING` ticket (`F-03`, cross-user blocked) |
| `GET` | `/api/counters/my-counter` | Yes | Operator | Assigned counter + `waitingCount` + `hasInService` (`BR-04`) |
| `PATCH` | `/api/counters/:id/status` | Yes | Operator | Open/close own counter (`AC-38` blocks close while `IN_SERVICE`) |
| `POST` | `/api/counters/:id/next` | Yes | Operator | Call next `WAITING` ticket (`BR-03`, `BR-04`, sets `calledAt`) |
| `POST` | `/api/counters/:id/serve` | Yes | Operator | Mark `IN_SERVICE` ticket as `SERVED` (`BR-04`) |
| `POST` | `/api/counters/:id/skip` | Yes | Operator | Mark `IN_SERVICE` ticket as `SKIPPED` (`F-08`, `BR-04`) |
| `POST` | `/api/counters/:id/reset-daily` | Yes | Operator | Reset counter `currentServing = 0` & archive active tickets (`BR-05`, `BR-04`) |
| `GET` | `/api/counters/:id/analytics` | Yes | Operator | Daily counts & `avgWaitMinutes` via `calledAt - createdAt` (`F-10`, `BR-04`) |

---

## Repository Structure

```text
TH-018_P9/
├── .github/workflows/           # CI (ci-docker.yml) and GCP Cloud Run CD (deploy.yml)
├── client/                      # React 18 + Vite + TypeScript frontend
│   └── src/
│       ├── App.tsx              # Public Board + Login, Customer & Operator Dashboards
│       ├── App.test.tsx         # Sprint 1 & Lab 6/7 UI tests (14 tests)
│       ├── operator-counter.test.tsx  # Ownership, error & AC-38 UI tests (12 tests)
│       └── sprint2.test.tsx     # Sprint 2/3 & Daily Reset UI tests (3 tests)
├── deploy/                      # deploy.sh, release.sh, setup-daily-reset-scheduler.sh, smoke_test.py
├── docs/
│   ├── srs.md                   # Final SRS (v3.0)
│   ├── features.md              # Feature Inventory (v3.0)
│   ├── system-sds.md            # System-Level SDS (v3.0)
│   ├── traceability.md          # Requirements-to-Verification Traceability Matrix (v3.0)
│   ├── deliverable-1.md         # Deliverable 1 documentation
│   ├── deliverable-2.md         # Deliverable 2 compilation
│   ├── final-delivery.md        # Final Project Delivery (Parts A–E + Appendices)
│   ├── labs/                    # Lab 5 deployment & Lab 7 change-impact docs
│   └── sprints/                 # Sprint 1–3 contracts (F-01..F-10, BR-05) & DoDs
├── server/
│   ├── prisma/                  # schema.prisma, migrations/, seed.ts
│   ├── src/
│   │   ├── app.ts               # Express API routes & business rule transactions
│   │   ├── services/daily-reset.ts  # BR-05 UTC rollover & scheduled reset logic
│   │   ├── daily-reset-job.ts   # Cloud Run Job entry point
│   │   └── middleware/auth.ts   # JWT cookie & RBAC middleware
│   └── tests/                   # 77 API/DB integration tests across sprint-1, sprint-2, sprint-3
├── Dockerfile
├── docker-compose.yml
└── README.md
```
