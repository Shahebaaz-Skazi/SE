# UI-2 Consistency Conversion Checklist

Target Specification: Follow `docs/DESIGN_SYSTEM.md`. Zero native alerts, one tab level only, shared `DataTable` with mobile card view mode, `FormField` with inline validation, tri-state views (empty, loading, error), tooltips on all truncated text, consistent Indian numbering (`₹` and `toLocaleString('en-IN')`).

| Hub | Screen / File | Route / Tab | Baseline Violations | Shared Components | DataTable + Mobile Cards | FormField Validation | Empty/Loading/Error States | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Attendance** | `Attendance.jsx` | `/attendance` (attendance) | 0 (was 3) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Attendance** | `SupervisorAttendance.jsx` | `/attendance` (mobile) | 0 (was 1) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Attendance** | `AbsentDesk.jsx` | `/attendance` (absent-desk) | 0 (was 2) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Attendance** | `OvertimeRoster.jsx` | `/attendance` (overtime) | 0 (was 5) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Attendance** | `LeaveManagement.jsx` | `/attendance` (leaves) | 0 (was 6) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Attendance** | `GatePassTraining.jsx` | `/attendance` (gatepass) | 0 (was 2) | Converted | Converted | Converted | Converted | ✅ Converted |
| **Finance** | `Quotations.jsx` | `/finance` (quotations) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `PurchaseOrders.jsx` | `/finance` (orders) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `Invoices.jsx` | `/finance` (invoices) | 7 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `CollectionsCockpit.jsx` | `/finance` (collections) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `MarginGuard.jsx` | `/finance` (margin-guard) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `BillingModels.jsx` | `/finance` (billing) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `ArrearsRevision.jsx` | `/finance` (arrears) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Finance** | `InvoiceSubmissions.jsx` | `/finance` (ses) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `Payroll.jsx` | `/payroll` (payroll) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `MonthEndWizard.jsx` | `/payroll` (wizard) | 4 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `ProfitLoss.jsx` | `/payroll` (pl) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `PayablesCashBook.jsx` | `/payroll` (cashbook) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `AccountingTax.jsx` | `/payroll` (tax) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Payroll** | `ClientPenalties.jsx` | `/payroll` (penalties) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Operations** | `Approvals.jsx` | `/operations` (approvals) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Operations** | `StaffHR.jsx` | `/operations` (staff) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Operations** | `StockInventory.jsx` | `/operations` (inventory) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Operations** | `WorkerWelfare.jsx` | `/operations` (welfare) | 6 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Operations** | `LeadsPipeline.jsx` | `/operations` (leads) | 4 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `UserManagement.jsx` | `/settings` (users) | 5 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `ReportsHub.jsx` | `/settings` (reports) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `RulesConfirmationCenter.jsx`| `/settings` (rules) | 0 | Converted | Converted | Converted | Converted | ✅ Converted |
| **Settings** | `DataImportKit.jsx` | `/settings` (import-kit) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `ParallelReconciliation.jsx`| `/settings` (reconciliation)| 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `SystemOperationsHealth.jsx`| `/settings` (health) | 1 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `TrainingHelpHub.jsx` | `/settings` (training) | 0 | Converted | Converted | Converted | Converted | ✅ Converted |
| **Settings** | `DocumentTemplates.jsx` | `/settings` (templates) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Settings** | `SecurityMatrix.jsx` | `/settings` (security) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `Workers.jsx` | `/workforce` (workers) | 3 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `Onboarding.jsx` | `/workforce` (onboarding) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `Deployments.jsx` | `/workforce` (deployments) | 15 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `Requirements.jsx` | `/workforce` (requirements) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `Offboarding.jsx` | `/workforce` (offboarding) | 2 | Pending | Pending | Pending | In Progress | ⏳ Converting |
| **Workforce** | `WorkforceCommandCenter.jsx`| `/workforce` (command-center)| 10 | Pending | Pending | Pending | In Progress | ⏳ Converting |
