# CPE 334 — Final Project Delivery
## Queue and Service Management System (ระบบจัดการคิวและบริการ)

> **Due:** 13 December 2026 at 23:59 (Semester 1/2026 | 100 points / 10% course grade)  
> **Document Status:** `DRAFT — PENDING LIVE CLOUD SQL RECOVERY, INDEPENDENT UAT RE-TEST, FINAL MAIN MERGE/TAG & YOUTUBE VIDEO` *(Do not submit as final until all placeholders below are filled with live post-deployment evidence.)*

---

## Project Metadata & Submission Identification

| Field | Value / Evidence |
|---|---|
| **Students & IDs** | • **Patitta Daensikaew** — `67070505221` (`Patitta-23`)<br>• **Nannaphat Kaenphanao** — `67070505219` (`nannaphatkn`) |
| **Theme / Context** | Queue and Service Management System (`TH-018_P9`) |
| **Repository URL** | https://github.com/Patitta-23/TH-018_P9 |
| **Accepted Sprint 1 Tag** | `v1.0.0-sprint1` (`8fe4ee8`, PR `#15`, merged `2026-11-16T04:07:07Z`) |
| **Latest `main` Before Final Docs/Fixes** | `cbcbadb7f9b5d0748bc95697bf3a4b79e8abd69d` (PR `#50`, merged `2026-12-12T18:15:50Z`) |
| **Immutable Submitted Tag / Commit** | `[PLACEHOLDER: Fill final tag & 40-char commit SHA after merging docs/final-delivery PR to main]` *(Verified branch before merge: `docs/final-delivery`)* |
| **Deployed Application URL** | https://s4ea94b90-4d7hbszvwq-as.a.run.app *(Cloud Run service `s4ea94b90`, region `asia-southeast1`)* |
| **Deployed Version / Status** | Image digest `sha256:fc2f1af76f3110d52e343e6e7ae2703d687f71209b0579ea1be9ba3bd3908f56` (`cbcbadb`, deployed by run `49008830286` at `2026-12-12T18:19:25Z` / `2026-12-13 01:19 ICT`). **Operational notice:** Live probe at `2026-12-13 13:19 ICT` returned `503 {"status":"not ready","db":"unreachable"}`; `[PLACEHOLDER: Re-deploy & record final digest after starting Cloud SQL s4ea94b90-pg]` |
| **Demonstration Video URL** | `[PLACEHOLDER: Unlisted/Public YouTube URL — anyone with link can view; not yet recorded/uploaded]` |

---

## Contents / Navigation Table

| Part | Section | PDF Pages | Key Evidence & Scope |
|---|---|---|---|
| **A** | Final Working Product (35 pts) | **p. 2–3** (§A.1–§A.3) | Complete 11-item feature table (`F-01`–`F-10`, `BR-05`), end-to-end journeys, persistence & access/ownership evidence |
| **B** | Engineering Process & Team Evidence (15 pts) | **p. 3–5** (§B.1–§B.5) | 3-sprint history, 2 Issue/PR chains (Sprint 1 `#2/#10` & Sprint 2 `#32/#37`), TDD RED/GREEN logs, contributions & AI-use declaration |
| **C** | Final Requirements & Verification Traceability (20 pts) | **p. 5–6** (§C.1) + **p. 9–30** | Final FR/BR/NFR traceability matrix + full embedded SRS, Feature Inventory, System SDS & Contracts |
| **D** | Final QA, UAT & Product DoD (20 pts) | **p. 6–8** (§D.1–§D.5) | Final build & `106/106` test counts, 2 verbatim test excerpts, Lab 6 UAT + Re-Test Form, Defect/Debt Register, DoD & Setup Summary |
| **E** | Demonstration Video (10 pts, Max 4 min) | **p. 8** (§E.1–§E.2) | Co-presented 4-minute script & shot list, timestamp index table, YouTube access placeholder |
| **App. 1** | Final SRS (`v3.0`) | **p. 9–11** (`docs/srs.md`) | Complete Stakeholder brief, actors, scope, `FR-01`–`10`, `BR-01`–`05`, `NFR-01`–`04` |
| **App. 2** | Final Feature Inventory (`v3.0`) | **p. 11–12** (`docs/features.md`) | Complete feature list, dependencies, sprint coverage |
| **App. 3** | Final System-Level SDS (`v3.0`) | **p. 12–15** (`docs/system-sds.md`) | Architecture, Prisma schema, concurrency locks, screens, API routes, RBAC, Cloud Scheduler |
| **App. 4** | All Feature Contracts, AC/STS & DoDs | **p. 15–30** (`docs/sprints/`) | Full contracts for `F-01`–`F-10` & `BR-05` plus Sprint 1–3 DoDs |

---

# Part A — Final Working Product (35 points)

## A.1 Complete Product Feature & Completion Table

| ID | Feature | Sprint | Key Implemented Endpoints / UI / Persistence | Automated Verification (`docs/final-delivery`) | Final Status |
|---|---|---|---|---|---|
| **F-01** | Join Queue (`BR-01` v1.1 max 2 active, `BR-02`) | Sprint 1 / Lab 7 | `POST /api/queues/join` inside `prisma.$transaction` with `FOR UPDATE`; UI disabled states + limit banner (`App.tsx`) | `queues.test.ts` (`TEST-06`, `07`, `07b`, `08`), `br01-max-active.test.ts` (`TEST-35..37`), `App.test.tsx` (`UI-07`, `UI-08`) → **PASS** | Implemented, tested & on `main`; UAT re-test & live DB check pending |
| **F-02** | View Queue Status (`NFR-01`) | Sprint 1 / Lab 6 | `GET /api/queues/my-ticket`; Customer dashboard ticket cards, `People ahead`, `2000ms` poll | `queues.test.ts` (`TEST-09`, `10`), `App.test.tsx` (`UI-02`, `UI-05`, `UI-06`), Lab 6 timing (`2.4s`) → **PASS** | Released & verified; live DB check pending |
| **F-03** | Cancel Queue Ticket | Sprint 1 | `DELETE /api/queues/my-ticket`; sets `CANCELLED` only for `WAITING` tickets owned by `req.user.id` | `queues.test.ts` (`TEST-12`, `13`, `13b` cross-user isolation) → **PASS** | Released & verified; live DB check pending |
| **F-04** | Authentication (`NFR-02`, `NFR-03`) | Sprint 1 / Lab 6 | `POST /api/auth/login`, `/logout`, `GET /api/auth/me`; `bcryptjs` + HTTP-only JWT cookie; logout clears form state | `auth.test.ts` (`TEST-01..05`), `App.test.tsx` (`UI-01..04`, `DEFECT-004`) → **PASS** | Released & verified; live DB check pending |
| **F-05** | Call Next & Mark Served (`BR-03`, `BR-04`) | Sprint 1 / L6 / S3 | `POST /api/counters/:id/next` (sets `IN_SERVICE` + `calledAt`), `/serve`, `GET /api/counters/my-counter` (`waitingCount`, `hasInService`); UI live decrement | `counters.test.ts` (`TEST-15..17`), `my-counter.test.ts` (`15 tests`), `operator-counter.test.tsx`, `sprint2.test.tsx` → **PASS** | Released & verified; live DB check pending |
| **F-06** | Open / Close Counter + Close Guard (`AC-38`) | Sprint 1 / Final | `PATCH /api/counters/:id/status` (`FOR UPDATE` checks `IN_SERVICE` → `400 CUSTOMER_IN_SERVICE`); UI disables close button | `counters.test.ts` (`TEST-14`, `18`, `38`), `operator-counter.test.tsx` (`AC-38`), `sprint2.test.tsx` → **PASS** | Implemented, tested & on `main`; UAT re-test & live DB check pending |
| **F-07** | Public Queue Board | Sprint 1 / Lab 6 | `GET /api/board` (no auth, no private `operatorId`); rendered on `/` login view & customer view | `queues.test.ts` (`TEST-11`), `my-counter.test.ts`, `App.test.tsx` (`DEFECT-001`) → **PASS** | Released & verified; live DB check pending |
| **F-08** | Skip / No-Show (`IN_SERVICE -> SKIPPED`) | Sprint 2 | `POST /api/counters/:id/skip`; marks `IN_SERVICE` ticket `SKIPPED`; clears `BR-03`; allows customer rejoin; UI `skip-btn` | `f08-skip.test.ts` (`TEST-19..22`, `20b`, `21b` = 6/6), `sprint2.test.tsx` → **PASS** | Integrated on `main` (`0430d23`); live check & Issue `#34` close pending |
| **F-09** | Queue Category Routing | Sprint 2 | `Counter.category`; `GET /api/board?category=...`; `POST /api/queues/join` `{ category }` routes to fewest `WAITING` (tie-break lowest ID); UI filter & join | `f09-category.test.ts` (`TEST-23..26`, `23b..26b` = 9/9), `sprint2.test.tsx` → **PASS** | Integrated on `main` (`0430d23`); live check & Issue `#35` close pending |
| **BR-05** | Daily Queue Number Reset & Rollover | Sprint 2 | `ensureCounterServiceDate`, `resetDailyQueues`, `POST /api/counters/:id/reset-daily`, `npm run reset:daily`, `deploy/setup-daily-reset-scheduler.sh`, `parseCounterId` guard | `br05-reset.test.ts` (`TEST-27..29`, `29b`, `REG-S2-01..04` = 8/8), `sprint2.test.tsx` → **PASS** | Integrated on `main`; Cloud Scheduler live run pending Cloud SQL recovery |
| **F-10** | Operator Analytics Dashboard | Sprint 3 | `GET /api/counters/:id/analytics` (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, `avgWaitMinutes` via `calledAt - createdAt`); UI `operator-analytics` | `f10-analytics.test.ts` (`TEST-30..34` = 5/5), `sprint2.test.tsx` → **PASS** | Integrated on `main` (`0430d23`, `dc2f10b`); live check pending |

## A.2 Major Cross-Sprint Journeys, Boundary Cases & Persistence

1. **Journey 1 — Category Auto-Routing, Multi-Counter Cap & Persistence (`F-07` → `F-09` → `F-01` → `F-02` → `F-03`):**
   - Public board (`GET /api/board?category=ALL`) displays counter statuses and categories without login (`operatorId` omitted).
   - Customer joins via `{ category: "GENERAL" }`; server locks the selected `Counter` row (`FOR UPDATE`), verifies UTC `serviceDate` rollover (`BR-05`), verifies per-counter duplicate (`400 DUPLICATE_TICKET`) and global cap `activeCount < 2` (`400 MAX_ACTIVE_QUEUES_REACHED`), selects the `OPEN` counter with fewest `WAITING` tickets (breaking ties by lowest `counter.id`), and persists `QueueTicket` in PostgreSQL.
   - Same-day cancellation (`DELETE /api/queues/my-ticket`) marks `CANCELLED`, frees a slot under `MAX_ACTIVE_QUEUES_REACHED`, and does **not** reuse cancelled `queueNumber` (`REG-S2-01`).
   - *Persistence Proof:* Automated tests inspect PostgreSQL directly (`prisma.queueTicket.findUniqueOrThrow`, `prisma.counter.findUniqueOrThrow`) after join, cancel, skip, daily reset, and `calledAt` updates. **Live Restart/Redeploy Persistence Check:** `[PLACEHOLDER: Capture ticket creation → Cloud Run traffic/redeploy or reload → verify ticket # persists on Cloud Run once Cloud SQL s4ea94b90-pg is started]`.

2. **Journey 2 — Operator Lifecycle, Close Guard, Skip & Analytics (`F-06` → `F-05` → `F-08` → `F-10` → `BR-05`):**
   - Operator loads own counter via `GET /api/counters/my-counter` (resolved from `req.user.id`, never query param), receives `waitingCount` and `hasInService`, opens counter (`OPEN`), calls next customer (`IN_SERVICE`, writes `calledAt = new Date()`), and updates `currentServing`.
   - Attempting to close the counter (`PATCH /api/counters/:id/status` `{ status: "CLOSED" }`) while `IN_SERVICE` exists is blocked with `400 CUSTOMER_IN_SERVICE` (`AC-38`).
   - If the customer is absent, Operator calls `POST /api/counters/:id/skip` (`F-08`), updating status to `SKIPPED`, clearing `BR-03` so the next `WAITING` customer can be called, and allowing the skipped customer to rejoin (`AC-22`).
   - Serving a ticket persists `SERVED`; `GET /api/counters/:id/analytics` reports daily counts and `avgWaitMinutes` computed strictly as `(calledAt ?? updatedAt) - createdAt` (`TEST-34`, excluding service duration).
   - Manual `POST /api/counters/:id/reset-daily` resets `currentServing = 0`, updates `serviceDate`, archives leftover `WAITING`/`IN_SERVICE` tickets as `CANCELLED`, and clears `hasInService` in UI state (`sprint2.test.tsx`).

## A.3 Backend Authentication, Role Permissions & Cross-User Protection

Every protected endpoint enforces authentication (`requireAuth` → `401 UNAUTHORIZED`), role (`requireRole` → `403 FORBIDDEN`), and record ownership (`BR-04`):
- **Unauthenticated (`401`):** Verified on `GET /api/auth/me`, `GET /api/queues/my-ticket` (`TEST-04`), `POST /api/queues/join` (`TEST-26b`), `GET /api/counters/my-counter` (`my-counter.test.ts`), `POST /api/counters/:id/skip` (`TEST-21b`), `POST /api/counters/:id/reset-daily` (`TEST-29b`), `GET /api/counters/:id/analytics` (`TEST-33`).
- **Role Guard (`403`):** Customer calling Operator routes (`next`, `status`, `skip`, `reset-daily`, `analytics`) → `403 FORBIDDEN` (`TEST-05`, `TEST-21`, `TEST-29`, `TEST-33`); Operator calling Customer join (`TEST-26b`) or `my-counter` customer reject → `403 FORBIDDEN`.
- **Cross-User & Ownership Isolation (`BR-04`):**
  - `operator2` calling `/status`, `/next`, `/serve`, `/skip`, `/reset-daily`, or `/analytics` on `operator1`'s counter returns `403 FORBIDDEN` with DB state verified unchanged (`my-counter.test.ts` `AC-18`, `f08-skip.test.ts` `TEST-21b`, `TEST-29`, `TEST-32`).
  - `customer2` attempting `DELETE /api/queues/my-ticket?ticket_id=<customer1TicketId>` returns `404 NO_ACTIVE_TICKET` and leaves `customer1`'s ticket `WAITING` in PostgreSQL (`TEST-13b`).
- **Path Input Boundary (`INVALID_COUNTER_ID`):** Non-numeric counter `:id` (e.g., `/api/counters/not-a-number/reset-daily`) returns `400 INVALID_COUNTER_ID` cleanly via `parseCounterId` (`TEST-29b`).

