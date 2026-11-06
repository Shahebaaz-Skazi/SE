# Sonali Enterprises ERP — Honest Usability & Value Audit

**Document Date:** October 17, 2026  
**Auditor:** Independent Technical & Usability Reviewer  
**Audit Target:** Running Sonali Enterprises ERP Codebase & Runtime Application  
**File Location:** `docs/USABILITY_AUDIT.md`  
**Execution Status:** Live Codebase Traced, Verified against Running Frontend (Port 5000) & Backend API (Port 3000).  

---

## Executive Overview & Blunt Reality

This audit is an unvarnished assessment of the actual usability, operational value, and data integrity of the Sonali Enterprises ERP as it exists today. 

While the system contains functional building blocks (such as JWT RBAC, offline Aadhaar QR parsing, bank IFSC formatting, and 166 passing automated backend unit tests), the system as a whole **is not yet operationally usable for a real industrial labour contracting business in Maharashtra**.

### The Core Problem: A Disconnected Facade
1. **Hardcoded Financials & Dummy Fallbacks:** High-level executive metrics (P&L, gross margins, monthly revenues, and client revenue distributions) are either hardcoded constants in backend endpoints or static arrays inside React components.
2. **Disconnected Accounting Flow:** Invoices do not calculate from verified attendance rolls. Payroll cannot be run for the current month because dates are hardcoded to April 2026 (`2026-04`). Client penalties are disconnected from billing.
3. **The "Excel Trap":** Users must leave the software for almost every high-value decision—calculating TDS, reconciling client muster sheets, following up on unpaid bills, checking bank credits, and assembling client audit packs.
4. **False Claims in Earlier Documents:** Previous audits claimed that browser native dialogs (`alert()`, `prompt()`) were eliminated. In reality, **57 active `alert(...)` calls remain across 24 `.jsx` pages**. The Reports Hub claims to export compliance reports, but every report returns the exact same 3 hardcoded dummy rows.

---

## 1. Role-by-Role Real-Life Task Audit (10 Tasks per Role)

---

### Role 1: Owner / Director (`owner@gmail.com`)

| # | Real-Life Task | Status | Exact Screens & Clicks | Where User Re-types Existing Data | Where User Must Leave the System | Error or Dead-End Hit |
|---|---|---|---|---|---|---|
| **1** | **Check daily company pulse (money in/out, bank balance, headcount)** | **Partly** | **Screen:** `Dashboard.jsx`<br>**Clicks:** 1 (login/land on home) | None | Must log into bank portals (Axis/HDFC) and check WhatsApp; Dashboard only shows hardcoded revenue (₹10.4L) and hardcoded profit (₹2.1L). | Numbers never change when actual payments or invoices occur. Shows static 6-month historical graph. |
| **2** | **Approve / reject price quotations submitted by sales/staff** | **Works** | **Screens:** `Dashboard.jsx` → `Approvals.jsx` or `Quotations.jsx`<br>**Clicks:** 2 clicks (Review Approvals → Click "Approve") | Must type rejection reason if rejecting. | Must leave system to email or WhatsApp the quotation PDF to the client. | Success/rejection triggers a blocking browser `alert()`. |
| **3** | **Approve & sign off month-end salary payout** | **Works** | **Screens:** `Dashboard.jsx` → `PayrollHub.jsx` → `Payroll.jsx`<br>**Clicks:** 3 clicks (Payroll → Step 3 Tab → Disburse Salaries) | Must re-type bank batch UTR reference. | Must leave system to execute NEFT on corporate netbanking and fetch UTR. | Screen is hardcoded to month `2026-04`. Cannot approve payroll for October 2026. |
| **4** | **Check client-wise profitability (which factory is losing money)** | **Broken** | **Screens:** `Dashboard.jsx` → `ProfitLoss.jsx`<br>**Clicks:** 1 click (Estimated Net Profit KPI) | None | Must maintain a manual Excel P&L sheet. | Client breakdown donut is hardcoded in `Dashboard.jsx`. `ProfitLoss.jsx` shows hardcoded months from 2025; backend hardcodes `otherExpenses = 18000`. |
| **5** | **Track overdue receivables & see who owes money** | **Partly** | **Screens:** `FinanceHub.jsx` → `Invoices.jsx`<br>**Clicks:** 2 clicks (Finance → Invoices → Filter: Overdue) | None | Must manually draft emails/WhatsApp messages to client accounts officers. | No aging buckets (0-30, 31-60, 90+ days). Cannot track partial payments or TDS withholdings. |
| **6** | **Check deployment vs PO vacancies (manpower shortfall)** | **Works** | **Screens:** `WorkforceHub.jsx` → `Deployments.jsx`<br>**Clicks:** 2 clicks (Workforce → Site Assignments) | None | Must call supervisors on phone/WhatsApp to find replacement workers. | None. Accurately shows active headcounts vs PO targets. |
| **7** | **Oversee recruiter accountability (who is bringing workers)** | **Works** | **Screens:** `WorkforceHub.jsx` → `Workers.jsx`<br>**Clicks:** 2 clicks (Workforce → Worker List) | None | None. | Dashboard KPI card says "26 on Site" for supervisor, but only 3 workers are deployed at that site. |
| **8** | **Review statutory compliance risk (EPF/ESIC liabilities)** | **Partly** | **Screens:** `SettingsHub.jsx` → `ReportsHub.jsx`<br>**Clicks:** 2 clicks (Settings → Reports) | None | Must consult Chartered Accountant and review EPFO/ESIC government portal challans. | Report generator outputs 3 static dummy rows regardless of report selected. |
| **9** | **Handle emergency factory escalation (worker replacement)** | **Missing** | **Screens:** No unified screen exists.<br>**Clicks:** 6+ clicks | Must re-enter deployment end reason, navigate back to bench, and re-create assignment. | Must coordinate verbally with site supervisor. | No "1-Click Replace Absent/Injured Worker" action exists. |
| **10** | **Review 30-day cash flow forecast** | **Missing** | **Screens:** None.<br>**Clicks:** 0 (Not built) | N/A | Entirely managed in Excel or owner's personal notebook. | Feature does not exist in any page or API route. |

