# Sonali Enterprises ERP — Workflow Map & Three-Click Journey

**Document Version:** 2.0 (Usability Transformation Edition)  
**Date:** October 2026  
**Scope:** Complete Before-and-After Workflow Maps for Top 10 Core Business Workflows  

---

## Overview

This document maps the user journeys for the 10 most critical daily operational workflows in the Sonali Enterprises ERP. Each workflow is documented with its baseline (before) sequence versus the transformed (after) sequence, detailing the exact clicks, manual inputs, decision points, and cognitive safeguards.

---

## 1. Workflow 1: Find Worker and Open Useful Profile

### Use Case
The Owner or HR needs to look up a worker (e.g. "Ganesh Sawant" or "EMP-003"), inspect their active site deployment, trade wage, and KYC status.

### Before Transformation (4 Clicks, 2 Pages)
1. Click **Workers & Team** on Sidebar (Click 1).
2. Wait for page load; click **Worker List** tab (Click 2).
3. Type worker name into the table search input (Manual Input: typing name).
4. Scroll table to locate row and click **View Profile** button (Click 3).
5. Switch between "Overview" and "KYC" tabs inside modal to see details (Click 4).
- **Decisions Required:** Must know which Hub contains the worker list.
- **Cognitive Load:** High (navigating through multi-level tabs).

### After Transformation (2 Clicks, 0 Page Transitions)
1. Press `Ctrl + K` or click the **Global Omnisearch** bar in the top header.
2. Type 3 letters of name or employee ID (e.g. `gan` or `003`).
3. Click the instant search result item (Click 1) or press `Enter`.
- **Immediate Outcome:** The Worker Profile Drawer opens instantly over the current screen, displaying live plant placement, recruiter credit, trade skill, daily wage, and verified documents.
- **Total Clicks:** **1 Click** (via Omnisearch) or **2 Clicks** (via Dashboard/Worker List).
- **Fields Entered:** 1 search query.
- **Shortened Safely:** Yes, eliminated 3 navigation hops.

---

## 2. Workflow 2: Identify Workers Waiting for Verification & Begin Verification

### Use Case
HR or Document Verification Staff needs to identify all candidates/workers with unverified KYC documents (Aadhaar, Medical, Bank, Police) and verify them using official portal guidance.

### Before Transformation (5 Clicks, 3 Modals)
1. Click **Workers & Team** on Sidebar (Click 1).
2. Click **Add Worker (Onboarding)** tab (Click 2).
3. Change filter dropdown from "All" to "In Progress" (Click 3).
4. Find candidate in table and click row (Click 4).
5. Scroll down through form fields to "Document Verification" section and click "Open Verification Workspace" (Click 5).
- **Decisions Required:** Must guess which tab holds pending documents.
- **Cognitive Load:** Very High (distracted by unvalidated form fields).

### After Transformation (1 Click from Dashboard, 2 Clicks from Workers Hub)
1. On **HR Dashboard** or **Owner Dashboard**, look at the **Things to Check / Needs Attention** priority queue.
2. The card reads: *"26 Workers awaiting document verification before factory placement"*.
3. Click **"Verify Documents →"** button directly on the alert (Click 1).
- **Immediate Outcome:** The **Quick Verification Workspace** opens immediately focused on the next pending worker in queue (`w-2`), highlighting the exact pending document (e.g. `AADHAAR` or `MEDICAL`) with prefilled masked ID and official portal link.
- **Total Clicks:** **1 Click**.
- **Fields Entered:** 0.
- **Shortened Safely:** Yes, direct deep-link into verification state with full audit logging.

---

## 3. Workflow 3: Assign Available Bench Worker to a Client Factory Plant

### Use Case
A client requests an immediate Skilled Welder. The supervisor/HR must locate an available bench worker, check readiness, select the client plant, and confirm deployment.

### Before Transformation (7 Clicks, Multiple Dropdowns)
1. Click **Workers & Team** on Sidebar (Click 1).
2. Click **Site Assignments & Bench** (Click 2).
3. Click **Available Bench** tab (Click 3).
4. Click **+ Deploy Worker** modal button (Click 4).
5. Open "Select Worker" dropdown containing 104 unorganized workers; scroll to find available worker (Click 5 + search).
6. Open "Select Work Order / Client" dropdown to find matching PO (Click 6).
7. Select Shift and click "Confirm Deployment" (Click 7).
- **Decisions Required:** User had to manually remember which worker was on the bench and which PO had open capacity.
- **Cognitive Load:** Extreme. High risk of accidentally assigning already-deployed workers.

### After Transformation (2 Clicks)
1. On the **Bench Workers List** (in Deployments or Workers Hub), every available worker has a prominent gold button: **"Deploy to Site →"**. Click it (Click 1).
2. A streamlined **Fast Placement Dialog** opens with:
   - Worker name, photo, and trade skill prefilled.
   - Recommended active Work Orders matching their trade (e.g. *Tata Motors — Pimpri CVBU Plant 1 Welder Line*).
   - Capacity indicator showing open vacancies.
