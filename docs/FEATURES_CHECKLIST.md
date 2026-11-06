# Sonali Enterprises ERP - Implementation Checklist

This checklist tracks the implementation of features required to transition the ERP from a frontend demo to a production-ready, full-stack application.

## REPAIR PHASE A: Production Hardening & Truth Verification (100% COMPLETE & VERIFIED)
- [x] **Real PostgreSQL Database Engine**: Native PostgreSQL 18 running on port 5433 with Prisma ORM. Completely eliminated in-memory arrays and atomic JSON files. All reads and writes wrapped in ACID `prisma.$transaction`. Seed data migrated and persistence verified across restarts.
- [x] **Zero Fake Data / Zero `dummyData.js` Usage**: Deleted imports of `src/data/dummyData.js` across the entire frontend and backend (`src/` and `server/` have 0 references). Removed all hardcoded business numbers: dashboard KPIs, revenue/cost trends, client revenue donut, hardcoded 104,000,000 / 21,000,000 values, `otherExpenses = 18000`, `REVENUE = 1250000` & `OTHER_EXPENSES = 85000` in `Payroll.jsx`, statutory `0.135` multiplier in `ProfitLoss.jsx` (replaced with exact 15.25% PF 12% + ESIC 3.25%), default invoice rate `750` in `Invoices.jsx`, and hardcoded Maharashtra state check (now dynamically derived from company vs client GSTIN state code prefix `'27'`).
- [x] **Reports Hub**: Real PostgreSQL database aggregation for workforce muster rolls, attendance sheets, and tax reports. Removed all dummy rows. Displays clean "Not available yet" indicator for unbuilt reports.
- [x] **Data Integrity & Immutability**: Strict `AttendanceStatus` enum validation; strict overtime cap (0.0 to 8.0 hours); immutability enforcement returning HTTP 403 when modifying attendance in locked months; `prisma.idempotencyKey` enforcement preventing duplicate invoices and payments; optimistic concurrency version checks.
- [x] **No More `alert()` or `prompt()`**: Replaced all 57 native blocking browser `alert()` and `prompt()` calls with `ToastContext` (`toast.success`, `toast.error`, `toast.warning`, `toast.info`) and non-blocking modals.
- [x] **Staff Payslip & Year-End Closing Wired to DB**: Staff payslips query and persist directly to `prisma.staffPayslip`; financial year closing aggregates real receivables, payables, and advances and logs immutable entries into `prisma.auditLog`.

## AI-Ready Foundations (Built Now)
- [x] Domain events table written on key actions (e.g., `invoice.created`, `po.expiring`).
- [x] Scheduled jobs framework (e.g., `pg-boss` or `node-cron`) for expiry and overdue checks triggering in-app notifications.
- [x] Clean service layer between API routes and database with typed functions and permission checks.
- [x] Approval-request table (action, parameters, requester, approver, status, expiry) for real approvals (quotation approval, payroll lock).

## Backend & Tech Foundations (Phase 1)
- [x] Node.js + TypeScript (Fastify/Express) REST API setup.
- [x] Zod input validation on all endpoints.
- [x] PostgreSQL database setup with Prisma ORM migrations.
- [x] `docker-compose.yml` for local Postgres.
- [x] Database seed script with realistic demo data.
- [x] Email + password authentication (hashed passwords).
- [x] Session/JWT handling with refresh capabilities.
- [x] Server-side Role-Based Access Control (RBAC) enforced on every endpoint.
- [x] Money stored as integer paise (never floats) with calculations in backend services.
- [x] Server-side PDF generation for all printable documents.
- [x] Config via environment variables (dev vs. prod config, no secrets in repo).
- [x] Sequential, configurable number series generation per financial year (atomically generated, never reused).
- [x] Audit log middleware: Every create/edit/delete logs user, time, entity, before/after state.
- [x] Concurrency safety (version/updatedAt checks to prevent overwrite conflicts).
- [x] React Query (or similar) integrated into frontend for API calls.

## A. Platform
- [ ] Login / logout / password reset flow.
- [ ] Users and roles (Owner, Accountant, HR, Supervisor, Viewer) with permission matrix.
- [ ] Audit log viewer UI.
- [ ] Settings: company profile, logo, GSTIN, bank details, financial year, number series.
- [ ] Settings: tax and statutory rates (PF, ESI, professional tax, bonus, minimum wages, overtime multiplier, TDS rates) with effective dates.
- [ ] Settings: holidays, shifts, document templates, backup/export.
- [ ] Notification center (bell icon) with read/unread status.
- [ ] Global search functionality.
- [ ] Trash / restore capability (Soft delete implementation).
- [ ] Data import from Excel/CSV with preview and error report.

## B. Clients
- [ ] Client master CRUD.
- [ ] Support for multiple plants/sites per client.
- [ ] Contacts, billing address, GSTIN, state, credit terms, TDS rate, notes, documents.
- [ ] History view of quotations, POs, invoices, and payments per client.