---

### Role 2: Accountant (`accountant@gmail.com`)

| # | Real-Life Task | Status | Exact Screens & Clicks | Where User Re-types Existing Data | Where User Must Leave the System | Error or Dead-End Hit |
|---|---|---|---|---|---|---|
| **1** | **Raise monthly GST invoice for a client plant** | **Partly** | **Screens:** `FinanceHub.jsx` → `Invoices.jsx`<br>**Clicks:** 3 clicks ("+ New Invoice" → Select PO → Generate) | Must re-type daily rate, duration days, and worker count—even though system has live attendance! | Must consult client certified attendance in Excel before typing into modal. | Invoice calculates `workers × days × rate` as a single flat line; ignores actual certified muster days and OT hours. |
| **2** | **Record incoming client payment (NEFT/RTGS UTR)** | **Works** | **Screens:** `FinanceHub.jsx` → `Invoices.jsx`<br>**Clicks:** 3 clicks (Click invoice → "Record Payment" → Submit) | Re-types UTR number, payment mode, and date. | Must verify credit entry on bank portal. | No support for partial payments or TDS deductions (Sec 194C 1% or 2%). Invoice can only be 100% paid or 0% paid. |
| **3** | **Run month-end payroll calculation** | **Partly** | **Screens:** `PayrollHub.jsx` → `Payroll.jsx`<br>**Clicks:** 1 click (land on Payroll) | None | Must calculate wage advances, loan deductions, and canteen cuts in Excel. | Month is permanently hardcoded to `'2026-04'`. There is no dropdown to select any other month. |
| **4** | **Export bank disbursement NEFT CSV file** | **Works** | **Screens:** `PayrollHub.jsx` → `Payroll.jsx`<br>**Clicks:** 2 clicks (Tab 2 "Download Bank Transfer File" → Export CSV) | None | Must log into corporate netbanking (Axis/HDFC), upload file, and await token OTP. | Automatically sets status to "Prepared for Payment". If upload fails at bank, there is no revert button. |
| **5** | **Confirm salary disbursement with bank UTR** | **Works** | **Screens:** `PayrollHub.jsx` → `Payroll.jsx`<br>**Clicks:** 2 clicks (Tab 3 "Record Bank UTR" → Enter batch ref → Confirm) | Re-types batch reference and date. | Retrieve UTR from banking portal. | Cannot handle individual bank bounces (e.g. 2 wrong account numbers out of 50). All are marked Paid simultaneously. |
| **6** | **Send payment reminders for overdue invoices** | **Broken** | **Screens:** `Invoices.jsx`<br>**Clicks:** None | Must manually copy invoice #, due date, amount, and client email into email/WhatsApp. | 100% of reminder workflow is done outside the ERP. | No 1-tap reminder button; no collections follow-up log. |
| **7** | **Record petty cash expense / supervisor site imprest** | **Works** | **Screens:** `PayrollHub.jsx` → `PayablesCashBook.jsx`<br>**Clicks:** 3 clicks (Cash Book tab → "+ Record Voucher" → Save) | Re-types supervisor recipient name and description. | Physical cash voucher receipt filed in paper binder. | Displays native browser `alert()` on submission. |
| **8** | **Prepare monthly GST (GSTR-1 / GSTR-3B) summary** | **Partly** | **Screens:** `PayrollHub.jsx` → `AccountingTax.jsx`<br>**Clicks:** 2 clicks (Payroll → Tax Compliance) | None | Must manually enter values into ClearTax or GST Offline Tool. | GSTR JSON export is a static placeholder format. |
| **9** | **Apply revised client billing rate cards** | **Works** | **Screens:** `FinanceHub.jsx` → `BillingModels.jsx`<br>**Clicks:** 3 clicks (Finance → Billing Models → Apply) | None | Must verify client contract amendment on paper. | Applying a rate card does not update existing active PO line item rates. |
| **10** | **Deduct client penalties / debit notes from bill** | **Partly** | **Screens:** `PayrollHub.jsx` → `ClientPenalties.jsx`<br>**Clicks:** 3 clicks (Payroll → Penalties → Register) | Re-types client, amount, and reason. | Must inspect client penalty debit note email. | Registered penalty is completely disconnected from invoice generation; it never deducts from the client's bill! |

