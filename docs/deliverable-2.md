# CPE 334 — Project Deliverable 2
## Queue and Service Management System (ระบบจัดการคิวและบริการ)

**Students:**  
- Patitta Daensikaew — `67070505221` (GitHub: `Patitta-23`)  
- Nannaphat Kaenphanao — `67070505219` (GitHub: `nannaphatkn`)  

**Theme / Context:** Queue and Service Management System (`TH-018_P9`)  
**Repository:** https://github.com/Patitta-23/TH-018_P9  
**Accepted Sprint 1 Baseline:** Tag `v1.0.0-sprint1` at commit `8fe4ee8` (PR `#15`, merged `2026-11-16T04:07:07Z`) *(External TA approval record is not stored in repo: Not verified)*  
**Current `main` (Lab 5 + Lab 6 Fixes):** `fd43971f003c1127d23468ad2fa4d72653216632` (PR `#28`, merged `2026-11-29T13:14:02Z`)  
**Sprint 2/3 Integration Branch (Candidate under Review):** `feat/sprint2-continuation` at `b2b656c5f93ab894b3817a981ca155a7c1047615` (PR `#30` → `sprint1-staging`, `OPEN`)  
**Currently Deployed Application (Sprint 1 + Lab 6 fixes on `main`):** https://s4ea94b90-4d7hbszvwq-as.a.run.app (Cloud Run service `s4ea94b90`, revision `s4ea94b90-00005-qbj`; Sprint 2/3 candidate **not yet deployed**)

---

### Contents / Navigation Table

| Part | Title | Primary Repo Source(s) | Key IDs / Scope |
|---|---|---|---|
| **A** | Sprint 1 Continuity & Change Status | `docs/deliverable-2.md` §A, `docs/sprints/sprint-1/` | `v1.0.0-sprint1` (`8fe4ee8`), `fd43971`, `DEFECT-001`–`004` |
| **B** | Sprint 2 Contracts, Working Increment & Review Evidence | `docs/sprints/sprint-2/*`, `server/tests/sprint-2/*` | `F-08` (`AC-19`–`22`), `F-09` (`AC-23`–`26`), `BR-05` (`AC-27`–`29`, `REG-S2-01`–`04`) |
| **C** | Sprint 3 Contracts, Working Progress & Remaining Plan | `docs/sprints/sprint-3/F-10-analytics.md`, `server/tests/sprint-3/f10-analytics.test.ts` | `F-10` (`AC-30`–`34`), `calledAt - createdAt`, finish plan by `2026-12-13` |
| **D** | Updated Requirements, SDS & Traceability | `docs/srs.md`, `docs/features.md`, `docs/system-sds.md`, `docs/traceability.md` (PR `#38`) | `FR-01`–`10`, `BR-01`–`05`, `NFR-01`–`04` |
| **E** | Integrated Release Candidate Readiness & Setup | `Dockerfile`, `.github/workflows/*`, `deploy/*`, `README.md` | CI run `47491228192`, `deploy/setup-daily-reset-scheduler.sh`, setup summary |

---

# Part A — Sprint 1 Continuity and Change Status (5 points)

## A.1 Accepted Sprint 1 Baseline & Continuity Verification
- **Sprint 1 Baseline Tag:** `v1.0.0-sprint1` (`8fe4ee8`, PR `#15` merged `2026-11-16T04:07:07Z`).
- **Sprint 1 Regression on Sprint 2/3 Candidate (`b2b656c` + PR `#39` / `#40` verification branches):**
  - `server/tests/sprint-1/auth.test.ts` (`TEST-01`–`05`): **10/10 passed**
  - `server/tests/sprint-1/queues.test.ts` (`TEST-06`–`13`): **12/12 passed**
  - `server/tests/sprint-1/counters.test.ts` (`TEST-14`–`18`): **7/7 passed**
  - `server/tests/sprint-1/my-counter.test.ts` (`Issue #1`, `AC-18`, `DEFECT-002`): **15/15 passed**
  - `client/src/App.test.tsx` + `client/src/operator-counter.test.tsx`: **24/24 passed**
  - All critical Sprint 1 journeys (login/logout, customer join/view/cancel, operator open/close/call next/mark served, ownership `BR-04`, duplicate prevention `BR-01`, closed counter guard `BR-02`, active `IN_SERVICE` guard `BR-03`, and public board `FR-07`) continue to pass with Sprint 2/3 changes present.

