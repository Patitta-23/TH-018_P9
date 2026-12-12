# Part B — Feature Inventory

> **Points:** 10 (combined with traceability.md) | **Artifact:** `docs/features.md`  
> **Revision:** v2.0 (Updated for Deliverable 2 — Sprint 2 completion & Sprint 3 progress)

---

## Feature List

| ID | Feature | Description | Key Business Rules | Dependencies | Planned Sprint | Status |
|----|---------|-------------|-------------------|--------------|----------------|--------|
| **F-01** | Join Queue | Customer joins an open counter queue and receives a `WAITING` ticket with a unique sequential queue number | BR-01, BR-02, BR-05 | F-04 (auth), counter OPEN | Sprint 1 | ✅ Released & UAT Accepted |
| **F-02** | View Queue Status | Customer views active tickets, current serving number, and position (`People ahead`); auto-refreshes every 2s | NFR-01 | F-01 | Sprint 1 | ✅ Released & UAT Accepted |
| **F-03** | Cancel Queue Ticket | Customer cancels their own `WAITING` ticket; number is not reused on the same service day | Cannot cancel `IN_SERVICE` | F-01 | Sprint 1 | ✅ Released & UAT Accepted |
| **F-04** | Authentication (Login / Logout) | Login and logout for Customer and Operator; JWT issuance via HTTP-only cookie; clears form credentials on logout | NFR-02, NFR-03 | — | Sprint 1 | ✅ Released & UAT Accepted |
| **F-05** | Operator — Call Next / Mark Served | Operator calls next customer (records `calledAt`, advances `currentServing`); marks `IN_SERVICE` ticket as `SERVED`; displays `waitingCount` | BR-03, BR-04 | F-04, F-06 | Sprint 1 | ✅ Released & UAT Accepted |
| **F-06** | Operator — Open / Close Counter | Operator opens or closes their assigned counter; closed counter rejects new joins | BR-04 | F-04 | Sprint 1 | ✅ Released & UAT Accepted |
| **F-07** | Public Queue Board | Displays all counters, statuses, and serving numbers on `/` for unauthenticated visitors and logged-in users | — | F-05, F-06 | Sprint 1 | ✅ Released & UAT Accepted |
| **F-08** | Skip / No-show | Operator marks the current `IN_SERVICE` ticket as `SKIPPED` so the next customer can be called; skipped customer may rejoin | BR-04 | F-05 | Sprint 2 | ✅ Implemented & Tested (Review/Release pending) |
| **F-09** | Queue Category Routing | Counter carries a `category`; customers can filter board by category and auto-join the OPEN counter with fewest waiting tickets | BR-01, BR-02 | F-01, F-07 | Sprint 2 | ✅ Implemented & Tested (Review/Release pending) |
| **BR-05** | Daily Queue Number Reset | Automatic UTC daily rollover on join, explicit operator `POST /api/counters/:id/reset-daily`, and scheduled `daily-reset-job` (`0 0 * * * UTC`) | BR-04, BR-05, NFR-04 | F-01, F-05 | Sprint 2 | ✅ Code/Tests/Scripts ready (GCP Scheduler execution pending) |
| **F-10** | Operator Analytics Dashboard | Operator views daily `servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, and `avgWaitMinutes` (`calledAt - createdAt`) | BR-04 | F-05, F-08, BR-05 | Sprint 3 | 🔄 Implemented & Tested (`TEST-30..34`) |

---

## Feature Dependencies

```
F-04 (Auth)
  ├── F-01 (Join Queue) ◄── F-09 (Category Routing)
  │     ├── F-02 (View Status)
  │     └── F-03 (Cancel Ticket)
  ├── F-05 (Call Next / Serve) ──► F-08 (Skip / No-show)
  │                             └── F-10 (Operator Analytics)
  ├── F-06 (Open / Close Counter)
  │     └── F-07 (Public Board) ◄── F-09 (Category Filter)
  └── BR-05 (Daily Reset: lazy + manual + Cloud Scheduler job)
```

---

## Sprint Coverage

| Sprint | Features | Goal | Status |
|--------|---------|------|--------|
| **Sprint 1** | F-01, F-02, F-03, F-04, F-05, F-06, F-07 | Core vertical slice with auth, queue management, and role enforcement | ✅ Complete & UAT Accepted (`fd43971`) |
| **Sprint 2** | F-08 (Skip/No-show), F-09 (Queue category routing), BR-05 (Daily reset & concurrency) | Core domain expansion | 🔄 Implemented & Verified locally (PR review, GCP scheduler & main release in progress) |
| **Sprint 3** | F-10 (Analytics + wait-time fix), Docker, CI/CD, GCP deployment | Remaining features, hardening, and production delivery | 🔄 Infra live (Lab 5); F-10 implemented & tested; final verification by 13 Dec |