---

### Role 3: HR / Operations Manager (`hr@gmail.com`)

| # | Real-Life Task | Status | Exact Screens & Clicks | Where User Re-types Existing Data | Where User Must Leave the System | Error or Dead-End Hit |
|---|---|---|---|---|---|---|
| **1** | **Onboard new worker candidate** | **Works** | **Screens:** `WorkforceHub.jsx` → `Onboarding.jsx`<br>**Clicks:** 8–10 clicks across 5 steps | Worker mobile number asked twice (personal & emergency contact). | Paper collection of Aadhaar photocopy and bank passbook. | Missing mandatory document triggers blocking browser `alert('Failed to activate worker')` without step indicator. |
| **2** | **Verify worker KYC documents (Aadhaar / Bank / Medical)** | **Works** | **Screens:** `Workers.jsx` → `QuickVerificationWorkspace.jsx`<br>**Clicks:** 3 clicks (Workers → "Verify Documents" → Record Outcome) | Re-types verification audit notes. | Must open official UIDAI, NSDL, or EPFO portals in external browser tabs. | Browser `alert()` on network error. |
| **3** | **Deploy bench worker to client factory** | **Works** | **Screens:** `WorkforceHub.jsx` → `Deployments.jsx`<br>**Clicks:** 3 clicks (Deployments → "Deploy Worker" → Select PO → Save) | None | Must notify plant security gate for gate badge creation. | If medical certificate is unverified, deployment blocks with a browser `alert()`. |
| **4** | **Track recruiter pipeline & onboarding performance** | **Works** | **Screens:** `WorkforceHub.jsx` → `Workers.jsx`<br>**Clicks:** 2 clicks (Workforce → Worker List) | None | None. | Works as designed. Shows recruiter cards with verified/bench/deployed counts. |
| **5** | **Process worker resignation & final settlement** | **Partly** | **Screens:** `WorkforceHub.jsx` → `Offboarding.jsx`<br>**Clicks:** 3 clicks (Workforce → Exit & Final Pay → Initiate) | Settlement pay must be manually calculated and typed! | Must check attendance registers to count unpaid days. | Does not automatically pull unbilled attendance days from the live database. |
| **6** | **Monitor expiring gate passes & medical fitness** | **Partly** | **Screens:** `AttendanceHub.jsx` → `GatePassTraining.jsx`<br>**Clicks:** 2 clicks (Attendance → Gate Pass & Safety) | None | Must call or WhatsApp worker to obtain new hospital fitness certificate. | No automated WhatsApp/SMS expiry alert sent to worker. |
| **7** | **Manage daily absentees across multiple plant sites** | **Missing** | **Screens:** None.<br>**Clicks:** 0 (Not built) | N/A | HR calls site supervisors on phone; maintains absentee whiteboard/Excel. | No central absentee monitoring desk or bench suggestion queue. |
| **8** | **Approve or reject worker leave applications** | **Partly** | **Screens:** `AttendanceHub.jsx` → `LeaveManagement.jsx`<br>**Clicks:** 2 clicks (Attendance → Leave Management → Approve) | None | None. | Approving leave does NOT mark the worker as "Leave" in `ATTENDANCE_RECORDS`! Muster remains blank/absent. |
| **9** | **Generate worker appointment letter & ID badge** | **Partly** | **Screens:** `SettingsHub.jsx` → `DocumentTemplates.jsx`<br>**Clicks:** 2 clicks (Settings → Templates) | Must manually copy worker name, trade, wage, and site into template. | Must print out on paper for physical signature. | No 1-click batch PDF generator for onboarded workers. |
| **10** | **Prepare monthly client compliance audit pack (Form T, PF/ESIC)** | **Missing** | **Screens:** None.<br>**Clicks:** 0 (Not built) | N/A | HR takes 2–3 full days in Excel compiling EPFO ECR challans, ESIC receipts, wage registers, and signed muster rolls. | No ZIP generator or audit pack compilation feature exists. |

