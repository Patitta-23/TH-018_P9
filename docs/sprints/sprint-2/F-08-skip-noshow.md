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