## A.2 Change / Defect Register (Lab 5 – Lab 7)

| ID | Source | Affected Feature / Req | Accepted Decision / Action | Status | Fix / Change Release | Re-test Outcome |
|---|---|---|---|---|---|---|
| **INFRA-L5** | Lab 5 | Cross-cutting Infra (`Dockerfile`, CI/CD, Cloud Run) | Containerize app + add GitHub Actions CI & Cloud Run CD pipeline (`deploy/release.sh`, `smoke_test.py`) | Resolved on `main` | PR `#20`, `#21`, `#25`, `#26` (`3370596`, `958e3af`) | CI & Cloud Run deploy `46225193750` **PASS** |
| **DEFECT-001** | Lab 6 UAT | `F-07`, `FR-07` (Public Queue Board on `/`) | Render Public Queue Board (`data-testid="public-board"`) and fetch `/api/board` on login page | Resolved on `main`; partner re-test pending | PR `#27` (`10d1166`) → PR `#28` (`fd43971`) | `client/src/App.test.tsx` (`DEFECT-001`) **PASS**; partner UAT re-test **Not verified** |
| **DEFECT-002** | Lab 6 UAT | `F-05`, `FR-05` (`waitingCount`) | Include `waitingCount` in `GET /api/counters/my-counter` and render on Operator Dashboard | Resolved on `main` (minor live-decrement limitation disclosed) | PR `#27` → PR `#28` (`fd43971`) | `my-counter.test.ts` + `operator-counter.test.tsx` **PASS** |
| **DEFECT-003** | Lab 6 UAT | `F-02`, `NFR-01` (Freshness ≤ 3s) | Lower customer polling interval from `3000ms` to `2000ms` | Resolved on `main` | PR `#27` → PR `#28` (`fd43971`) | Measured `2.4s` in Lab 6 re-test (`TH-059` confirmation pending) |
| **DEFECT-004** | Lab 6 UAT | `F-04`, `NFR-02` (Credential clear on logout) | Clear `email` and `password` React state in `handleLogout` | Resolved on `main` | PR `#27` → PR `#28` (`fd43971`) | `client/src/App.test.tsx` (`DEFECT-004`) **PASS** |
| **LAB6-PR24** | Lab 6 Part B | `docs/labs/lab-06/` | PR `#24` (`docs/lab6-uat-plan`) contains mismatched partner screenshot filenames | Remaining / Open | PR `#24` (`OPEN`) | Needs cleanup before final sign-off |
| **SCOPE-F08** | Sprint 2 (`2026-11-29`) | `F-08`, `FR-08` | Team confirmed skipping `IN_SERVICE` ticket (instead of `plan.md` summary `WAITING`) to clear `BR-03` on absent called customer | Implemented & documented; course scope approval pending | PR `#30`, PR `#38`, PR `#39` (`OPEN`) | `f08-skip.test.ts` **6/6 PASS** locally; PR review pending |
| **BUG-S2-01** | Sprint 2 (`2026-11-29`) | `BR-05` (Number allocation) | Cancel-then-rejoin on same UTC day previously reused cancelled `queueNumber`; fixed query to include all same-day tickets & serialize via `FOR UPDATE` | Fixed on `feat/sprint2-continuation` | `4ae5445` (PR `#30`, `OPEN`) | Observed **RED** (`60 passed / 1 failed`, `server-red.log`) → **GREEN** (`REG-S2-01` **PASS**) |
| **BUG-S3-01** | Issue `#33` (`2026-12-04`) | `F-10` (`avgWaitMinutes`) | `updatedAt - createdAt` previously included service duration; added `QueueTicket.calledAt` and used `calledAt - createdAt` | Fixed on `feat/sprint2-continuation` | PR `#36` (`dc2f10b`, merged `b2b656c`) | Observed **RED** → **GREEN** (`TEST-34` **PASS**) |