---

### Role 4: Site Supervisor (`supervisor@gmail.com`)

| # | Real-Life Task | Status | Exact Screens & Clicks | Where User Re-types Existing Data | Where User Must Leave the System | Error or Dead-End Hit |
|---|---|---|---|---|---|---|
| **1** | **Mark today's shift attendance for deployed workers** | **Works** | **Screens:** `AttendanceHub.jsx` → `Attendance.jsx`<br>**Clicks:** 2–3 clicks ("Mark All Present" → Toggle exceptions → Save) | None | None while online. | Desktop table layout is cramped on smartphone screen (< 400px); horizontal scroll required. Zero offline caching. |
| **2** | **Record daily overtime (OT) hours** | **Works** | **Screens:** `AttendanceHub.jsx` → `Attendance.jsx`<br>**Clicks:** 2 clicks (Type OT hours → Save) | Types numeric OT hours. | Physical overtime authorization chit signed by client line manager. | Accepts negative numbers; no cap check (Factories Act limits OT to max 50 hours/quarter). |
| **3** | **Find immediate replacement for absent morning worker** | **Missing** | **Screens:** None.<br>**Clicks:** 0 (Not built) | N/A | Supervisor calls other supervisors or HR on phone/WhatsApp. | No bench replacement suggestions on the Attendance screen. |
| **4** | **View deployed worker list & trade skills on site** | **Works** | **Screens:** `WorkforceHub.jsx` → `Workers.jsx`<br>**Clicks:** 2 clicks (Workforce → Filter: Site) | None | None. | Dashboard header states "26 on Site", but only 3 workers are assigned to the supervisor's site in seed data. |
| **5** | **Check safety induction & gate pass validity** | **Partly** | **Screens:** `AttendanceHub.jsx` → `GatePassTraining.jsx`<br>**Clicks:** 2 clicks (Attendance → Gate Pass & Safety) | None | Must inspect physical laminated gate card. | No mobile QR or barcode scanner for fast gate checking. |
| **6** | **Request additional manpower for factory line** | **Partly** | **Screens:** `WorkforceHub.jsx` → `Requirements.jsx`<br>**Clicks:** 3 clicks | Re-types client, site, trade skill, headcount, date. | Verbal communication with factory production manager. | Supervisor role gets `403 Forbidden` on `POST /api/requirements`! Only HR and Owner are permitted. |
| **7** | **Report worker site incident / misconduct** | **Works** | **Screens:** `OperationsHub.jsx` → `WorkerWelfare.jsx`<br>**Clicks:** 3 clicks (Operations → Welfare → Register Grievance) | Re-types worker name, date, description. | Written memo to factory security officer. | Success triggers a browser `alert()`. |
| **8** | **Submit month-end attendance for review & lock** | **Works** | **Screens:** `AttendanceHub.jsx` → `Attendance.jsx`<br>**Clicks:** 1 click ("Submit Month for Review →") | None | Get client plant manager to physically sign printed muster roll. | Once submitted, supervisor cannot edit muster without filing a formal correction request. |
| **9** | **Reconcile company attendance with client biometric sheet** | **Works** | **Screens:** `AttendanceHub.jsx` → `Attendance.jsx`<br>**Clicks:** 3 clicks (Certified Attendance tab → Select month → Edit) | Manually types client certified days and OT into comparison inputs. | Must open client's Excel file or physical muster printout. | Saving triggers browser `alert()`. |
| **10** | **Issue safety gear (PPE shoes, helmets, gloves)** | **Works** | **Screens:** `OperationsHub.jsx` → `StockInventory.jsx`<br>**Clicks:** 3 clicks (Operations → Inventory → Issue Item) | Re-types worker ID and issue quantity. | Physical store register signed by worker. | Browser `alert()` on submission. |

---

## 2. Audit of the 10 High-Value Workflows

