# Sonali Enterprises ERP — Complete Interaction & Control Inventory

**Document Version:** 2.0  
**Scope:** Complete Catalog of Every Route, Modal, Form, Table Action, and Interactive Control with Traceable Control IDs  

---

## Control ID Convention
Control IDs are assigned systematically using the format:  
`CTRL-[PAGE/HUB]-[COMPONENT]-[ACTION]`  
Example: `CTRL-DASH-KPI-DEPLOYED`, `CTRL-WRK-BENCH-DEPLOY`, `CTRL-INV-ROW-PAY`

---

## 1. Global Navigation & Shell Controls

| Control ID | UI Element | Route / Location | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `CTRL-NAV-SIDE-DASH` | Sidebar Button | Global Sidebar | All Roles | Navigates to Dashboard | **VERIFIED** |
| `CTRL-NAV-SIDE-WRK` | Sidebar Button | Global Sidebar | `OWNER`, `HR`, `SUPERVISOR`, `VIEWER` | Navigates to Workforce Hub | **VERIFIED** |
| `CTRL-NAV-SIDE-ATT` | Sidebar Button | Global Sidebar | `OWNER`, `HR`, `SUPERVISOR`, `ACCOUNTANT`, `VIEWER` | Navigates to Attendance Hub | **VERIFIED** |
| `CTRL-NAV-SIDE-FIN` | Sidebar Button | Global Sidebar | `OWNER`, `ACCOUNTANT`, `VIEWER` | Navigates to Finance Hub | **VERIFIED** |
| `CTRL-NAV-SIDE-PAY` | Sidebar Button | Global Sidebar | `OWNER`, `ACCOUNTANT`, `VIEWER` | Navigates to Payroll Hub | **VERIFIED** |
| `CTRL-NAV-SIDE-OPS` | Sidebar Button | Global Sidebar | All Roles | Navigates to Operations Hub | **VERIFIED** |
| `CTRL-NAV-SIDE-SET` | Sidebar Button | Global Sidebar | `OWNER`, `ACCOUNTANT`, `HR`, `VIEWER` | Navigates to Settings Hub | **VERIFIED** |
| `CTRL-NAV-USER-LOGOUT` | Button (Logout) | Global Sidebar Footer | All Roles | Logs out, clears auth token, returns to login | **VERIFIED** |
| `CTRL-HDR-OMNI-INPUT` | Search Input | Top Header | All Roles | Opens live Omnisearch popup (`Ctrl+K` / `/`) | **VERIFIED** |
| `CTRL-HDR-QUICK-CREATE` | Dropdown Button | Top Header | All Roles | Opens contextual "+ Create" menu for role | **VERIFIED** |
| `CTRL-HDR-NOTIF-BELL` | Bell Icon Button | Top Header | All Roles | Opens notifications dropdown with unread badge | **VERIFIED** |
| `CTRL-HDR-LANG-EN` | Capsule Button | Top Header | All Roles | Sets interface language to English | **VERIFIED** |
| `CTRL-HDR-LANG-MR` | Capsule Button | Top Header | All Roles | Sets interface language to Marathi (मराठी) | **VERIFIED** |
| `CTRL-HDR-LANG-HI` | Capsule Button | Top Header | All Roles | Sets interface language to Hindi (हिंदी) | **VERIFIED** |
| `CTRL-HDR-THEME-TOGGLE` | Capsule Button | Top Header | All Roles | Switches accent theme (Slate/Gold/Cream) | **VERIFIED** |

---

## 2. Dashboard Hub (`src/pages/Dashboard.jsx`)

| Control ID | UI Element | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| `CTRL-DASH-KPI-DEPLOYED` | KPI Card | `OWNER`, `SUPERVISOR` | Clicks to open Site Assignments & Bench | **VERIFIED** |
| `CTRL-DASH-KPI-POS` | KPI Card | `OWNER`, `ACCOUNTANT` | Clicks to open Purchase Orders & Budgets | **VERIFIED** |
| `CTRL-DASH-KPI-BILLED` | KPI Card | `OWNER`, `ACCOUNTANT` | Clicks to open Quotations & Invoices | **VERIFIED** |
| `CTRL-DASH-KPI-PROFIT` | KPI Card | `OWNER` Only | Clicks to open Profit & Loss breakdown | **VERIFIED** |
| `CTRL-DASH-KPI-BENCH` | KPI Card | All Roles | Clicks to open Available Bench workers | **VERIFIED** |
| `CTRL-DASH-ATTN-FIX` | Action Button | All Roles | Deep-links to exact pending approval/verification item | **VERIFIED** |
| `CTRL-DASH-QUICK-ATT` | Button | `SUPERVISOR`, `OWNER` | Opens Daily Attendance for today | **VERIFIED** |
| `CTRL-DASH-QUICK-WRK` | Button | `HR`, `OWNER`, `SUPERVISOR` | Opens Add Worker / Onboarding form | **VERIFIED** |
| `CTRL-DASH-QUICK-QUOTE` | Button | `ACCOUNTANT`, `OWNER` | Opens Create Quotation modal | **VERIFIED** |
| `CTRL-DASH-QUICK-PAY` | Button | `ACCOUNTANT`, `OWNER` | Opens Monthly Salary register | **VERIFIED** |