---

# Part B — Sprint 2 Contracts and Working Increment (25 points)

## B.1 Sprint 2 Feature Completion Table

| Feature ID | Contract & AC | Implementation Files / Migrations | Executed Verification & Actual Result | Tested Commits / PRs | Accepted Release Status |
|---|---|---|---|---|---|
| **F-08 Skip / No-Show** | `docs/sprints/sprint-2/F-08-skip-noshow.md` (`v1.1`); `AC-19`–`AC-22`, `AC-20b`, `AC-21b` | `server/prisma/schema.prisma` (`SKIPPED` enum), `20261129132630_sprint2_skip_category`, `server/src/app.ts` (`POST /api/counters/:id/skip`), `client/src/App.tsx` (`skip-btn`) | **API/DB:** `server/tests/sprint-2/f08-skip.test.ts` (`TEST-19..22`, `20b`, `21b`) → **6/6 passed** (`66/66` full server suite pass on `6a2bbf1`).<br>**UI:** `client/src/sprint2.test.tsx` → **passed** (`26/26` client suite on `b2b656c`). | `515ead5`, `6b1a65f`, `4ae5445` (PR `#30`), `6a2bbf1` (PR `#39`, `Refs #34`) | **Not yet accepted:** awaiting teammate review (PR `#30`, `#39`), `sprint1-staging` / `main` merge, Cloud Run deploy, and live verification |
| **F-09 Queue Category Routing** | `docs/sprints/sprint-2/F-09-category-routing.md` (`v1.2`); `AC-23`–`AC-26`, `AC-23b`, `23c`, `24b`, `25b`, `26b` | `Counter.category` (`20261129132630_sprint2_skip_category`), `server/src/app.ts` (`GET /api/board?category=...`, `POST /api/queues/join`), `client/src/App.tsx` (`category-select`, `join-category-btn`) | **API/DB:** `server/tests/sprint-2/f09-category.test.ts` (`TEST-23..26`, `23b`, `23c`, `24b`, `25b`, `26b`) → **9/9 passed** (`69/69` full server suite pass on `8c728fe`).<br>**UI:** `client/src/sprint2.test.tsx` → **passed** (`26/26` client suite on `b2b656c`). | `515ead5`, `6b1a65f`, `4ae5445` (PR `#30`), `8c728fe` (PR `#40`, `Refs #35`) | **Not yet accepted:** awaiting teammate review (PR `#30`, `#40`), `sprint1-staging` / `main` merge, Cloud Run deploy, and live verification |
| **BR-05 Daily Queue Number Reset** | `docs/sprints/sprint-2/BR-05-daily-reset.md`; `AC-27`–`AC-29`, `REG-S2-01`–`04` | `server/src/services/daily-reset.ts`, `server/src/daily-reset-job.ts`, `server/src/app.ts` (`POST /api/counters/:id/reset-daily`, `FOR UPDATE` join lock), `deploy/setup-daily-reset-scheduler.sh`, `deploy/release.sh` | **API/DB:** `server/tests/sprint-2/br05-reset.test.ts` (`TEST-27..29`, `REG-S2-01..04`) → **7/7 passed** (`2329b50`, `b2b656c`, `6a2bbf1`, `8c728fe`).<br>**UI:** `client/src/sprint2.test.tsx` (`daily-reset-btn`). | `515ead5`, `6b1a65f`, `4ae5445` (PR `#30`), `2329b50` / `df69ec7` (PR `#37`, `Closes #32`) | **Partially integrated (`feat/sprint2-continuation`):** PR `#37` merged into `#30`; awaiting PR `#30` review, `main` release, GCP Cloud Scheduler provisioning & live run |

## B.2 Program Demonstrations (Executed Verification Evidence)

