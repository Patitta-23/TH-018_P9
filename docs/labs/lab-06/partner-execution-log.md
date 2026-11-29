# Lab 6 Part B: Independent Execution Log (Partner Application)

> **UAT Testing Team (เรา):** TH-018_P9  
> **Testers:** Patitta Daensikaew (67070505221), Nannaphat Kaenphanao (67070505219)  
> **Product Team Under Test:** TH-059 ("help me")  
> **Partner Students:** นายศารินทร์ ไชยารัตน์ (67070505207), นายตันติยวัตร จันทร์ศิริ (67070505216)  
> **Partner Repository:** [https://github.com/Sxr1n/cpe334-money-logger](https://github.com/Sxr1n/cpe334-money-logger)  
> **Partner Deployed URL:** [https://s87ce2df5-4d7hbszvwq-as.a.run.app/](https://s87ce2df5-4d7hbszvwq-as.a.run.app/)  
> **Partner Tested Version:** `v0.3.0-rc1` (Commit: `a56ebe5112242ab3217f02b6ecea2c27defdccdd` / Cloud Run Revision: `s87ce2df5-00007-lk8`)  
> **Partner UAT Cases Spec:** [https://github.com/Sxr1n/cpe334-money-logger/blob/bd49b09/docs/uat/sprint-1-uat-cases.md](https://github.com/Sxr1n/cpe334-money-logger/blob/bd49b09/docs/uat/sprint-1-uat-cases.md)  

---

## 1. Summary of Executed Partner Cases (Part B)

| Case ID | Category | Tested Date & Time | Tester Name | Inputs Used | Actual Result | Verdict | Evidence |
|---|---|---|---|---|---|:---:|---|
| **UAT-01** | Normal Domain Journey | 2026-11-29 01:06, 19:12 | Patitta Daensikaew | alice / `qi-yayRimKQEP9w9...` | Cash ฿33,800 / Income ฿30,000 / Expense ฿1,200 / Net ฿28,800 ✓; DEF-01 re-test PASS (Bank ฿35,000.00 shown in select without reload) | ✅ PASS | `evidence/uat-01-overview-pass.png` |
| **UAT-02** | Business Rule / Boundary | 2026-11-29 01:07, 19:22 | Nannaphat Kaenphanao | alice / `qi-yayRimKQEP9w9...` | 3 rejection messages shown correctly; step 4 verified Overview ฿33,800.00 & 3 history rows unchanged | ✅ PASS | `evidence/uat-02-rule-over-balance.png`, `evidence/uat-02-rule-zero-credit.png` |
| **UAT-03** | Forbidden Role / Ownership | 2026-11-29 01:14, 19:15 | Patitta Daensikaew | bob, alice, admin | Steps 1–3: Bob records ฿100, Alice opening URL gets "Not found." & History/Accounts unaffected; Steps 4–8: Alice → "Not found." on admin URL; Admin → "Not allowed." on user URL | ✅ PASS | `evidence/uat-03-alice-not-found.png`, `evidence/uat-03-admin-not-allowed.png` |
| **UAT-04** | State History / Persistence | 2026-11-29 01:14 | Nannaphat Kaenphanao | alice / `qi-yayRimKQEP9w9...` | Data (Cash ฿33,800 / Net ฿28,800) persisted after hard refresh and re-login | ✅ PASS | `evidence/uat-04-persistence-pass.png` |
| **UAT-05** | Administrator User Access (Role) | 2026-11-29 01:15, 19:26 | Patitta Daensikaew | admin, bob | Steps 1–5: Bob DISABLED, kicked to login; step 6: admin enables Bob, Bob logs in with Cash = B + ฿100 intact; admin cannot self-disable | ✅ PASS | `evidence/uat-05-bob-disabled-admin-view.png`, `evidence/uat-05-bob-kicked-out.png`, `evidence/uat-05-bob-login-rejected.png`, `evidence/uat-05-admin-no-self-disable.png` |

**Overall Result: 5/5 PASS — No defects found.**

---

## 2. Execution Notes & Evidence Captures

### Case 1: UAT-01 — Normal Domain Journey (PASS)

**Tester:** Patitta Daensikaew  
**Steps executed:**
1. Logged in as `alice`
2. Added income transaction: Salary ฿30,000 (Bank)
3. Added expense transaction: Dining ฿1,200 (Bank)
4. Verified Overview page showed:
   - Cash / Bank Total: **฿33,800.00** (pre-seeded ฿5,000 + salary ฿30,000 − dining ฿1,200 = ฿33,800)
   - Income (this month): **฿30,000.00**
   - Expense (this month): **฿1,200.00**
   - Net: **฿28,800.00**

**Observation:** All calculated values matched expected figures. API version `a56ebe5...` confirmed on page footer.  
**Evidence:** `evidence/uat-01-overview-pass.png`

---

### Case 2: UAT-02 — Business Rule / Boundary (PASS)

**Tester:** Nannaphat Kaenphanao  
**Steps executed:**
1. Attempted payment of ฿33,800.01 from Bank (exceeds balance of ฿33,800.00)
   - **Result:** "Business rule violation." + "Not enough money in Bank (balance ฿33,800.00)" ✓
2. Attempted repayment of ฿0.01 to Credit Card (outstanding debt = ฿0.00)
   - **Result:** "Business rule violation." + "More than the outstanding debt ฿0.00" ✓
3. Attempted to save transaction with negative amount (validation)
   - **Result:** Rejected at client-side validation ✓

**Observation:** All 3 boundary conditions correctly rejected with meaningful error messages.  
**Evidence:** `evidence/uat-02-rule-over-balance.png`, `evidence/uat-02-rule-zero-credit.png`

---

### Case 3: UAT-03 — Forbidden Role / Ownership (PASS)

**Tester:** Patitta Daensikaew  
**Steps executed:**
1. Logged in as `alice` (USER role), navigated directly to `/admin/users`
   - **Result:** "Not found." banner shown. Admin menu items not visible. ✓
2. Logged in as `admin` (ADMIN role), navigated to a regular user financial page
   - **Result:** "Not allowed." banner shown. ✓

**Observation:** Role-based access control enforced correctly on both sides. Admin sees only the Users management page, not financial data.  
**Evidence:** `evidence/uat-03-alice-not-found.png`, `evidence/uat-03-admin-not-allowed.png`

---

### Case 4: UAT-04 — State History / Persistence (PASS)

**Tester:** Nannaphat Kaenphanao  
**Steps executed:**
1. After UAT-01 data was entered (Cash ฿33,800, Net ฿28,800), performed hard page reload (Cmd+Shift+R)
   - **Result:** Overview page refreshed with same values ✓
2. Logged out as `alice`, then logged back in
   - **Result:** Overview still shows Cash ฿33,800 / Income ฿30,000 / Expense ฿1,200 / Net ฿28,800 ✓

**Observation:** All transaction data persisted correctly across page reload and re-authentication. Data stored in Cloud SQL PostgreSQL database, not browser session.  
**Evidence:** `evidence/uat-04-persistence-pass.png`

---

### Case 5: UAT-05 — Administrator User Access / Disable (PASS)

**Tester:** Patitta Daensikaew  
**Steps executed:**
1. Logged in as `admin`, navigated to Users page → clicked **Disable** on `bob`
   - **Result:** Bob's status changed to DISABLED (orange badge), Disable button became Enable ✓
2. In a parallel browser window, `bob` was already logged in → page refreshed → redirected to login with "Please log in." ✓
3. Tried to log in as `bob` with correct password → "Invalid username or password." ✓
4. Verified admin's own row on Users page → **no Disable button** for `admin` ✓
5. Tested wrong password login on disabled bob → "Invalid username or password." ✓
6. **Step 6 (Re-enable & balance check):** In admin window, clicked **Enable** on `bob` → status returned to `ACTIVE`. Logged in as `bob` on window A → Bob logged in successfully. Overview verified Cash total = **B + ฿100.00** (initial balance B + ฿100 from UAT-03 step 1) intact ✓

**Observation:** Account disable and re-enable lifecycle works in real-time. Session invalidated immediately on disable; re-enabling allows login with financial state perfectly preserved. Admin cannot disable self.  
**Evidence:** `evidence/uat-05-bob-disabled-admin-view.png`, `evidence/uat-05-bob-kicked-out.png`, `evidence/uat-05-bob-login-rejected.png`, `evidence/uat-05-admin-no-self-disable.png`

---

## 3. Outgoing Defect Reports Sent to Partner (Part C)

All 5 test cases (UAT-01 through UAT-05) passed on the first run against version `v0.3.0-rc1` (commit `a56ebe5`).

**Acceptance Decision:** ✅ **ACCEPTED** — The partner application (Money Logger, TH-059) meets all UAT acceptance criteria for Sprint 1.

| Defect # | Title | Severity | Status |
|---|---|---|---|
| — | *No defects found in production release `v0.3.0-rc1`* | — | — |

---

## 3.1 Controlled Exercise Defect (Lab 6 §3.5)

> Per Lab 6 §3.5, we additionally tested the partner's **controlled-exercise build** at:
> `https://uat2---s87ce2df5-4d7hbszvwq-as.a.run.app/` (version `98efb05`)

**Test:** UAT-01 Step 3 — Receive Money → Bank, today, total ฿100.00, Salary ฿100.00 → Save → verify Bank balance updates immediately without page reload.

**Result:** Bank account balance did **not** update after Save. Manual page reload required to see new balance. (**FAIL**)

**GitHub Issue Filed:**
> 🔗 [#92 — [UAT] UAT-01 Step 3: Bank balance not updated immediately after Save (no reload)](https://github.com/Sxr1n/cpe334-money-logger/issues/92)
> Filed by: Patitta Daensikaew (@Patitta-23) · 2026-11-29 19:47 ICT

| Field | Value |
|---|---|
| Issue # | #92 |
| Version | `98efb05` |
| Test URL | https://uat2---s87ce2df5-4d7hbszvwq-as.a.run.app/ |
| Severity | Major |
| Status | Open |

---

## 4. UAT Sign-Off

| Role | Name | Student ID | Signature | Date |
|---|---|---|---|---|
| Tester (TH-018_P9) | Patitta Daensikaew | 67070505221 | ✅ Verified | 2026-11-29 |
| Tester (TH-018_P9) | Nannaphat Kaenphanao | 67070505219 | ✅ Verified | 2026-11-29 |
| Product Team (TH-059) | นายศารินทร์ ไชยารัตน์ | 67070505207 | *(awaiting)* | — |
| Product Team (TH-059) | นายตันติยวัตร จันทร์ศิริ | 67070505216 | *(awaiting)* | — |