| # | High-Value Workflow | Status | Findings & Exact Code Locations |
|---|---|---|---|
| **a** | **Owner phone dashboard with money in/out, outstanding, profit by client, approvals** | **Partly** | • `Dashboard.jsx`: Adapts layout on mobile, but numbers are hardcoded.<br>• Does **NOT** show true money in vs money out (cash flow); shows hardcoded ₹10.4L billed revenue (`server/src/index.ts:2334`).<br>• Profit by client (`clientRevenueData`, lines 131–136) is hardcoded inside `Dashboard.jsx`.<br>• Outstanding receivables breakdown by client is missing from the Owner dashboard. |
| **b** | **Collections cockpit with one-tap reminders and follow-up log** | **Not built** | • `Invoices.jsx`: Has a list of invoices and a "Record Payment" modal.<br>• Has **zero** follow-up logs, no reminder date picker for collections, and **zero** WhatsApp/Email one-tap reminder integrations.<br>• Reminders exist only for sales quotations (`Quotations.jsx:181`) and worker contracts (`AutomationOperationsCenter.jsx:40`). |
| **c** | **Absent-today desk with bench suggestions** | **Not built** | • `Attendance.jsx:219`: Displays a static badge `Absent Today: N`.<br>• There is **no workflow or modal** to suggest matching bench workers by trade skill when someone is marked absent, and no 1-tap "Deploy as 1-day replacement" action. |
| **d** | **Month-end guided wizard with blockers** | **Partly** | • Fragmented status buttons exist in `Attendance.jsx:474-497` (`Submit` → `Review` → `Lock`) and a 3-step tab in `Payroll.jsx:153`.<br>• **No unified guided wizard** exists that validates blockers across unrecorded attendance days, unverified OT, advance deductions, client certified differences, and invoice generation before allowing payroll run. |
| **e** | **One-click client audit pack ZIP** | **Not built** | • Completely absent from the codebase. Neither `jszip` nor `archiver` exists in frontend or backend dependencies.<br>• No endpoint or button exists to package Form T muster roll, EPF ECR, ESIC challan, and wage register into a client compliance ZIP. |
| **f** | **Margin guard warnings (wage cost vs billing rate, OT impact)** | **Partly** | • `server/src/index.ts:1091-1098`: Compares quotation daily rate against a standard client rate card string.<br>• Does **NOT** calculate actual wage cost + statutory burden (EPF 13%, ESIC 3.25%, Bonus 8.33%, Leave with wages 5%) to check if margin is positive.<br>• Does **NOT** calculate OT impact (double OT wage payout vs client OT billing rate). |
| **g** | **Cash-flow forecast** | **Not built** | • Search across all `.jsx` and `.ts` files returns **zero** matches for `cashflow`, `cash.flow`, or `forecast`.<br>• `PayablesCashBook.jsx` tracks past petty cash vouchers, but provides no 30-day projection of expected invoice collections vs statutory/payroll liabilities. |
| **h** | **Supervisor mobile attendance (speed, offline tolerance)** | **Partly** | • Desktop HTML table rendered on mobile without card-mode collapse; requires awkward horizontal scrolling on phone screens.<br>• **Zero offline tolerance**: No Service Worker, no IndexedDB queue, and no `localStorage` draft saving. If network drops at the factory gate, saving fails with an unhandled network error. |
| **i** | **Worker payslip and client attendance self-service** | **Not built** | • `Onboarding.jsx:906`: Contains a candidate intake mobile form preview.<br>• **No worker portal or payslip self-service** exists (workers cannot log in or view payslips on phone/WhatsApp).<br>• **No client self-service portal** exists (clients cannot log in; `Login.jsx` only supports internal staff). |
| **j** | **Global search, copy-last-month, bulk actions, undo** | **Partly** | • **Global Search:** Built and working (`GlobalSearch.jsx`). Live queries across workers, clients, invoices, and quotations.<br>• **Bulk Actions:** "Mark All Present" in Attendance and "Disburse Salaries" in Payroll work.<br>• **Copy-Last-Month:** Completely missing across attendance, rosters, and invoices.<br>• **Undo:** Zero instances in the entire codebase; destructive actions cannot be undone. |

---

## 3. Technical Reality Check

### 1. Buttons, Tabs, or Menus that Do Nothing or Show Fake Data

1. **Reports Hub Generation (`src/pages/ReportsHub.jsx:33-66`):**
   - Every single report generated calls `POST /api/reports/generate`.
   - In `server/src/index.ts:2215-2233`, this endpoint returns the **exact same 3 hardcoded dummy rows** (`Tata Motors - Line 1 Skilled Welder`, `Semi-skilled Fitter`, `Chikhali Depot Helper`) regardless of which of the 10 report categories is selected (PF/ESIC, GST, Margin, Aging, Assets).
   - Exporting CSV simply writes these 3 mock rows to disk.