> **Honesty Note:** Because Sprint 2/3 changes are on PR `#30`/`#39`/`#40` and not yet deployed to Cloud Run, the demonstrations below record executed API/PostgreSQL integration verification rather than post-deploy live Cloud Run screenshots.

### Demonstration 1 — F-08 Skip `IN_SERVICE` Ticket, Persistence & Forbidden/Closed Rejection
- **Feature / AC IDs:** `F-08` (`AC-19`, `AC-20`, `AC-20b`, `AC-21b`, `AC-22`)
- **Actors / Role:** `operator1@test.com` (`OPERATOR`, owns `Counter A`), `operator2@test.com` (`OPERATOR`, owns `Counter B`), `customer1@test.com` (`CUSTOMER`)
- **Starting Conditions:** Freshly migrated & seeded PostgreSQL test database (`queueservice_d2_verify_test`); `Counter A` is `OPEN`; `customer1` joins (`queueNumber = 1`) and `operator1` calls next (`IN_SERVICE`).
- **Executed Steps & Actual Results (Verified on commit `6a2bbf1`):**
  1. **Unauthenticated & Forbidden Rejections (`TEST-21b`):** Unauthenticated `POST /api/counters/:id/skip` returns `401 UNAUTHORIZED`; `operator2` (`BR-04`) returns `403 FORBIDDEN`; `customer1` (`NFR-03`) returns `403 FORBIDDEN`. Direct DB check (`prisma.queueTicket.findUniqueOrThrow`) confirms the ticket remains `IN_SERVICE`.
  2. **Closed Counter Guard (`TEST-20b`):** Setting `Counter A` to `CLOSED` and calling `/skip` returns `400 COUNTER_CLOSED`, and DB check confirms ticket remains `IN_SERVICE`.
  3. **Skip & Persistence (`TEST-19`, `TEST-22`):** `operator1` calls `POST /api/counters/:id/skip` on `OPEN` `Counter A` → `200`, `ticket.status === "SKIPPED"`; DB query confirms `persisted.status === "SKIPPED"`. Subsequent `customer1` rejoin returns `201` with `queueNumber = 2`, and `operator1` calling `POST /api/counters/:id/next` succeeds (`200`, `BR-03` cleared).
  4. **Empty State Rejection (`TEST-20`):** Calling `/skip` when no ticket is `IN_SERVICE` returns `404 NO_IN_SERVICE`.

### Demonstration 2 — F-09 Queue Category Routing, Persistence, Tie-Break & Access Guards
- **Feature / AC IDs:** `F-09` (`AC-23`, `AC-23b`, `AC-23c`, `AC-24`, `AC-24b`, `AC-25`, `AC-25b`, `AC-26`, `AC-26b`)
- **Actors / Role:** `customer1@test.com` (`CUSTOMER`), `customer2@test.com` (`CUSTOMER`), `operator1@test.com` (`OPERATOR`), Unauthenticated visitor
- **Starting Conditions:** `Counter A` (`category = "GENERAL"`), `Counter B` (`category = "BILLING"` or `"GENERAL"`).
- **Executed Steps & Actual Results (Verified on commit `8c728fe`):**
  1. **Board Compatibility & Filtering (`TEST-23`, `TEST-23c`):** `GET /api/board` returns Sprint 1 shape without `category`; `GET /api/board?category=ALL` returns both counters with `category`; `GET /api/board?category=BILLING` returns only `Counter B`.
  2. **Least-Waiting Routing, Tie-Break & Persistence (`TEST-24`, `TEST-23b`, `TEST-24b`):** With `Counter A` having `1 WAITING` and `Counter B` `0 WAITING` in `"GENERAL"`, `customer2` joining by `{ category: "GENERAL" }` routes to `Counter B` (`201`). When both are `OPEN` with `0 WAITING`, tie-break routes to lowest ID (`Counter A`). Joining `{ category: "BILLING" }` persists `QueueTicket` linked to `Counter B` in PostgreSQL and is retrieved via `GET /api/queues/my-ticket` (`200`).
  3. **Business Rule & Input Rejections (`TEST-25`, `TEST-25b`, `TEST-26`):** Closed `"BILLING"` counter or unknown `"VIP"` returns `404 NO_OPEN_COUNTER_FOR_CATEGORY` (`BR-02`); `{}` or `{ category: "   " }` returns `400 MISSING_FIELDS`; duplicate join by same customer returns `400 DUPLICATE_TICKET` (`BR-01`).
  4. **Backend Access Restriction (`TEST-26b`):** Unauthenticated `POST /api/queues/join` returns `401 UNAUTHORIZED`; `OPERATOR` calling `/api/queues/join` returns `403 FORBIDDEN`; DB count remains `0`.

