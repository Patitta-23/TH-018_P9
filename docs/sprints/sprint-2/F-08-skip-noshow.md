# Part E — Feature Engineering Contract: F-08 Skip / No-Show Handling

> **Sprint 2** | Linked: F-08, BR-04 | File: `docs/sprints/sprint-2/F-08-skip-noshow.md`
> Version history: v1.0 — initial contract (before implementation)

---

## Feature Description

An Operator can mark the current `IN_SERVICE` customer ticket as `SKIPPED` (no-show) when the customer does not respond after being called, freeing the counter to call the next `WAITING` customer without marking the absent customer as `SERVED`.

**Linked requirements:** F-08, BR-03, BR-04

---

## Data Model Changes

- Extend `TicketStatus` enum in `server/prisma/schema.prisma` to add `SKIPPED`:
  `WAITING | IN_SERVICE | SERVED | CANCELLED | SKIPPED`

---

## UI Behavior

- On Operator Dashboard, when `myCounter.status === "OPEN"`, display a **"⏭️ Skip / No-Show"** button (`data-testid="skip-btn"`) alongside "Call Next" and "Mark Served".
- Clicking "Skip / No-Show" calls `POST /api/counters/:id/skip`.
  - On `200`: show success banner (`"Ticket #N marked as SKIPPED"`) and refresh `myCounter` (`waitingCount`).
  - On `404` (`NO_IN_SERVICE`): show error banner (`"No customer currently in service"`).
- On Customer Dashboard, if a ticket has status `SKIPPED`, display a `SKIPPED` badge (`bg-warning`) and do not block the customer from joining a new queue (since `SKIPPED` is a terminal status, not active).

---

## API Specification

### POST /api/counters/:id/skip
Requires authentication (`OPERATOR` role). Enforces `BR-04` (operator owns counter `:id`).

```text
Response 200:
  { "ticket": { "id": number, "queueNumber": number, "status": "SKIPPED", "counterId": number } }

Response 400: { "error": "Counter is closed",           "code": "COUNTER_CLOSED" }
Response 403: { "error": "Not your counter",            "code": "FORBIDDEN" }        ← BR-04
Response 404: { "error": "No customer in service",      "code": "NO_IN_SERVICE" }
```

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Scenario | Expected Outcome |
|---|---|---|---|
| **AC-19** | **TEST-19** | Operator skips current `IN_SERVICE` ticket on their own OPEN counter | `200`; ticket status becomes `SKIPPED`; subsequent `POST /next` succeeds (BR-03 cleared) |
| **AC-20** | **TEST-20** | Operator calls `/skip` when no ticket is `IN_SERVICE` | `404` `NO_IN_SERVICE` |
| **AC-21** | **TEST-21** | Operator calls `/skip` on another operator's counter (BR-04) or Customer calls `/skip` | `403` `FORBIDDEN` |
| **AC-22** | **TEST-22** | Customer whose previous ticket was `SKIPPED` joins the same counter again | `201`; allowed because `SKIPPED` is not an active (`WAITING`/`IN_SERVICE`) ticket |
