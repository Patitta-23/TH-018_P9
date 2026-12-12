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
