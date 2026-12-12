# Part E — Feature Engineering Contract: F-09 Queue Category Routing

> **Sprint 2** | Linked: FR-09, F-01, F-07, BR-01, BR-02, NFR-02, NFR-03 | File: `docs/sprints/sprint-2/F-09-category-routing.md`  
> **Version history:**  
> - `v1.0` (`515ead5`, 2026-11-29) — Initial contract  
> - `v1.1` (`4ae5445`, 2026-11-29) — Clarify `/api/board` compatibility, `?category=ALL`, tie-break rule, and test levels  
> - `v1.2` (2026-12-11, Refs `#35`) — Complete inputs, error cases, boundaries, permissions, persistence, and verification STS

---

## Feature Description

Counters carry a service `category` (default `"GENERAL"`, e.g., `"BILLING"`, `"TECHNICAL"`). Customers can filter the queue board by service category or join the `OPEN` counter matching their selected category with the fewest `WAITING` tickets, while preserving Sprint 1 direct `{ counterId }` join and unfiltered `/api/board` compatibility.

**Linked requirements:** `FR-09`, `F-01`, `F-07`, `BR-01`, `BR-02`, `NFR-02`, `NFR-03`

---

## Data Model Changes & Persistence Limitation

- Add `category String @default("GENERAL")` to `Counter` model in `server/prisma/schema.prisma` (`20261129132630_sprint2_skip_category`).
- Tickets persist `counterId` referencing `Counter`; `QueueTicket` is linked to the routed counter and returned via `POST /api/queues/join` (includes `counterId`, `counterName`, `category`) and `GET /api/queues/my-ticket`.
- **Limitation:** No API to edit `Counter.category` is exposed in this release. If mutable counter categories are added later, historical reporting would require storing a category snapshot on `QueueTicket`.

---

## Validation, Boundaries & Permissions

1. **Public Board (`GET /api/board`):**
   - No auth required (`FR-07`).
   - **Omitted `?category`:** Returns Sprint 1 shape `{ id, name, status, currentServing }` without `category` to preserve backward compatibility.
   - **`?category=ALL` (case-insensitive):** Returns all counters with `category` included (`{ id, name, category, status, currentServing }`).
   - **`?category=<VALUE>`:** Trims whitespace and returns only counters matching `category`, including `category` in each item.
2. **Join Queue (`POST /api/queues/join`):**
   - Requires `requireAuth` (`401 UNAUTHORIZED`) and `requireRole("CUSTOMER")` (`403 FORBIDDEN` for `OPERATOR`).
   - **Input precedence:** Accepts `{ counter_id }` / `{ counterId }` (Sprint 1 path) OR `{ category }` (Sprint 2 path). If neither a valid counter ID nor a non-empty trimmed `category` is supplied, reject with `400 MISSING_FIELDS`.
   - **Routing & Tie-break:** Filters `Counter` where `category === trimmedCategory && status === "OPEN"`, counts `WAITING` tickets per counter, and picks the counter with the fewest `WAITING` tickets. Ties are broken deterministically by lowest `counter.id`.
   - **Errors:**
     - No `OPEN` counter matches `category` (all `CLOSED` or unknown category) → `404 NO_OPEN_COUNTER_FOR_CATEGORY` (`BR-02`).
     - Customer already holds a `WAITING`/`IN_SERVICE` ticket on the selected/routed counter → `400 DUPLICATE_TICKET` (`BR-01`).

---

## API Specification

### `GET /api/board` (Extended — Backward-Compatible)
- Without `?category`: `200 { counters: [{ id, name, status, currentServing }] }`
- With `?category=ALL`: `200 { counters: [{ id, name, category, status, currentServing }] }`
- With `?category=<CATEGORY>`: `200 { counters: [{ id, name, category, status, currentServing }] }` (filtered)

### `POST /api/queues/join` (Extended — Backward-Compatible)
```text
Request Option A (Sprint 1): { "counterId": number } | { "counter_id": number }
Request Option B (Sprint 2): { "category": string }

Response 201:
  { "ticket": { "id": number, "queueNumber": number, "status": "WAITING", "counterId": number, "counterName": string, "category": string } }

Response 400: { "error": "counter_id or category is required", "code": "MISSING_FIELDS" }
Response 400: { "error": "You already have an active ticket for this queue", "code": "DUPLICATE_TICKET" }  ← BR-01
Response 401: { "error": "Unauthorized", "code": "UNAUTHORIZED" }                                         ← NFR-02
Response 403: { "error": "Forbidden", "code": "FORBIDDEN" }                                               ← NFR-03
Response 404: { "error": "No open counter available for category", "code": "NO_OPEN_COUNTER_FOR_CATEGORY" }
```

