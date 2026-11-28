# Lab 6: User Acceptance Test (UAT) Plan & Handoff Specification

> **Course:** CPE 334 Introduction to Software Engineering in the Age of AI Agents  
> **Application:** Queue and Service Management System (ระบบจัดการคิวและบริการ)  
> **Product Team:** TH-018_P9  
> **Members:** Patitta Daensikaew (67070505221), Nannaphat Kaenphanao (67070505219)  
> **Independent UAT Partner Team:** TH-059 ("help me")  
> **Partner Testers:** Sarin Chaiyarat (67070505207), Tantiyawat Chansiri (67070505216)  
> **Public Repository:** [https://github.com/Patitta-23/TH-018_P9](https://github.com/Patitta-23/TH-018_P9)  
> **Target Release:** `v1.0.0-sprint1` (Baseline Commit: `8fe4ee8`)  
> **Deployed Environment:** Google Cloud Platform (Cloud Run + Cloud SQL PostgreSQL)  

---

## 1. UAT Scope & Application Context

### 1.1 In-Scope Functionality (Sprint 1 Delivered Behavior)
The tested scope encompasses all agreed Sprint 1 capabilities across two user roles and an unauthenticated public view:
* **Public Service Board:** Unauthenticated live display showing all service counters, status (`OPEN` / `CLOSED`), and currently serving queue numbers.
* **Customer Journey:** User authentication, joining an open counter queue, viewing active queue ticket details (ticket number, position in queue, assigned counter), and cancelling an active waiting ticket.
* **Operator Journey:** User authentication, managing assigned service counter (`OPEN` / `CLOSED`), calling the next waiting customer (`IN_SERVICE`), and marking the active customer as served (`SERVED`).
* **Enforced Business Rules:**
  * **BR-01:** Duplicate ticket prevention (Customer cannot hold more than one active ticket for the same counter).
  * **BR-02:** Counter status validation (Customers cannot join a `CLOSED` counter).
  * **BR-03:** Service sequence enforcement (Operator cannot call next while another customer is currently `IN_SERVICE`).
  * **BR-04:** Counter ownership integrity (Operators can only operate and view their assigned counter).

### 1.2 Out-of-Scope (Sprint 2/3 Features Not Assessed in UAT)
* SMS / Email notifications.
* Multi-service routing / dynamic priority algorithms.
* Daily automated queue resets.
* Physical thermal ticket printer integration.

---

## 2. Test Environment & Handoff Instructions

### 2.1 Access Information
* **Application Web URL:** `https://<deployed-gcp-url>` *(Provided via private exchange channel)*
* **Health Check URL:** `https://<deployed-gcp-url>/health` (Returns `{"status":"ok","database":"connected"}`)

### 2.2 Test Accounts & Credentials (Safe Handoff)
> **Security Notice:** Passwords are shared privately with the UAT partner team through the official course communication channel. Synthetic test accounts are pre-seeded in the database:

| Account Label | Role | Pre-assigned Resource | Purpose in UAT |
|---|---|---|---|
| `Customer A` | `CUSTOMER` | None | Primary customer actions (Join queue, view status, cancel) |
| `Customer B` | `CUSTOMER` | None | Secondary customer for queue order and duplicate checks |
| `Operator 1` | `OPERATOR` | `Counter A` | Managing Counter A (Open, Call Next, Serve) |
| `Operator 2` | `OPERATOR` | `Counter B` | Managing Counter B (Ownership check, multi-counter handling) |

### 2.3 Data State & Reset Instructions
* All test counters and users are initialized via idempotent seed data (`prisma/seed.ts`).
* If a state reset is required during testing, notifying the Product Team will trigger a clean database re-seed via the cloud migration job without interrupting the application container.

---

## 3. Executable UAT Test Cases

Execution Dependency Declaration:
* **UAT-01** (Normal Journey) and **UAT-04** (Persistence) should be executed in sequence.
* **UAT-02** (Business Rule) and **UAT-03** (Forbidden Role) can be executed independently.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        UAT EXECUTION MATRIX                            │
├─────────┬──────────────────────────────┬──────────────┬────────────────┤
│ Case ID │ Category                     │ Role         │ Sprint 1 Ref   │
├─────────┼──────────────────────────────┼──────────────┼────────────────┤
│ UAT-01  │ Normal Domain Journey        │ Cust & Oper  │ FR-01,04,05,07 │
│ UAT-02  │ Business Rule / Boundary     │ Customer     │ BR-01, AC-07b  │
│ UAT-03  │ Forbidden Role / Ownership   │ Operator     │ BR-04, NFR-02  │
│ UAT-04  │ State History / Persistence  │ Customer     │ R-04, FR-02    │
└─────────┴──────────────────────────────┴──────────────┴────────────────┘
```

---

### Test Case UAT-01: End-to-End Service Flow (Normal Domain Journey)
* **Requirement / AC Ref:** `FR-01` (Join Queue), `FR-04` (Call Next), `FR-05` (Mark Served), `FR-07` (Public Board)
* **Category:** **Normal Domain Journey**
* **Purpose:** Verify that an unauthenticated viewer sees the public board, a customer successfully takes a queue ticket at an open counter, and the assigned operator advances the queue through calling and serving.
* **Roles Involved:** Unauthenticated Guest, `Customer A`, `Operator 1`
* **Preconditions:**
  1. `Operator 1` has logged in and set `Counter A` status to `OPEN`.
  2. Public Board displays `Counter A` status as `OPEN`.
  3. No customers are currently in line for `Counter A`.
* **Synthetic Inputs:**
  * Login email: `customer1@test.com`
  * Target counter: `Counter A`
* **Step-by-Step Actions:**
  1. Navigate to the Public Service Board (`/`). Observe `Counter A` status.
  2. Log in using `Customer A` credentials.
  3. Click **"Join Queue"** for `Counter A`.
  4. Verify ticket generation on the Customer Dashboard.
  5. In a separate browser session/incognito window, log in as `Operator 1`.
  6. On the Operator Dashboard, verify that waiting count is at least `1`.
  7. Click **"Call Next Customer"**.
  8. Return to `Customer A` window and observe ticket status update.
  9. In `Operator 1` window, click **"Mark as Served"**.
* **Expected Results:**
  * Step 1: Public board shows `Counter A` as `OPEN`.
  * Step 4: `Customer A` sees an active ticket with status `WAITING`, a positive queue number (e.g., `#1`), and position `1 in line`.
  * Step 7: Operator UI shows the called customer number as currently serving.
  * Step 8: `Customer A` ticket status updates to `IN_SERVICE` within 3 seconds.
  * Step 9: Ticket status completes to `SERVED`; Operator current serving updates; Customer dashboard returns to ready state.

---

### Test Case UAT-02: Duplicate Active Ticket Rejection (Business Rule & Boundary)
* **Requirement / AC Ref:** `BR-01` (Duplicate ticket rule), `AC-07b` (Join button validation)
* **Category:** **Business-Rule or Boundary Case**
* **Purpose:** Verify that a customer who already possesses an active ticket for a counter is prevented from acquiring a second ticket for the same counter.
* **Roles Involved:** `Customer A`
* **Preconditions:**
  1. `Counter A` is `OPEN`.
  2. `Customer A` has already joined `Counter A` and currently holds an active ticket with status `WAITING`.
* **Synthetic Inputs:**
  * Counter: `Counter A`
* **Step-by-Step Actions:**
  1. Log in as `Customer A`.
  2. Inspect the Customer Dashboard.
  3. Attempt to click the **"Join Queue"** button for `Counter A` again (or invoke `POST /api/queues/join` with `counterId: 1`).
* **Expected Results:**
  * On the UI: The **"Join Queue"** button for `Counter A` is disabled, or clicking it displays an explicit error message: `"You already have an active ticket for this counter"`.
  * On the API layer: Returns HTTP `400 Bad Request` with error code `DUPLICATE_TICKET`.
  * Database state: The ticket table contains exactly one active ticket for `Customer A` on `Counter A`. No duplicate queue number is allocated.

---

### Test Case UAT-03: Unauthorized Counter Action Rejection (Forbidden Role & Ownership)
* **Requirement / AC Ref:** `BR-04` (Operator ownership integrity), `NFR-02` (Role-based access control)
* **Category:** **Forbidden Role / Ownership Case**
* **Purpose:** Verify that an authenticated Operator assigned to Counter B cannot operate, open/close, call next, or alter Counter A.
* **Roles Involved:** `Operator 2` (Assigned to `Counter B`)
* **Preconditions:**
  1. `Counter A` is assigned to `Operator 1`.
  2. `Counter B` is assigned to `Operator 2`.
  3. Both counters are created in the database.
* **Synthetic Inputs:**
  * User: `Operator 2` (`operator2@test.com`)
  * Target Counter: `Counter A` (`counterId: 1`)
* **Step-by-Step Actions:**
  1. Log in as `Operator 2`.
  2. Observe the Operator Dashboard.
  3. Verify that the UI displays only `Counter B` and does not provide controls for `Counter A`.
  4. Attempt to send an unauthorized request to mutate `Counter A`:
     - `PATCH /api/counters/1/status` with `{"status":"OPEN"}`
     - Or `POST /api/counters/1/next`
* **Expected Results:**
  * Step 2 & 3: The Operator Dashboard strictly loads `Counter B`.
  * Step 4: The server rejects the mutation request with HTTP `403 Forbidden` and error code `FORBIDDEN` (`"Not your counter"`).
  * `Counter A` status, queue position, and currently serving counter number remain completely unchanged.

---

### Test Case UAT-04: Session & Queue State Persistence (State History & Persistence)
* **Requirement / AC Ref:** `R-04` (Data persistence), `FR-02` (Retrieve active ticket)
* **Category:** **State / History / Persistence Case**
* **Purpose:** Verify that a customer's active queue position and ticket status are durably persisted in Cloud SQL and survive page reloads, browser closure, and session restoration.
* **Roles Involved:** `Customer B`
* **Preconditions:**
  1. `Counter A` is `OPEN`.
  2. `Customer B` has joined `Counter A` and has received a valid ticket (`WAITING`).
* **Synthetic Inputs:**
  * User: `Customer B` (`customer2@test.com`)
* **Step-by-Step Actions:**
  1. Log in as `Customer B` and confirm active ticket number (e.g. `#2`) and position `WAITING`.
  2. Refresh the browser page (`F5` / `Cmd+R`).
  3. Log out of the application.
  4. Close the browser tab/window completely.
  5. Re-open the browser and navigate back to the application URL.
  6. Log in again as `Customer B`.
* **Expected Results:**
  * Step 2: The Customer Dashboard immediately re-fetches and displays the identical ticket number `#2` without prompting to rejoin.
  * Step 6: Upon re-authentication, `Customer B` is instantly restored to their exact ticket state, showing `#2` and updated position in line.
  * No ticket data is lost or reset to unassigned.

---

## 4. Defect Reporting Template (For UAT Partner Team)

When an unexpected outcome or specification violation is identified, the testing team should log an issue using the following format:

```markdown
### Defect Report
- **Issue ID:** DEFECT-XXX
- **Linked Case:** UAT-01 / UAT-02 / UAT-03 / UAT-04 / Other
- **Tested Version:** [Commit SHA or Release Tag]
- **Tester Name & Team:** [Name, Team ID]
- **Date & Time:** [YYYY-MM-DD HH:MM]
- **Severity:** Critical / Major / Minor / Enhancement
  - *Critical:* System crashes, complete loss of data, unauthorized data tampering.
  - *Major:* Business rule violation (e.g., duplicate tickets permitted, unauthorized counter control).
  - *Minor:* UI glitch, cosmetic text typo, non-blocking notification delay.
- **Preconditions:** [State before test]
- **Steps to Reproduce:**
  1. ...
  2. ...
- **Expected Result:** [Expected behavior per specification]
- **Actual Result:** [Observed behavior]
- **Supporting Evidence:** [Screenshot / API response log / Console error]
```

---

## 5. UAT Acceptance Decision Sign-Off Form

*(To be filled and signed by the independent UAT Team upon completing execution)*

* **UAT Testing Team:** TH-059 ("help me")
* **UAT Testers:** 
  1. นายศารินทร์ ไชยารัตน์ (Sarin Chaiyarat, ID: 67070505207)
  2. นายตันติยวัตร จันทร์ศิริ (Tantiyawat Chansiri, ID: 67070505216)
* **Tested Release Version:** `v1.0.0-sprint1` (Commit: `8fe4ee8` / Deployed Cloud Run Revision: `[Revision]`)
* **Execution Date:** `[YYYY-MM-DD]`

### Summary of Executed Cases

| Case ID | Category | Actual Result | Verdict | Tester Name |
|---|---|---|---|---|
| **UAT-01** | Normal Domain Journey | | **PASS / FAIL** | |
| **UAT-02** | Business Rule / Boundary | | **PASS / FAIL** | |
| **UAT-03** | Forbidden Role / Ownership | | **PASS / FAIL** | |
| **UAT-04** | State Persistence | | **PASS / FAIL** | |

### Final Sprint 1 Acceptance Decision:
- [ ] **Accepted:** All release-blocking criteria verified.
- [ ] **Accepted with Documented Minor Limitations:** All critical/major items passed; minor non-blocking issues documented.
- [ ] **Not Accepted:** Critical/major defects remain unresolved.

**Sign-off Signature / Team Confirmation:**  
`________________________________________`  
Date: `____________________`