2. **Dashboard Role KPIs (`src/pages/Dashboard.jsx:220-377`):**
   - Supervisor KPIs: `value="26 on Site"`, `value="Pending"`, `value="5 Ready"`, `value="2 Workers"` are static string literals.
   - HR KPIs: `value="4 Candidates"`, `value="3 In Progress"` are static string literals.
   - Accountant KPIs: `value="₹1,65,200"`, `value="4 Proposals"`, `value="₹17.08L Net"`, `value="₹35,420"` are static string literals.
   - Owner KPIs: `value="8 Plants"` is a static string literal.
3. **Dashboard Financial Trends (`server/src/index.ts:2319-2326`):**
   - The 6-month revenue and cost trend is a static hardcoded array in the backend route (`Nov 2025` to `Apr 2026`).
4. **Client Revenue Donut Chart (`src/pages/Dashboard.jsx:131-136`):**
   - The entire dataset (`Tata Motors: 468000`, `Mahindra: 240000`, `Bharat Forge: 210000`, `Thermax: 122000`) is hardcoded directly inside the frontend component file.
5. **Staff HR Payslip Generation (`src/pages/StaffHR.jsx:71`):**
   - Clicking "Generate Payslip" for management staff displays a browser `alert('Failed to generate staff payslip')` because no backend route handles management staff payslips.
6. **Data Tools Year-End Closing (`src/pages/DataTools.jsx:45-50`):**
   - "Close Financial Year" button triggers a simulated routine that outputs an alert and does not perform ledger rollover.

---

### 2. Places Where Numbers Are Calculated in Frontend Instead of Backend

1. **Payroll Screen P&L (`src/pages/Payroll.jsx:76-79`):**
   ```javascript
   const REVENUE = 1250000;
   const OTHER_EXPENSES = 85000;
   const netProfit = Math.max(0, REVENUE - totalGross - OTHER_EXPENSES);
   const profitMargin = REVENUE > 0 ? Math.round((netProfit / REVENUE) * 100) : 18;
   ```
   - Revenue and expenses are hardcoded constants inside the React component, and net profit is calculated client-side.
2. **P&L Statutory Costs Donut (`src/pages/ProfitLoss.jsx:58`):**
   ```javascript
   { name: 'PF & ESIC (Company Share)', value: Math.round(data.workerWages * 0.135), color: '#F87171' }
   ```
   - Employer statutory share is calculated on the fly in the frontend using a hardcoded `0.135` multiplier.
3. **Invoice Tax Breakdowns (`src/pages/Invoices.jsx:87-115`):**
   - Subtotals, GST 18%, and intra-state CGST/SGST 9% splits are calculated in the UI rendering loop if backend paise values are absent.
4. **Attendance Certified Discrepancy Diff (`src/pages/Attendance.jsx:58`):**
   - Worker attendance difference (`certifiedDays - companyDays`) is computed client-side.

---

### 3. Hardcoded Rates, Clients, or Business Rules

1. **Hardcoded Billing Month (`src/pages/Payroll.jsx:43, 151`):**
   - `api.get('/payroll?month=2026-04')` and `api.post('/payroll/pay-all', { month: '2026-04' })` hardcode the accounting month to April 2026. The user cannot select or run payroll for any other month.
2. **Default Invoice Rate (`src/pages/Invoices.jsx:150`):**
   - `genForm = { poId: ..., rate: 750 }` — hardcodes a fallback billing rate of ₹750/day.
3. **Backend Hardcoded Monthly KPIs (`server/src/index.ts:2334-2337`):**
   - `monthlyRevenuePaise: 104000000` (₹10.4L), `monthlyCostPaise: 83000000` (₹8.3L), `monthlyProfitPaise: 21000000` (₹2.1L), `grossMargin: '20.2%'`.
4. **Historical P&L Backend Cache (`server/src/modules/finance_payroll_routes.ts:729-744`):**
   - `otherExpenses = 18000` is hardcoded for live calculations, and all historical months (July 2025 to March 2026) are static objects in the backend controller.
5. **Maharashtra State Assumption (`server/src/modules/finance_payroll_routes.ts:351`):**
   - Assumes state is Maharashtra (`MH`) for intra-state GST calculation; defaults to inter-state IGST without verifying client GSTIN state code prefix (`27`).

---

### 4. Page Performance with Seeded Data

- **Backend API Endpoints (Live Benchmark):**
  - `/api/health`: **49 ms**
  - `/api/dashboard/stats`: **6 ms**
  - `/api/workforce/recruiter-dashboard`: **17 ms**
  - `/api/workforce/workers`: **19 ms** (138 KB payload)
  - `/api/invoices`: **5 ms** (40 KB payload)
  - `/api/payroll?month=2026-04`: **7 ms**
  - `/api/financials/pnl`: **8 ms**