## C. Workers
- [ ] Full profile CRUD (photo, address, emergency contact, nominee, UAN, ESI number, bank, skill category).
- [ ] Validations: Underage (<18) block, duplicate Aadhaar/phone/bank block.
- [ ] Mask Aadhaar and bank numbers in UI based on user permission.
- [ ] Edit and deactivate (soft delete/lock) functionality.
- [ ] Document upload with type and expiry (Aadhaar, PAN, medical, police verification).
- [ ] Wage history and deployment history.
- [ ] Rejoining flow (reuses old worker ID).
- [ ] ID card print generation (PDF).
- [ ] Unified profile view showing attendance, payslips, and advances.

## D. Recruitment and Onboarding
- [ ] Candidate pipeline (enquiry, interview, selected, rejected).
- [ ] 5-step onboarding with real file uploads to storage and previews.
- [ ] Expiry tracking on medical/police verifications.
- [ ] Redo flow after rejection or unfit status.
- [ ] Draft / resume-later capability.
- [ ] Offer / appointment letter PDF generation.
- [ ] Working self-onboarding public link.
- [ ] Activation logic that moves worker into the master active list.

## E. Contracts and Rate Cards
- [x] Manage per-client, per-skill billing rates and worker wages.
- [x] Track effective dates and revisions.
- [x] Expiry alerts.
- [x] Configurable overtime and conveyance terms.
- [x] Block configuring wages below statutory minimums.

## F. Quotations
- [x] Multiple skill lines support.
- [x] Validity date tracking and terms template.
- [x] Revision tracking (v1, v2).
- [x] Duplicate quotation feature.
- [x] Status pipeline (Draft, Sent, Approved, Rejected, Expired) with rejection reason tracking.
- [x] Approval request workflow.
- [x] PDF generation.
- [x] Send log and follow-up reminders.
- [x] Convert-to-PO functionality.

## G. Purchase Orders (POs)
- [x] Create or record client POs and amendments.
- [x] Link PO to Quotation.
- [x] Assign workers to PO.
- [x] Track consumed vs. remaining value and headcount.
- [x] Expiry alerts and PO renewal.
- [x] Closure process.
- [x] Generate invoice from PO functionality.

## H. Worker Requirements and Deployment
- [x] Track client requirements (N workers of skill X by date).
- [x] Status tracking (open, partly filled, filled).
- [x] Assign workers to PO / site / shift.
- [x] Manage transfers and replacements mid-month.
- [x] Bench (unassigned) list view.
- [x] Validation: Prevent assigning workers with missing or expired clearances.

## I. Attendance (New Module)
- [x] Daily/monthly marking by supervisor per site and shift.
- [x] Statuses: present, absent, half day, weekly off, holiday, leave, overtime hours, night shift.
- [x] Mobile-friendly entry interface.
- [x] Bulk Excel upload for attendance.
- [x] Correction requests with approval workflow.
- [x] Month-end lock mechanism.
- [x] Separate company-recorded days vs. client-certified days (billing uses certified).
- [x] Audit of changes made after lock.

## J. Advances and Loans Ledger
- [x] Issue advance with instalment schedule.
- [x] Auto-recovery in payroll.
- [x] Partial recovery logic when net pay is insufficient.
- [x] Balance outstanding report.

## K. Payroll
- [x] Monthly run and lock workflow.
- [x] Handle mid-month joiners, leavers, and transfers.
- [x] Configurable weekly-off and holiday pay rules (26-day vs calendar-day base).
- [x] Overtime at configurable multiplier.
- [x] Allowances and bonus calculations.
- [x] PF and ESI calculations (employee and employer shares).
- [x] Professional tax deduction.
- [x] Advance recovery deduction.
- [x] Handle negative net pay / salary hold.
- [x] Generate bank transfer file.
- [x] Payslip PDF generation.
- [x] Wage register report.
- [x] Post-lock corrections only via logged adjustment records.

## L. Invoicing
- [x] Generate monthly invoice from certified attendance and PO rates.
- [x] Support multiple line items.
- [x] GST Logic: Automatically determine CGST/SGST vs IGST based on place of supply (client state vs company state).
- [x] Configurable SAC code support.
- [x] TDS line item deduction.
- [x] Annexure generation listing workers and days.
- [x] PDF generation.
- [x] Email/WhatsApp-link send log.
- [x] Cancel, reissue, credit notes, and debit notes workflows.
- [x] Aging report (0-30, 31-60, 60+ days).
- [x] Architecture support for future e-invoice/IRN fields.

## M. Payments Received
- [x] Record receipts against invoices.
- [x] Handle partial payments, TDS deducted, short payments, and rejected days.
- [x] Record bank reference details.
- [x] Reconciliation status tracking.

