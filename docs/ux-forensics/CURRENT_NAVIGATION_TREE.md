# Current Navigation Tree

**Method:** source trace of `src/App.jsx`, `src/components/Layout/Sidebar.jsx`, hub components, `src/lib/subtabAccess.js`, global search, quick controls, and component imports. Browser traversal was not performed in this audit.

## Router model

The application has no URL router for authenticated workspaces. `App.jsx` keeps `activePage` and `activeSubTab` in React state, resolves 55 legacy/direct page keys through `SUBPAGE_ROUTING_MAP`, and mounts one hub. Sidebar, global search, quick controls, cards, notifications, AI quick requests, and direct calls to `onNavigate` can all change that state.

```mermaid
flowchart TD
  S[Sidebar / Global Search / Quick Controls / Cards / Notifications] --> A[App.navigate]
  A --> R[SUBPAGE_ROUTING_MAP]
  R --> H{Hub}
  H --> D[Dashboard]
  H --> W[Workforce Hub]
  H --> A1[Attendance Hub]
  H --> F[Finance Hub]
  H --> P[Payroll Hub]
  H --> O[Operations Hub]
  H --> T[Settings Hub]
  W --> WI[Local workspace selector]
  WI --> M[Modal / drawer / local tabs]
```

## Top-level destinations

| Sidebar label | State destination | Component | Purpose | Further navigation | Role visibility |
|---|---|---|---|---|---|
| Home | `dashboard` | `Dashboard.jsx` | operational summary | cards, project cards, insights, AI bubble | all allowed roles |
| Workers | `workforce` | `WorkforceHub.jsx` | workforce workspaces | 9 hub tabs + multiple embedded selectors/modals | Owner/HR/Supervisor/Viewer by subtab |
| Attendance | `attendance` | `AttendanceHub.jsx` | attendance workspaces | 7 hub tabs + page-local controls | Owner/HR/Supervisor/Accountant/Viewer by subtab |
| Sales & Billing | `finance` | `FinanceHub.jsx` | commercial records | 8 segmented tabs + page-local tabs/modals | role/subtab controlled |
| Payroll & Accounts | `payroll` | `PayrollHub.jsx` | payroll and finance operations | 6 segmented tabs + page-local steps/modals | role/subtab controlled |
| Approvals & Operations | `operations` | `OperationsHub.jsx` | approval, people, stock, safety | 6 segmented tabs + local views | role/subtab controlled |
| Reports & Settings | `settings` | `SettingsHub.jsx` | administration/support | 9 segmented tabs + page-local views | role/subtab controlled |
| Help & Training | `settings/training` | `TrainingHelpHub.jsx` | training/support | local resource actions | all roles |

## Hub-level tree

### Workforce — `WorkforceHub.jsx`
```mermaid
flowchart LR
 W[Workers sidebar] --> WH[Workforce Hub]
 WH --> WC[Overview: WorkforceCommandCenter]
 WH --> WD[All Workers: Workers]
 WH --> PJ[Project 360]
 WH --> H[Worker History]
 WH --> PPE[PPE]
 WH --> ON[Add Worker: Onboarding]
 WH --> DP[Assign Workers: Deployments]
 WH --> CR[Client Requirements]
 WH --> OF[Worker Exit]
 WC --> ONAV[Operations navigator / cards]
 WD --> QVW[Quick Verification Workspace]
 WD --> KYC[KYC Verification Section]
 PJ --> PM[Project detail modal: Overview, Workforce, Commercials, Documents, Activity]
 ON --> OS[Basic Info, Verification, Final Review]
```

### Attendance — `AttendanceHub.jsx`
Daily Attendance; Holiday Calendar; Supervisor Attendance; Absent Today; Shifts & Overtime; Leave Requests; Gate Pass & Safety. `Attendance.jsx` has local operational views and correction/certification modals. `SupervisorAttendance.jsx` adds AI-sheet/manual-roster modes and review filters.

### Finance — `FinanceHub.jsx`
Quotations; Work Orders; Invoices; Payments; Margin Check (Owner); Billing Rates; Pay Revisions; Invoice Submissions. `Invoices.jsx` itself has Invoice/TDS Ledger/Aging tabs and four modal flows. `Quotations.jsx` has list filters plus create, review, reject, follow-up, and document flows.

### Payroll — `PayrollHub.jsx`
Monthly Payroll; Month-End Checklist; Profit & Loss (Owner); Expenses & Cash Book; Tax & GST; Client Penalties. `Payroll.jsx` carries internal payroll-step state and payment/import flows.

### Operations — `OperationsHub.jsx`
Pending Approvals; Team; Safety Stock & PPE; Safety Register; Worker Welfare; Client Leads.

### Settings — `SettingsHub.jsx`
Users & Roles; Reports; Confirm Rules; Import Data; Check Imported Data; System Health; Help & Training; Templates; Security & Roles.

## Direct/legacy destinations

`SUBPAGE_ROUTING_MAP` accepts direct keys for each hub tab (for example `onboarding`, `deployments`, `invoices`, `payroll`, `approvals`, `users`). These are intentionally supported aliases, but they conceal the actual hub state from the navigation model and create multiple apparent routes to the same destination.

## Depth observed from source

- **Maximum source-visible navigation depth:** 4 levels: sidebar → hub → hub tab → local tab/modal. The deepest confirmed example is Workers → Project 360 → project detail modal → Overview/Workforce/Commercials/Documents/Activity; Workforce overview also has a navigator layer before its local operational views.
- **Nested tab systems:** at least 12: 6 hub systems, Project 360 detail tabs, Invoices tabs, Payroll steps, Attendance certification/operation views, Supervisor Attendance modes/filter, Workers internal workspace controls, Quick Verification checklist, plus UI tab primitives reused by other pages.
- **Potentially navigation-only containers:** Workforce Hub overview/navigator, Workforce Command Center cards, dashboard cards, project cards, and multiple segmented containers require separate task-level validation before removal.

