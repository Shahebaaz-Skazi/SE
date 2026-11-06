# Screen Inventory

**Coverage:** 48 files under `src/pages`, 6 principal standalone components (`WorkerHistory`, `QuickVerificationWorkspace`, `KycVerificationSection`, `AiPrecheckReviewPanel`, `AutomationOperationsCenter`, `SonaliAiInbox`), 6 hubs, and the self-service/setup entries. A file is counted as a screen/view when it is directly mounted by a hub or opens a substantial operational workspace.

| Area | Views (component) | Main purpose | Primary action/state | Dependencies | Separate destination? |
|---|---|---|---|---|---|
| Auth/setup | Login, FirstRunSetupWizard, SelfServicePortal | sign-in, initial configuration, signed self-service | authenticate/configure/view token record | auth, setup API | Yes |
| Dashboard | Dashboard, OwnerDashboard, SonaliAiInbox | role/owner operational summary | navigate, approve, query AI | dashboard/stats, search, notifications | Dashboard yes; OwnerDashboard overlap requires review |
| Workforce | WorkforceCommandCenter, Workers, Onboarding, Deployments, Requirements, Offboarding, PpeManagement, WorkerHistory, Project360 | people lifecycle, assignment, PPE, project records | create worker, verify, assign/release, inspect project | workers, KYC, deployments, PPE, sites/POs | Lifecycle stages are distinct; command-center/Workers/history overlaps require analysis |
| Attendance | Attendance, SupervisorAttendance, AbsentDesk, OvertimeRoster, LeaveManagement, GatePassTraining, NationalHolidayCalendar | daily muster and time controls | record/lock/certify attendance, manage leave/OT | attendance, sites, deployment, holidays | Mostly yes; daily and supervisor attendance are parallel entry modes |
| Finance | Quotations, PurchaseOrders, Invoices, CollectionsCockpit, MarginGuard, BillingModels, ArrearsRevision, InvoiceSubmissions | quote-to-cash | create/approve quote, PO, invoice, payment | clients, sites, quotations, POs, invoices | Mostly stages; collections/invoices and billing/margin overlap need consolidation decision |
| Payroll/accounts | Payroll, MonthEndWizard, ProfitLoss, PayablesCashBook, AccountingTax, ClientPenalties | payroll, expenses, tax | prepare/release payroll, record expense/tax | payroll, attendance, payments, finance | Month-end and payroll are same workflow but may remain focused stages |
| Operations | Approvals, StaffHR, StockInventory, SafetyRegister, WorkerWelfare, LeadsPipeline | approvals, team, safety, leads | approve, manage user/team, register safety | approvals, users, inventory, safety | Approvals separate; safety/PPE overlaps workforce PPE |
| Settings/support | UserManagement, ReportsHub, DocumentTemplates, ImportExport, DataTools, DataImportKit, RulesConfirmationCenter, ParallelReconciliation, SystemOperationsHealth, SecurityMatrix, TrainingHelpHub | administration, import, reporting | configure users/rules, import/check data | users, rules, import, system APIs | Import/reconciliation pair is staged; other views distinct |

## Per-screen operational observations

Detailed data/control inventory is source-derived and grouped to avoid claiming that every visual element was browser-tested.

- **Workers (`src/pages/Workers.jsx`, 2,402 lines):** recruiter/workforce dashboard, search/filter, worker rows, worker record operations, verification entry points and related overlays. 79 interaction markers. Highly complex and a primary source of nested navigation.
- **WorkforceCommandCenter (`src/pages/WorkforceCommandCenter.jsx`, 1,941 lines):** dashboard-like workforce overview, recruiter/workspace controls, cards and filters. 65 interaction markers. Its relationship to Workers and hub Overview is ambiguous.
- **Onboarding (`src/pages/Onboarding.jsx`):** basic candidate details → verification → final review workflow. 39 markers. Necessary workflow, but Add Worker and Onboard Worker entry points are repeated.
- **Project360 (`src/pages/Project360.jsx`):** project register/card list; detail modal exposes Overview/Workforce/Commercials/Documents/Activity, editing and permanent operational updates. 9 direct markers, but its modal contains a fifth-level information architecture.
- **Attendance (`src/pages/Attendance.jsx`):** roster, statuses, OT, certified comparison, corrections and lock operations. 38 markers.
- **SupervisorAttendance (`src/pages/SupervisorAttendance.jsx`):** site selection, AI-sheet/manual entry, offline queue, review filter, conflict modal. 64 markers; significant separate interface for related work.
- **Quotations (`src/pages/Quotations.jsx`):** quotation list/status filters, documents, create/update client/site, commercial lines, review/reject/follow-up modals. 51 markers.
- **Invoices (`src/pages/Invoices.jsx`):** invoices/TDS/aging local tabs; detail, payment, reversal, and attendance-driven invoice generation modals. 42 markers.
- **Payroll (`src/pages/Payroll.jsx`):** payroll run, bank and result controls. 41 markers.
- **Deployments (`src/pages/Deployments.jsx`):** deployment/site workforce operational record. 57 markers.
- **UserManagement (`src/pages/UserManagement.jsx`):** user listing, create/edit, granular module/subtab access. 44 markers.

## States and persistence

All major views use API calls and local React state. Empty/loading/error treatment exists inconsistently and requires browser verification. User access is enforced by both `App.navigate`/`isSubtabAllowed` and backend route guards; frontend visibility alone is not the authorization source of truth.