## N. Expenses
- [x] Manage expense categories and vendors.
- [x] Record recurring expenses.
- [x] File attachments for receipts.
- [x] Monthly closing workflow.

## O. Profit and Loss
- [x] Calculate revenue vs. worker wages PLUS employer PF/ESI, bonus, leave provision, and overheads.
- [x] Client-wise and PO-wise margin reporting.
- [x] Date range filtering.
- [x] Export to Excel/PDF.

## P. Compliance
- [x] Track contractor licence and principal-employer certificates with expiry.
- [x] PF/ESI/PT challan tracking.
- [x] Statutory registers and forms as configurable templates.
- [x] Document manager for company compliance papers.

## Q. Offboarding
- [x] Calculate pending wages from real attendance data.
- [x] Notice-period recovery logic.
- [x] Absconding flow (hold wages, send notices).
- [x] Death/accident handling flow.
- [x] Asset return checklist (uniform, helmet, ID card).
- [x] Clearance checklist tracking.
- [x] Final settlement statement PDF generation.
- [x] Experience certificate PDF generation.
- [x] PF exit steps tracking.
- [x] Rehire flag setting.

## R. Assets, Safety and Tasks
- [x] Issue/return register for assets (tools, PPE).
- [x] Incident and warning log.
- [x] To-do/follow-ups and communication log per client.

## S. Dashboard and Reports Hub
- [x] Clickable drill-down KPIs and charts.
- [x] Date and client filters.
- [x] "Needs Attention" panel (expiring PO/licence/documents, overdue invoices, unfilled requirements, unlocked attendance).
- [x] Reports hub with exportable standard reports.
- [x] Every list view has search, filters, sorting, and export to Excel/PDF.

## T. PDF Document Templates
- [x] Quotation
- [x] Tax Invoice
- [x] Credit Note
- [x] Payment Receipt
- [x] PO Acknowledgement
- [x] Offer/Appointment Letter
- [x] ID Card
- [x] Payslip
- [x] Wage Register (Form B)
- [x] Attendance Sheet (Form D)
- [x] Settlement Statement
- [x] Experience Certificate
- [x] No-Dues Form
- [x] Warning Notice
- [x] Client Bill Annexure
- [x] Client Outstanding Statement


## U. Phase 8 Gap Review Modules
- [x] **1. Billing Models**: Fixed rate per worker-day, Cost-plus (wages + employer PF/ESI + bonus provision + admin markup %), per-hour, per-unit/lump-sum. Transparent invoice annexure breakdown.
- [x] **2. Arrears & Bulk Wage Revision**: Retroactive wage hikes previewed across past man-days, applied cleanly to supplementary payroll runs & invoices without unlocking past periods.
- [x] **3. Internal Staff HR Master**: Staff directory for supervisors/drivers/office executives with monthly CTC structures, separate payslips, and PF/ESI/PT deductions.
- [x] **4. Leave Management & Balances**: Casual (CL), Sick (SL), and Earned (EL) leave accruals, application workflow, and exit encashment calculation.
- [x] **5. Gate Pass, Induction & Training**: Plant biometric gate passes, safety induction dates, medical fitness certificates, and hard deployment clearance blocks.
- [x] **6. Overtime Approval & Shift Roster**: Pre-authorization of extra shift hours (2× rate multiplier) and automated 8-hour shift rest interval clash detection.
- [x] **7. Vendor Payables & Cash Book**: Supplier bill management, payment vouchers (NEFT/RTGS), TDS deduction (194C/194Q), and daily physical petty cash book with running balances.
- [x] **8. Accounting & Tax Exports**: Tally Prime XML sales voucher export, GSTR-1 B2B summary, and Form 26AS client TDS certificate matching ledger.
- [x] **9. Invoice Submission Tracking**: Factory plant gate inward and client portal (Ariba/SAP) submission tracking, SES/GRN recording, and trigger-based due dates.
- [x] **10. Stock & PPE Inventory**: Industrial safety shoes, helmets, and uniform stock tracking with minimum reorder thresholds and worker issue policies.
- [x] **11. Worker Welfare & Conduct**: Workmen Compensation (WC) & GPA group insurance policies, ESIC Form 16 injury claims, worker grievances, and do-not-redeploy blacklist.
- [x] **12. Client Penalties & Complaints**: Manpower shortage and quality complaint logs, client debit note tracking, and cost absorption vs wage recovery policies.
- [x] **13. Leads CRM & BD Pipeline**: Automotive OEM inquiry pipeline in Pune/Chakan/Talegaon, follow-up calendar, and one-click conversion to client & quote.
- [x] **14. Data Tools & FY Closing**: Year-End closing ledger lock with balance carry-forward, 30-day soft-delete trash restoration, and worker deduplication.
- [x] **15. Dynamic Approval Matrix & 2FA**: Multi-tiered signing authority based on transaction magnitude and 2FA verification challenge for sensitive actions.
