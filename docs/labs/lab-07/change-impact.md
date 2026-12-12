# Lab 7 — Change Impact Analysis (`BR-01` Revision v1.1)

> **Change Request Issue:** `#42` (`[Lab 7 Change Request] BR-01 Revision: Limit Customer to Maximum 2 Active Queues Simultaneously`)  
> **Change Option:** Option A — Cap each Customer to at most **2 active queues** simultaneously across all counters (`MAX_ACTIVE_QUEUES = 2`).  
> **Target Baseline:** `main` (`d88b0fb`, Sprint 1 `F-01` + `BR-01` v1.0)  
> **Status:** Contract revised (`docs/lab7-br01-contract`), awaiting teammate review before TDD RED → GREEN implementation.

---

## 1. Change Summary
- **Before (`BR-01` v1.0):** Prevented joining the **same** counter twice (`400 DUPLICATE_TICKET`), with no global cap across counters.
- **After (`BR-01` v1.1):** Retains per-counter duplicate check (`400 DUPLICATE_TICKET`) **and** enforces a maximum of **2 active tickets** (`status IN ('WAITING', 'IN_SERVICE')`) per Customer across all counters (`400 MAX_ACTIVE_QUEUES_REACHED`).

## 2. Impact Table

| Layer / Artifact | File(s) Affected | Change Required | Risk / Regression Note |
|---|---|---|---|
| **Requirements & Contracts** | `docs/sprints/sprint-1/F-01-join-queue.md`, `docs/srs.md`, `docs/system-sds.md`, `docs/traceability.md` | Document `MAX_ACTIVE_QUEUES = 2`, `400 MAX_ACTIVE_QUEUES_REACHED`, `AC-35`–`AC-37`, `TEST-35`–`TEST-37` | Low — documentation only in PR 1 |
| **Database Schema** | `server/prisma/schema.prisma` | **None** — existing `QueueTicket (customerId, status)` supports the count query | None (no migration needed) |
| **Backend API** | `server/src/app.ts` (`POST /api/queues/join`) | Inside the join transaction (for both direct `counterId` and `category` routing), count active tickets for `customerId`; if `>= 2`, return `400 MAX_ACTIVE_QUEUES_REACHED` | Low — preserves existing `400 DUPLICATE_TICKET` and `400 COUNTER_CLOSED` checks |
| **Frontend UI** | `client/src/App.tsx` | Disable Join & Join-by-Category buttons when `activeTickets.length >= 2` and show limit banner | Low — server enforces rule regardless of UI |
| **Automated Tests** | `server/tests/sprint-1/br01-max-active.test.ts` (new), `client/src/App.test.tsx` (new UI test) | Add `TEST-35`–`TEST-37` (TDD RED → GREEN) and re-run full Sprint 1–3 regression | Verify `TEST-07b` (2nd counter allowed) still passes |
| **Deployment** | `.github/workflows/deploy.yml` | Standard PR merge → `sprint1-staging` → `main` deploy to Cloud Run `s4ea94b90` | No new env vars or secrets |

## 3. Acceptance Criteria Mapping
- **AC-35 (`TEST-35`):** Customer with 1 active ticket joins a 2nd OPEN counter → `201 Created`.
- **AC-36 (`TEST-36`):** Customer with 2 active tickets tries to join a 3rd OPEN counter (direct `counterId` or `category`) → `400 MAX_ACTIVE_QUEUES_REACHED`, DB unchanged.
- **AC-37 (`TEST-37`):** After 1 active ticket transitions to `CANCELLED`, `SERVED`, or `SKIPPED`, customer can join another OPEN counter → `201 Created`.
