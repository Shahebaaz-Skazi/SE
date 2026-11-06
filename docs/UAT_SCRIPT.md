# Sonali Enterprises ERP — User Acceptance Testing (UAT) Script & Sign-Off Scenarios

**Document Version:** 2.0-PILOT  
**Release Target:** Pilot Go-Live (Phase E)  
**Applicability:** Owner, Senior Accountant, HR Manager, Site Supervisors, Chartered Accountant (CA)

---

## Acceptance Test Scenarios Overview

| Scenario # | Module / Feature Flow | Primary Role | Sign-Off Status |
|---|---|---|---|
| **UAT-01** | First-Run Clean Production Setup & Zero Record Verification | Owner / Admin | [ ] PENDING |
| **UAT-02** | Rules Confirmation Center: CA & Owner Statutory Rules Sign-Off | CA / Owner | [ ] PENDING |
| **UAT-03** | Real Data Import Kit: Download Templates, Messy File Dry-Run, Rollback | HR / Accountant | [ ] PENDING |
| **UAT-04** | Supervisor Mobile Attendance, Numeric OT & Offline Sync Conflict | Supervisor | [ ] PENDING |
| **UAT-05** | Absent-Today Replacement Desk & Bench Dispatch | HR Manager | [ ] PENDING |
| **UAT-06** | Attendance-Driven Invoicing with Certified Days Annexure & TDS | Accountant | [ ] PENDING |
| **UAT-07** | Client Penalty Deduction to Invoice & Annexure Linkage | Accountant | [ ] PENDING |
| **UAT-08** | Real Monthly Payroll Run with Statutory Wage Ceilings & Bank File | HR / Owner | [ ] PENDING |
| **UAT-09** | Bank File Revert & Individual Worker Bounce Re-Payment | Accountant | [ ] PENDING |
| **UAT-10** | Parallel-Run Reconciliation against Client External Excel Sheet | Accountant | [ ] PENDING |
| **UAT-11** | Collections Cockpit: Aging Buckets (30/60/90+) & Statement PDF | Billing Officer | [ ] PENDING |
| **UAT-12** | Full & Final (F&F) Offboarding Auto-Settlement & Asset Recovery | HR Manager | [ ] PENDING |
| **UAT-13** | One-Click Backup Now, Scratch Restore Drill & Health Vitals | System Admin | [ ] PENDING |
| **UAT-14** | Account Lockout (5 Failed Attempts) & Graceful Maintenance Mode | System Admin | [ ] PENDING |

---

## Detailed Step-by-Step Execution Scenarios

### Scenario UAT-01: First-Run Clean Production Setup & Mode Separation
- **Target Role:** Business Owner / System Administrator
- **Prerequisites:** Clean database installed or system setting `COMPANY_NAME` uninitialized.
- **Test Steps:**
  1. Open browser and access root URL (`http://localhost:5000` or production URL).
  2. Verify system automatically redirects to **First-Run Production Initializer Wizard**.
  3. Step 1 (Company Profile): Enter `Sonali Enterprises`, GSTIN `27AAAAA0000A1Z5`, Address, FY `2026-27`. Tap Next.
  4. Step 2 (Banking): Enter Bank Name `State Bank of India`, Account `39485729103`, IFSC `SBIN0001234`. Tap Next.
  5. Step 3 (Owner Access): Enter Owner Name `Sonali Patil`, Email `owner@sonalienterprises.com`, Password (min 8 chars).
  6. Step 4 (Mode Selection): Select **Clean Production Mode (0 Demo Records)**. Tap Finish & Launch ERP.
- **Expected Outcome:**
  - Database is committed with initial profile and default number series (`INV`, `PO`, `QT`, `EMP`, `ADV`).
  - Terminal/Database query confirms: `Client = 0`, `Worker = 0`, `PurchaseOrder = 0`, `Invoice = 0`.
  - Default statutory rules are seeded with `isConfirmed = false`.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-02: Rules Confirmation Center & CA Sign-Off
