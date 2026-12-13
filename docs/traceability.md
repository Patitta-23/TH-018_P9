# Part C — Requirements-to-Feature & Test Traceability Matrix

> **Points:** 20 (Final Requirements & Traceability) | **Artifact:** `docs/traceability.md`  
> **Revision:** v3.0 (Updated for Final Project Delivery — Sprints 1–3 + Lab 7 & Final Verification)

---

## Full Traceability Matrix

| Req ID | Feature / Responsibility | Sprint | AC / Target | Planned Test | Actual File / Test or Measurement | Result & Version |
|---|---|---|---|---|---|---|
| **FR-01** | F-01 Join Queue | Sprint 1 | AC-06 | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-06`) | ✅ PASS (`958e3af`..Final) |
| **FR-02** | F-02 View Queue Status | Sprint 1 | AC-09, AC-10 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-09`, `TEST-10`), `client/src/App.test.tsx` | ✅ PASS (`958e3af`..Final) |
| **FR-03** | F-03 Cancel Queue Ticket & Cross-User Isolation | Sprint 1 | AC-12, AC-13, TEST-13b | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-12`, `TEST-13`, `TEST-13b`) | ✅ PASS (`Final`) |
| **FR-04** | F-05 Call Next Customer (`calledAt`) | Sprint 1 / S3 | AC-15, AC-34 | API integration + UI | `server/tests/sprint-1/counters.test.ts` (`TEST-15`), `server/tests/sprint-3/f10-analytics.test.ts` (`TEST-34`), `client/src/sprint2.test.tsx` | ✅ PASS (`dc2f10b`..Final) |
| **FR-05** | F-05 Mark Served + `waitingCount` | Sprint 1 / L6 | AC-17, DEFECT-002 | API + UI | `server/tests/sprint-1/counters.test.ts` (`TEST-17`), `server/tests/sprint-1/my-counter.test.ts`, `client/src/operator-counter.test.tsx`, `client/src/sprint2.test.tsx` | ✅ PASS (`fd43971`..Final) |
| **FR-06** | F-06 Open / Close Counter + Close Guard (`AC-38`) | Sprint 1 / Final | AC-14, AC-38 | API + UI | `server/tests/sprint-1/counters.test.ts` (`TEST-14`, `TEST-38`), `client/src/operator-counter.test.tsx` (`F-06 Close Counter Guard`), `client/src/sprint2.test.tsx` | ✅ PASS (`cbcbadb`..Final) |
| **FR-07** | F-07 Public Queue Board | Sprint 1 / L6 | AC-11, DEFECT-001 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-11`), `client/src/App.test.tsx` (`DEFECT-001`) | ✅ PASS (`fd43971`..Final) |
| **FR-08** | F-08 Skip / No-show (`SKIPPED`) | Sprint 2 | AC-19..AC-22, AC-20b, AC-21b | API + UI | `server/tests/sprint-2/f08-skip.test.ts` (`TEST-19..22`, `20b`, `21b`), `client/src/sprint2.test.tsx` | ✅ PASS (`6a2bbf1`..Final; live check pending Cloud SQL recovery) |
| **FR-09** | F-09 Queue Category Routing | Sprint 2 | AC-23..AC-26, AC-23b..26b | API + UI | `server/tests/sprint-2/f09-category.test.ts` (`TEST-23..26`, `23b`, `23c`, `24b`, `25b`, `26b`), `client/src/sprint2.test.tsx` | ✅ PASS (`8c728fe`..Final; live check pending Cloud SQL recovery) |
| **FR-10** | F-10 Operator Analytics Dashboard | Sprint 3 | AC-30..AC-34 | API + UI | `server/tests/sprint-3/f10-analytics.test.ts` (`TEST-30..34`), `client/src/sprint2.test.tsx` | ✅ PASS (`dc2f10b`..Final) |
| **BR-01** | F-01 Duplicate prevention & max 2 active queues cap (Lab 7 v1.1) | Sprint 1 / Lab 7 | AC-07, AC-07b, AC-35..AC-37 | API + UI | `server/tests/sprint-1/queues.test.ts` (`TEST-07`, `TEST-07b`), `server/tests/sprint-1/br01-max-active.test.ts` (`TEST-35..37`), `client/src/App.test.tsx` (`UI-07`, `UI-08`) | ✅ PASS (`759118e`..Final) |
| **BR-02** | F-01 Closed counter rejection | Sprint 1 | AC-08 | API integration | `server/tests/sprint-1/queues.test.ts` (`TEST-08`) | ✅ PASS (`958e3af`..Final) |
| **BR-03** | F-05 Call-next guard (`IN_SERVICE`) | Sprint 1 | AC-16 | API integration | `server/tests/sprint-1/counters.test.ts` (`TEST-16`) | ✅ PASS (`958e3af`..Final) |
| **BR-04** | F-03, F-05, F-06, F-08, F-10, BR-05 Ownership & Isolation | Sprint 1–3 | AC-18, AC-21, AC-21b, AC-29, AC-32, TEST-13b | API + UI | `server/tests/sprint-1/my-counter.test.ts`, `queues.test.ts` (`TEST-13b`), `f08-skip.test.ts` (`TEST-21`, `21b`), `br05-reset.test.ts` (`TEST-29`, `29b`), `f10-analytics.test.ts` (`TEST-32`), `client/src/operator-counter.test.tsx` | ✅ PASS (`4ae5445`..Final) |
| **BR-05** | Daily Queue Number Reset & Rollover | Sprint 2 | AC-27..AC-29, REG-S2-01..04, TEST-29b | API + DB + Job | `server/tests/sprint-2/br05-reset.test.ts` (`TEST-27..29`, `29b`, `REG-S2-01..04`), `client/src/sprint2.test.tsx` | ✅ Code/tests PASS (`Final`); live GCP Cloud Scheduler run pending |
| **NFR-01** | Queue status freshness (≤ 3s) | Sprint 1 / L6 | ≤ 3s (`2000ms` poll) | UI + UAT timing | `client/src/App.tsx` (`2000ms` tick) + TH-059 Lab 6 UAT re-test (**2.4s** measured) | ✅ PASS (`fd43971`..Final) |
| **NFR-02** | Unauthenticated request rejection (`401`) | Sprint 1–3 | HTTP `401` | API + UI | `server/tests/sprint-1/auth.test.ts` (`TEST-04`), `my-counter.test.ts`, `f08-skip.test.ts` (`TEST-21b`), `f09-category.test.ts` (`TEST-26b`), `br05-reset.test.ts` (`TEST-29b`), `f10-analytics.test.ts` (`TEST-33`), `client/src/App.test.tsx` (`DEFECT-004`) | ✅ PASS (`fd43971`..Final) |
| **NFR-03** | Role-based access enforcement (`403`) | Sprint 1–3 | HTTP `403` | API integration | `server/tests/sprint-1/auth.test.ts` (`TEST-05`), `f08-skip.test.ts` (`TEST-21`, `21b`), `f09-category.test.ts` (`TEST-26b`), `br05-reset.test.ts` (`TEST-29`), `f10-analytics.test.ts` (`TEST-33`) | ✅ PASS (`4ae5445`..Final) |
| **NFR-04** | Queue allocation concurrency safety | Sprint 2 | Serialized via `FOR UPDATE` | Concurrent API/DB | `server/tests/sprint-2/br05-reset.test.ts` (`REG-S2-02` same customer, `REG-S2-04` multi-customer) | ✅ PASS (`2329b50`..Final) |