3. Select the plant card and click **"Confirm Placement"** (Click 2).
- **Immediate Outcome:** Placement is recorded, deployment record is created with today's start date, worker status transitions to "Currently Deployed", and bench count updates instantly.
- **Total Clicks:** **2 Clicks**.
- **Fields Entered:** 0 (prefilled smart defaults).
- **Shortened Safely:** Yes, automated validation ensures only verified, bench-eligible workers can be selected.

---

## 4. Workflow 4: Record or Review Daily Plant Attendance

### Use Case
A site supervisor (e.g. Kiran Supervisor at Tata Motors Pimpri) arrives at the factory gate and needs to mark morning muster for 16 deployed workers.

### Before Transformation (6 Clicks, Date Correction Required)
1. Click **Daily Attendance** on Sidebar (Click 1).
2. Page opened defaulted to `2026-04-01`; click date input and type/select today's date (Click 2 + typing).
3. Open Site dropdown and search for "Pimpri CVBU Plant 1" (Click 3).
4. Click "General" shift (Click 4).
5. Scroll through 16 rows clicking "Present" individually (16 clicks) or click "Mark All Present" (Click 5).
6. Click "Save Attendance" (Click 6).
- **Decisions Required:** Must verify site and date match physical reality.
- **Cognitive Load:** High (prone to saving attendance on the wrong historical date).

### After Transformation (2 Clicks)
1. When Kiran Supervisor logs in, the **Supervisor Dashboard** immediately displays **"Today's Site Attendance: Pimpri CVBU Plant 1"** with today's real date prefilled.
2. Click **"Quick Mark Attendance"** (Click 1).
3. The muster opens with all 16 deployed workers listed. Click **"Mark All Present"** (or toggle individual absentees).
4. Click **"Save & Log Attendance"** (Click 2).
- **Immediate Outcome:** Attendance is submitted, a non-blocking toast confirms: *"✓ Attendance logged for 16 workers at Pimpri CVBU Plant 1"*, and the daily dashboard updates immediately to 100% marked.
- **Total Clicks:** **2 Clicks**.
- **Fields Entered:** 0.
- **Shortened Safely:** Yes, site preselection is locked to supervisor's authorized jurisdiction.

---

## 5. Workflow 5: Find Unpaid Invoice and Record Client Payment

### Use Case
Tata Motors releases payment for invoice `INV-SE-2026-001` via NEFT. Accountant needs to locate the invoice, verify amount and tax breakdown, and record the bank UTR.

### Before Transformation (5 Clicks, Raw Browser Prompt)
1. Click **Quotations & Orders** on Sidebar (Click 1).
2. Click **Client Bills & Invoices** (Click 2).
3. Scroll table through mixed paid/unpaid invoices to find `INV-SE-2026-001` (Click 3).
4. Click row to open detail view (Click 4).
5. Click "✓ Mark as Paid" button (Click 5).
6. Raw browser popup `window.prompt()` asks for reference; type UTR number and click OK.
- **Decisions Required:** Must manually verify invoice amount before opening raw prompt.
- **Cognitive Load:** Medium-High (browser prompt can be accidentally cancelled, erasing data).

### After Transformation (2 Clicks)
1. On **Accountant Dashboard** or Invoices Hub, the **"Unpaid Invoices Awaiting Payment"** tab is active by default.
2. On invoice card `INV-SE-2026-001` (Tata Motors, ₹70,800), click **"Record Payment →"** (Click 1).
3. The **Record Client Payment Modal** opens with:
   - Client name, invoice number, and grand total (including CGST/SGST breakdown) clearly displayed.
   - Payment mode selector (NEFT, RTGS, Cheque, UPI).
   - Date picker defaulted to today.
   - Bank UTR / Reference field with focus.
4. Enter UTR number (e.g. `AXIS-NEFT-98421`) and click **"Confirm Payment Received"** (Click 2).
- **Immediate Outcome:** Invoice transitions to `Paid` with green audit badge, outstanding receivables balance decrements by ₹70,800, and a domain audit event is recorded.
- **Total Clicks:** **2 Clicks**.
- **Fields Entered:** 1 (Bank UTR).
- **Shortened Safely:** Yes, prevents accidental blank payment submissions.

---

## 6. Workflow 6: Create Draft Quotation and Submit for Approval

### Use Case
Accountant prepares a rate quotation for 10 Welders for Mahindra Heavy Auto and submits it to Sonali Patil (Owner) for pricing approval.

### Before Transformation (5 Clicks, Multiple Sub-pages)
1. Click **Quotations & Orders** on Sidebar (Click 1).
2. Click **Price Quotations** (Click 2).
3. Click **+ New Quotation** (Click 3).
4. Fill client, site, trade, rate, and click "Save Draft" (Click 4).
5. Re-open the created quotation and click "Submit for Approval" (Click 5).
- **Cognitive Load:** High (unclear whether saving a draft automatically notified management).