---

## UI Behavior

- On Customer Dashboard, display each counter's `category` badge in the Queue Board table (fetched via `/api/board?category=ALL`).
- Provide a **Category Filter / Quick-Join** selector (`data-testid="category-select"`) and **"Join Best Counter for Category"** button (`data-testid="join-category-btn"`).

---

## Acceptance Criteria & System Test Specification (STS)

| AC ID | Test ID | Level | Preconditions / Inputs | Expected Outcome |
|---|---|---|---|---|
| **AC-23** | **TEST-23** | API / DB integration | Counter A = `GENERAL`, Counter B = `BILLING`; `GET /api/board?category=BILLING` | `200`; returns only Counter B with `category === "BILLING"` |
| **AC-23b** | **TEST-23b** | API / DB integration | Counter A (`id=1`) & Counter B (`id=2`) both `OPEN`, `GENERAL`, equal `WAITING` count (`0`); `POST /api/queues/join` `{ category: "GENERAL" }` | `201`; tie-break routes deterministically to lowest `counter.id` (`Counter A`) |
| **AC-23c** | **TEST-23c** | API / DB integration | Counter A = `GENERAL`, Counter B = `BILLING`; call `GET /api/board`, `GET /api/board?category=ALL`, and `POST /api/queues/join` `{ counterId: B }` | Default `/board` omits `category`; `?category=ALL` returns all counters with `category`; Sprint 1 `{ counterId }` join returns `201` |
| **AC-24** | **TEST-24** | API / DB integration | Counter A has 1 `WAITING` ticket, Counter B has 0 `WAITING` (both `OPEN`, `GENERAL`); customer joins `{ category: "GENERAL" }` | `201`; routes to Counter B (fewest `WAITING`) |
| **AC-24b** | **TEST-24b** | API / DB integration | Customer joins via `{ category: "BILLING" }`; query PostgreSQL + `GET /api/queues/my-ticket` | Ticket persisted with `counterId === Counter B`, returned by `/api/queues/my-ticket` |
| **AC-25** | **TEST-25** | API / DB integration | All `"BILLING"` counters are `CLOSED`; customer joins `{ category: "BILLING" }` | `404 NO_OPEN_COUNTER_FOR_CATEGORY` (`BR-02`) |
| **AC-25b** | **TEST-25b** | API / DB integration | Customer sends `{}` or `{ category: "   " }` or `{ category: "UNKNOWN" }` | `400 MISSING_FIELDS` for missing/blank input; `404 NO_OPEN_COUNTER_FOR_CATEGORY` for unknown category |
| **AC-26** | **TEST-26** | API / DB integration | Customer already holds active ticket on routed `"BILLING"` counter and joins `{ category: "BILLING" }` again | `400 DUPLICATE_TICKET` (`BR-01`) |
| **AC-26b** | **TEST-26b** | API / DB integration | Unauthenticated request or `OPERATOR` sends `POST /api/queues/join` `{ category: "GENERAL" }` | `401 UNAUTHORIZED` / `403 FORBIDDEN`; no ticket created in DB |
| **AC-23 (UI)** | `client/src/sprint2.test.tsx` | UI (Vitest + RTL, mocked fetch) | Customer dashboard loaded | Renders `data-testid="category-select"` and `data-testid="join-category-btn"` |

---

## Definition of Done (`F-09`)
- [x] Contract updated in `docs/sprints/sprint-2/F-09-category-routing.md` (`v1.2`)
- [x] `Counter.category` migration, board filter, category routing + tie-break, and Customer UI implemented
- [x] API/DB integration tests (`TEST-23..26`, `23b`, `23c`, `24b`, `25b`, `26b`) & UI tests executed and passing locally
- [ ] Teammate PR review & approval (`#35`)
- [ ] Integrated on `sprint1-staging` / `main`, deployed on GCP Cloud Run, and verified post-deployment
