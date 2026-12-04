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
