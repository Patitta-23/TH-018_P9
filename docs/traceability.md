# Part B — Requirements-to-Feature & Test Traceability Matrix

> **Points:** 10 (combined with features.md) | **Artifact:** `docs/traceability.md`  
> **Revision:** v2.0 (Updated for Deliverable 2 — Sprint 2 completion & Sprint 3 progress)

---

## Full Traceability Matrix

| Req ID | Feature / Responsibility | Sprint | AC / Target | Planned Test | Actual File / Test or Measurement | Result & Version |
|---|---|---|---|---|---|---|
| **FR-01** | F-01 Join Queue | Sprint 1 | AC-06 | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-06`) | ✅ PASS (`958e3af`..curr) |
| **FR-02** | F-02 View Queue Status | Sprint 1 | AC-09, AC-10 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-09`, `TEST-10`) | ✅ PASS (`958e3af`..curr) |
| **FR-03** | F-03 Cancel Queue Ticket | Sprint 1 | AC-12, AC-13 | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-12`, `TEST-13`) | ✅ PASS (`958e3af`..curr) |
| **FR-04** | F-05 Call Next Customer (`calledAt`) | Sprint 1 / S3 | AC-15, AC-34 | API integration | `server/tests/sprint-1/counters.test.ts` (`TEST-15`), `server/tests/sprint-3/f10-analytics.test.ts` (`TEST-34`) | ✅ PASS (`dc2f10b`) |
| **FR-05** | F-05 Mark Served + `waitingCount` | Sprint 1 / L6 | AC-17, DEFECT-002 | API + UI | `server/tests/sprint-1/counters.test.ts` (`TEST-17`), `server/tests/sprint-1/my-counter.test.ts`, `client/src/operator-counter.test.tsx` | ✅ PASS (`fd43971`..curr) |
| **FR-06** | F-06 Open / Close Counter + Close Guard (`AC-38`) | Sprint 1 / Final | AC-14, AC-38 | API + UI | `server/tests/sprint-1/counters.test.ts` (`TEST-14`, `TEST-38`), `client/src/operator-counter.test.tsx` | 🔄 Contract updated |
| **FR-07** | F-07 Public Queue Board | Sprint 1 / L6 | AC-11, DEFECT-001 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-11`), `client/src/App.test.tsx` (`DEFECT-001`) | ✅ PASS (`fd43971`..curr) |
| **FR-08** | F-08 Skip / No-show (`SKIPPED`) | Sprint 2 | AC-19..AC-22, AC-20b, AC-21b | API + UI | `server/tests/sprint-2/f08-skip.test.ts` (`TEST-19`..`22`, `20b`, `21b`), `client/src/sprint2.test.tsx` | ✅ PASS locally (`6a2bbf1`..curr) |
| **FR-09** | F-09 Queue Category Routing | Sprint 2 | AC-23..AC-26, AC-23b..26b | API + UI | `server/tests/sprint-2/f09-category.test.ts` (`TEST-23`..`26`, `23b`, `23c`, `24b`, `25b`, `26b`), `client/src/sprint2.test.tsx` | ✅ PASS locally (`8c728fe`..curr) |
| **FR-10** | F-10 Operator Analytics Dashboard | Sprint 3 | AC-30..AC-34 | API + UI | `server/tests/sprint-3/f10-analytics.test.ts` (`TEST-30`..`34`), `client/src/sprint2.test.tsx` | ✅ PASS locally (`dc2f10b`) |
| **BR-01** | F-01 Duplicate prevention & max 2 active queues cap (Lab 7 v1.1) | Sprint 1 / Lab 7 | AC-07, AC-07b, AC-35..AC-37 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-07`, `TEST-07b`), `server/tests/sprint-1/br01-max-active.test.ts` (`TEST-35`..`37`, planned), `client/src/App.test.tsx` (`UI-07`) | 🔄 Contract revised (TDD pending) |
| **BR-02** | F-01 Closed counter rejection | Sprint 1 | AC-08 | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-08`) | ✅ PASS (`958e3af`..curr) |
| **BR-03** | F-05 Call-next guard (`IN_SERVICE`) | Sprint 1 | AC-16 | API integration | `server/tests/sprint-1/counters.test.ts` (`TEST-16`) | ✅ PASS (`958e3af`..curr) |
| **BR-04** | F-05, F-06, F-08, F-10, BR-05 Ownership | Sprint 1–3 | AC-18, AC-21, AC-29, AC-32 | API + UI | `server/tests/sprint-1/my-counter.test.ts`, `f08-skip.test.ts` (`TEST-21`), `br05-reset.test.ts` (`TEST-29`), `f10-analytics.test.ts` (`TEST-32`), `client/src/operator-counter.test.tsx` | ✅ PASS (`4ae5445`..curr) |
| **BR-05** | Daily Queue Number Reset & Rollover | Sprint 2 | AC-27..AC-29, REG-S2-01, REG-S2-03 | API + DB + Job | `server/tests/sprint-2/br05-reset.test.ts` (`TEST-27`..`29`, `REG-S2-01`, `REG-S2-03`) | ✅ Code/tests PASS (`2329b50`); GCP scheduler execution pending |
| **NFR-01** | Queue status freshness (≤ 3s) | Sprint 1 / L6 | ≤ 3s (`2000ms` poll) | UI + UAT timing | `client/src/App.tsx` (`2000ms` tick) + TH-059 Lab 6 UAT re-test (**2.4s** measured) | ✅ PASS (`fd43971`) |
| **NFR-02** | Unauthenticated request rejection (`401`) | Sprint 1–3 | HTTP `401` | API + UI | `server/tests/sprint-1/auth.test.ts` (`TEST-04`), `my-counter.test.ts`, `f10-analytics.test.ts` (`TEST-33`), `client/src/App.test.tsx` (`DEFECT-004`) | ✅ PASS (`fd43971`..curr) |
| **NFR-03** | Role-based access enforcement (`403`) | Sprint 1–3 | HTTP `403` | API integration | `server/tests/sprint-1/auth.test.ts` (`TEST-05`), `f08-skip.test.ts` (`TEST-21`), `br05-reset.test.ts` (`TEST-29`), `f10-analytics.test.ts` (`TEST-33`) | ✅ PASS (`4ae5445`..curr) |
| **NFR-04** | Queue allocation concurrency safety | Sprint 2 | Serialized via `FOR UPDATE` | Concurrent API/DB | `server/tests/sprint-2/br05-reset.test.ts` (`REG-S2-02` same customer, `REG-S2-04` multi-customer) | ✅ PASS (`2329b50`) |

