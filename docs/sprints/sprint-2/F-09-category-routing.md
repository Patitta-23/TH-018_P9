# Part E — Feature Engineering Contract: F-09 Queue Category Routing

> **Sprint 2** | Linked: F-09, BR-01, BR-02 | File: `docs/sprints/sprint-2/F-09-category-routing.md`
> Version history: v1.0 — initial contract (before implementation)

---

## Feature Description

Counters are tagged with a service `category` (e.g., `"GENERAL"`, `"BILLING"`, `"TECHNICAL"`). Customers can filter counters by service category or request automatic routing to an `OPEN` counter matching their selected category with the shortest waiting queue.

**Linked requirements:** F-09, F-01, BR-01, BR-02

---

## Data Model Changes

- Add `category String @default("GENERAL")` to `Counter` model in `server/prisma/schema.prisma`.
- Existing Sprint 1 counters default to `"GENERAL"` so all Sprint 1 APIs and tests remain backward-compatible.

---

## API Specification

### GET /api/board (Extended)
Optional query parameter `?category=<CATEGORY>`.
- Returns `counters` with `category` field included (`{ id, name, status, currentServing, category }`).
- If `category` query param is provided and not `"ALL"`, filters counters matching that category.

### POST /api/queues/join (Extended — Backward-Compatible)
```text
Request Option A (Sprint 1): { "counterId": number }
Request Option B (Sprint 2): { "category": string }  (routes to OPEN counter in category with fewest WAITING tickets)

Response 201:
  { "ticket": { "id": number, "queueNumber": number, "status": "WAITING", "counterId": number, "counterName": string, "category": string } }

Response 400: { "error": "counter_id or category is required", "code": "MISSING_FIELDS" }
Response 404: { "error": "No open counter available for category", "code": "NO_OPEN_COUNTER_FOR_CATEGORY" }
Response 400: { "error": "You already have an active ticket for this queue", "code": "DUPLICATE_TICKET" }  ← BR-01 (400 consistent with Sprint 1)
```

---

## UI Behavior

- On Customer Dashboard, display each counter's `category` badge in the Queue Board table.
- Add a **Category Filter / Quick-Join** selector (`data-testid="category-select"`) and **"Join Best Counter for Category"** button (`data-testid="join-category-btn"`).

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Scenario | Expected Outcome |
|---|---|---|---|
| **AC-23** | **TEST-23** | `GET /api/board?category=BILLING` | `200`; returns only counters with `category === "BILLING"` |
| **AC-24** | **TEST-24** | Customer joins by `{ category: "GENERAL" }` when multiple OPEN counters exist | `201`; routes to the OPEN counter in `"GENERAL"` with the fewest `WAITING` tickets |
| **AC-25** | **TEST-25** | Customer joins by `{ category: "BILLING" }` when all `"BILLING"` counters are `CLOSED` | `404` `NO_OPEN_COUNTER_FOR_CATEGORY` (BR-02 enforced for routing) |
| **AC-26** | **TEST-26** | Customer joins by `{ category }` when already holding an active ticket on the routed counter | `400` `DUPLICATE_TICKET` (BR-01 enforced) |

## API clarification (verified continuation)

For compatibility, `/api/board` without a category query retains the Sprint 1
response fields; `?category=ALL` includes category fields without filtering.
Categories are persisted on Counter; tickets reference their counter. Category
editing is not exposed in this release. Routing ties use the lowest counter ID.
API/database STS cases are integration tests, not pure unit tests.
