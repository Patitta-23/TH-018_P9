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