---

## Disclosed Operational & External Verification Gaps (As of 2026-12-13)

| Item | Current Status | Remaining Verification / Action |
|---|---|---|
| **Live Cloud SQL (`s4ea94b90-pg`) Reachability** | Deploy run `49008830286` (`cbcbadb`, `2026-12-13 01:19 ICT`) passed `readiness+DB: 200`; however, live probe at `2026-12-13 13:19 ICT` returned `503 {"status":"not ready","db":"unreachable"}` | Start/restore `s4ea94b90-pg` in GCP Console/Cloud Shell, merge final PR → `main`, and re-run `deploy/smoke_test.py` + live persistence check |
| **BR-05 Cloud Scheduler Execution** | Script `deploy/setup-daily-reset-scheduler.sh` and `resetDailyQueues` job integrated (`2329b50`..`main`) | Provision and trigger `s4ea94b90-daily-reset` via Cloud Shell once `s4ea94b90-pg` is running |
| **Independent UAT Re-Test (Post-Sprint 1 Changes)** | Lab 6 incoming findings (`DEFECT-001`–`004`) resolved on `main` (`fd43971`); Sprint 2/3 & Lab 7 (`BR-01` v1.1, `F-06` `AC-38`) verified by developers/CI (`106/106`), NOT yet re-tested by independent UAT tester | Have partner tester execute the prepared UAT Re-Test Form in `docs/final-delivery.md` §D.3 against live Cloud Run URL |
| **F-08 Scope Revision Governance** | Team confirmed retaining `IN_SERVICE -> SKIPPED` (`F-08-skip-noshow.md` v1.1); documented in `docs/srs.md` | Obtain instructor/TA sign-off if course requires external scope confirmation |
| **Open Issues `#34` & `#35`** | Code & local/CI automated tests complete; Issues kept open pending live deployed workflow verification | Capture live Cloud Run screenshots after `s4ea94b90-pg` is running, then close `#34` & `#35` |
| **PR `#24` (Lab 6 UAT Branch)** | Already closed/unmerged on GitHub; mismatched filenames excluded from `main` | No code impact; Lab 6 UAT summary & re-test form maintained cleanly in `docs/final-delivery.md` |
| **Excluded Features** | Admin role, self-registration, SMS/email, multi-branch, mobile native | Explicitly out of scope per `docs/srs.md` §A.3 |
