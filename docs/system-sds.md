# Part C — System-Level Software Design Specification (SDS)

> **Points:** 15 | **Artifact:** `docs/system-sds.md`  
> **Revision:** v3.0 (Updated for Final Project Delivery — Sprints 1–3 + Lab 7 & Final Hardening)

---

## C.1 Architecture & Stack

```
┌──────────────────────────────────────────────────────┐
│                   Browser (Client)                   │
│   React 18 + TypeScript + Vite + Bootstrap 5         │
│   Served statically from Express in production       │
└───────────────────────┬──────────────────────────────┘
                        │ HTTP/JSON (REST)
                        │ Credentials: HTTP-only cookie
┌───────────────────────▼──────────────────────────────┐
│          API Layer — Node.js + Express + TypeScript   │
│  /api/auth/*   /api/queues/*   /api/counters/*        │
│  /api/board    /api/health     /api/ready             │
│  Business rules + row locks enforced server-side      │
│  Middleware: requireAuth → requireRole                 │
└───────────────────────┬──────────────────────────────┘
                        │ Prisma ORM 6 (transactions + FOR UPDATE)
┌───────────────────────▼──────────────────────────────┐
│          PostgreSQL Database (Cloud SQL in GCP)      │
│  Tables: User, Counter, QueueTicket                   │
└───────────────────────▲──────────────────────────────┘
                        │ Scheduled Cloud Run Job (00:00 UTC)
┌───────────────────────┴──────────────────────────────┐
│   Daily Reset Job (node dist/src/daily-reset-job.js) │
│   Triggered by Cloud Scheduler (authenticated OAuth) │
└──────────────────────────────────────────────────────┘
```

**Component Responsibilities:**

| Layer | Technology | Responsibility |
|-------|-----------|---------------|
| UI | React 18 + Bootstrap 5 | Render public board + login, customer (category filter, active tickets), and operator (controls, skip, daily reset, analytics) views |
| API | Express + TypeScript | Validate input, enforce JWT auth & role guards, execute transactional business rules, return JSON |
| Auth Middleware | jsonwebtoken + bcryptjs | Verify HTTP-only JWT cookie; guard routes by role (`CUSTOMER`, `OPERATOR`) |
| ORM | Prisma 6 | Type-safe queries, migrations, transactions, `SELECT ... FOR UPDATE` row locking, idempotent seed |
| DB | PostgreSQL 16 (Cloud SQL) | Persist users, counters (with `category`, `serviceDate`), and tickets (with `calledAt`, `SKIPPED`) |
| Scheduler Job | Cloud Run Job + Cloud Scheduler | Execute `resetDailyQueues` at `0 0 * * *` `Etc/UTC` via `deploy/setup-daily-reset-scheduler.sh` |

> **Business rules are enforced exclusively in the API layer.** The UI hints at restrictions (e.g., disabled buttons), while all authorization, ownership, and concurrency invariants are enforced in Express + PostgreSQL transactions.

---

## C.2 Data Model

```
User
 ├── id           Int (PK, autoincrement)
 ├── email        String (unique)
 ├── passwordHash String
 ├── role         Enum: CUSTOMER | OPERATOR
 └── createdAt    DateTime

Counter
 ├── id             Int (PK, autoincrement)
 ├── name           String
 ├── category       String (default "GENERAL")          ← Added Sprint 2 (F-09)
 ├── status         Enum: OPEN | CLOSED (default CLOSED)
 ├── currentServing Int (default 0)
 ├── serviceDate    DateTime (default now)
 └── operatorId     Int? (unique FK → User)             ← one Operator per Counter

QueueTicket
 ├── id          Int (PK, autoincrement)
 ├── queueNumber Int
 ├── status      Enum: WAITING | IN_SERVICE | SERVED | CANCELLED | SKIPPED
 ├── createdAt   DateTime (default now)
 ├── calledAt    DateTime?                              ← Added Sprint 3 (Issue #33)
 ├── updatedAt   DateTime (@updatedAt)
 ├── customerId  Int (FK → User)
 └── counterId   Int (FK → Counter)
```