## B.3 TDD RED → GREEN & Issue/PR Chains

- **Observed TDD RED → GREEN Evidence:**
  1. **`REG-S2-01` (Same-day cancelled ticket number reuse):** Observed **RED** in `docs/evidence/sprint2/server-red.log` (`AssertionError: expected 1 to be 2`, `60 passed / 1 failed`) → Fixed in `4ae5445` → **GREEN** (`docs/evidence/sprint2/server-final.log`, `62/62 passed`).
  2. **`TEST-34` (`avgWaitMinutes` wait vs. service isolation):** Observed **RED** (`expected null to be truthy` on `ticket.calledAt`, recorded in PR `#36`) → Fixed in `dc2f10b` → **GREEN** (`63/63 passed`).
  3. *Provenance Disclosure:* Original contract commit `515ead5` and initial test commit `6b1a65f` retain their commit history, and local verification is documented in `docs/sprints/sprint-2/continuation-status.md`; historical RED execution is not claimed solely from commit titles where terminal logs were not preserved.

- **Issue / PR Integration Chain (Sprint 2 & Sprint 3):**

| Issue | PR | Branch Flow | Author | Reviewer / State | Verified Output |
|---|---|---|---|---|---|
| `#31` | **#30** | `feat/sprint2-continuation` → `sprint1-staging` | `nannaphatkn` | **OPEN** (CI `test-and-docker` **SUCCESS** run `47491228192`) | `63/63` server, `26/26` client |
| `#33` (Closed) | **#36** | `fix/f10-wait-time-calculation` → `feat/sprint2-continuation` | `Patitta-23` | **MERGED** (`b2b656c`, `2026-12-05T06:53:05Z`) | `TEST-34` GREEN; `63/63` server |
| `#32` (Closed) | **#37** | `feat/br05-scheduler-concurrency` → `feat/sprint2-continuation` | `Patitta-23` | **MERGED** (`df69ec7`, `2026-12-05T06:52:36Z`) | `REG-S2-04` added; `br05-reset` `7/7` pass |
| `#31` | **#38** | `docs/deliverable-2-specs` → `feat/sprint2-continuation` | `Patitta-23` | **OPEN** (created `2026-12-04T21:09:28Z`) | `srs.md`, `features.md`, `system-sds.md`, `traceability.md` v2.0 |
| `#34` | **#39** | `feat/f08-skip-verification` → `feat/sprint2-continuation` | `nannaphatkn` | **OPEN** (pending teammate review) | `66/66` server (`f08-skip` `6/6` pass) |
| `#35` | **#40** | `feat/f09-category-verification` → `feat/sprint2-continuation` | `nannaphatkn` | **OPEN** (pending teammate review) | `69/69` server (`f09-category` `9/9` pass) |
| `#31` | *D2 PR* | `docs/d2-completion-and-evidence` → `feat/sprint2-continuation` | `nannaphatkn` | **OPEN** (this PR; pending teammate review) | `docs/deliverable-2.md` & `dod.md` |

---

# Part C — Sprint 3 Progress and Remaining-Work Plan (15 points)