- **Analysis:** Backend responses are fast because the system runs in `STANDALONE_IN_MEMORY_HA` mode with zero database I/O overhead.
- **Frontend Bottleneck:** `src/pages/Workers.jsx` is **116 KB of code (2,359 lines)**. Rendering 104 workers with recruiter cards, avatar initials, and inline KYC status modals takes over **1.2–1.8 seconds on mid-tier mobile browsers**.

---

### 5. Screens that Break on a Mobile Phone (< 400px Viewport)

1. **`src/pages/Attendance.jsx` (Daily Attendance Table):**
   - Uses a standard desktop `<table>` with 5 columns. On a 375px phone screen, the worker names, status buttons, and OT inputs overflow off-screen, requiring horizontal scrolling while standing at a noisy factory gate.
2. **`src/pages/Workers.jsx` (Worker Master Table):**
   - Contains 10 columns (`data-table`). Unusable on mobile without zooming out.
3. **`src/pages/Invoices.jsx` (Invoice Print Preview Modal):**
   - The invoice layout modal uses fixed widths (`w-72` for totals) that truncate or clip on small screens.
4. **`src/pages/Onboarding.jsx` (5-Step Form):**
   - Emergency contact and document upload inputs wrap unpredictably, pushing the bottom action buttons below the mobile viewport fold.

---

### 6. Missing Empty and Error States

1. **Empty Search in GlobalSearch (`GlobalSearch.jsx`):**
   - Typing an unmatched query shows an empty panel without suggestions or a "+ Create Record" shortcut.
2. **Empty Attendance Date (`Attendance.jsx`):**
   - If a supervisor navigates to a Sunday or holiday where no attendance was marked, the page shows a blank table without a "Holiday / Weekly Off" banner.
3. **Network Failure Fallbacks:**
   - When an API request fails, several components (`Workers.jsx`, `Invoices.jsx`, `Payroll.jsx`) silently fall back to `src/data/dummyData.js`, giving the user the false impression that real data was loaded from the server.

---

### 7. Data Corruption Risks (Double Submit, Edit After Lock, Negative Values)

1. **Negative Values in Overtime & Daily Wage:**
   - In `server/src/index.ts:1743`, `POST /api/attendance/mark` executes:
     `overtimeHours: Number(r.overtimeHours || 0)`.
   - It **does not check if `overtimeHours < 0`**. A supervisor can enter `-5` hours, which deducts from payroll!
   - In `POST /api/attendance/mark`, line 1742 accepts any arbitrary string as `status` without validating against the allowed enum (`Present`, `Absent`, etc.).
2. **Unvalidated Certified Attendance Modification:**
   - `POST /api/attendance/certified` (`server/src/index.ts:1843`) does **not** check whether `monthLockStatus === 'Locked'`. A user can overwrite audited certified muster days even after the month has been officially locked by the Owner.
3. **Double Submission Vulnerability:**
   - In `src/pages/Invoices.jsx:241` (`handleGenerate`), rapid double-clicking of the "Generate Invoice" button sends concurrent POST requests, creating two duplicate invoices with identical PO references and numbers.
4. **In-Memory File Desynchronization:**
   - The server stores state in memory and dumps to JSON files (`safeAtomicWrite`). If the Node process crashes during heavy concurrent writes, transactions in memory that have not flushed to disk are permanently lost.

---

## 4. Final Strategic Conclusions

---

### (a) Top 10 Things That Would Most Improve Daily Usefulness

| Rank | Improvement | Real-World Impact | Implementation Effort |
|:---:|---|---|:---:|
| **1** | **Dynamic Month Selector in Payroll & Attendance** | **Critical:** Unlocks the ERP from April 2026 so staff can operate in current/upcoming months. | **Low** (1 day) |
| **2** | **Attendance-Driven Invoicing** | **Critical:** Generates GST invoices directly from certified attendance days and OT hours instead of arbitrary flat multipliers. | **Medium** (2–3 days) |
| **3** | **TDS & Partial Payment Accounting** | **High:** Allows recording partial client receipts with Section 194C TDS (1–2%) and GST-TDS (2%) deductions. | **Low** (1 day) |
| **4** | **One-Tap WhatsApp Collections Reminder** | **High:** Allows the accountant to send formatted payment reminders with invoice PDF link via WhatsApp Web in 1 click. | **Low** (1 day) |
| **5** | **Mobile-First Card View for Supervisor Attendance** | **High:** Replaces the wide desktop table with fast swipeable cards and a numeric OT keypad for factory gate speed. | **Medium** (2 days) |
| **6** | **Offline PWA / LocalStorage Attendance Queue** | **High:** Allows site supervisors to record attendance even when industrial MIDC mobile reception drops. | **Medium** (2–3 days) |
| **7** | **Absentee Replacement Desk** | **High:** When a worker is marked absent, immediately displays verified bench workers with matching trade skills for 1-click replacement. | **Medium** (2 days) |
| **8** | **Guided Month-End Closing Wizard** | **High:** Step-by-step checklist verifying attendance locks, OT verification, advance deductions, and billing readiness before payroll. | **Medium** (3 days) |
| **9** | **Replace all 57 Browser `alert()` Calls with Toast Notifications** | **Medium:** Eliminates disruptive native browser popups and provides non-blocking, accessible feedback. | **Low** (1–2 days) |
| **10** | **Connect Leave Approvals to Attendance Muster** | **Medium:** When HR approves a leave request, automatically populate "Leave" in the attendance muster for those dates. | **Low** (1 day) |