---

## 3. Workforce Hub (`src/pages/Workers.jsx`, `Onboarding.jsx`, `Deployments.jsx`, `Offboarding.jsx`)

| Control ID | UI Element | Page | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `CTRL-WRK-TAB-RECRUITER` | Tab Button | Workers | `OWNER`, `HR`, `SUPERVISOR` | Toggles Recruiter Overview mode | **VERIFIED** |
| `CTRL-WRK-TAB-MASTER` | Tab Button | Workers | `OWNER`, `HR`, `SUPERVISOR` | Toggles Master Worker Directory table | **VERIFIED** |
| `CTRL-WRK-REC-CARD` | Card | Workers | `OWNER`, `HR`, `SUPERVISOR` | Opens recruiter drill-down with plant accordions | **VERIFIED** |
| `CTRL-WRK-ACCORD-COMP` | Accordion Header | Workers | `OWNER`, `HR`, `SUPERVISOR` | Expands company deployment tree | **VERIFIED** |
| `CTRL-WRK-ACCORD-PLANT` | Accordion Header | Workers | `OWNER`, `HR`, `SUPERVISOR` | Expands plant worker table | **VERIFIED** |
| `CTRL-WRK-ROW-VIEW` | Button | Workers | All Roles | Opens Worker Profile modal | **VERIFIED** |
| `CTRL-WRK-ROW-EDIT` | Button | Workers | `OWNER`, `HR` | Opens Edit Worker modal with prefilled data | **VERIFIED** |
| `CTRL-WRK-ROW-VERIFY` | Button | Workers | `OWNER`, `HR` | Opens Quick Verification Workspace | **VERIFIED** |
| `CTRL-WRK-ROW-DEPLOY` | Button | Workers | `OWNER`, `HR`, `SUPERVISOR` | Opens Fast Placement Dialog for bench worker | **VERIFIED** |
| `CTRL-WRK-ROW-TRANSFER` | Button | Workers | `OWNER`, `HR` | Opens Supervisor Reassignment modal | **VERIFIED** |
| `CTRL-ONB-NEW-CANDIDATE` | Button | Onboarding | `OWNER`, `HR` | Initializes new candidate registration form | **VERIFIED** |
| `CTRL-ONB-STEPPER-NAV` | Step Pill | Onboarding | `OWNER`, `HR` | Navigates between Onboarding Steps 1–5 | **VERIFIED** |
| `CTRL-ONB-ACTIVATE-BTN` | Primary Button | Onboarding | `OWNER`, `HR` | Verifies prerequisites and activates worker | **VERIFIED** |
| `CTRL-ONB-SHARE-LINK` | Button | Onboarding | `OWNER`, `HR` | Copies WhatsApp candidate registration link | **VERIFIED** |
| `CTRL-DEP-QUICK-ASSIGN` | Button | Deployments | `OWNER`, `HR`, `SUPERVISOR` | Places available bench worker at factory site | **VERIFIED** |
| `CTRL-DEP-END-DEPLOY` | Button | Deployments | `OWNER`, `HR` | Ends active placement, returns worker to bench | **VERIFIED** |
| `CTRL-DEP-TRANSFER-SITE` | Button | Deployments | `OWNER`, `HR` | Transfers worker from Plant A to Plant B | **VERIFIED** |
| `CTRL-OFF-INITIATE-BTN` | Button | Offboarding | `OWNER`, `HR` | Starts worker exit clearance & settlement | **VERIFIED** |
| `CTRL-OFF-SETTLE-SLIP` | Button | Offboarding | `OWNER`, `HR` | Opens and prints final wage settlement slip | **VERIFIED** |
| `CTRL-OFF-EXP-LETTER` | Button | Offboarding | `OWNER`, `HR` | Generates and prints official experience letter | **VERIFIED** |

---

## 4. Attendance Hub (`src/pages/Attendance.jsx`)

