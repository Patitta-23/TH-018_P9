# Part E — Product Definition of Done (DoD) — Sprint 3 & Final Delivery

> **Sprint 3** | File: `docs/sprints/sprint-3/dod.md`

---

## Sprint 3 & Final Product Definition of Done

A Sprint 3 / Final Delivery feature (`F-10` Analytics, Lab 7 revisions, CI/CD & Cloud Run production release) is **Done** when **all** of the following conditions are met:

- [x] Final SRS (`v3.0`), Feature Inventory (`v3.0`), System-Level SDS (`v3.0`), Traceability Matrix (`v3.0`), and `F-10` contract (`v1.1`) aligned with actual implemented behavior
- [x] `F-10` Operator Analytics (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, `avgWaitMinutes = calledAt - createdAt`) implemented with `BR-04`/`NFR-02`/`NFR-03` guards and verified via TDD RED→GREEN (`TEST-30`–`TEST-34`)
- [x] Lab 7 approved changes (`BR-01` v1.1 max 2 active queues `AC-35`–`AC-37`, `F-06` Close Counter Guard `AC-38`) + final UI/API hardening implemented and verified via TDD RED→GREEN
- [x] Full client & server TypeScript/Vite builds and automated suites pass (`29/29` client + `77/77` server = `106/106` pass, `0` failed, `0` skipped)
- [x] Containerized (`Dockerfile`, `docker-compose.yml`), CI quality gate (`.github/workflows/ci-docker.yml`), CD pipeline (`.github/workflows/deploy.yml`), and daily reset scheduler script (`deploy/setup-daily-reset-scheduler.sh`) maintained with no committed secrets
- [x] Teammate PR review & `main` integration completed (final documentation PR to be reviewed/merged before tagging final submission commit)
- [ ] Live Cloud Run & Cloud SQL (`s4ea94b90-pg`) post-deployment checks, durable restart persistence check, and Cloud Scheduler live run verified *(currently blocked by Cloud SQL `s4ea94b90-pg` unreachable at `2026-12-13 13:19 ICT`)*
- [ ] Independent UAT re-test for post-Sprint 1 features completed & signed off (not developer/AI self-check)
- [ ] Single self-contained Final PDF & ≤ 4-minute co-presented YouTube demo video submitted on LEB2 by `2026-12-13 23:59`