**Key Constraints & Concurrency Design:**
- `User.email` — unique index
- `Counter.operatorId` — unique nullable FK (one-to-one operator assignment)
- **BR-01 duplicate prevention & active queue cap (Lab 7 v1.1):** application-level checks inside the transaction filtering `status IN (WAITING, IN_SERVICE)` per `(customerId, counterId)` (`400 DUPLICATE_TICKET`) and globally per `customerId` (`COUNT(*) >= 2` → `400 MAX_ACTIVE_QUEUES_REACHED`)
- **F-06 Close Counter Guard (`AC-38`):** `PATCH /api/counters/:id/status` acquires `SELECT ... FOR UPDATE` on the counter row when closing and rejects with `400 CUSTOMER_IN_SERVICE` if any ticket is `IN_SERVICE`. `GET /api/counters/my-counter` returns `hasInService: boolean` for UI guard consistency.
- **Path ID Validation:** All `/api/counters/:id/*` endpoints validate positive integer `:id` via `parseCounterId`, returning `400 INVALID_COUNTER_ID` instead of unhandled `500` Prisma errors.
- **Queue number allocation & BR-05 concurrency (`REG-S2-01`..`04`):** `POST /api/queues/join` and `resetDailyQueues` acquire `SELECT id FROM "Counter" WHERE id = $id FOR UPDATE` inside `prisma.$transaction`, ensuring sequential `queueNumber` allocation without reusing cancelled numbers within the same UTC `serviceDate`
- **Database Migrations:**
  - `20261114152646_init` — initial schema (`User`, `Counter`, `QueueTicket`)
  - `20261129132630_sprint2_skip_category` — `TicketStatus.SKIPPED` + `Counter.category`
  - `20261205035700_add_ticket_called_at` — `QueueTicket.calledAt`

---

## C.3 Main Screens / Navigation

| Screen | Route | Accessible by | Key Features |
|--------|-------|--------------|--------------|
| Public Board + Login | `/` (default, signed out) | Unauthenticated visitors | Public Queue Board (`GET /api/board`) alongside Sign In form (`DEFECT-001`, `DEFECT-004`) |
| Customer Dashboard | `/` (logged in as `CUSTOMER`) | Customer | Category filter & "Join Best Counter" (`F-09`), active tickets list + `People ahead`, cancel `WAITING` ticket, `2000ms` auto-refresh (`NFR-01`) |
| Operator Dashboard | `/` (logged in as `OPERATOR`) | Operator | Counter status (`OPEN`/`CLOSED`), `Now serving`, `Waiting in queue` (`DEFECT-002`), Call Next, Mark Served, Skip (`F-08`), Daily Reset (`BR-05`), Analytics Summary (`F-10`) |

---

## C.4 API Conventions & Endpoints

