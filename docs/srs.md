# Part A — Software Requirements Specification (SRS)

> **Points:** 10 | **Artifact:** `docs/srs.md`  
> **Revision:** v3.0 (Updated for Final Project Delivery — Integrated Sprints 1–3 + Lab 7 & Final Hardening)

---

## A.1 Stakeholder Problem & Context

**Problem:**
ธุรกิจและหน่วยบริการหลายแห่ง (เช่น คลินิก หน่วยงานบริการ ศูนย์บริการ) ยังใช้ระบบคิวแบบ manual ซึ่งไม่มีประสิทธิภาพ ลูกค้าต้องรอโดยไม่รู้ว่าต้องรอนานแค่ไหน และเจ้าหน้าที่ไม่มีเครื่องมือจัดการคิว สถิติการให้บริการ หรือแยกหมวดหมู่บริการอย่างเป็นระบบ

**Chosen Context:**
ระบบจัดการคิวและบริการออนไลน์สำหรับ service counter ที่มีหลาย counter และหลาย service category ผู้ใช้งาน login ผ่าน web browser เพื่อดำเนินการตามสิทธิ์ของตน (พร้อมกระดานคิวสาธารณะที่ไม่ต้อง login)

---

## A.2 Actors and Responsibilities

| Actor | Description | Key Responsibilities |
|-------|-------------|---------------------|
| **Customer** | ผู้ใช้ที่มาขอรับบริการ | Join queue (by counter or category), view queue position, cancel WAITING ticket |
| **Operator** | เจ้าหน้าที่ประจำ counter | Open/close counter, call next customer, mark served, skip no-show (`IN_SERVICE`), trigger daily reset, view counter analytics |
| **Visitor (Unauthenticated)** | ผู้เยี่ยมชมทั่วไป | View public queue board (`/api/board` on `/`) |
| **Scheduler (System)** | Cloud Scheduler / Cloud Run Job | Trigger daily UTC queue reset (`resetDailyQueues`) at `00:00 UTC` |

---

## A.3 Product Scope

**In scope (Sprint 1 — Released & Maintained through Lab 6/7):**
- Customer and Operator authentication (login / logout) via JWT HTTP-only cookie (`DEFECT-004` form reset)
- Customer: join an open queue (up to 2 active queues per `BR-01` v1.1), view active tickets + position, cancel WAITING ticket
- Operator: open/close assigned counter (blocked if `IN_SERVICE` per `AC-38`), call next customer, mark current customer as served
- Public queue board displayed on `/` for unauthenticated visitors and authenticated users (`DEFECT-001`)
- Role-based access control and counter ownership enforced at API level

**In scope (Sprint 2 — Core Expansion, Integrated on `main`):**
- **F-08:** Operator skip / no-show handling (`POST /api/counters/:id/skip`, `SKIPPED` status)
- **F-09:** Queue category routing (`Counter.category`, board category filter, auto-routing to open counter with fewest waiting tickets)
- **BR-05:** Daily queue number reset (lazy UTC rollover on join, explicit operator `/reset-daily`, `FOR UPDATE` row locking, scheduled Cloud Run Job script)

