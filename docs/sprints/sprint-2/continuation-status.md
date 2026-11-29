# Sprint 2 continuation — 29 November 2026 (Asia/Bangkok)

## Provenance

Upstream main observed at fd43971f003c1127d23468ad2fa4d72653216632.
Recovered local work from `/Users/janinee/Downloads/Software Engineer/queue-service`:
contract commit 515ead5, test commit 6b1a65f, plus uncommitted implementation.
This working copy preserves that work. No original working tree or database was reset.
The historical commit title “TDD RED” alone does not prove historical execution.
No teammate review, TA approval, UAT acceptance or deployment is asserted here.

## Scope decision

On 2026-11-29 the user explicitly selected Skip for IN_SERVICE tickets,
retaining the recovered implementation instead of the original plan's WAITING rule.
This records the user's decision, not instructor/TA scope approval. Obtain any
course-required scope approval and teammate review before claiming acceptance.

## Newly reproduced defect

REG-S2-01 proves cancelling ticket 1 then rejoining incorrectly issues ticket 1
again on the same service day. RED: server-red.log, 60 passed / 1 failed.
The fix includes cancelled tickets when allocating the next number, retaining
historical numbers. Counter row locking serializes concurrent join allocation.
REG-S2-02 checks simultaneous duplicate joins; this test passed on the initial run,
so it is regression coverage, not a claimed RED reproduction.

## Verification environment

Dedicated fresh PostgreSQL cluster in /private/tmp/codex-queue-sprint2-pg,
localhost port 55439, database codex_queue_test. Existing databases untouched.
Migrations deployed and synthetic repository seed executed only on this database.
Server command: TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55439/codex_queue_test npm test -- --reporter=verbose
Client command: npm test -- --reporter=verbose (client directory).
Initial client result: 26 passed. Initial server build: passed.
Logs refer to this working tree based on 6b1a65f, not an accepted release.

## Outstanding

- User retained UTC and same-day manual cancellation on 2026-11-29. Scheduled job code/tests added; cloud scheduling remains pending.
- Full contracts/traceability must reflect actual APIs, errors, tests and decisions.
- Sprint 3 analytics currently derives waiting time from completion updatedAt;
  this includes service time and needs separate review before acceptance.
- Teammate PR review, integration CI, main release, deployed checks and PDF remain.

## Verified local results

- E-S2-RED: `docs/evidence/sprint2/server-red.log`: 60 passed, 1 failed (REG-S2-01).
- E-S2-GREEN: `docs/evidence/sprint2/server-final.log`: 62 passed, 0 failed, 0 skipped.
- E-S2-UI: `docs/evidence/sprint2/client-initial.log`: 26 passed, 0 failed, 0 skipped.
- E-S2-BUILD: `server-build.log` and `client-build.log` in the same evidence directory: both succeeded.
- Original implementation before the numbering fix: `app-before-numbering-fix.ts.txt`.
- Runtime: local Node 24; configured CI uses Node 20. CI has not been run for these changes.

These are local verification results only. Sprint 2 remains NOT ACCEPTED until
review, integration, scheduler deployment and post-deployment checks are completed.

## Feature completion / evidence map

| Feature | AC | Implementation | Executed verification | Status |
|---|---|---|---|---|
| F-08 | AC-19–22 | app.ts skip route, Operator UI, SKIPPED migration | f08-skip.test.ts TEST-19–22; UI suite | Local tests pass; review/release pending |
| F-09 | AC-23–26 | category filter/routing, Counter.category, customer UI | f09-category.test.ts TEST-23–26; UI suite | Local tests pass; review/release pending |
| BR-05 | AC-27–29 | lazy/manual reset, daily-reset service/job | br05-reset.test.ts TEST-27–29 and REG-S2-01–03 | Local tests pass; scheduled deployment pending |

New assertions in TEST-19 verify persistence and calling next after skip.
REG-S2-03 was added with the new job implementation; no historical test-first
claim is made for that test. The copied uncommitted implementation is retained
as prior work, not represented as newly written by this continuation.