**Base path:** `/api/` (plus `/health` liveness)  
**Format:** JSON (`credentials: "include"` HTTP-only `token` cookie)  
**Error response shape:** `{ "error": "Human-readable message", "code": "MACHINE_READABLE_CODE" }`

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/health`, `/api/health`, `/api/ready` | No | — | Liveness and DB readiness probes |
| POST | `/api/auth/login` | No | — | Validate credentials, issue JWT cookie |
| POST | `/api/auth/logout` | Yes | Any | Clear JWT cookie |
| GET | `/api/auth/me` | Yes | Any | Return current authenticated user |
| GET | `/api/board` | No | — | Public counters (`?category=` filter supported, `F-07`, `F-09`) |
| POST | `/api/queues/join` | Yes | Customer | Join counter (`counter_id`/`counterId`) or auto-route by `category` (`F-01`, `F-09`, `BR-05`) |
| GET | `/api/queues/my-ticket` | Yes | Customer | View active tickets + queue position (`F-02`) |
| DELETE | `/api/queues/my-ticket` | Yes | Customer | Cancel `WAITING` ticket (`F-03`) |
| `GET` | `/api/counters/my-counter` | Yes | Operator | Load operator's assigned counter + `waitingCount` + `hasInService` (`BR-04`, `DEFECT-002`, `AC-38`) |
| `PATCH` | `/api/counters/:id/status` | Yes | Operator | Open/close counter; blocks `CLOSED` when `IN_SERVICE` (`F-06`, `AC-38`, `BR-04`) |
| POST | `/api/counters/:id/next` | Yes | Operator | Call next `WAITING` customer, sets `IN_SERVICE` & `calledAt` (`F-05`, `BR-03`, `BR-04`) |
| POST | `/api/counters/:id/serve` | Yes | Operator | Mark `IN_SERVICE` ticket as `SERVED` (`F-05`, `BR-04`) |
| POST | `/api/counters/:id/skip` | Yes | Operator | Mark `IN_SERVICE` ticket as `SKIPPED` (`F-08`, `BR-04`) |
| POST | `/api/counters/:id/reset-daily` | Yes | Operator | Manual daily reset (`currentServing = 0`, archive active tickets as `CANCELLED`) (`BR-05`, `BR-04`) |
| GET | `/api/counters/:id/analytics` | Yes | Operator | Daily counts & `avgWaitMinutes` via `calledAt - createdAt` (`F-10`, `BR-04`) |

---

## C.5 Role / Permission Matrix

| Operation | Customer | Operator | Unauthenticated |
|-----------|:--------:|:--------:|:---------------:|
| Login / View Public Board (`/api/board`) | ✅ | ✅ | ✅ |
| Join Queue / View / Cancel own ticket | ✅ | ❌ 403 | ❌ 401 |
| View `my-counter` / Open-Close / Call Next / Serve | ❌ 403 | ✅ (own only) | ❌ 401 |
| Skip (`F-08`) / Reset Daily (`BR-05`) / Analytics (`F-10`) | ❌ 403 | ✅ (own only) | ❌ 401 |

**Ownership rule (BR-04):** Every operator counter endpoint verifies `counter.operatorId === req.user.id`; mismatch → HTTP `403 FORBIDDEN`.

---

## C.6 Authentication Design

| Concern | Design |
|---------|--------|
| Password storage | `bcryptjs` hash with cost factor 12 |
| Session type | Stateless JWT, signed with `JWT_SECRET` env variable |
| Token storage | HTTP-only cookie (`token`); not accessible from JavaScript |
| Token expiry | 24 hours |
| Current user retrieval | `requireAuth` middleware decodes JWT from cookie on each request |
| Logout | Server calls `res.clearCookie("token")`; client clears form `email`/`password` state and switches to login view |

---

## C.7 Configuration & Deployment Design

- **Environment Variables:** `DATABASE_URL`, `JWT_SECRET`, `PORT`, `CORS_ORIGIN` (documented in `.env.example`; real secrets stored in GCP Secret Manager).
- **Containerization (`Dockerfile`):** Multi-stage build (`client-builder` → `server-builder` → `runner`) with `dumb-init` and `docker-entrypoint.sh` running `prisma migrate deploy` before starting `node dist/src/index.js`.
- **CI/CD (GitHub Actions):**
  - `ci-docker.yml`: runs client + server Vitest suites and Docker image build on PRs.
  - `deploy.yml`: runs CI gate, authenticates via WIF (`s4ea94b90-runner`), pushes commit-SHA image to Artifact Registry, runs `deploy/release.sh` (migrates via Cloud Run Job `s4ea94b90-migrate`, updates Cloud Run service `s4ea94b90` and daily-reset job `s4ea94b90-daily-reset`), and executes `deploy/smoke_test.py`.
- **Scheduled Reset (`deploy/setup-daily-reset-scheduler.sh`):** Provisions Cloud Run Job `s4ea94b90-daily-reset` (`node dist/src/daily-reset-job.js`) triggered by authenticated Cloud Scheduler (`0 0 * * *`, `Etc/UTC`, `--max-retry-attempts=3`).