**In scope (Sprint 3 — Completed & Integrated on `main`):**
- **F-10:** Operator analytics dashboard (`GET /api/counters/:id/analytics` with `servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, and `avgWaitMinutes` computed from `calledAt - createdAt`)
- **Infra:** Multi-stage Docker packaging, GitHub Actions CI/CD, GCP Cloud Run + Cloud SQL deployment, and Cloud Scheduler provisioning script (`deploy/setup-daily-reset-scheduler.sh`)

**Explicit exclusions:**
- Admin role (managing operators / users)
- Self-registration and password recovery
- SMS/email notifications
- Payment integration
- Multi-branch / multi-location support
- Mobile native application (web only)
- Appointment pre-booking (walk-in queue only)

---

## A.4 Functional Requirements (FR)

| ID | Requirement | Priority | Sprint |
|----|-------------|----------|--------|
| **FR-01** | A Customer can join an open service queue and receive a ticket with a unique queue number | Must | Sprint 1 |
| **FR-02** | A Customer can view their current queue position and the currently-serving number | Must | Sprint 1 |
| **FR-03** | A Customer can cancel their active WAITING ticket | Must | Sprint 1 |
| **FR-04** | An Operator can call the next customer in queue (advance serving number and record `calledAt`) | Must | Sprint 1 (updated S3) |
| **FR-05** | An Operator can mark the current customer as served/completed | Must | Sprint 1 |
| **FR-06** | An Operator can open or close their assigned service counter; closing is blocked (`400 CUSTOMER_IN_SERVICE`) while a customer is `IN_SERVICE` | Must | Sprint 1 / Final |
| **FR-07** | The system displays currently-serving numbers on a public board on `/` (no login required) | Must | Sprint 1 (fixed Lab 6) |
| **FR-08** | An Operator can skip an unresponding `IN_SERVICE` customer (`SKIPPED`), freeing the counter to call next | Must | Sprint 2 |
| **FR-09** | A Customer can filter counters by service category and join via category-based auto-routing (least waiting queue) | Must | Sprint 2 |
| **FR-10** | An Operator can view daily queue analytics (`servedCount`, `skippedCount`, `cancelledCount`, `waitingCount`, `avgWaitMinutes`) for their counter | Should | Sprint 3 |

---

## A.5 Business Rules (BR)

| ID | Rule | Sprint |
|----|------|--------|
| **BR-01** | A Customer **cannot** join the same queue if they already have an active (`WAITING` or `IN_SERVICE`) ticket for that counter (`DUPLICATE_TICKET`), and **cannot** hold more than **2 active queues simultaneously** across all counters (`MAX_ACTIVE_QUEUES_REACHED`) | Sprint 1 / Lab 7 v1.1 |
| **BR-02** | A Customer **cannot** join a queue whose counter status is `CLOSED` | Sprint 1 |
| **BR-03** | An Operator **cannot** call the next customer while the current customer is still `IN_SERVICE` | Sprint 1 |
| **BR-04** | An Operator can only manage and view analytics for the counter assigned to them; acting on another operator's counter returns `403 FORBIDDEN` | Sprint 1–3 |
| **BR-05** | Queue numbers reset to `1` (`currentServing = 0`) per counter at the start of each UTC service day; leftover active tickets are archived as `CANCELLED`. Same-day cancellations do not reuse numbers. | Sprint 2 |

> **Team Scope Revision Note (2026-11-29):** On `F-08` (Skip/No-show), the team confirmed retaining skipping the currently `IN_SERVICE` ticket (rather than `WAITING`) so an operator can clear an absent called customer and immediately advance the queue (formal TA/course scope approval is tracked separately).

---

## A.6 Non-Functional Requirements (NFR)

| ID | Requirement | Measurable Target | Verification Method | Sprint |
|----|-------------|-------------------|---------------------|--------|
| **NFR-01** | Queue status freshness | Serving number / `IN_SERVICE` status visible to customer within ≤ 3 seconds of operator calling next | `2000ms` polling interval + Lab 6 UAT re-test (2.4s measured) | Sprint 1 (fixed Lab 6) |
| **NFR-02** | Unauthenticated request rejection | An unauthenticated request to any `/api/*` protected endpoint returns HTTP `401` without returning private data | Automated API tests (`TEST-04`, `TEST-33`, etc.) | Sprint 1–3 |
| **NFR-03** | Role-based access enforcement | A Customer request to an Operator-only endpoint returns HTTP `403` | Automated API tests (`TEST-05`, `TEST-21`, `TEST-29`, `TEST-33`) | Sprint 1–3 |
| **NFR-04** | Queue allocation concurrency safety | Simultaneous joins on the same counter serialize via `FOR UPDATE` row locking without duplicate `queueNumber` or duplicate active tickets | Automated concurrency tests (`REG-S2-02`, `REG-S2-04`) | Sprint 2 |

---

## A.7 Assumptions & Design Decisions

| # | Type | Description | Resolution |
|---|------|-------------|------------|
| 1 | Assumption | Each Operator is assigned to exactly one counter | Encoded in data model: `Counter.operatorId` unique FK |
| 2 | Decision | Use JWT (stateless) stored in HTTP-only cookie | Simplifies API testing; prevents XSS token theft |
| 3 | Decision | Queue number is a sequential integer per counter per UTC day | Never reuses cancelled numbers within the same UTC day (`REG-S2-01`) |
| 4 | Assumption | Seed accounts are sufficient (no self-registration required) | Seeded idempotently via `prisma/seed.ts` |
| 5 | Decision | Customer may hold active tickets at **up to 2** different counters simultaneously (revised in Lab 7 from unlimited) | BR-01 checks per-counter duplicate (`(customerId, counterId)`) AND global cap (`COUNT(*) < 2` where `status IN ('WAITING', 'IN_SERVICE')`) |
| 6 | Decision | Business rules enforced in API layer inside Prisma transactions | `SELECT ... FOR UPDATE` on Counter row serializes allocation & daily rollover |
| 7 | Decision | `avgWaitMinutes` uses `calledAt - createdAt` | Isolates queue wait time from service duration (`updatedAt - calledAt`); falls back to `updatedAt` only for legacy rows (`Issue #33`) |