---

# Part B — Engineering Process and Team Evidence (15 points)

## B.1 Release & History Overview Across Sprints 1–3

| Phase / Release | Date (UTC) | Tag / Merge Commit | PR(s) | Key Deliverables |
|---|---|---|---|---|
| **Sprint 1 Baseline** | `2026-11-16` | `v1.0.0-sprint1` (`8fe4ee8`) | `#9`–`#15` | Auth, Join/Status/Cancel, Operator Call/Serve/Open/Close, Public Board, Deliverable 1 (`docs/deliverable-1.md`) |
| **Lab 5 — Docker & CI/CD** | `2026-11-28`–`29` | `3370596` (`958e3af`) | `#20`, `#21`, `#25`, `#26` | Multi-stage `Dockerfile`, `docker-compose.yml`, GitHub Actions CI/CD, Cloud Run + Cloud SQL `s4ea94b90` |
| **Lab 6 — UAT Defect Fixes** | `2026-11-29` | `fd43971` | `#27`, `#28` | Resolved incoming UAT `DEFECT-001`–`004` (`waitingCount`, public board on `/`, 2s poll, logout credential clear) |
| **Sprint 2 & Sprint 3 Core** | `2026-11-29`–`12-12` | `0430d23` | `#30`, `#36`–`#41`, `#43`, `#44` | `F-08` Skip, `F-09` Category routing, `BR-05` Daily reset + `FOR UPDATE` + Cloud Scheduler script, `F-10` Analytics + `calledAt`, Deliverable 2 |
| **Deploy Diagnostics Fix** | `2026-12-12` | `d88b0fb` | `#45`, `#46` | Print Cloud Run migration job execution logs on failure in `deploy/release.sh` |
| **Lab 7 — `BR-01` Revision** | `2026-12-12` | `759118e` | `#47`, `#48`, `#49` | Enforce `BR-01` v1.1 max 2 active queues per customer (`400 MAX_ACTIVE_QUEUES_REACHED`, `AC-35..37`) |
| **Final Guard — `F-06` (`AC-38`)** | `2026-12-12` | `cbcbadb` | `#50` | Block closing counter while `IN_SERVICE` (`400 CUSTOMER_IN_SERVICE`, `hasInService`) |
| **Final Delivery Hardening** | `2026-12-13` | `docs/final-delivery` | *(Pending PR)* | UI `hasInService` clear on reset + `waitingCount` live decrement, `parseCounterId` guard, `TEST-13b`/`29b`, Final docs & PDF |

## B.2 Two Selected Issue / PR Chains (From Different Sprints)

### Chain 1 (Sprint 1): Issue `#2` → `feature/f01-queue-concurrency` → PR `#10` → `v1.0.0-sprint1` (`PR #15`)
- **Issue `#2`:** *Sprint 1: ป้องกันเลขคิวซ้ำและสถานะชนกัน (`F-01`, `BR-01`)*
- **Branch & PR:** `feature/f01-queue-concurrency` → PR `#10` (`fix(queue): use atomic transaction for queue allocation and duplicate prevention (#2)`)
- **Author:** `nannaphatkn` | **Created:** `2026-11-15T11:25:35Z` | **Merged to `sprint1-staging`:** `2026-11-15T16:02:16Z` (`cd665c0`)
- **Substantive Review Evidence (PR `#10`):**
  - Reviewer `Patitta-23` approved commit `21ce1f8` (`2026-11-15T15:41:04Z`).
  - Verification note recorded by `nannaphatkn` (`2026-11-15T13:16:59Z`) confirming Prisma `$transaction` atomic callback protects allocation and enforces `BR-01` (`['WAITING', 'IN_SERVICE']`) with `TEST-06`, `TEST-07`, `TEST-08` passing.
- **Release Integration:** Merged to `main` via PR `#15` (`release: Sprint 1 baseline`, `8fe4ee8`, `2026-11-16T04:07:07Z`, tagged `v1.0.0-sprint1`).

### Chain 2 (Sprint 2): Issue `#32` → `feat/br05-scheduler-concurrency` → PR `#37` → PR `#30` / PR `#43` (`0430d23`)
- **Issue `#32`:** *Sprint 2 / BR-05: Daily reset, concurrency และ scheduled deployment*
- **Branch & PR:** `feat/br05-scheduler-concurrency` → PR `#37` (`feat(br05): add daily-reset scheduler provisioning and concurrency test (#32)`)
- **Author:** `Patitta-23` | **Created:** `2026-12-04T21:04:15Z` | **Merged to `feat/sprint2-continuation`:** `2026-12-05T06:52:36Z` (`df69ec7`)
- **Substantive Review Evidence (PR `#37`):**
  - Reviewer `nannaphatkn` approved commit `2329b50` (`2026-12-05T06:52:28Z`, closing `#32` upon merge).
  - Delivered `deploy/setup-daily-reset-scheduler.sh`, `deploy/release.sh` daily-reset image sync, `REG-S2-04` multi-customer concurrent join row-lock test (`7/7` passing), and updated `BR-05-daily-reset.md`.
- **Staging & Main Release Integration:** Integrated via PR `#30` (`feat/sprint2-continuation` → `sprint1-staging`, `3a02c3d`) and released to `main` via PR `#43` (`0430d23`, `2026-12-12`).

## B.3 Observed TDD RED → GREEN Evidence

| Rule / Fix | Failing Test (RED) Evidence | Implementation Fix | Passing Result (GREEN) |
|---|---|---|---|
| **Same-day cancelled ticket number reuse (`REG-S2-01`)** | `docs/evidence/sprint2/server-red.log`: `AssertionError: expected 1 to be 2` (`60 passed / 1 failed`) | Query highest `queueNumber` across all same-UTC-day tickets + `FOR UPDATE` counter lock (`4ae5445`) | `docs/evidence/sprint2/server-final.log` (`62/62` passed) |
| **`avgWaitMinutes` wait isolation (`TEST-34`)** | PR `#36`: `expected null to be truthy` on `ticket.calledAt` before schema/route update | Added `QueueTicket.calledAt` (`20261205035700_add_ticket_called_at`) and computed `(calledAt ?? updatedAt) - createdAt` (`dc2f10b`) | `63/63` server passed (`TEST-34` PASS) |
| **`BR-01` v1.1 max 2 active queues (`TEST-35..37`)** | PR `#48` commit `a2df022`: failing TDD RED tests for 3rd active queue rejection | Added `MAX_ACTIVE_QUEUES = 2` check in `POST /api/queues/join` (`98e2e7c`, `a626541`) | `br01-max-active.test.ts` (`3/3` PASS) |
| **`F-06` Close Counter Guard (`TEST-38`)** | PR `#50` commit `99930c0`: failing TDD RED test for closing counter while `IN_SERVICE` | Added `FOR UPDATE` + `IN_SERVICE` guard in `PATCH /api/counters/:id/status` + `hasInService` (`6c2a185`, `ac3c45e`) | `counters.test.ts` (`8/8` PASS) |
| **Final UI Reset & Invalid Path ID (`sprint2.test.tsx`, `TEST-29b`)** | `task-896`: Client expected `waitingCount` `"1"` received `"2"` (and `hasInService` stayed `true` on reset); Server `TEST-29b` expected `400` received `500` on `not-a-number` | Updated `handleCallNext`/`handleMarkServed`/`handleDailyReset` in `client/src/App.tsx` and added `parseCounterId` in `server/src/app.ts` | Client **29/29 PASS**, Server **77/77 PASS** (`106/106`) |

*Provenance Note:* Historical commits `515ead5` and `6b1a65f` retain their commit order; historical RED runs are only asserted where actual RED terminal logs or explicit RED commits (`a2df022`, `99930c0`, `server-red.log`, `task-896`) were observed and recorded.

## B.4 Team Contributions (`git shortlog -sn origin/main` + PR Records)

| Student | ID & GitHub | Verified Git Commits on `main` | Key Contributions & Peer Reviews |
|---|---|---|---|
| **Patitta Daensikaew** | `67070505221` (`Patitta-23`) | `47` commits (`29` as `Patitta Daensikaew` + `18` as `Patitta-23`) | Sprint 1 core/UI & Deliverable 1 alignment (`#14`, `#15`), Lab 5 Docker/CI (`#20`, `#21`, `#26`), Lab 6 defect fixes & UAT plan (`#24`, `#27`, `#28`), Sprint 2/3 wait-time fix (`#36`), BR-05 scheduler (`#37`), Deliverable 2 specs (`#38`), deploy diagnostics (`#45`, `#46`), Lab 7 `BR-01` (`#47`, `#48`), `F-06` Close Guard (`#50`); peer-reviewed PRs `#10`, `#25`, `#39`, `#40`, `#41`, `#49` |
| **Nannaphat Kaenphanao** | `67070505219` (`nannaphatkn`) | `29` commits (`nannaphat`) | Sprint 1 atomic queue concurrency (`#10`), multi-counter & auth fixes (`#9`, `#12`), Lab 5 shared cloud deploy (`#25`), Sprint 2 contracts/tests/workflows & numbering concurrency fix (`#30`), F-08 & F-09 verification PRs (`#39`, `#40`), Deliverable 2 completion doc (`#41`), CI async fix (`#44`); peer-reviewed PRs `#20`, `#21`, `#27`, `#28`, `#36`, `#37`, `#48`, `#50` |

## B.5 AI-Use Declaration

- **AI Tools Used:** AI coding assistants (GitHub Copilot / Codex / Antigravity Gemini) were used by the team during Sprints 1–3 and Labs 5–7 to draft specification templates, suggest TypeScript/Vitest test cases, diagnose migration/CI logs, and check documentation consistency.
- **Human Verification & Boundaries:** Every AI-suggested change was reviewed by the human team members, executed against real PostgreSQL test databases (`vitest`, `tsc`, `vite build`, GitHub Actions CI), and peer-reviewed across `Patitta-23` and `nannaphatkn` PRs. AI reviews were **never** counted as human teammate reviews or independent UAT acceptance. All remaining gaps (live Cloud SQL unreachable state, pending UAT re-test, and unrecorded demo video) are disclosed without fabrication.

---

# Part C — Final Requirements and Verification Traceability (20 points)

## C.1 Complete Final Traceability Matrix (`FR-01`–`FR-10`, `BR-01`–`BR-05`, `NFR-01`–`NFR-04`)