---

### (b) Top 10 Biggest Risks to Data Correctness

1. **Hardcoded Period Lock:** Payroll API queries are locked to `'2026-04'`. Any attempt to run salaries for other months fails or corrupts the April register.
2. **Disconnected Billing Math:** Client invoices do not reconcile against verified attendance muster rolls, creating legally contestable tax invoices.
3. **Missing TDS & Deduction Accounting:** Inability to record TDS or partial receipts prevents bank reconciliation against actual credited amounts.
4. **Negative Overtime & Unvalidated Attendance Status:** API permits negative overtime hours and arbitrary status strings, distorting muster totals.
5. **Post-Lock Modification of Certified Days:** `/api/attendance/certified` lacks lock enforcement, allowing retroactive tampering with audited attendance figures.
6. **In-Memory Storage without Real Database ACID Guarantees:** Lack of database transactions (PostgreSQL/Prisma) creates race conditions and risks data corruption on process restarts.
7. **Silent Fallback to Mock Data:** UI components fall back to `src/data/dummyData.js` on fetch errors, misleading users into thinking they are viewing live company records.
8. **Unlinked Client Penalties:** Registered client penalties do not flow into invoice deductions, risking uncollected losses.
9. **Unlinked Approved Leaves:** Approved leave applications do not reflect on attendance sheets, resulting in workers being marked absent and docked pay incorrectly.
10. **Duplicate Invoice & Payment Submissions:** Frontends lack robust debouncing on primary action buttons, risking double-invoicing clients or double-recording payments.

---

### (c) Audit of Prior Claims vs Actual Reality

| Feature / Capability | What Was Previously Claimed | What Actually Exists in the Code |
|---|---|---|
| **Elimination of Browser Native Dialogs** | Claimed in `docs/USABILITY_AUDIT.md:195`: *"Replaced all window.prompt() and window.alert() calls with accessible UI modals and non-intrusive toast notifications."* | **False.** There are **57 active `alert(...)` calls** across 24 `.jsx` pages. Every single major module still relies on browser `alert()`. |
| **Real-Time Financial Trends & P&L** | Claimed that executive dashboard metrics and trends are computed live from backend databases. | **False.** `/api/dashboard/stats` returns hardcoded constants (`104000000`, `21000000`), client revenue data is hardcoded in `Dashboard.jsx`, and `Payroll.jsx` hardcodes `REVENUE = 1250000`. |
| **Business & Compliance Reports Hub** | Claimed ready-made business and statutory reports (PF/ESIC, GST, Margin) available for download. | **False.** `POST /api/reports/generate` returns the **exact same 3 hardcoded dummy rows** for every single report category. |
| **Attendance Month-End Lock Freeze** | Claimed that locking a month completely freezes attendance records. | **Partly True.** `POST /api/attendance/mark` checks lock status, but `POST /api/attendance/certified` does **not** check lock status, allowing post-lock edits. |
| **Recruiter Dashboard Counters** | Claimed live synced metrics across the entire ERP. | **Partly True.** Recruiter cards in `Workers.jsx` compute live data, but the top KPI cards in `Dashboard.jsx` display hardcoded strings ("26 on Site", "₹1,65,200", "4 Proposals"). |
| **Invoice Generation from Contracts** | Claimed automated generation from POs and rate cards. | **False.** Invoicing ignores attendance muster rolls and simply multiplies a single PO line headcount by 25 or 30 days and a flat rate. |
| **Offboarding Final Settlement** | Claimed automated settlement based on daily wage and verified attendance days. | **False.** Settlement pay requires manual entry; does not automatically tally unpaid muster days from the live database. |

---

*End of Usability and Value Audit. No application code was altered during this audit.*