## C.1 Sprint 3 Contracts & Working Progress
- **Contract:** `docs/sprints/sprint-3/F-10-analytics.md` (`v1.1`, `AC-30`–`AC-34`).
- **Implemented & Tested Workflow (`dc2f10b`, PR `#36`):**
  - Added nullable `QueueTicket.calledAt` (`20261205035700_add_ticket_called_at`) recorded on `POST /api/counters/:id/next`.
  - `GET /api/counters/:id/analytics` returns UTC service-day counts (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`) and `avgWaitMinutes` computed strictly as `(calledAt ?? updatedAt) - createdAt`, excluding service duration (`TEST-34`).
  - `BR-04`, `NFR-02`, and `NFR-03` enforced (`401`/`403` tested in `TEST-32`, `TEST-33`).
  - Infrastructure (Dockerfile, CI/CD, Cloud Run + Cloud SQL, `setup-daily-reset-scheduler.sh`) implemented; live Cloud Run Scheduler provisioning & execution remain pending post-merge deployment.

## C.2 Explicit Remaining-Work Plan (Target Completion by 13 December 2026)

| ID / Item | Current Status | Remaining Action | Suggested Owner & Target Date |
|---|---|---|---|
| **#34** (`F-08` Skip) | Code + `TEST-19..22`, `20b`, `21b` pass locally (`6a2bbf1`) | Teammate review & merge PR `#39` → `feat/sprint2-continuation`; capture live Cloud Run demonstration after `main` release | `Patitta-23` (review), `nannaphatkn` (demo) — `2026-12-12` |
| **#35** (`F-09` Category) | Code + `TEST-23..26`, `23b..26b` pass locally (`8c728fe`) | Teammate review & merge PR `#40` → `feat/sprint2-continuation`; capture live Cloud Run demonstration after `main` release | `Patitta-23` (review), `nannaphatkn` (demo) — `2026-12-12` |
| **#31 / PR #38 / D2** | Specs v2.0 in PR `#38`; completion & evidence doc in Deliverable 2 PR (`docs/d2-completion-and-evidence`) | Teammate cross-review & merge PR `#38` and Deliverable 2 PR → `feat/sprint2-continuation` | `nannaphatkn` (review `#38`), `Patitta-23` (review Deliverable 2 PR) — `2026-12-12` |
| **PR #30 & `main` Release** | PR `#30` (`feat/sprint2-continuation` → `sprint1-staging`) `OPEN` | Review/merge PR `#30` → `sprint1-staging`, open & review release PR `sprint1-staging` → `main`, tag accepted Sprint 2 release | `Patitta-23` + `nannaphatkn` — `2026-12-12` |
| **GCP Deploy & BR-05 Scheduler** | Cloud Run `s4ea94b90` running `fd43971` (Sprint 1); scheduler script merged (`2329b50`) | Deploy `main` via `.github/workflows/deploy.yml`, run `deploy/setup-daily-reset-scheduler.sh`, run `deploy/smoke_test.py` + live E2E checks | Team (`Patitta-23` / `nannaphatkn`) — `2026-12-12` |
| **LAB6-PR24 & DEFECT-002** | PR `#24` `OPEN` with mismatched files; `waitingCount` live decrement minor note | Clean/close PR `#24`; verify or track optional `waitingCount` live UI refresh & `TH-059` re-test status | `Patitta-23` — `2026-12-13` |
| **Final Delivery (PDF & Video)** | Draft specs & test logs ready | Export self-contained Deliverable 2 / final PDF with live screenshots, record final demo video, submit before `23:59` | Both members — `2026-12-13` |

---

# Part D — Updated Requirements, SDS & Traceability Summary (10 points)

The complete updated specifications (`v2.0`) covering `FR-01`–`FR-10`, `BR-01`–`BR-05`, `NFR-01`–`NFR-04`, System SDS (`Counter.category`, `QueueTicket.calledAt`, `SKIPPED`, `FOR UPDATE`), and full traceability matrix are maintained in PR `#38` (`docs/deliverable-2-specs` → `feat/sprint2-continuation`):
- `docs/srs.md` (v2.0)
- `docs/features.md` (v2.0)
- `docs/system-sds.md` (v2.0)
- `docs/traceability.md` (v2.0)

*Note on newly added verification tests:* After PR `#38` was opened (`2026-12-04`), PR `#39` (`f08-skip.test.ts`: `TEST-20b`, `TEST-21b`) and PR `#40` (`f09-category.test.ts`: `TEST-23b`, `TEST-23c`, `TEST-24b`, `TEST-25b`, `TEST-26b`) expanded server verification from **63** cases to **71** combined cases (verified individually as `66/66` on `6a2bbf1` and `69/69` on `8c728fe`); reconcile final counts in `docs/traceability.md` once PRs `#38`, `#39`, `#40` merge into `feat/sprint2-continuation`.

---

# Part E — Integrated Candidate Readiness & Reproduction Summary (15 points)

## E.1 Release Readiness Summary (Honest Status as of `2026-12-11`)
- **Automated Quality Checks:** Server unit/API/DB integration suites pass locally on isolated PostgreSQL (`queueservice_d2_verify_test`); client suite (`26/26`) and TypeScript/Vite builds pass on `b2b656c`; GitHub Actions CI (`test-and-docker`) passed on `feat/sprint2-continuation` (run `47491228192`).
- **Disclosed Limitations & Blockers Before Marking Sprint 2 Accepted:**
  1. PR `#30`, `#38`, `#39`, `#40`, and this Deliverable 2 evidence PR are **OPEN** and awaiting human teammate review (no self-approval).
  2. Sprint 2/3 changes have not yet been merged to `sprint1-staging` / `main` or deployed to Cloud Run `s4ea94b90`.
  3. Cloud Scheduler (`s4ea94b90-daily-reset-trigger`) has not yet been provisioned or executed on live GCP.
  4. Formal course/TA scope approval for `F-08` (`IN_SERVICE` instead of `WAITING`) is not yet recorded in the repository.

## E.2 Reproduction & Safe Access Summary
- **Runtime Dependencies:** Node.js `20` (CI/Docker; tested locally on `v24.14.0`), PostgreSQL `15`, Docker & Docker Compose.
- **Environment Variables (placeholders only — no secrets in Git/PDF):**
  - `DATABASE_URL="postgresql://<USER>:<PASSWORD>@localhost:5432/queueservice"`
  - `TEST_DATABASE_URL="postgresql://<USER>:<PASSWORD>@localhost:5432/queueservice_test"` (test suites enforcing `_test` suffix check)
  - `JWT_SECRET="<RANDOM_HIGH_ENTROPY_SECRET>"`, `PORT=3001` (`8080` in Cloud Run), `NODE_ENV="development"|"production"`
- **Local Build, Migration, Seed & Test Commands:**
  ```bash
  # Database startup (Docker Compose)
  docker compose up -d db

  # Server dependencies, migrations, seed & tests
  cd server && npm ci
  npx prisma generate
  npx prisma migrate deploy
  npx prisma db seed
  npm run build
  TEST_DATABASE_URL="postgresql://<USER>:<PASSWORD>@127.0.0.1:5432/queueservice_test" npm test -- --reporter=verbose

  # Client dependencies, tests & build
  cd ../client && npm ci
  npm test
  npm run build
  ```
- **Deployment & Post-Deploy Commands:**
  - Triggered via `.github/workflows/deploy.yml` on merge to `main` (calls `deploy/release.sh` & `deploy/smoke_test.py <SERVICE_URL>`).
  - Provision daily reset scheduler in Cloud Shell: `PROJECT_ID=cpe-se-course-2026 REGION=asia-southeast1 bash deploy/setup-daily-reset-scheduler.sh`.
- **Safe Test Accounts (Local Seed Only via `server/prisma/seed.ts`):**
  - Customer accounts: `customer1@test.com`, `customer2@test.com`
  - Operator accounts: `operator1@test.com` (`Counter A`), `operator2@test.com` (`Counter B`)
  - Local seed credentials are defined solely in `server/prisma/seed.ts` for isolated test environments; production Cloud SQL accounts are managed out-of-band via GCP Secret Manager.