| Req ID | Feature / Responsibility | Sprint | AC / Measurable Target | Planned Test / Method | Actual Test File / Measurement | Final Result & Version |
|---|---|---|---|---|---|---|
| **FR-01** | F-01 Join Queue | Sprint 1 | `AC-06` | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-06`) | **PASS** (`docs/final-delivery`) |
| **FR-02** | F-02 View Queue Status | Sprint 1 | `AC-09`, `AC-10` | API + UI | `queues.test.ts` (`TEST-09`, `10`), `client/src/App.test.tsx` (`UI-02`) | **PASS** (`docs/final-delivery`) |
| **FR-03** | F-03 Cancel Queue Ticket | Sprint 1 | `AC-12`, `AC-13`, cross-user isolation | API integration | `queues.test.ts` (`TEST-12`, `13`, `13b`) | **PASS** (`docs/final-delivery`) |
| **FR-04** | F-05 Call Next (`calledAt`) | Sprint 1 / S3 | `AC-15`, `AC-34` | API + UI | `counters.test.ts` (`TEST-15`), `f10-analytics.test.ts` (`TEST-34`), `sprint2.test.tsx` | **PASS** (`docs/final-delivery`) |
| **FR-05** | F-05 Mark Served + `waitingCount` | Sprint 1 / L6 | `AC-17`, `DEFECT-002` | API + UI | `counters.test.ts` (`TEST-17`), `my-counter.test.ts`, `operator-counter.test.tsx`, `sprint2.test.tsx` | **PASS** (`docs/final-delivery`) |
| **FR-06** | F-06 Open/Close + Close Guard | Sprint 1 / Final | `AC-14`, `AC-38` (`400 CUSTOMER_IN_SERVICE`) | API + UI | `counters.test.ts` (`TEST-14`, `38`), `operator-counter.test.tsx` (`AC-38`), `sprint2.test.tsx` | **PASS** (`cbcbadb`..`docs/final-delivery`) |
| **FR-07** | F-07 Public Queue Board | Sprint 1 / L6 | `AC-11`, `DEFECT-001` | API + UI | `queues.test.ts` (`TEST-11`), `App.test.tsx` (`DEFECT-001`) | **PASS** (`fd43971`..`docs/final-delivery`) |
| **FR-08** | F-08 Skip / No-Show (`SKIPPED`) | Sprint 2 | `AC-19`–`22`, `20b`, `21b` | API + UI | `f08-skip.test.ts` (`TEST-19..22`, `20b`, `21b` = 6/6), `sprint2.test.tsx` | **PASS** locally/CI; live deploy check pending Cloud SQL recovery |
| **FR-09** | F-09 Queue Category Routing | Sprint 2 | `AC-23`–`26`, `23b`–`26b` | API + UI | `f09-category.test.ts` (`TEST-23..26`, `23b..26b` = 9/9), `sprint2.test.tsx` | **PASS** locally/CI; live deploy check pending Cloud SQL recovery |
| **FR-10** | F-10 Operator Analytics | Sprint 3 | `AC-30`–`34` (`calledAt - createdAt`) | API + UI | `f10-analytics.test.ts` (`TEST-30..34` = 5/5), `sprint2.test.tsx` | **PASS** (`dc2f10b`..`docs/final-delivery`) |
| **BR-01** | Duplicate + Max 2 Active Queues (v1.1) | Sprint 1 / Lab 7 | `AC-07`, `07b`, `AC-35`–`37` | API + UI | `queues.test.ts` (`TEST-07`, `07b`), `br01-max-active.test.ts` (`TEST-35..37`), `App.test.tsx` (`UI-07`, `UI-08`) | **PASS** (`759118e`..`docs/final-delivery`) |
| **BR-02** | Closed Counter Join Rejection | Sprint 1 | `AC-08` (`400 COUNTER_CLOSED`) | API integration | `queues.test.ts` (`TEST-08`) | **PASS** (`docs/final-delivery`) |
| **BR-03** | Call-Next Guard (`IN_SERVICE`) | Sprint 1 | `AC-16` (`400 CUSTOMER_IN_SERVICE`) | API integration | `counters.test.ts` (`TEST-16`) | **PASS** (`docs/final-delivery`) |
| **BR-04** | Ownership & Cross-User Isolation | Sprint 1–3 | `AC-18`, `21`, `21b`, `29`, `32`, `TEST-13b` | API + UI | `my-counter.test.ts` (`15`), `queues.test.ts` (`TEST-13b`), `f08-skip.test.ts` (`21`, `21b`), `br05-reset.test.ts` (`29`), `f10-analytics.test.ts` (`32`) | **PASS** (`docs/final-delivery`) |
| **BR-05** | Daily Reset & UTC Rollover | Sprint 2 | `AC-27`–`29`, `29b`, `REG-S2-01`–`04` | API + DB + Job | `br05-reset.test.ts` (`8/8` PASS), `sprint2.test.tsx` | **PASS** locally/CI; live Cloud Scheduler execution **INCOMPLETE** (pending GCP run) |
| **NFR-01** | Status Freshness (`≤ 3s`) | Sprint 1 / L6 | Customer sees update within `≤ 3s` | `2000ms` UI polling + Lab 6 timing | `App.tsx` (`2000ms` interval) + Lab 6 TH-059 re-test (**2.4s** measured vs `≤ 3s` target) | **PASS** (`fd43971`; post-Sprint 2 UAT re-check pending) |
| **NFR-02** | Unauthenticated Rejection (`401`) | Sprint 1–3 | HTTP `401` without private data | Automated API access checks | `auth.test.ts` (`TEST-04`), `my-counter.test.ts`, `f08-skip.test.ts` (`21b`), `f09-category.test.ts` (`26b`), `br05-reset.test.ts` (`29b`), `f10-analytics.test.ts` (`33`) | **PASS** (`docs/final-delivery`) |
| **NFR-03** | Role Enforcement (`403`) | Sprint 1–3 | HTTP `403` on wrong role | Automated API RBAC checks | `auth.test.ts` (`TEST-05`), `f08-skip.test.ts` (`21`, `21b`), `f09-category.test.ts` (`26b`), `br05-reset.test.ts` (`29`), `f10-analytics.test.ts` (`33`) | **PASS** (`docs/final-delivery`) |
| **NFR-04** | Concurrency Safety (`FOR UPDATE`) | Sprint 2 | Serialized allocation; no duplicate numbers/active tickets | Concurrent API/DB tests | `br05-reset.test.ts` (`REG-S2-02` single-customer, `REG-S2-04` multi-customer) | **PASS** (`2329b50`..`docs/final-delivery`) |

*(See **Appendices 1–4** at the end of this document for the full SRS, Feature Inventory, System-Level SDS, and all Feature Contracts embedded directly in this report.)*

---

# Part D — Final QA, Independent UAT & Product DoD (20 points)

## D.1 Final Build and Automated Test Execution Results

Executed on branch `docs/final-delivery` (verified working tree before commit, database `queueservice_final_verify_test` on PostgreSQL 15):

| Check | Command | Test Files | Passed | Failed | Skipped | Status |
|---|---|---|---|---|---|---|
| **Client Build** | `cd client && npm run build` (`tsc && vite build`) | — | — | — | — | **PASS** (`dist/` built in 1.25s) |
| **Client UI Suite** | `cd client && npm test` (`vitest run`) | `3` (`App.test.tsx`, `operator-counter.test.tsx`, `sprint2.test.tsx`) | **29** | **0** | **0** | **PASS** |
| **Server Build** | `cd server && npm run build` (`tsc`) | — | — | — | — | **PASS** |
| **Server API/DB Suite** | `TEST_DATABASE_URL="postgresql://<USER>:<PASSWORD>@127.0.0.1:5432/queueservice_final_verify_test" npm test -- --reporter=verbose` | `9` (`sprint-1`: 5 files, `sprint-2`: 3 files, `sprint-3`: 1 file) | **77** | **0** | **0** | **PASS** |
| **Total Automated Suite** | Client + Server combined | **12 files** | **106** | **0** | **0** | **106 / 106 PASS** |

- Previous `origin/main` (`cbcbadb`) GitHub Actions CI/CD run [`49008830286`](https://github.com/Patitta-23/TH-018_P9/actions/runs/49008830286) (`2026-12-12T18:15:52Z`) passed `test-and-docker` and `deploy` (`75` server + `28` client tests + Docker build + `smoke_test.py` at `01:19 ICT`). After merging `docs/final-delivery` → `main`, re-record the final CI run ID here: `[PLACEHOLDER: Final CI Run ID]`.

## D.2 Selected Verbatim Automated Test Excerpts

### Excerpt 1 — Domain / Cross-Feature Business Rule (`BR-01` v1.1 Max 2 Active Queues Across Direct & Category Join)
*File:* `server/tests/sprint-1/br01-max-active.test.ts` (`TEST-36 (AC-36)`) — **Result: PASS (included in 77/77 server run)**
```ts
  it("TEST-36 (AC-36): Rejects 3rd active queue via counterId and category with 400 MAX_ACTIVE_QUEUES_REACHED", async () => {
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter2Id });

    const directRes = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter3Id });
    expect(directRes.status).toBe(400);
    expect(directRes.body.code).toBe("MAX_ACTIVE_QUEUES_REACHED");

    const catRes = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ category: "TECHNICAL" });
    expect(catRes.status).toBe(400);
    expect(catRes.body.code).toBe("MAX_ACTIVE_QUEUES_REACHED");

    const activeCount = await prisma.queueTicket.count({
      where: { status: { in: ["WAITING", "IN_SERVICE"] } },
    });
    expect(activeCount).toBe(2);
  });
```

### Excerpt 2 — Access Restriction & State Invariance (`F-08` Skip Auth / Role / Ownership Guard)
*File:* `server/tests/sprint-2/f08-skip.test.ts` (`TEST-21b (AC-21b)`) — **Result: PASS (included in 77/77 server run)**
```ts
  it("TEST-21b (AC-21b): Rejects unauthenticated (401) and forbidden (403) requests without mutating DB state", async () => {
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);

    const unauthRes = await request(app).post(`/api/counters/${counter1Id}/skip`);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.code).toBe("UNAUTHORIZED");

    const otherOpRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator2Cookie);
    expect(otherOpRes.status).toBe(403);
    expect(otherOpRes.body.code).toBe("FORBIDDEN");

    const custRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", customerCookie);
    expect(custRes.status).toBe(403);
    expect(custRes.body.code).toBe("FORBIDDEN");

    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: joinRes.body.ticket.id } });
    expect(persisted.status).toBe("IN_SERVICE");
  });
```

## D.3 Independent UAT (Lab 6 History) & Post-Sprint 2/3 Re-Test Form

1. **Lab 6 Historical UAT Summary:**
   - **Partner Team Under Test (Outgoing Part B):** `TH-059` ("help me" — Sarin Chaiyarat `67070505207`, Tantiyawat Chansiri `67070505216`) — tested their *Money Logger* release `v0.3.0-rc1` (`a56ebe5`) with 5/5 UAT cases passing.
   - **Incoming Findings on `TH-018_P9` (`v1.0.0-sprint1`):** 4 defects reported and fixed in PR `#27` / PR `#28` (`fd43971`): `DEFECT-001` (Public Board on `/`), `DEFECT-002` (`waitingCount`), `DEFECT-003` (`2000ms` poll, 2.4s measured), `DEFECT-004` (clear credentials on logout).
   - **Honesty Disclosure:** Developer and AI automated checks **do not** substitute for independent user acceptance testing. Formal partner re-test sign-off covering `DEFECT-001`–`004` + Sprint 2/3 + Lab 7 (`BR-01` v1.1, `F-06` `AC-38`) on the final deployed Cloud Run URL is still **PENDING** below.

2. **Independent UAT Re-Test Sign-Off Form (To Be Completed by Independent Tester on Live Deployed URL):**
   - **Application URL:** `https://s4ea94b90-4d7hbszvwq-as.a.run.app` | **Tested Release / Commit:** `[PLACEHOLDER: Final main tag/commit]`
   - **Independent Tester Name & Student ID / Role:** `[PLACEHOLDER: e.g., Partner Team TH-059 member — NOT Patitta/Nannaphat/AI]` | **Test Date:** `[PLACEHOLDER: YYYY-MM-DD]`

| UAT Case | Journey / Rule Verified | Expected Result | Actual Result | Status (`PASS`/`FAIL`) |
|---|---|---|---|---|
| **UAT-R1** | Public Board on `/` + Login/Logout (`DEFECT-001`, `004`) | Public board visible without login; logging out clears email/password fields | `[PLACEHOLDER]` | `[ ] PASS / [ ] FAIL` |
| **UAT-R2** | Category Routing & Max 2 Active Queues (`F-09`, `BR-01` v1.1) | Joining by category routes to open counter with fewest waiting; 3rd active queue blocked (`MAX_ACTIVE_QUEUES_REACHED`) | `[PLACEHOLDER]` | `[ ] PASS / [ ] FAIL` |
| **UAT-R3** | Skip `IN_SERVICE`, Call Next, Close Guard & Analytics (`F-08`, `AC-38`, `F-10`) | Close blocked while `IN_SERVICE`; Skip marks `SKIPPED` and allows Call Next; Analytics updates; `avgWaitMinutes` excludes service time | `[PLACEHOLDER]` | `[ ] PASS / [ ] FAIL` |
| **UAT-R4** | Persistence Across Reload & Container Restart / Redeploy | Active ticket / `currentServing` / `SKIPPED` / analytics remain intact after browser reload and Cloud Run instance restart | `[PLACEHOLDER]` | `[ ] PASS / [ ] FAIL` |

## D.4 Defect & Technical Debt Register

*Operational blockers and unfinished verification tasks are separated cleanly from technical debt:*

### D.4.1 Operational Blockers / Remaining Verification Items (Not Technical Debt)
| ID | Category | Severity | Impact | Current Status | Next Action |
|---|---|---|---|---|---|
| **BLK-01** | Cloud SQL Availability | **Critical (Ops)** | Live Cloud Run `/api/ready` returned `503 {"status":"not ready","db":"unreachable"}` at `2026-12-13 13:19 ICT`, blocking live usage & screenshots | Unresolved (DB was up at `01:19 ICT` run `49008830286`, down at `13:19 ICT`) | Start `s4ea94b90-pg` in GCP Console (`cpe-se-course-2026`), re-run `deploy/smoke_test.py` and persistence check |
| **BLK-02** | Independent UAT Re-Test | **Major (QA)** | Post-Sprint 1 features (`F-08`–`F-10`, `BR-01` v1.1, `AC-38`) lack signed independent tester confirmation | Pending (`§D.3` form prepared) | Have independent tester run `UAT-R1`–`R4` on live URL once `BLK-01` is resolved |
| **BLK-03** | Cloud Scheduler Live Execution | **Minor (Ops)** | `deploy/setup-daily-reset-scheduler.sh` is merged, but live `s4ea94b90-daily-reset-trigger` execution log is not yet captured | Pending Cloud Shell run | Run provisioning script in Cloud Shell after `BLK-01` is cleared and trigger once for log |
| **BLK-04** | Open Issues `#34`, `#35` & Final Video | **Major (Delivery)** | Issues `#34`/`#35` await live workflow evidence; co-presented ≤4 min YouTube video not yet recorded | Open | Capture live screenshots, close `#34`/`#35`, record & upload YouTube video (`Anyone with link`) |

### D.4.2 Resolved Defects & True Technical Debt Register
| ID | Type | Severity | Status / Fix Version | Description, Impact & Next Action |
|---|---|---|---|---|
| **DEFECT-001..004** | Lab 6 UAT Defects | Major/Minor | **Resolved** (`PR #27`/`#28` `fd43971`; `waitingCount` live decrement fixed in `docs/final-delivery`) | Fixed public board on `/`, `waitingCount` live update, `2000ms` poll (`2.4s`), and logout credential clear. Needs live re-test confirmation (`BLK-02`). |
| **DEBT-01** | Technical Debt | Low | Open (acceptable for scope) | **`Counter.category` immutability:** No endpoint exists to edit counter category; if added later, historical `QueueTicket` rows would need a `category` snapshot column (`F-09`). |
| **DEBT-02** | Technical Debt | Low | Open | **Legacy `calledAt === null` fallback:** `GET /api/counters/:id/analytics` falls back to `updatedAt` when `calledAt` is null for pre-migration rows (`F-10`). |
| **DEBT-03** | Technical Debt | Low | Open | **UI test mock coverage vs. live E2E:** Client Vitest tests mock `fetch` (fast CI), whereas full UI+API+DB integration relies on Supertest + PostgreSQL plus manual live browser verification. |
| **DEBT-04** | Technical Debt | Low | Open | **Node version skew (CI Node 20 vs. Local Node 24):** Production Docker & CI target Node `20`; local testing used Node `v24.14.0` (keep `.nvmrc` / `engines` aligned if team upgrades Node). |