### After Transformation (2 Clicks)
1. Click the top header **"+ Create"** quick action menu -> **"New Price Quotation"** (Click 1).
2. Fill client (Mahindra), trade (Welder), and rate.
3. The form footer features a clear primary action: **"Save & Submit for Approval"** (Click 2).
- **Immediate Outcome:** Quotation is created with status `Pending Approval`, statutory minimum wage compliance is validated, and the approval request is immediately queued on Sonali Patil's dashboard.
- **Total Clicks:** **2 Clicks**.
- **Fields Entered:** Client, Trade, Headcount, Rate.
- **Shortened Safely:** Yes, single atomic action with statutory safety checks.

---

## 7. Workflow 7: Check Workers Expected to Become Available Soon (<14 Days)

### Use Case
Owner needs to know which workers' contracts or site deployments are ending within 14 days to plan new client bids.

### Before Transformation (4 Clicks)
1. Click **Workers & Team** (Click 1).
2. Click **Site Assignments & Bench** (Click 2).
3. Click **Deployments** (Click 3).
4. Manually scan the table's "Expected Release" column for dates near today.

### After Transformation (1 Click)
1. On **Owner Dashboard** or **Workers Hub**, the **"Assignments Ending Soon"** KPI card is directly visible (showing count: 3).
2. Click the card (Click 1).
- **Immediate Outcome:** The view filters instantly to the 3 workers whose deployments end within 14 days, with countdown badges (*"Releasing in 5 days"*, *"Releasing in 11 days"*), trade skills, and current supervisor details.
- **Total Clicks:** **1 Click**.
- **Fields Entered:** 0.

---

## 8. Workflow 8: Find All Workers Added by a Specific Supervisor

### Use Case
Owner wants to check the recruiting accountability of Kiran Supervisor (e.g. how many workers he added, how many deployed at Tata Motors, and their KYC statuses).

### Before Transformation (5 Clicks, Row-by-row Table Scan)
1. Open Workers table.
2. Look for "Added By (Recruiter)" column.
3. Filter by recruiter dropdown.
4. Manually tally deployed vs bench rows in memory.

### After Transformation (1 Click)
1. Navigate to **Workers & Team → Worker List**.
2. The primary view is the **Recruiter Accountability Dashboard** showing recruiter cards.
3. Click **Kiran Supervisor's Card** (Click 1).
- **Immediate Outcome:** The page opens Kiran Supervisor's dedicated management view with:
  - Total workers added: 35.
  - Active company deployments: Tata Motors (26 workers across Pimpri and Chakan plants).
  - Available bench: 5 workers.
  - KYC breakdown: 27 verified, 7 awaiting review, 1 blocked.
- **Total Clicks:** **1 Click**.
- **Fields Entered:** 0.

---

## 9. Workflow 9: Run Monthly Salary, Export Bank File & Disburse

### Use Case
Accountant prepares April salary for 100 workers, exports the bank NEFT disbursement file, and records payment batch reference.

### Before Transformation (4 Clicks, Ambiguous Transition)
1. Click **Salary & Profits** -> **Monthly Salary** (Clicks 1 & 2).
2. Click "Export Bank File" (Click 3).
3. Click "Pay All" -> type batch UTR in browser prompt (Click 4).
- **Cognitive Load:** High (unclear whether "Export" meant money left the company bank account).

### After Transformation (3 Clicks with 3-Step Guided Stepper)
1. On **Payroll Hub**, view the **3-Step Payroll Journey**:
   - **Step 1:** Review Calculated Wages (₹17.08 Lakhs Net).
   - **Step 2:** Download Bank NEFT File.
   - **Step 3:** Record Bank UTR & Confirm Disbursement.
2. Click **"Download Bank NEFT File"** (Click 1). CSV downloads immediately; status updates to *"Prepared for Bank"* with clear instructions: *"Upload this file to Axis/SBI Corporate Banking Portal"*.
3. Once bank confirms execution, click **"Confirm Bank Disbursement"** (Click 2).
4. Enter Batch UTR number in the dedicated dialog and click **"Record Disbursement"** (Click 3).
- **Immediate Outcome:** All records marked as `Paid`, payroll register locked, and P&L updated.
- **Total Clicks:** **3 Clicks**.
- **Fields Entered:** 1 (Batch UTR).
- **Financial Integrity:** 100% preserved.

---

## 10. Workflow 10: Identify and Resolve a Task Needing Attention

### Use Case
Any logged-in user wants to know what urgent business or compliance issues require their attention today.

### Before Transformation (4 Clicks Across Multiple Modules)
1. Check Notifications bell (Click 1).
2. Read notification text.
3. Remember which module it refers to and navigate there manually (Clicks 2 & 3).
4. Search for the specific record (Click 4).

### After Transformation (1 Click)
1. The **Top Priority "Needs Attention"** card is pinned to the top of the user's role dashboard.
2. Each item features a plain-language summary (e.g. *"Work Order #TM-2026-02 expires in 12 days"*) and a direct action pill: **"Fix Now →"**.
3. Click **"Fix Now →"** (Click 1).
- **Immediate Outcome:** Directly opens the expiring PO modal with renewal options preloaded.
- **Total Clicks:** **1 Click**.
- **Fields Entered:** 0.