---

## Coverage Gaps, Approved Changes & Remaining Verification

| Item | Current Status | Remaining Planned Verification / Action | Target |
|---|---|---|---|
| **F-08 Scope Revision** | Team confirmed retaining `IN_SERVICE -> SKIPPED` (`F-08-skip-noshow.md` v1.1); formal TA/course approval tracked separately | Confirm formal course scope approval if required | By 13 Dec 2026 |
| **BR-05 Cloud Scheduler Execution** | Code, unit/DB tests (`7/7`), and `deploy/setup-daily-reset-scheduler.sh` implemented (`2329b50`) | Run `deploy/setup-daily-reset-scheduler.sh` on GCP Cloud Shell after `main` deploy and capture execution log | By 13 Dec 2026 |
| **DEFECT-002 Minor Limitation** | `waitingCount` displays on load/reload; does not auto-decrement in-place after Call Next / Skip | Optional UI state decrement after Call Next/Serve/Skip without breaking `operator-counter.test.tsx` | By 13 Dec 2026 |
| **Sprint 2/3 PR Integration & Live Smoke** | PRs `#36`, `#37`, `#39`, `#40`, `#41` merged into `feat/sprint2-continuation`; `PR #38` & `PR #30` open | Review & merge `PR #38` → `feat/sprint2-continuation` → `PR #30` (`sprint1-staging`) → `main` → verify live Cloud Run deployment | By 13 Dec 2026 |
| **Excluded Features** | Admin role, self-registration, SMS/email, multi-branch, mobile native | Explicitly out of scope per `docs/srs.md` §A.3 | Not planned |