## D.5 Product Definition of Done Review & Reproducible Setup Summary
- **Sprint 1–3 DoDs:** `docs/sprints/sprint-1/dod.md`, `docs/sprints/sprint-2/dod.md`, and `docs/sprints/sprint-3/dod.md` record all checked engineering gates (contracts, TDD tests, `106/106` passing, peer-reviewed PRs, CI/Docker) and explicitly leave live Cloud SQL / Scheduler / Independent UAT / Final Video unchecked `[ ]` until executed.
- **Reproducible Setup Summary (No Secrets):** See `README.md` and `.env.example` (`DATABASE_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, `PORT`, `NODE_ENV`). Run `docker compose up --build -d` (or `server`: `npm ci && npx prisma generate && npx prisma migrate deploy && npx prisma db seed && npm run build && npm test`; `client`: `npm ci && npm run build && npm test`).

---

# Part E — Demonstration Video Plan (10 points | Maximum 4 Minutes)

> **Format Conflict Note Resolved:** The Final Delivery rubric header and §3.5 strictly enforce **Maximum 4 minutes** (page 2 mentions 10 minutes as a generic upper bound, overridden by §3.5 *"10 points | Maximum 4 minutes"*). Therefore, this script is strictly timed to **3m 50s (≤ 4 minutes)**.  
> **Co-Presentation Requirement:** **Patitta Daensikaew (`67070505221`)** and **Nannaphat Kaenphanao (`67070505219`)** must present **together** (side-by-side in person or co-presenting on the same live screen session — *not* working separately across split remote call recording tiles).

## E.1 Video Access & Metadata
- **Video Title:** `CPE 334 Final Delivery — Queue and Service Management System (TH-018_P9)`
- **YouTube Link (Anyone with link):** `[PLACEHOLDER: Paste YouTube URL here after recording & uploading]`
- **Assessed Deployed Version:** `https://s4ea94b90-4d7hbszvwq-as.a.run.app` (`[PLACEHOLDER: Final main commit SHA / digest]`)

## E.2 Script, Shot List & Timestamp Index (Total Target: 3:50)

| Timestamp | Segment | Speaker(s) | Visual / Screen Action | Spoken Points (Concise Script) |
|---|---|---|---|---|
| **0:00 – 0:30** | **1. Introduction** | Both (Patitta + Nannaphat together) | Show Title slide / live Public Board at `https://s4ea94b90-4d7hbszvwq-as.a.run.app` + `/api/health` | Introduce Patitta (67070505221) & Nannaphat (67070505219), Team TH-018_P9, Queue & Service Management System, and the live Cloud Run version/commit. |
| **0:30 – 1:35** | **2. Customer Journey & Persistence** | Nannaphat drives, Patitta narrates rules | Public board (logged out) → Login `customer1@test.com` → Filter category `BILLING` & click **Join Best Counter** (`F-09`) → Join second counter → **Browser hard refresh (`Cmd+R`)** showing ticket & queue numbers persist from PostgreSQL | Demonstrate Sprint 1–2 customer flow: category auto-routing (`F-09`), persistent ticket state across page reload (and cite DB survival across container restart), then cancel 1 ticket (`F-03`). |
| **1:35 – 2:35** | **3. Operator Lifecycle, Skip & Analytics** | Patitta drives, Nannaphat explains | Login `operator1@test.com` (Window 2) → Call Next (`IN_SERVICE`) → Click **Skip / No-Show** (`F-08`) → Call Next again → Mark Served → Point to **Today's Analytics** (`F-10`: Served/Skipped counts & `Avg Wait` using `calledAt - createdAt`) | Demonstrate Operator workflow spanning Sprints 1–3: `IN_SERVICE -> SKIPPED` clears `BR-03` so the next customer is served and wait-time analytics exclude service duration. |
| **2:35 – 3:25** | **4. Business Rule & Forbidden / Rejected Case** | Both | (a) Customer joins 2 counters then tries 3rd → rejected `400 MAX_ACTIVE_QUEUES_REACHED` (`BR-01` v1.1);<br>(b) Operator attempts **Close Counter** while `IN_SERVICE` → disabled UI + `curl` / API check showing `400 CUSTOMER_IN_SERVICE` (`AC-38`);<br>(c) `curl` / DevTools showing `403 FORBIDDEN` when `operator2` calls `/skip` on Counter A (`BR-04`) | Prove backend enforcement (not just UI hiding): 3rd queue rejected, closing counter while serving rejected, and cross-operator access blocked with `403`. |
| **3:25 – 3:50** | **5. Closing & Known Limitations** | Both together | Summary slide: `106/106` tests passing, CI/CD + Cloud Run + limitations | Summarize complete Sprints 1–3 delivery (`106/106` automated tests), honest known limitations (`Counter.category` immutable via UI, Cloud Scheduler provisioning/run status, UAT status), and close. |

---

# Appendices (Full Specifications Embedded Inside Final PDF)

## Appendix 1 — Complete Final Software Requirements Specification (`docs/srs.md` v3.0)

# Part A — Software Requirements Specification (SRS)

> **Points:** 10 | **Artifact:** `docs/srs.md`  
> **Revision:** v3.0 (Updated for Final Project Delivery — Integrated Sprints 1–3 + Lab 7 & Final Hardening)

---

## A.1 Stakeholder Problem & Context

**Problem:**
ธุรกิจและหน่วยบริการหลายแห่ง (เช่น คลินิก หน่วยงานบริการ ศูนย์บริการ) ยังใช้ระบบคิวแบบ manual ซึ่งไม่มีประสิทธิภาพ ลูกค้าต้องรอโดยไม่รู้ว่าต้องรอนานแค่ไหน และเจ้าหน้าที่ไม่มีเครื่องมือจัดการคิว สถิติการให้บริการ หรือแยกหมวดหมู่บริการอย่างเป็นระบบ

**Chosen Context:**
ระบบจัดการคิวและบริการออนไลน์สำหรับ service counter ที่มีหลาย counter และหลาย service category ผู้ใช้งาน login ผ่าน web browser เพื่อดำเนินการตามสิทธิ์ของตน (พร้อมกระดานคิวสาธารณะที่ไม่ต้อง login)

---

## A.2 Actors and Responsibilities

| Actor | Description | Key Responsibilities |
|-------|-------------|---------------------|
| **Customer** | ผู้ใช้ที่มาขอรับบริการ | Join queue (by counter or category), view queue position, cancel WAITING ticket |
| **Operator** | เจ้าหน้าที่ประจำ counter | Open/close counter, call next customer, mark served, skip no-show (`IN_SERVICE`), trigger daily reset, view counter analytics |
| **Visitor (Unauthenticated)** | ผู้เยี่ยมชมทั่วไป | View public queue board (`/api/board` on `/`) |
| **Scheduler (System)** | Cloud Scheduler / Cloud Run Job | Trigger daily UTC queue reset (`resetDailyQueues`) at `00:00 UTC` |

---

## A.3 Product Scope

**In scope (Sprint 1 — Released & Maintained through Lab 6/7):**
- Customer and Operator authentication (login / logout) via JWT HTTP-only cookie (`DEFECT-004` form reset)
- Customer: join an open queue (up to 2 active queues per `BR-01` v1.1), view active tickets + position, cancel WAITING ticket
- Operator: open/close assigned counter (blocked if `IN_SERVICE` per `AC-38`), call next customer, mark current customer as served
- Public queue board displayed on `/` for unauthenticated visitors and authenticated users (`DEFECT-001`)
- Role-based access control and counter ownership enforced at API level

**In scope (Sprint 2 — Core Expansion, Integrated on `main`):**
- **F-08:** Operator skip / no-show handling (`POST /api/counters/:id/skip`, `SKIPPED` status)
- **F-09:** Queue category routing (`Counter.category`, board category filter, auto-routing to open counter with fewest waiting tickets)
- **BR-05:** Daily queue number reset (lazy UTC rollover on join, explicit operator `/reset-daily`, `FOR UPDATE` row locking, scheduled Cloud Run Job script)

**In scope (Sprint 3 — Completed & Integrated on `main`):**
- **F-10:** Operator analytics dashboard (`GET /api/counters/:id/analytics` with `servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, and `avgWaitMinutes` computed from `calledAt - createdAt`)
- **Infra:** Multi-stage Docker packaging, GitHub Actions CI/CD, GCP Cloud Run + Cloud SQL deployment, and Cloud Scheduler provisioning script (`deploy/setup-daily-reset-scheduler.sh`)

**Explicit exclusions:**
- Admin role (managing operators / users)
- Self-registration and password recovery
- SMS/email notifications
- Payment integration
- Multi-branch / multi-location support
- Mobile native application (web only)
- Appointment pre-booking (walk-in queue only)

---

## A.4 Functional Requirements (FR)

| ID | Requirement | Priority | Sprint |
|----|-------------|----------|--------|
| **FR-01** | A Customer can join an open service queue and receive a ticket with a unique queue number | Must | Sprint 1 |
| **FR-02** | A Customer can view their current queue position and the currently-serving number | Must | Sprint 1 |
| **FR-03** | A Customer can cancel their active WAITING ticket | Must | Sprint 1 |
| **FR-04** | An Operator can call the next customer in queue (advance serving number and record `calledAt`) | Must | Sprint 1 (updated S3) |
| **FR-05** | An Operator can mark the current customer as served/completed | Must | Sprint 1 |
| **FR-06** | An Operator can open or close their assigned service counter; closing is blocked (`400 CUSTOMER_IN_SERVICE`) while a customer is `IN_SERVICE` | Must | Sprint 1 / Final |
| **FR-07** | The system displays currently-serving numbers on a public board on `/` (no login required) | Must | Sprint 1 (fixed Lab 6) |
| **FR-08** | An Operator can skip an unresponding `IN_SERVICE` customer (`SKIPPED`), freeing the counter to call next | Must | Sprint 2 |
| **FR-09** | A Customer can filter counters by service category and join via category-based auto-routing (least waiting queue) | Must | Sprint 2 |
| **FR-10** | An Operator can view daily queue analytics (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, `avgWaitMinutes`) for their counter | Should | Sprint 3 |

---

## A.5 Business Rules (BR)

| ID | Rule | Sprint |
|----|------|--------|
| **BR-01** | A Customer **cannot** join the same queue if they already have an active (`WAITING` or `IN_SERVICE`) ticket for that counter (`DUPLICATE_TICKET`), and **cannot** hold more than **2 active queues simultaneously** across all counters (`MAX_ACTIVE_QUEUES_REACHED`) | Sprint 1 / Lab 7 v1.1 |
| **BR-02** | A Customer **cannot** join a queue whose counter status is `CLOSED` | Sprint 1 |
| **BR-03** | An Operator **cannot** call the next customer while the current customer is still `IN_SERVICE` | Sprint 1 |
| **BR-04** | An Operator can only manage and view analytics for the counter assigned to them; acting on another operator's counter returns `403 FORBIDDEN` | Sprint 1–3 |
| **BR-05** | Queue numbers reset to `1` (`currentServing = 0`) per counter at the start of each UTC service day; leftover active tickets are archived as `CANCELLED`. Same-day cancellations do not reuse numbers. | Sprint 2 |

> **Team Scope Revision Note (2026-11-29):** On `F-08` (Skip/No-show), the team confirmed retaining skipping the currently `IN_SERVICE` ticket (rather than `WAITING`) so an operator can clear an absent called customer and immediately advance the queue (formal TA/course scope approval is tracked separately).

---

## A.6 Non-Functional Requirements (NFR)

| ID | Requirement | Measurable Target | Verification Method | Sprint |
|----|-------------|-------------------|---------------------|--------|
| **NFR-01** | Queue status freshness | Serving number / `IN_SERVICE` status visible to customer within ≤ 3 seconds of operator calling next | `2000ms` polling interval + Lab 6 UAT re-test (2.4s measured) | Sprint 1 (fixed Lab 6) |
| **NFR-02** | Unauthenticated request rejection | An unauthenticated request to any `/api/*` protected endpoint returns HTTP `401` without returning private data | Automated API tests (`TEST-04`, `TEST-33`, etc.) | Sprint 1–3 |
| **NFR-03** | Role-based access enforcement | A Customer request to an Operator-only endpoint returns HTTP `403` | Automated API tests (`TEST-05`, `TEST-21`, `TEST-29`, `TEST-33`) | Sprint 1–3 |
| **NFR-04** | Queue allocation concurrency safety | Simultaneous joins on the same counter serialize via `FOR UPDATE` row locking without duplicate `queueNumber` or duplicate active tickets | Automated concurrency tests (`REG-S2-02`, `REG-S2-04`) | Sprint 2 |

---

## A.7 Assumptions & Design Decisions

| # | Type | Description | Resolution |
|---|------|-------------|------------|
| 1 | Assumption | Each Operator is assigned to exactly one counter | Encoded in data model: `Counter.operatorId` unique FK |
| 2 | Decision | Use JWT (stateless) stored in HTTP-only cookie | Simplifies API testing; prevents XSS token theft |
| 3 | Decision | Queue number is a sequential integer per counter per UTC day | Never reuses cancelled numbers within the same UTC day (`REG-S2-01`) |
| 4 | Assumption | Seed accounts are sufficient (no self-registration required) | Seeded idempotently via `prisma/seed.ts` |
| 5 | Decision | Customer may hold active tickets at **up to 2** different counters simultaneously (revised in Lab 7 from unlimited) | BR-01 checks per-counter duplicate (`(customerId, counterId)`) AND global cap (`COUNT(*) < 2` where `status IN ('WAITING', 'IN_SERVICE')`) |
| 6 | Decision | Business rules enforced in API layer inside Prisma transactions | `SELECT ... FOR UPDATE` on Counter row serializes allocation & daily rollover |
| 7 | Decision | `avgWaitMinutes` uses `calledAt - createdAt` | Isolates queue wait time from service duration (`updatedAt - calledAt`); falls back to `updatedAt` only for legacy rows (`Issue #33`) |

---

## Appendix 2 — Complete Final Feature Inventory (`docs/features.md` v3.0)

# Part B — Feature Inventory

> **Points:** 10 (combined with traceability.md) | **Artifact:** `docs/features.md`  
> **Revision:** v3.0 (Updated for Final Project Delivery — Sprints 1–3 + Lab 7 Revisions)

---

## Feature List

| ID | Feature | Description | Key Business Rules | Dependencies | Planned Sprint | Status |
|----|---------|-------------|-------------------|--------------|----------------|--------|
| **F-01** | Join Queue | Customer joins an open counter queue and receives a `WAITING` ticket with a unique sequential queue number | BR-01 (v1.1 max 2 active), BR-02, BR-05 | F-04 (auth), counter OPEN | Sprint 1 / Lab 7 | ✅ Implemented, Reviewed & Integrated on `main` (`759118e`); independent UAT re-test for v1.1 pending |
| **F-02** | View Queue Status | Customer views active tickets, current serving number, and position (`People ahead`); auto-refreshes every 2s | NFR-01 | F-01 | Sprint 1 / Lab 6 | ✅ Released & Verified (`fd43971`..`main`) |
| **F-03** | Cancel Queue Ticket | Customer cancels their own `WAITING` ticket; number is not reused on the same service day; cross-user cancel rejected (`TEST-13b`) | Cannot cancel `IN_SERVICE`; Ownership | F-01 | Sprint 1 | ✅ Released & Verified (`8fe4ee8`..`main`) |
| **F-04** | Authentication (Login / Logout) | Login and logout for Customer and Operator; JWT issuance via HTTP-only cookie; clears form credentials on logout | NFR-02, NFR-03 | — | Sprint 1 / Lab 6 | ✅ Released & Verified (`fd43971`..`main`) |
| **F-05** | Operator — Call Next / Mark Served | Operator calls next customer (records `calledAt`, advances `currentServing`, updates `waitingCount`); marks `IN_SERVICE` ticket as `SERVED` | BR-03, BR-04 | F-04, F-06 | Sprint 1 / Lab 6 | ✅ Released & Verified (`dc2f10b`..`main`) |
| **F-06** | Operator — Open / Close Counter | Operator opens or closes their assigned counter; closing is blocked (`400 CUSTOMER_IN_SERVICE`) while a ticket is `IN_SERVICE` (`AC-38`) | BR-04, AC-38 | F-04 | Sprint 1 / Final | ✅ Implemented, Reviewed & Integrated on `main` (`cbcbadb`); independent UAT re-test pending |
| **F-07** | Public Queue Board | Displays all counters, statuses, and serving numbers on `/` for unauthenticated visitors and logged-in users | — | F-05, F-06 | Sprint 1 / Lab 6 | ✅ Released & Verified (`fd43971`..`main`) |
| **F-08** | Skip / No-show | Operator marks the current `IN_SERVICE` ticket as `SKIPPED` so the next customer can be called; skipped customer may rejoin | BR-04, Scope Rev (`2026-11-29`) | F-05 | Sprint 2 | ✅ Implemented, Reviewed & Integrated on `main` (`0430d23`); live deploy check & `#34` close pending DB availability |
| **F-09** | Queue Category Routing | Counter carries a `category`; customers filter board by category and auto-join OPEN counter with fewest waiting tickets (tie-break: lowest ID) | BR-01, BR-02 | F-01, F-07 | Sprint 2 | ✅ Implemented, Reviewed & Integrated on `main` (`0430d23`); live deploy check & `#35` close pending DB availability |
| **BR-05** | Daily Queue Number Reset | Automatic UTC daily rollover on join, explicit operator `POST /api/counters/:id/reset-daily`, and scheduled `daily-reset-job` (`0 0 * * * UTC`) | BR-04, BR-05, NFR-04 | F-01, F-05 | Sprint 2 | ✅ Implemented, Reviewed & Integrated on `main` (`0430d23`); GCP Cloud Scheduler live execution pending |
| **F-10** | Operator Analytics Dashboard | Operator views daily `servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, and `avgWaitMinutes` (`calledAt - createdAt`) | BR-04 | F-05, F-08, BR-05 | Sprint 3 | ✅ Implemented, Reviewed & Integrated on `main` (`0430d23`); live deploy check pending DB availability |

---

## Feature Dependencies

```
F-04 (Auth)
  ├── F-01 (Join Queue, BR-01 v1.1 max 2) ◄── F-09 (Category Routing)
  │     ├── F-02 (View Status)
  │     └── F-03 (Cancel Ticket)
  ├── F-05 (Call Next / Serve) ──► F-08 (Skip / No-show)
  │                             └── F-10 (Operator Analytics)
  ├── F-06 (Open / Close Counter + Close Guard AC-38)
  │     └── F-07 (Public Board) ◄── F-09 (Category Filter)
  └── BR-05 (Daily Reset: lazy + manual + Cloud Scheduler job)
```

---

## Sprint Coverage

| Sprint | Features | Goal | Status |
|--------|---------|------|--------|
| **Sprint 1** | F-01..F-07 (+ Lab 6 fixes & Lab 7 BR-01/F-06 revisions) | Core vertical slice with auth, queue management, and role enforcement | ✅ Released (`v1.0.0-sprint1`), maintained (`fd43971`, `759118e`, `cbcbadb`) |
| **Sprint 2** | F-08 (Skip/No-show), F-09 (Queue category routing), BR-05 (Daily reset & concurrency) | Core domain expansion | ✅ Integrated on `main` (`0430d23`); final live GCP & UAT checks pending Cloud SQL availability |
| **Sprint 3** | F-10 (Analytics + wait-time fix), Docker, CI/CD, GCP deployment | Remaining features, hardening, and production delivery | ✅ Code/CI/Docker/Deploy pipeline on `main` (`cbcbadb`); live Cloud SQL `s4ea94b90-pg` recovery & scheduler check pending |

---

## Appendix 3 — Complete Final System-Level SDS (`docs/system-sds.md` v3.0)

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

---

## Appendix 4 — Complete Feature Contracts, AC, STS & DoDs (`docs/sprints/`)

### 4.1 F-01 Join Queue (`docs/sprints/sprint-1/F-01-join-queue.md`)
# Part E — Feature Engineering Contract: F-01 Join Queue

> **Sprint 1** | Linked: FR-01, BR-01, BR-02 | File: `docs/sprints/sprint-1/F-01-join-queue.md`
> Version history: v1.0 — initial contract (before implementation); v1.1 — Lab 7 Option A `BR-01` revision (max 2 active queues per customer)

---

## Feature Description

Customer selects an open counter and joins its queue.
System creates a `QueueTicket` with status `WAITING` and assigns the next sequential queue number.

**Linked requirements:** FR-01, BR-01 (no duplicate), BR-02 (no closed counter)

---

## UI Behavior

- Customer Dashboard shows a table of all counters with status (OPEN/CLOSED) and current serving number
- "Join" button is **disabled** (UI hint) for CLOSED counters, when customer already has an active ticket at that counter, or when customer already holds **2 active tickets** across all counters (`MAX_ACTIVE_QUEUES = 2`)
- When customer holds 2 active tickets, display a clear limit notice (e.g., "Maximum 2 active queues reached")
- Server enforces these rules regardless of UI state
- On success: success banner showing queue number; ticket info panel updates
- On failure: error banner with server error message

---

## API Specification

### POST /api/queues/join
```
Request:  { counter_id: number }

Response 201:
  { "ticket": { "id": number, "queueNumber": number, "status": "WAITING",
                "customerId": number, "counterId": number, "createdAt": string } }

Response 400 (BR-01): { "error": "You already have an active ticket for this queue",
                        "code": "DUPLICATE_TICKET" }
Response 400 (BR-01, v1.1): { "error": "Maximum of 2 active queues reached",
                              "code": "MAX_ACTIVE_QUEUES_REACHED" }
Response 400 (BR-02): { "error": "Counter is closed", "code": "COUNTER_CLOSED" }
Response 400:          { "error": "counter_id is required", "code": "MISSING_FIELDS" }
Response 401:          { "error": "Unauthorized",           "code": "UNAUTHORIZED" }
Response 403:          { "error": "Forbidden",              "code": "FORBIDDEN" }
Response 404:          { "error": "Counter not found",      "code": "COUNTER_NOT_FOUND" }
```

---

## Data

**Queue number assignment:**
```sql
SELECT MAX(queueNumber) FROM QueueTicket WHERE counterId = :id
-- next = MAX + 1 (or 1 if no tickets exist)
```

**BR-01 duplicate check:**
```sql
SELECT * FROM QueueTicket
WHERE customerId = :cid AND counterId = :counterId
AND status IN ('WAITING', 'IN_SERVICE')
LIMIT 1
```

**BR-01 global active queue cap (v1.1, Lab 7):**
```sql
SELECT COUNT(*) FROM QueueTicket
WHERE customerId = :cid
AND status IN ('WAITING', 'IN_SERVICE')
-- If count >= 2 -> reject with 400 MAX_ACTIVE_QUEUES_REACHED
```

---

## Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-06** | Customer joins an open counter with no existing active ticket | 201; ticket created with `status: WAITING` and unique `queueNumber` |
| **AC-07** | Customer joins same counter with existing WAITING ticket (BR-01) | 400 `DUPLICATE_TICKET`; no second ticket stored in DB |
| **AC-07b** | Customer joins a **different** counter (no existing ticket there) | 201; allowed — BR-01 is per-counter |
| **AC-08** | Customer joins a CLOSED counter (BR-02) | 400 `COUNTER_CLOSED` |
| **AC-35** | Customer with 1 active ticket joins a different OPEN counter (BR-01 v1.1) | 201; 2nd active ticket created |
| **AC-36** | Customer with 2 active tickets attempts to join a 3rd OPEN counter via `counterId` or `category` (BR-01 v1.1) | 400 `MAX_ACTIVE_QUEUES_REACHED`; DB remains at 2 active tickets |
| **AC-37** | Customer with 2 active tickets has 1 ticket transition to `CANCELLED`, `SERVED`, or `SKIPPED`, then joins another OPEN counter | 201; allowed again once active count < 2 |

---

## Software Test Specification (STS)

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Result |
|---------|-----------|-------|---------------------|--------|-----------------|
| TEST-06 | AC-06 | Integration (API) | Customer logged in; counter OPEN; no existing ticket | POST `/api/queues/join` `{ counter_id: 1 }` | 201; `QueueTicket` row created with `status: WAITING` |
| TEST-07 | AC-07 | Integration (API) | Customer has WAITING ticket for counter 1 | POST `/api/queues/join` `{ counter_id: 1 }` | 400 `DUPLICATE_TICKET`; DB still has 1 active ticket |
| TEST-07b | AC-07b | Integration (API) | Customer has ticket for counter 1 only | POST `/api/queues/join` `{ counter_id: 2 }` (OPEN) | 201; second ticket created for different counter |
| TEST-08 | AC-08 | Integration (API) | Counter status = CLOSED | POST `/api/queues/join` `{ counter_id: 1 }` | 400 `COUNTER_CLOSED` |
| TEST-35 | AC-35 | Integration (API) | Customer has 1 active ticket on Counter 1; Counter 2 OPEN | POST `/api/queues/join` `{ counterId: 2 }` | 201; 2 active tickets persisted |
| TEST-36 | AC-36 | Integration (API) | Customer has 2 active tickets (Counters 1 & 2); Counter 3 OPEN | POST `/api/queues/join` `{ counterId: 3 }` or `{ category }` | 400 `MAX_ACTIVE_QUEUES_REACHED`; DB still has 2 active tickets |
| TEST-37 | AC-37 | Integration (API) | Customer has 2 active tickets; 1 becomes `CANCELLED` / `SERVED` / `SKIPPED` | POST `/api/queues/join` `{ counterId: 3 }` | 201; new ticket created (active count returns to 2) |

**Test files:** `server/tests/sprint-1/queues.test.ts` (`TEST-06`–`TEST-08`) and `server/tests/sprint-1/br01-max-active.test.ts` (`TEST-35`–`TEST-37`)

> **TDD note:** TEST-07 was written first (expected to fail), then BR-01 check added to route handler (now passes). Commit sequence visible in Git history.

---

### 4.2 F-02 & F-03 View Status & Cancel (`docs/sprints/sprint-1/F-02-F-03-queue-status.md`)
# Part E — Feature Engineering Contract: F-02 View Queue Status & F-03 Cancel Ticket

> **Sprint 1** | F-02: FR-02, FR-07, NFR-01 | F-03: FR-03 | File: `docs/sprints/sprint-1/F-02-F-03-queue-status.md`
> Version history: v1.0 — initial contract (before implementation)

---

## F-02: View Queue Status

### Feature Description

Customer views their active ticket details: queue number, counter name, current serving number, and their position (how many WAITING tickets are ahead of them).

A public queue board also shows all counters and their current serving numbers — accessible without login.

**Linked requirements:** FR-02, FR-07, NFR-01

### UI Behavior

- Customer dashboard shows "My Queue Ticket" panel:
  - Queue number (large, prominent)
  - Counter name and status badge
  - Current serving number
  - Number of people ahead
  - Cancel button (visible only when status = WAITING)
- Refresh button on counter table updates the board
- If no active ticket: show "No active ticket. Join a queue below."

### API Specification

#### GET /api/queues/my-ticket
```
Response 200:
  { "ticket": { "id": number, "queueNumber": number, "status": string,
                "counter": { "id": number, "name": string, "currentServing": number } },
    "position": number }   ← count of WAITING tickets with queueNumber < mine

Response 401: { "error": "Unauthorized",    "code": "UNAUTHORIZED" }
Response 403: { "error": "Forbidden",       "code": "FORBIDDEN" }
Response 404: { "error": "No active ticket","code": "NO_ACTIVE_TICKET" }
```

#### GET /api/board (public, no auth required)
```
Response 200:
  { "counters": [{ "id": number, "name": string,
                   "status": "OPEN"|"CLOSED", "currentServing": number }] }
  Note: operatorId is NOT included (private data excluded)
```

### Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-09** | Customer with active ticket views status | 200; correct `queueNumber`, `currentServing`, `position` |
| **AC-10** | Customer with no active ticket requests status | 404 `NO_ACTIVE_TICKET` |
| **AC-11** | Anyone views public board (no cookie) | 200; counter array; no `operatorId` or private data |

### Software Test Specification (STS)

| Test ID | Linked AC | Level | Precondition | Action | Expected Result |
|---------|-----------|-------|-------------|--------|-----------------|
| TEST-09 | AC-09 | Integration (API) | Customer has WAITING ticket #2; ticket #1 also WAITING (ahead) | GET `/api/queues/my-ticket` | 200; `position: 1` |
| TEST-10 | AC-10 | Integration (API) | No active ticket for customer | GET `/api/queues/my-ticket` | 404 `NO_ACTIVE_TICKET` |
| TEST-11 | AC-11 | Integration (API) | No cookie | GET `/api/board` | 200; counters array; no `operatorId` |

**Test file:** `server/tests/sprint-1/queues.test.ts`

---

## F-03: Cancel Queue Ticket

### Feature Description

Customer cancels their own WAITING ticket. IN_SERVICE tickets cannot be cancelled.
Ticket status changes to CANCELLED; counter's queue continues unaffected.

**Linked requirements:** FR-03

### API Specification

#### DELETE /api/queues/my-ticket
```
Response 200: { "message": "Ticket cancelled" }

Response 400: { "error": "Cannot cancel a ticket that is in service",
               "code": "TICKET_IN_SERVICE" }
Response 401: { "error": "Unauthorized",    "code": "UNAUTHORIZED" }
Response 404: { "error": "No active ticket","code": "NO_ACTIVE_TICKET" }
```

### Data

```sql
UPDATE QueueTicket SET status = 'CANCELLED' WHERE id = :id
```

### Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-12** | Customer cancels their WAITING ticket | 200; ticket `status = CANCELLED` in DB |
| **AC-13** | Customer tries to cancel IN_SERVICE ticket | 400 `TICKET_IN_SERVICE`; ticket status unchanged |

### Software Test Specification (STS)

| Test ID | Linked AC | Level | Precondition | Action | Expected Result |
|---------|-----------|-------|-------------|--------|-----------------|
| TEST-12 | AC-12 | Integration (API) | Customer has WAITING ticket | DELETE `/api/queues/my-ticket` | 200; DB row `status = CANCELLED` |
| TEST-13 | AC-13 | Integration (API) | Customer ticket is IN_SERVICE | DELETE `/api/queues/my-ticket` | 400 `TICKET_IN_SERVICE`; unchanged |

**Test file:** `server/tests/sprint-1/queues.test.ts`

---

### 4.3 F-04 Authentication (`docs/sprints/sprint-1/F-04-auth.md`)
# Part E — Feature Engineering Contract: F-04 Authentication

> **Sprint 1** | Linked: NFR-02, NFR-03 | File: `docs/sprints/sprint-1/F-04-auth.md`
> Version history: v1.0 — initial contract (before implementation)

---

## Feature Description

Provides login and logout for both Customer and Operator roles.
On success, issues a JWT stored in an HTTP-only cookie.
All protected API routes require a valid token; role guards restrict access by role.

**Linked requirements:** NFR-02 (401 on unauthenticated), NFR-03 (403 on wrong role)

---

## UI Behavior

- `/` renders a login form with email + password fields
- On success: redirect to Customer or Operator dashboard based on role
- On failure: show inline `alert-danger` with error message
- Logout button appears in nav on all authenticated pages
- Clicking Logout: calls `POST /api/auth/logout` → clears cookie → shows login form

---

## API Specification

### POST /api/auth/login
```
Request:  { email: string, password: string }

Response 200:
  Set-Cookie: token=<jwt>; HttpOnly; Max-Age=86400
  { "user": { "id": number, "email": string, "role": "CUSTOMER" | "OPERATOR" } }

Response 400: { "error": "Email and password required", "code": "MISSING_FIELDS" }
Response 401: { "error": "Invalid credentials",          "code": "INVALID_CREDENTIALS" }
```

### POST /api/auth/logout
```
Response 200:
  Set-Cookie: token=; Max-Age=0   ← clears cookie
  { "message": "Logged out" }
```

### GET /api/auth/me
```
Response 200: { "id": number, "email": string, "role": string }
Response 401: { "error": "Unauthorized", "code": "UNAUTHORIZED" }
```

---

## Data

No schema change — uses existing `User` table (`email`, `passwordHash`, `role`).
Password comparison uses `bcrypt.compare()` (cost factor 12 at seed time).

---

## Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-01** | Valid Customer credentials | HTTP 200, JWT cookie set, `role: CUSTOMER` returned |
| **AC-01b** | Valid Operator credentials | HTTP 200, JWT cookie set, `role: OPERATOR` returned |
| **AC-02** | Wrong password | HTTP 401, no cookie set, no private data in body |
| **AC-03** | Logout after login | Cookie cleared; subsequent `GET /api/auth/me` returns 401 |
| **AC-04** | No cookie → protected endpoint | HTTP 401 `UNAUTHORIZED`, no private data (NFR-02) |
| **AC-05** | Customer role → Operator endpoint | HTTP 403 `FORBIDDEN` (NFR-03) |

---

## Software Test Specification (STS)

| Test ID | Linked AC | Level | Precondition / Input | Action | Expected Result |
|---------|-----------|-------|---------------------|--------|-----------------|
| TEST-01 | AC-01 | Integration (API) | Seeded `customer1@test.com` exists | POST `/api/auth/login` with correct credentials | 200; `Set-Cookie` present; `role: CUSTOMER` |
| TEST-01b | AC-01b | Integration (API) | Seeded `operator1@test.com` exists | POST `/api/auth/login` with operator credentials | 200; `role: OPERATOR` |
| TEST-02 | AC-02 | Integration (API) | Seeded account exists | POST `/api/auth/login` with wrong password | 401; no `Set-Cookie`; body has no `user` or `passwordHash` |
| TEST-03 | AC-03 | Integration (API) | Logged-in customer | POST `/api/auth/logout` → GET `/api/auth/me` | logout: 200 + cookie cleared; me: 401 |
| TEST-04 | AC-04 | Integration (API) | No cookie | GET `/api/queues/my-ticket` | 401 `UNAUTHORIZED` |
| TEST-05 | AC-05 | Integration (API) | Logged in as Customer | POST `/api/counters/1/next` | 403 `FORBIDDEN` |

**Test file:** `server/tests/sprint-1/auth.test.ts`

---

### 4.4 F-05 & F-06 Operator Management (`docs/sprints/sprint-1/F-05-F-06-operator.md`)
# Part E — Feature Engineering Contract: F-05 & F-06 Operator Counter Management

> **Sprint 1** | Linked: FR-04, FR-05, FR-06, BR-03, BR-04 | File: `docs/sprints/sprint-1/F-05-F-06-operator.md`
> Version history: v1.0 — initial contract (before implementation); v1.1 — F-06 Close Counter Guard (`AC-38`, `400 CUSTOMER_IN_SERVICE`)

---

## F-06: Open / Close Counter

### Feature Description

Operator opens or closes their assigned counter.
When OPEN, customers can join the queue.
When CLOSED, new joins are rejected (BR-02 in F-01).

**Linked requirements:** FR-06, BR-04

### UI Behavior

- Operator Dashboard shows current counter name and status badge
- "Open Counter" button when status = CLOSED → calls PATCH with `{ status: "OPEN" }`
- "Close Counter" button when status = OPEN → calls PATCH with `{ status: "CLOSED" }`
- "Call Next" and "Mark Served" buttons disabled when counter is CLOSED
- Success banner shows new status after update

### API Specification

#### PATCH /api/counters/:id/status
```
Request:  { status: "OPEN" | "CLOSED" }

Response 200:
  { "counter": { "id": number, "status": "OPEN" | "CLOSED" } }

Response 400 (F-06 Guard): { "error": "Cannot close counter while a customer is in service", "code": "CUSTOMER_IN_SERVICE" }
Response 400: { "error": "status must be OPEN or CLOSED", "code": "INVALID_STATUS" }
Response 403: { "error": "Not your counter",              "code": "FORBIDDEN" }   ← BR-04
Response 404: { "error": "Counter not found",             "code": "COUNTER_NOT_FOUND" }
```

### Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-14** | Operator opens their own counter | 200; `counter.status = OPEN`; DB updated |
| **AC-18** | Operator acts on another operator's counter (BR-04) | 403 `FORBIDDEN` |
| **AC-38** | Operator attempts to close counter while a customer is `IN_SERVICE` (F-06 Guard) | 400 `CUSTOMER_IN_SERVICE`; counter remains `OPEN` |

---

## F-05: Call Next Customer & Mark Served

### Feature Description

**Call Next:** Operator advances the queue by calling the next WAITING customer.
The ticket becomes IN_SERVICE and `counter.currentServing` increments.
Cannot call next if a customer is already IN_SERVICE (BR-03).

**Mark Served:** Operator marks the current IN_SERVICE customer as SERVED.
After marking served, the operator can call the next customer.

**Linked requirements:** FR-04, FR-05, BR-03, BR-04

### UI Behavior

- "📢 Call Next Customer" button: enabled only when counter is OPEN
  - On success: banner shows "Now serving #N"
  - On failure (BR-03): banner shows "Current customer not yet served"
- "✅ Mark as Served" button: enabled only when counter is OPEN
  - On success: banner shows "Ticket marked as SERVED"

### API Specification

#### POST /api/counters/:id/next
```
Response 200:
  { "ticket": { "id": number, "queueNumber": number, "status": "IN_SERVICE", ... } }

Response 400 (BR-03): { "error": "Current customer not yet served",
                        "code": "CUSTOMER_IN_SERVICE" }
Response 403 (BR-04): { "error": "Not your counter", "code": "FORBIDDEN" }
Response 404:          { "error": "No waiting customers", "code": "QUEUE_EMPTY" }
```

#### POST /api/counters/:id/serve
```
Response 200:
  { "ticket": { "id": number, "status": "SERVED" } }

Response 403 (BR-04): { "error": "Not your counter", "code": "FORBIDDEN" }
Response 404:          { "error": "No customer in service", "code": "NO_IN_SERVICE" }
```

### Data

**Call Next — atomic transaction:**
```
prisma.$transaction([
  queueTicket.update(nextTicket.id → status: IN_SERVICE),
  counter.update(id → currentServing: nextTicket.queueNumber)
])
```

Using `$transaction` ensures `currentServing` and ticket status stay consistent under concurrent requests.

### Acceptance Criteria

| AC ID | Scenario | Expected Outcome |
|-------|----------|-----------------|
| **AC-15** | Operator calls next with WAITING customers; no IN_SERVICE exists | 200; ticket → IN_SERVICE; `currentServing` incremented |
| **AC-16** | Operator calls next while one is already IN_SERVICE (BR-03) | 400 `CUSTOMER_IN_SERVICE`; queue unchanged |
| **AC-17** | Operator marks current IN_SERVICE customer as served | 200; ticket → SERVED |
| **AC-18** | Operator acts on another operator's counter (BR-04) | 403 `FORBIDDEN` (covers both /next and /serve) |

### Software Test Specification (STS)

| Test ID | Linked AC | Level | Precondition | Action | Expected Result |
|---------|-----------|-------|-------------|--------|-----------------|
| TEST-14 | AC-14 | Integration (API) | Counter CLOSED; Operator1 logged in | PATCH `/api/counters/1/status` `{ status: "OPEN" }` | 200; DB `status = OPEN` |
| TEST-15 | AC-15 | Integration (API) | 1 WAITING ticket; no IN_SERVICE | POST `/api/counters/1/next` | 200; ticket → IN_SERVICE; `currentServing` incremented |
| TEST-16 | AC-16 | Integration (API) | 1 IN_SERVICE + 1 WAITING ticket | POST `/api/counters/1/next` | 400 `CUSTOMER_IN_SERVICE` |
| TEST-17 | AC-17 | Integration (API) | 1 IN_SERVICE ticket | POST `/api/counters/1/serve` | 200; ticket → SERVED |
| TEST-18 | AC-18 | Integration (API) | Operator2 tries counter1 (owned by Operator1) | POST `/api/counters/1/next` | 403 `FORBIDDEN` |
| TEST-38 | AC-38 | Integration (API) | Counter1 OPEN with `IN_SERVICE` ticket; Operator1 tries closing | PATCH `/api/counters/1/status` `{ status: "CLOSED" }` | 400 `CUSTOMER_IN_SERVICE`; counter remains `OPEN`; succeeds after `/serve` |

**Test file:** `server/tests/sprint-1/counters.test.ts` (and `client/src/operator-counter.test.tsx` for UI disabled state)

> **TDD note:** TEST-16 (BR-03) and TEST-18 (BR-04) written before implementation. Both initially failed; enforcement added to route handler; both now pass.


## Issue #1 contract amendment — authenticated counter selection

Added 2026-11-15 before implementing this correction. This amendment does not
claim that the original application was developed with TDD.

`GET /api/counters/my-counter` requires the JWT cookie and OPERATOR role.
The server selects Counter by the authenticated user ID (`operatorId`), never
by a caller-provided ID or the first item on the public board.

- 200: `{ "counter": { "id": number, "name": string, "status": "OPEN" | "CLOSED", "currentServing": number } }`
- 401: `UNAUTHORIZED` for missing/invalid authentication.
- 403: `FORBIDDEN` for CUSTOMER role.
- 404: `NO_ASSIGNED_COUNTER` when this operator has no assignment.
- 500: `COUNTER_LOAD_FAILED` with a generic error; no database details.
- Public `/api/board` continues exposing only id, name, status, currentServing.

The dashboard displays loading separately from an unassigned counter. Failed
requests show an error and a retry button, without actionable stale counter data.
Changing session cancels an outstanding counter read. Operator controls use the
returned counter ID; all three write endpoints retain their ownership checks.

### Acceptance criteria and test design

| Test group | Linked requirement | Expected evidence |
|---|---|---|
| API assignment | F-05/F-06, BR-04 | Operator1 gets A; Operator2 gets B, even if a query supplies another operator ID |
| API authentication | F-04, BR-04 | Anonymous/invalid cookie 401; customer 403; unassigned operator 404 |
| API ownership | AC-18 | Each operator receives 403 on status, next and serve for the other counter; no DB changes |
| API privacy/errors | BR-04 | Exact public response fields; simulated DB failure returns generic 500 |
| UI assignment/actions | F-05/F-06 | Both accounts display their assigned counter and send open/close, next, serve to that ID |
| UI load states | F-05/F-06 | Loading, no assignment, HTTP error and network failure are distinguishable; retry succeeds |
| UI session change | F-04, BR-04 | A delayed counter response after logout cannot leak into a subsequent operator session |

Regression files: `server/tests/sprint-1/my-counter.test.ts` and
`client/src/operator-counter.test.tsx`. Run database tests only on a disposable
isolated database seeded with the demo fixtures. Existing tests delete tickets.
The initial failing regression run and final results will be recorded in
`docs/sprints/sprint-1/issue-1-verification.md`.

---

### 4.5 F-08 Skip / No-Show (`docs/sprints/sprint-2/F-08-skip-noshow.md`)
# Part E — Feature Engineering Contract: F-08 Skip / No-Show Handling

> **Sprint 2** | Linked: FR-08, BR-03, BR-04, NFR-02, NFR-03 | File: `docs/sprints/sprint-2/F-08-skip-noshow.md`  
> **Version history:**  
> - `v1.0` (`515ead5`, 2026-11-29) — Initial contract specifying `IN_SERVICE -> SKIPPED`  
> - `v1.1` (2026-12-11, Refs `#34`) — Clarify scope revision vs. `plan.md`, error/boundary/ownership rules, state invariance, and complete STS verification matrix

---

## Feature Description

An Operator can mark the current `IN_SERVICE` customer ticket as `SKIPPED` (no-show) when the customer does not respond after being called, freeing the counter to call the next `WAITING` customer without marking the absent customer as `SERVED`.

**Linked requirements:** `FR-08`, `BR-03`, `BR-04`, `NFR-02`, `NFR-03`

### Scope Revision Note (`WAITING` vs. `IN_SERVICE`)
- `docs/sprints/plan.md` originally summarized `F-08` as *"Operator can skip a WAITING ticket (mark SKIPPED)"*.
- On `2026-11-29` (recorded in `docs/sprints/sprint-2/continuation-status.md`, `docs/srs.md` v2.0, and Issue `#34`), the team explicitly confirmed retaining the `IN_SERVICE -> SKIPPED` transition so operators can dismiss an absent customer who was already called and immediately clear `BR-03` to call the next waiting customer.
- *Governance note:* Formal TA/course scope approval is tracked separately and is not claimed until confirmed.

---

## Data Model Changes

- Extend `TicketStatus` enum in `server/prisma/schema.prisma` (`20261129132630_sprint2_skip_category`):
  `WAITING | IN_SERVICE | SERVED | CANCELLED | SKIPPED`
- `SKIPPED` is a terminal status (not included in active filter `["WAITING", "IN_SERVICE"]`).

---

## Validation, Boundaries & Permissions

1. **Authentication (`NFR-02`):** `requireAuth` rejects missing/invalid JWT cookies with `401 UNAUTHORIZED`.
2. **Role Guard (`NFR-03`):** `requireRole("OPERATOR")` rejects `CUSTOMER` role with `403 FORBIDDEN`.
3. **Counter Existence & Ownership (`BR-04`):** Counter `:id` must exist (`404 COUNTER_NOT_FOUND`) and belong to `req.user.id` (`counter.operatorId === req.user.id`, else `403 FORBIDDEN`).
4. **Counter Open State:** Counter must have `status === "OPEN"`; if `CLOSED`, reject with `400 COUNTER_CLOSED`.
5. **Active `IN_SERVICE` Ticket Guard:** Counter must have a ticket in `status === "IN_SERVICE"`. If none exists (including repeated `/skip` after a ticket was already skipped, or when only `WAITING` tickets exist), return `404 NO_IN_SERVICE`.
6. **State Invariance on Rejection:** Any `401`, `403`, `400`, or `404` rejection leaves all `QueueTicket` and `Counter` rows unchanged in PostgreSQL.
7. **Re-join Rule (`BR-01`):** Because `SKIPPED` is terminal, the skipped customer is allowed (`201`) to join the same counter again on the same service day (receiving the next sequential `queueNumber`).

---

## UI Behavior

- On Operator Dashboard, when `myCounter.status === "OPEN"`, display a **"⏭️ Skip / No-Show"** button (`data-testid="skip-btn"`) alongside "Call Next" and "Mark Served".
- Clicking "Skip / No-Show" calls `POST /api/counters/:id/skip`:
  - On `200`: show success banner (`"⏭️ Ticket #N marked as SKIPPED."`) and refresh `analytics` (`loadAnalytics`).
  - On `404` (`NO_IN_SERVICE`): show error banner with server error (`"No customer in service"`).
- On Customer Dashboard, if a ticket has status `SKIPPED`, it is no longer returned as an active ticket by `GET /api/queues/my-ticket`, and the customer can join a queue again without `DUPLICATE_TICKET` rejection.

---

## API Specification

### `POST /api/counters/:id/skip`
Requires authentication (`OPERATOR` role). Enforces `BR-04` (operator owns counter `:id`).

```text
Response 200:
  { "ticket": { "id": number, "queueNumber": number, "status": "SKIPPED", "counterId": number } }

Response 400: { "error": "Counter is closed",           "code": "COUNTER_CLOSED" }
Response 401: { "error": "Unauthorized",                "code": "UNAUTHORIZED" }     ← NFR-02
Response 403: { "error": "Forbidden" | "Not your counter", "code": "FORBIDDEN" }     ← NFR-03 / BR-04
Response 404: { "error": "Counter not found",           "code": "COUNTER_NOT_FOUND" }
Response 404: { "error": "No customer in service",      "code": "NO_IN_SERVICE" }
```

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Level | Preconditions / Inputs | Expected Outcome |
|---|---|---|---|---|
| **AC-19** | **TEST-19** | API / DB integration | `counter1` is `OPEN`; `customer1` joined and called (`IN_SERVICE`); `operator1` sends `POST /api/counters/:id/skip` | `200`; response & DB row updated to `status = "SKIPPED"`; customer can rejoin and `POST /next` advances cleanly (`BR-03` cleared) |
| **AC-20** | **TEST-20** | API / DB integration | `counter1` is `OPEN` with no `IN_SERVICE` ticket (including after already skipping); `operator1` sends `POST /api/counters/:id/skip` | `404 NO_IN_SERVICE`; any `WAITING` tickets remain `WAITING` in DB |
| **AC-20b** | **TEST-20b** | API / DB integration | `counter1` has an `IN_SERVICE` ticket, then counter status is set to `CLOSED`; `operator1` sends `POST /api/counters/:id/skip` | `400 COUNTER_CLOSED`; ticket remains `IN_SERVICE` in DB |
| **AC-21** | **TEST-21** | API / DB integration | `operator2` calls `/skip` on `counter1` (`BR-04`), or `customer1` calls `/skip` (`NFR-03`) | `403 FORBIDDEN` |
| **AC-21b** | **TEST-21b** | API / DB integration | `counter1` is `OPEN` with an active `IN_SERVICE` ticket; unauthenticated request, `operator2`, and `customer1` send `POST /api/counters/:id/skip` | `401 UNAUTHORIZED` (no cookie), `403 FORBIDDEN` (wrong operator & customer); DB check confirms ticket remains `IN_SERVICE` (no state mutation) |
| **AC-22** | **TEST-22** | API / DB integration | `customer1`'s ticket #1 on `counter1` is marked `SKIPPED`; `customer1` sends `POST /api/queues/join` for `counter1` | `201`; new `WAITING` ticket created with `queueNumber = 2` |
| **AC-19 (UI)** | `client/src/sprint2.test.tsx` | UI (Vitest + RTL, mocked fetch) | Operator dashboard loaded (`OPEN` counter); user clicks `data-testid="skip-btn"` | Calls `POST /api/counters/1/skip` and renders `"SKIPPED"` status message |

---

## Definition of Done (`F-08`)
- [x] Contract & scope revision documented in `docs/sprints/sprint-2/F-08-skip-noshow.md` (`v1.1`)
- [x] `SKIPPED` enum migration, `POST /api/counters/:id/skip`, and Operator UI implemented
- [x] API/DB integration tests (`TEST-19..22`, `TEST-20b`, `TEST-21b`) & UI tests executed and passing locally
- [ ] Teammate PR review & approval (`#34`)
- [ ] Integrated on `sprint1-staging` / `main`, deployed on GCP Cloud Run, and verified post-deployment

---

### 4.6 F-09 Queue Category Routing (`docs/sprints/sprint-2/F-09-category-routing.md`)
# Part E — Feature Engineering Contract: F-09 Queue Category Routing

> **Sprint 2** | Linked: FR-09, F-01, F-07, BR-01, BR-02, NFR-02, NFR-03 | File: `docs/sprints/sprint-2/F-09-category-routing.md`  
> **Version history:**  
> - `v1.0` (`515ead5`, 2026-11-29) — Initial contract  
> - `v1.1` (`4ae5445`, 2026-11-29) — Clarify `/api/board` compatibility, `?category=ALL`, tie-break rule, and test levels  
> - `v1.2` (2026-12-11, Refs `#35`) — Complete inputs, error cases, boundaries, permissions, persistence, and verification STS

---

## Feature Description

Counters carry a service `category` (default `"GENERAL"`, e.g., `"BILLING"`, `"TECHNICAL"`). Customers can filter the queue board by service category or join the `OPEN` counter matching their selected category with the fewest `WAITING` tickets, while preserving Sprint 1 direct `{ counterId }` join and unfiltered `/api/board` compatibility.

**Linked requirements:** `FR-09`, `F-01`, `F-07`, `BR-01`, `BR-02`, `NFR-02`, `NFR-03`

---

## Data Model Changes & Persistence Limitation

- Add `category String @default("GENERAL")` to `Counter` model in `server/prisma/schema.prisma` (`20261129132630_sprint2_skip_category`).
- Tickets persist `counterId` referencing `Counter`; `QueueTicket` is linked to the routed counter and returned via `POST /api/queues/join` (includes `counterId`, `counterName`, `category`) and `GET /api/queues/my-ticket`.
- **Limitation:** No API to edit `Counter.category` is exposed in this release. If mutable counter categories are added later, historical reporting would require storing a category snapshot on `QueueTicket`.

---

## Validation, Boundaries & Permissions

1. **Public Board (`GET /api/board`):**
   - No auth required (`FR-07`).
   - **Omitted `?category`:** Returns Sprint 1 shape `{ id, name, status, currentServing }` without `category` to preserve backward compatibility.
   - **`?category=ALL` (case-insensitive):** Returns all counters with `category` included (`{ id, name, category, status, currentServing }`).
   - **`?category=<VALUE>`:** Trims whitespace and returns only counters matching `category`, including `category` in each item.
2. **Join Queue (`POST /api/queues/join`):**
   - Requires `requireAuth` (`401 UNAUTHORIZED`) and `requireRole("CUSTOMER")` (`403 FORBIDDEN` for `OPERATOR`).
   - **Input precedence:** Accepts `{ counter_id }` / `{ counterId }` (Sprint 1 path) OR `{ category }` (Sprint 2 path). If neither a valid counter ID nor a non-empty trimmed `category` is supplied, reject with `400 MISSING_FIELDS`.
   - **Routing & Tie-break:** Filters `Counter` where `category === trimmedCategory && status === "OPEN"`, counts `WAITING` tickets per counter, and picks the counter with the fewest `WAITING` tickets. Ties are broken deterministically by lowest `counter.id`.
   - **Errors:**
     - No `OPEN` counter matches `category` (all `CLOSED` or unknown category) → `404 NO_OPEN_COUNTER_FOR_CATEGORY` (`BR-02`).
     - Customer already holds a `WAITING`/`IN_SERVICE` ticket on the selected/routed counter → `400 DUPLICATE_TICKET` (`BR-01`).

---

## API Specification

### `GET /api/board` (Extended — Backward-Compatible)
- Without `?category`: `200 { counters: [{ id, name, status, currentServing }] }`
- With `?category=ALL`: `200 { counters: [{ id, name, category, status, currentServing }] }`
- With `?category=<CATEGORY>`: `200 { counters: [{ id, name, category, status, currentServing }] }` (filtered)

### `POST /api/queues/join` (Extended — Backward-Compatible)
```text
Request Option A (Sprint 1): { "counterId": number } | { "counter_id": number }
Request Option B (Sprint 2): { "category": string }

Response 201:
  { "ticket": { "id": number, "queueNumber": number, "status": "WAITING", "counterId": number, "counterName": string, "category": string } }

Response 400: { "error": "counter_id or category is required", "code": "MISSING_FIELDS" }
Response 400: { "error": "You already have an active ticket for this queue", "code": "DUPLICATE_TICKET" }  ← BR-01
Response 401: { "error": "Unauthorized", "code": "UNAUTHORIZED" }                                         ← NFR-02
Response 403: { "error": "Forbidden", "code": "FORBIDDEN" }                                               ← NFR-03
Response 404: { "error": "No open counter available for category", "code": "NO_OPEN_COUNTER_FOR_CATEGORY" }
```

---

## UI Behavior

- On Customer Dashboard, display each counter's `category` badge in the Queue Board table (fetched via `/api/board?category=ALL`).
- Provide a **Category Filter / Quick-Join** selector (`data-testid="category-select"`) and **"Join Best Counter for Category"** button (`data-testid="join-category-btn"`).

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Level | Preconditions / Inputs | Expected Outcome |
|---|---|---|---|---|
| **AC-23** | **TEST-23** | API / DB integration | Counter A = `GENERAL`, Counter B = `BILLING`; `GET /api/board?category=BILLING` | `200`; returns only Counter B with `category === "BILLING"` |
| **AC-23b** | **TEST-23b** | API / DB integration | Counter A (`id=1`) & Counter B (`id=2`) both `OPEN`, `GENERAL`, equal `WAITING` count (`0`); `POST /api/queues/join` `{ category: "GENERAL" }` | `201`; tie-break routes deterministically to lowest `counter.id` (`Counter A`) |
| **AC-23c** | **TEST-23c** | API / DB integration | Counter A = `GENERAL`, Counter B = `BILLING`; call `GET /api/board`, `GET /api/board?category=ALL`, and `POST /api/queues/join` `{ counterId: B }` | Default `/board` omits `category`; `?category=ALL` returns all counters with `category`; Sprint 1 `{ counterId }` join returns `201` |
| **AC-24** | **TEST-24** | API / DB integration | Counter A has 1 `WAITING` ticket, Counter B has 0 `WAITING` (both `OPEN`, `GENERAL`); customer joins `{ category: "GENERAL" }` | `201`; routes to Counter B (fewest `WAITING`) |
| **AC-24b** | **TEST-24b** | API / DB integration | Customer joins via `{ category: "BILLING" }`; query PostgreSQL + `GET /api/queues/my-ticket` | Ticket persisted with `counterId === Counter B`, returned by `/api/queues/my-ticket` |
| **AC-25** | **TEST-25** | API / DB integration | All `"BILLING"` counters are `CLOSED`; customer joins `{ category: "BILLING" }` | `404 NO_OPEN_COUNTER_FOR_CATEGORY` (`BR-02`) |
| **AC-25b** | **TEST-25b** | API / DB integration | Customer sends `{}` or `{ category: "   " }` or `{ category: "UNKNOWN" }` | `400 MISSING_FIELDS` for missing/blank input; `404 NO_OPEN_COUNTER_FOR_CATEGORY` for unknown category |
| **AC-26** | **TEST-26** | API / DB integration | Customer already holds active ticket on routed `"BILLING"` counter and joins `{ category: "BILLING" }` again | `400 DUPLICATE_TICKET` (`BR-01`) |
| **AC-26b** | **TEST-26b** | API / DB integration | Unauthenticated request or `OPERATOR` sends `POST /api/queues/join` `{ category: "GENERAL" }` | `401 UNAUTHORIZED` / `403 FORBIDDEN`; no ticket created in DB |
| **AC-23 (UI)** | `client/src/sprint2.test.tsx` | UI (Vitest + RTL, mocked fetch) | Customer dashboard loaded | Renders `data-testid="category-select"` and `data-testid="join-category-btn"` |

---

## Definition of Done (`F-09`)
- [x] Contract updated in `docs/sprints/sprint-2/F-09-category-routing.md` (`v1.2`)
- [x] `Counter.category` migration, board filter, category routing + tie-break, and Customer UI implemented
- [x] API/DB integration tests (`TEST-23..26`, `23b`, `23c`, `24b`, `25b`, `26b`) & UI tests executed and passing locally
- [ ] Teammate PR review & approval (`#35`)
- [ ] Integrated on `sprint1-staging` / `main`, deployed on GCP Cloud Run, and verified post-deployment

---

### 4.7 BR-05 Daily Queue Number Reset (`docs/sprints/sprint-2/BR-05-daily-reset.md`)
# Part E — Feature Engineering Contract: BR-05 Daily Queue Number Reset

> **Sprint 2** | Linked: BR-05, BR-04 | File: `docs/sprints/sprint-2/BR-05-daily-reset.md`
> Version history: v1.0 — initial contract (before implementation)

---

## Feature Description

At the start of each service day (or when triggered for a new service date), a counter's `currentServing` resets to `0` and the next issued `queueNumber` restarts from `1` (`BR-05`). Active `WAITING` / `IN_SERVICE` tickets from a prior service date are archived/closed (`CANCELLED` or resolved) so stale tickets do not block the new day's queue.

**Linked requirements:** BR-05, BR-04

---

## Domain Logic (`ensureCounterServiceDate` / `resetDailyQueues`)

1. Compare `counter.serviceDate` (UTC calendar date `YYYY-MM-DD`) against `now` (`YYYY-MM-DD`).
2. **Automatic lazy daily rollover** inside queue join / reset service helper **and** **explicit Operator reset endpoint** (`POST /api/counters/:id/reset-daily`):
   - When `counter.serviceDate` is before today's UTC date (or when operator explicitly triggers daily reset for a new day / end-of-day reset):
     - Close any leftover `WAITING` / `IN_SERVICE` tickets on that counter from prior days (`status = "CANCELLED"`).
     - Set `counter.currentServing = 0` and `counter.serviceDate = today`.
   - Next `POST /api/queues/join` allocates `queueNumber = 1` for the new `serviceDate`.

---

## API Specification

### POST /api/counters/:id/reset-daily
Requires authentication (`OPERATOR` role). Enforces `BR-04` (operator owns counter `:id`).

```text
Response 200:
  {
    "counter": { "id": number, "currentServing": 0, "serviceDate": string },
    "archivedTicketsCount": number
  }

Response 403: { "error": "Not your counter", "code": "FORBIDDEN" }       ← BR-04
Response 404: { "error": "Counter not found", "code": "COUNTER_NOT_FOUND" }
```

---

## UI Behavior

- Operator Dashboard displays a **"🔄 Daily Reset"** button (`data-testid="daily-reset-btn"`) in the counter controls section.
- Clicking it calls `POST /api/counters/:id/reset-daily`, resets `Now serving` to `#0`, and shows a confirmation banner.

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Scenario | Expected Outcome |
|---|---|---|---|
| **AC-27** | **TEST-27** | Counter has `serviceDate` = yesterday and `currentServing = 5`; customer joins today | Automatic daily reset sets `currentServing = 0`, updates `serviceDate` to today, and issues `queueNumber = 1` |
| **AC-28** | **TEST-28** | Operator triggers `POST /api/counters/:id/reset-daily` on their own counter with leftover `WAITING` tickets | `200`; `currentServing = 0`; leftover active tickets marked `CANCELLED`; `archivedTicketsCount` returned |
| **AC-29** | **TEST-29** | Operator triggers `/reset-daily` on another operator's counter (BR-04) or Customer calls it | `403` `FORBIDDEN` |


## Continuation decision — 29 November 2026

The user explicitly retained UTC service days and same-day manual cancellation.
Scheduled runs use `resetDailyQueues` via `npm run reset:daily` after build.
Scheduled and lazy rollover only act on an earlier UTC service day; repeated runs
on the same day preserve new active tickets. A manual operator reset deliberately
cancels current active tickets and sets serving to zero even on the same day.
It does **not** reuse previously issued numbers within that UTC day. At the next
UTC day the first new ticket is 1. Historical rows remain available.
Counter row locks serialize join allocation, scheduled rollover and manual reset.

| Additional test | Level | Inputs / preconditions | Expected result |
|---|---|---|---|
| REG-S2-01 | API/database | Join, cancel, rejoin on same UTC day | Next number increases; cancelled number not reused |
| REG-S2-02 | API/database | Three concurrent joins, same customer/counter | One 201; two 400; one active ticket |
| REG-S2-03 | API/database | Yesterday's counter and ticket, scheduled reset, new join, repeat reset | Old ticket CANCELLED and retained; new number 1; new ticket preserved on repeat |
| REG-S2-04 | API/database | Simultaneous joins by two different customers on same counter | Both 201; unique sequential queue numbers `[1, 2]` allocated via `FOR UPDATE` row lock |

### Scheduler deployment

- Provisioning script: `deploy/setup-daily-reset-scheduler.sh` provisions Cloud Run Job `s4ea94b90-daily-reset` (`node dist/src/daily-reset-job.js`, `--max-retries=2`) and Cloud Scheduler job `s4ea94b90-daily-reset-trigger` (`0 0 * * *`, timezone `Etc/UTC`, authenticated OAuth POST, `--max-retry-attempts=3`).
- Release pipeline: `deploy/release.sh` automatically updates `s4ea94b90-daily-reset` image digest alongside `s4ea94b90` once the job is provisioned on GCP.
- No unauthenticated public reset endpoint is exposed.
- Operational step: run `PROJECT_ID=cpe-se-course-2026 REGION=asia-southeast1 bash deploy/setup-daily-reset-scheduler.sh` on GCP Cloud Shell to provision the live Cloud Scheduler & Job resources and record execution evidence.

---

### 4.8 F-10 Operator Analytics (`docs/sprints/sprint-3/F-10-analytics.md`)
# Part E — Feature Engineering Contract: F-10 Operator Analytics Dashboard

> **Sprint 3** | Linked: F-10, BR-04 | File: `docs/sprints/sprint-3/F-10-analytics.md`
> Version history:
> - v1.0 — initial contract (before implementation)
> - v1.1 — refined `avgWaitMinutes` to measure `(calledAt - createdAt)` using `QueueTicket.calledAt` (recorded when Operator calls `IN_SERVICE`), excluding service time (`updatedAt - calledAt`). Fallbacks to `updatedAt` only for legacy rows where `calledAt` is null.

---

## Feature Description

Provides Operators with real-time queue performance analytics for their assigned counter, including total tickets served today, skipped count, cancelled count, currently waiting count, and average service/wait time in minutes (computed from persisted ticket timestamps).

**Linked requirements:** F-10, BR-04

---

## Domain Rules (Meaningful Domain Rule for Deliverable 2)

- **Analytics Calculation & Ownership Rule:**
  - `GET /api/counters/:id/analytics` is restricted to `OPERATOR` role and enforces `BR-04` (only the assigned operator of counter `:id` may view its detailed analytics).
  - Metrics are computed for the counter's current `serviceDate` (UTC day):
    - `servedCount`: count of `SERVED` tickets
    - `skippedCount`: count of `SKIPPED` tickets
    - `cancelledCount`: count of `CANCELLED` tickets
    - `waitingCount`: count of `WAITING` tickets
    - `avgWaitMinutes`: average `(calledAt - createdAt)` in minutes across `SERVED` tickets (`0` when `servedCount === 0`, rounded to 1 decimal place), isolating true queue wait time from service duration.

---

## API Specification

### GET /api/counters/:id/analytics
```text
Response 200:
  {
    "analytics": {
      "counterId": number,
      "servedCount": number,
      "skippedCount": number,
      "cancelledCount": number,
      "waitingCount": number,
      "avgWaitMinutes": number
    }
  }

Response 403: { "error": "Not your counter",  "code": "FORBIDDEN" }         ← BR-04
Response 404: { "error": "Counter not found", "code": "COUNTER_NOT_FOUND" }
```

---

## UI Behavior

- Operator Dashboard includes an **Analytics Summary** card (`data-testid="operator-analytics"`) showing `Served`, `Skipped`, `Waiting`, and `Avg Wait (min)`.

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Scenario | Expected Outcome |
|---|---|---|---|
| **AC-30** | **TEST-30** | Operator requests `GET /api/counters/:id/analytics` for their own counter with 0 served tickets | `200`; `servedCount = 0`, `avgWaitMinutes = 0` |
| **AC-31** | **TEST-31** | Operator requests analytics after serving and skipping tickets | `200`; accurate `servedCount`, `skippedCount`, `waitingCount`, and `avgWaitMinutes >= 0` |
| **AC-32** | **TEST-32** | Operator requests analytics for another operator's counter (BR-04) | `403` `FORBIDDEN` |
| **AC-33** | **TEST-33** | Unauthenticated user or Customer requests analytics | `401` / `403` |
| **AC-34** | **TEST-34** | Ticket waits 2 min (`createdAt` → `calledAt`) and is served 8 min (`calledAt` → `updatedAt`) | `calledAt` persisted on call-next; `avgWaitMinutes` = `2` (excludes service duration) |

---

### 4.9 Sprint 1–3 Definitions of Done
# Part E — Product Definition of Done (DoD)

> **Sprint 1** | File: `docs/sprints/sprint-1/dod.md`

---

## Sprint 1 Definition of Done

A Sprint 1 feature is **Done** when **all** of the following conditions are met:

### Code & Behavior
- [ ] All Acceptance Criteria for the feature are implemented and observable
- [ ] No feature is marked Done based on an AI agent's claim — evidence (test output or screenshot) is required

### Tests
- [ ] All planned tests from the STS are written and passing
- [ ] At least one negative/boundary case is covered by an automated test
- [ ] Failed or skipped tests are explicitly disclosed (not silently removed)

### Business Rules
- [ ] All BR linked to the feature are enforced at the **API level** (not just the UI)
- [ ] A hidden frontend control is not considered backend authorization

### Code Review & Integration
- [ ] Code is on a feature branch (not committed directly to `main` or `sprint-1-staging`)
- [ ] A Pull Request to `sprint-1-staging` is opened
- [ ] The teammate has reviewed and approved the PR with a **substantive comment** (not just "LGTM")
- [ ] Authors do not approve their own PRs
- [ ] Integration tests pass on `sprint-1-staging` after merge

### Documentation
- [ ] Engineering contract (feature SDS, AC, STS) is recorded in `docs/sprints/sprint-1/` **before** implementation begins
- [ ] README reflects any new setup steps needed
- [ ] `docs/sprint-1/tests.md` is updated with the test results

### Release
- [ ] `sprint-1-staging` merged to `main` via a reviewed PR
- [ ] Release tag created (e.g., `v1.0.0-sprint1`)
- [ ] No real passwords, tokens, or secrets in PDF or Git

### Disclosure
- [ ] Any incomplete work, failed tests, or deferred AC are explicitly listed in Part F of the PDF

---

## Completion Evidence Required (Part F)

For each Sprint 1 feature, the PDF must include:

1. **Program screenshots** — normal journey, rule rejection, login/logout + forbidden operation
2. **Build/test output** — command used, tested commit, passing/failing/skipped counts
3. **AC-to-test results table** — AC ID → Test ID → test file → result
4. **Two test code excerpts** — one domain rule, one role/ownership restriction
5. **Issue/PR evidence** — 2 completed Issues with their PRs, branch names, review comments
6. **Git history sequence** — contract commit → test commit → implementation commit
7. **Contribution table** — both students' tasks
8. **AI-use declaration** — LLM used, key prompts, reflection

---

# Part E — Product Definition of Done (DoD) — Sprint 2

> **Sprint 2** | File: `docs/sprints/sprint-2/dod.md`

---

## Sprint 2 Definition of Done

A Sprint 2 feature (`F-08`, `F-09`, `BR-05`) is **Done** when **all** of the following conditions are met:

- [x] Engineering contract (Feature SDS, AC, STS) documented in `docs/sprints/sprint-2/` (`F-08-skip-noshow.md` v1.1, `F-09-category-routing.md` v1.2, `BR-05-daily-reset.md`)
- [x] Automated verification tests covering business rules, boundaries, persistence, and role/ownership guards executed locally & in CI (`server/tests/sprint-2/*`, `client/src/sprint2.test.tsx`; observed TDD RED→GREEN recorded for `REG-S2-01` and `TEST-29b`)
- [x] Prisma schema migrations (`20261129132630_sprint2_skip_category`, `20261205035700_add_ticket_called_at`) + backend API + frontend UI implemented without breaking Sprint 1 regression tests
- [x] All Sprint 2 STS tests + all Sprint 1 regression tests pass on isolated `_test` PostgreSQL (`77/77` server, `29/29` client = `106/106` total on Final branch)
- [x] Business rules (`BR-01`–`BR-05`) enforced at the **API level** (`401`/`403`/`400`/`404` without mutating DB state on rejection)
- [x] Reviewed and approved by teammate via Pull Requests (`#30`, `#37`, `#38`, `#39`, `#40`, `#41`, `#43` — human peer review, no self-approval)
- [x] Integrated onto `sprint1-staging` and merged to `main` (`0430d23`..`cbcbadb`)
- [ ] Live GCP Cloud Run verification + `BR-05` Cloud Scheduler live execution *(blocked at `2026-12-13 13:19 ICT` by Cloud SQL `s4ea94b90-pg` returning `db: unreachable` — awaiting DB restart & smoke/E2E re-check)*

---

# Part E — Product Definition of Done (DoD) — Sprint 3 & Final Delivery

> **Sprint 3** | File: `docs/sprints/sprint-3/dod.md`

---

## Sprint 3 & Final Product Definition of Done

A Sprint 3 / Final Delivery feature (`F-10` Analytics, Lab 7 revisions, CI/CD & Cloud Run production release) is **Done** when **all** of the following conditions are met:

- [x] Final SRS (`v3.0`), Feature Inventory (`v3.0`), System-Level SDS (`v3.0`), Traceability Matrix (`v3.0`), and `F-10` contract (`v1.1`) aligned with actual implemented behavior
- [x] `F-10` Operator Analytics (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, `avgWaitMinutes = calledAt - createdAt`) implemented with `BR-04`/`NFR-02`/`NFR-03` guards and verified via TDD RED→GREEN (`TEST-30`–`TEST-34`)
- [x] Lab 7 approved changes (`BR-01` v1.1 max 2 active queues `AC-35`–`AC-37`, `F-06` Close Counter Guard `AC-38`) + final UI/API hardening implemented and verified via TDD RED→GREEN
- [x] Full client & server TypeScript/Vite builds and automated suites pass (`29/29` client + `77/77` server = `106/106` pass, `0` failed, `0` skipped)
- [x] Containerized (`Dockerfile`, `docker-compose.yml`), CI quality gate (`.github/workflows/ci-docker.yml`), CD pipeline (`.github/workflows/deploy.yml`), and daily reset scheduler script (`deploy/setup-daily-reset-scheduler.sh`) maintained with no committed secrets
- [x] Teammate PR review & `main` integration completed (final documentation PR to be reviewed/merged before tagging final submission commit)
- [ ] Live Cloud Run & Cloud SQL (`s4ea94b90-pg`) post-deployment checks, durable restart persistence check, and Cloud Scheduler live run verified *(currently blocked by Cloud SQL `s4ea94b90-pg` unreachable at `2026-12-13 13:19 ICT`)*
- [ ] Independent UAT re-test for post-Sprint 1 features completed & signed off (not developer/AI self-check)
- [ ] Single self-contained Final PDF & ≤ 4-minute co-presented YouTube demo video submitted on LEB2 by `2026-12-13 23:59`

---

# Submission Checklist (Before Uploading to LEB2 by 13 Dec 2026 23:59)

- [x] Complete code, builds (`tsc`, `vite build`), and `106/106` automated tests verified cleanly on `docs/final-delivery`
- [x] All Parts A–E and Appendices 1–4 included in a single self-contained markdown/PDF (`README.md`, SRS, SDS, contracts, traceability, setup summary, 4-min demo script) with zero secrets
- [ ] Start Cloud SQL `s4ea94b90-pg` in GCP Console (`cpe-se-course-2026`), merge final PR → `main`, verify Cloud Run deploy + `smoke_test.py` + persistence across restart, and run `deploy/setup-daily-reset-scheduler.sh`
- [ ] Capture live deployed screenshots (normal journeys, persistence after reload/restart, rule rejection `BR-01` v1.1/`AC-38`, forbidden `403`/`401` API evidence) and replace all `[PLACEHOLDER]` tags
- [ ] Complete & sign the Independent UAT Re-Test Form (`§D.3`) by an independent tester (not Patitta/Nannaphat/AI) and close Issues `#34` & `#35`
- [ ] Record & upload co-presented ≤ 4-minute YouTube video (`Anyone with link`), verify final immutable `main` commit/tag, re-export PDF, and submit on LEB2