- **Target Role:** Chartered Accountant (CA) & Business Owner
- **Test Steps:**
  1. Log in as CA or Owner.
  2. Observe top red warning banner: *"7 Statutory Rules Pending CA / Owner Confirmation"*.
  3. Click **Rules Center &rarr;** to navigate to `Settings > Rules Confirmation`.
  4. Review list of statutory rules:
     - PF Wage Ceiling (₹15,000/mo cap, required role: CA)
     - ESIC Wage Ceiling (₹21,000/mo cap, required role: CA)
     - Payment of Bonus Act (8.33% capped at ₹7,000, required role: CA)
     - Maharashtra PT Slabs (₹200/mo, ₹300 Feb, Female exemption ≤ ₹25k, required role: CA)
     - Gratuity Accrual (4.81% basic, required role: CA)
     - Overtime Multiplier (2.0x, required role: Owner)
     - TDS Section 194C Rate (2.0% corporate, required role: CA)
  5. For each rule, click **Confirm Rule**, provide CA Membership / License number (e.g. `ICAI-M-089421`) and submit.
- **Expected Outcome:**
  - Progress meter advances from 0% to 100%.
  - Status updates to `CONFIRMED` with timestamp and license recorded.
  - Top warning banner automatically disappears once all 7 rules are confirmed.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-03: Real Data Import Kit with Messy File Dry-Run
- **Target Role:** HR Manager / Senior Accountant
- **Test Steps:**
  1. Navigate to `Settings > Data Import Kit`.
  2. Select dataset type: `Workers Master (Bio, Bank, Aadhaar, Wages)`.
  3. Click **Download Template (.csv)** and open the file.
  4. Deliberately insert invalid records:
     - Worker 1: Missing Aadhaar (less than 12 digits).
     - Worker 2: Invalid daily wage string (`"six hundred"` instead of numeric).
     - Worker 3: Valid record (`W-1099`, `Ramesh Shinde`, `750`, `123456789012`).
  5. Upload the messy CSV into the Dry-Run preview pane.
  6. Click **Run Dry-Run Validation**.
- **Expected Outcome:**
  - System flags exact row-level errors: Row 2 flagged for invalid Aadhaar; Row 3 flagged for wage parsing.
  - Summary shows: `Total: 3`, `Valid: 1`, `Errors: 2`.
  - Fix the rows, re-upload, and click **Commit Import Batch**.
  - Worker records are imported. Verify that clicking **Rollback Batch** deletes the imported batch without collateral data loss.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-04: Supervisor Mobile Attendance & Offline Sync Conflict
- **Target Role:** Site Shift Supervisor
- **Test Steps:**
  1. On a mobile phone (or 390px viewport), open `/attendance/mobile`.
  2. Select factory site: `Tata Motors - Chakan Unit 2` and Shift `A (06:00 - 14:00)`.
  3. Mark 5 workers as `Present` (tap green button), 1 as `Absent` (red button).
  4. For worker 1, tap `+OT` and enter `2.5` hours on the numeric keypad.
  5. Simulate loss of network (turn off Wi-Fi/data or DevTools Offline).
  6. Mark another worker and note the amber **Offline Queue (1 unsynced change)** badge.
  7. Turn network back on and tap **Sync Queue Now**.
- **Expected Outcome:**
  - Changes are stored safely in browser IndexedDB while offline.
  - Upon reconnection, changes sync safely to server without silent data loss.
  - In case of conflicting edits, supervisor is prompted with side-by-side comparison modal with audit timestamps.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-05: Absent-Today Replacement Desk
- **Target Role:** HR & Operations Manager
- **Test Steps:**
  1. Navigate to `Attendance > Absent-Today Desk`.
  2. Filter by date: Today.
  3. Observe site shortfall counter showing deficit (e.g. `Tata Motors: 2 Shortfall`).
  4. Click on the site card to open matching bench workers list (filtered by valid badge & gate pass).
  5. Tap **Deploy as Replacement** on bench worker `Suresh Gaikwad`.
  6. Tap WhatsApp icon to send ready assignment link to the worker.
- **Expected Outcome:**
  - Site shortfall count decreases by 1.
  - Replacement deployment record is logged in audit log with replacement reason.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-06: Attendance-Driven Invoicing with Certified Days Annexure
- **Target Role:** Senior Accountant
- **Test Steps:**
  1. Navigate to `Finance > Invoices`.
  2. Click **Generate Monthly Invoice**.
  3. Select Client: `Bharat Forge Ltd`, PO: `PO-2026-BF-01`, Month: `2026-05`.
  4. Verify system automatically pulls **Client-Certified Days** (e.g. 24.0 days) and approved overtime hours.
  5. Verify no manual rate/days typing is required; billing model applies hourly/daily rate cards.
  6. Verify PO line balance is checked against bill amount.
  7. Click **Generate Invoice with Annexure**.
