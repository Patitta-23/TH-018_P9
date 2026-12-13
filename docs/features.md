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