| Control ID | UI Element | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| `CTRL-ATT-SITE-SELECT` | Dropdown Select | `SUPERVISOR`, `HR`, `OWNER` | Selects manufacturing plant location | **VERIFIED** |
| `CTRL-ATT-DATE-SELECT` | Date Picker | `SUPERVISOR`, `HR`, `OWNER` | Selects attendance date (defaults to today) | **VERIFIED** |
| `CTRL-ATT-MARK-ALL` | Button | `SUPERVISOR`, `HR`, `OWNER` | Marks all site workers as Present in 1 click | **VERIFIED** |
| `CTRL-ATT-SAVE-BTN` | Button | `SUPERVISOR`, `HR`, `OWNER` | Persists attendance to database with audit log | **VERIFIED** |
| `CTRL-ATT-MONTH-LOCK` | Button | `OWNER`, `HR` | Locks attendance muster for monthly payroll | **VERIFIED** |
| `CTRL-ATT-CORRECTION` | Button | `SUPERVISOR` | Submits attendance correction request | **VERIFIED** |

---

## 5. Finance Hub (`src/pages/Invoices.jsx`, `Quotations.jsx`, `PurchaseOrders.jsx`)

| Control ID | UI Element | Page | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `CTRL-INV-RECORD-PAY` | Button | Invoices | `OWNER`, `ACCOUNTANT` | Opens Record Client Payment dialog | **VERIFIED** |
| `CTRL-INV-CONFIRM-PAY` | Primary Button | Invoices Modal | `OWNER`, `ACCOUNTANT` | Submits payment with bank UTR reference | **VERIFIED** |
| `CTRL-INV-PRINT-PDF` | Button | Invoices | `OWNER`, `ACCOUNTANT` | Triggers browser print/PDF for GST invoice | **VERIFIED** |
| `CTRL-QTN-NEW-BTN` | Button | Quotations | `OWNER`, `ACCOUNTANT` | Opens Create Quotation modal | **VERIFIED** |
| `CTRL-QTN-SUBMIT-APP` | Button | Quotations | `OWNER`, `ACCOUNTANT` | Submits draft quotation for director approval | **VERIFIED** |
| `CTRL-QTN-APPROVE-BTN` | Button | Quotations / Approvals | `OWNER` Only | Approves quotation rate card | **VERIFIED** |
| `CTRL-QTN-REJECT-BTN` | Button | Quotations / Approvals | `OWNER` Only | Rejects quotation with required reason | **VERIFIED** |
| `CTRL-PO-RENEW-BTN` | Button | Purchase Orders | `OWNER`, `ACCOUNTANT` | Extends PO budget and expiry date | **VERIFIED** |

---

## 6. Payroll Hub (`src/pages/Payroll.jsx`, `ProfitLoss.jsx`)

| Control ID | UI Element | Page | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `CTRL-PAY-EXP-BANK-FILE` | Button | Payroll | `OWNER`, `ACCOUNTANT` | Exports NEFT CSV file for bank upload | **VERIFIED** |
| `CTRL-PAY-CONFIRM-BULK` | Button | Payroll | `OWNER`, `ACCOUNTANT` | Records bulk salary disbursement with batch UTR | **VERIFIED** |
| `CTRL-PAY-INDIV-PAY` | Button | Payroll Row | `OWNER`, `ACCOUNTANT` | Records individual salary payment with UTR | **VERIFIED** |
| `CTRL-PL-MONTH-FILTER` | Select Dropdown | Profit & Loss | `OWNER` Only | Filters financial P&L by calendar month | **VERIFIED** |

---

## 7. Document Verification Workspace (`src/components/QuickVerificationWorkspace.jsx`)

| Control ID | UI Element | Authorized Roles | Action & Expected Outcome | Status |
| :--- | :--- | :--- | :--- | :---: |
| `CTRL-KYC-DOC-TAB` | Document Pill | `OWNER`, `HR` | Switches between Aadhaar, Bank, Medical, Police | **VERIFIED** |
| `CTRL-KYC-OUTCOME-SELECT` | Radio / Select | `OWNER`, `HR` | Selects VERIFIED, MISMATCH, EXPIRED, FAILED | **VERIFIED** |
| `CTRL-KYC-REASON-SELECT` | Dropdown | `OWNER`, `HR` | Selects standardized reason code for review | **VERIFIED** |
| `CTRL-KYC-PORTAL-LINK` | External Link | `OWNER`, `HR` | Opens official gov portal in new tab | **VERIFIED** |
| `CTRL-KYC-SAVE-RESULT` | Button | `OWNER`, `HR` | Records result to worker KYC record and audit log | **VERIFIED** |
| `CTRL-KYC-COMPLETE-SESS` | Primary Button | `OWNER`, `HR` | Gated session completion, unlocks deployment | **VERIFIED** |
| `CTRL-KYC-NEXT-WORKER` | Button | `OWNER`, `HR` | Advances workspace to next unverified worker | **VERIFIED** |