- **Expected Outcome:**
  - Invoice created with GST breakdown (18% IGST / CGST+SGST).
  - Linked Annexure displays worker name, worker ID, certified days, OT hours, billing rate, and line total.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-07: Real Payroll Run with Wage Ceilings & Bank File
- **Target Role:** HR Manager & Managing Director
- **Test Steps:**
  1. Navigate to `Payroll > Monthly Salary`.
  2. Select Month: `2026-05` (ensure attendance muster for 2026-05 is locked).
  3. Click **Calculate Monthly Payroll**.
  4. Inspect calculation for Worker A (Basic Wage = ₹12,000):
     - PF Employee = 12% × ₹12,000 = ₹1,440.
     - ESI Employee = 0.75% × Gross = ₹90.
  5. Inspect calculation for Worker B (Basic Wage = ₹24,000):
     - Basic wage > ₹15,000 ceiling &rarr; PF capped at 12% of ₹15,000 = ₹1,800.
     - Gross wage > ₹21,000 ceiling &rarr; ESIC is ₹0 (Statutory Exemption applied).
  6. Click **Approve Payroll & Generate Bank NEFT/RTGS File**.
- **Expected Outcome:**
  - Payroll line records match statutory formula exactly.
  - Employer statutory cost stored per worker line for P&L reporting.
  - Bank payment CSV file generated with worker account number, IFSC, and net pay.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-08: Parallel-Run Reconciliation against Client Excel
- **Target Role:** Senior Accountant
- **Test Steps:**
  1. Navigate to `Settings > Parallel Reconciliation`.
  2. Select Month: `2026-05`.
  3. Paste client’s submitted payroll CSV (e.g. `workerCode, gross, pf, esi, pt, netPay`).
  4. Click **Run Parallel Reconciliation**.
- **Expected Outcome:**
  - System matches records by Worker Code.
  - Computes exact rupee difference per worker for Gross, PF, ESI, PT, and Net.
  - Categorizes variance cause (e.g. *"Client deducted 12% above statutory ceiling ₹15,000"* or *"Maharashtra PT slab difference"*).
  - Shows total variance summary proving numbers before final go-live.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-09: One-Click Backup & Automated Restore Drill
- **Target Role:** System Administrator
- **Test Steps:**
  1. Navigate to `Settings > System Health & Backups`.
  2. Review system vitals: Database Status (Healthy), Schema Tables (62 Tables), Disk Space.
  3. Click **Trigger Database Backup Now**.
  4. Verify backup timestamp appears in backup list.
  5. Click **Run Scratch Restore Drill**.
- **Expected Outcome:**
  - Background script restores snapshot into scratch DB `sonali_restore_drill_scratch`.
  - Compares all 62 table row counts against primary database.
  - Returns Drill Result: `SUCCESS (62/62 tables restored perfectly)` and safely cleans up scratch database.
- **Sign-off:** ___________________________ (Date: ____________)

---

### Scenario UAT-10: Account Lockout & Maintenance Mode
- **Target Role:** Security & System Administrator
- **Test Steps:**
  1. Attempt to log in with an incorrect password 5 consecutive times on `/login`.
  2. On the 5th attempt, verify error message: *"Account temporarily locked due to 5 failed login attempts. Try again in 15 minutes."* (HTTP 423).
  3. Log in with Owner credentials and toggle **Maintenance Mode = ON** in System Health.
  4. In an incognito window, attempt to access non-owner endpoints or login as Supervisor.
- **Expected Outcome:**
  - Non-owner users receive a graceful maintenance notice: *"System Under Scheduled Maintenance (HTTP 503)"*.
  - Owner accounts retain full access to perform database maintenance.
- **Sign-off:** ___________________________ (Date: ____________)

---

## Final Pilot Acceptance Sign-Off

We, the undersigned stakeholders of **Sonali Enterprises**, have conducted the above end-to-end acceptance tests across operational sites, finance, and statutory payroll. We verify that all calculations, audit packs, and safety mechanisms meet industrial compliance standards and authorize system go-live.

| Stakeholder Role | Name | Signature | Date |
|---|---|---|---|
| **Managing Director / Owner** | Sonali Patil | ________________________ | ____________ |
| **Chartered Accountant (CA)** | CA R. K. Joshi & Associates | ________________________ | ____________ |
| **Senior Accountant** | ________________________ | ________________________ | ____________ |
| **HR & Operations Head** | ________________________ | ________________________ | ____________ |
| **Lead Shift Supervisor** | ________________________ | ________________________ | ____________ |
