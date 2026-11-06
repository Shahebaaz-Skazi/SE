# Interaction Inventory

## Evidence method and limitation

Static source scan found **at least 601 interactive markers** (`onClick`, `onSubmit`, `<button>`, `<form>`, `SegmentedControl`, or `role="tab"`) across page/component files. This is an inventory of discoverable interaction families, not a claim that all 601 controls were browser-executed. Each detailed control needs UAT verification after the architecture decision.

| Interaction family | Entry locations | Behavior/source target | Observed status |
|---|---|---|---|
| Primary sidebar navigation | `Sidebar.jsx`, `BottomNav.jsx` | `App.navigate` to hub/subtab | Source-confirmed |
| Global search | `GlobalSearch.jsx` | direct search result navigation | Source-confirmed; result accuracy untested |
| Quick controls | `QuickActionMenu.jsx` | direct task navigation/action callback | Source-confirmed |
| Dashboard cards | `Dashboard.jsx`, `OwnerDashboard.jsx` | mixed KPI navigation, project links, owner insights | Source-confirmed; duplication likely |
| Workforce hub tabs | `WorkforceHub.jsx` | local `setTab` among 9 workspaces | Source-confirmed |
| Worker record actions | `Workers.jsx`, `WorkerHistory.jsx` | filter/search, detail, verification/history/PPE actions | Source-confirmed; full outcome untested |
| KYC quick workspace | `QuickVerificationWorkspace.jsx`, `KycVerificationSection.jsx` | checklist, portal launch, record outcome | Source-confirmed |
| Onboarding | `Onboarding.jsx` | workflow-step forms/submission | Source-confirmed |
| Projects | `Project360.jsx` | search/filter, project modal, 5 local tabs, edit/update | Source-confirmed |
| PPE | `PpeManagement.jsx`, Operations stock | assign/return/search PPE | Source-confirmed; duplicate locations |
| Attendance hub tabs | `AttendanceHub.jsx` | local `setTab` among 7 views | Source-confirmed |
| Attendance marking | `Attendance.jsx`, `SupervisorAttendance.jsx` | save roster, certify/correct, offline queue and sync | Source-confirmed; server outcome untested |
| Finance hub tabs | `FinanceHub.jsx` | local tab selection among 8 views | Source-confirmed |
| Quotation workflow | `Quotations.jsx` | create, upload, view, approve/reject, follow-up | Source-confirmed |
| Invoicing workflow | `Invoices.jsx` | local Invoice/TDS/Aging tabs, generate, record/reverse payment | Source-confirmed |
| Payroll workflow | `Payroll.jsx`, `MonthEndWizard.jsx` | prepare, bank/pay, month-end stage | Source-confirmed |
| Operations | `OperationsHub.jsx`, child pages | approvals, users/staff, stock, safety, welfare, leads | Source-confirmed |
| Settings | `SettingsHub.jsx`, child pages | roles, rules, imports, reconciliation, reports, templates, training | Source-confirmed |
| Notifications | `App.jsx` | open, mark read, delayed delete, direct link navigation | Source-confirmed |
| Sonali AI | `SonaliAiInbox.jsx` | open floating conversation; quick requests navigate/actions | Source-confirmed; model integration quality untested |

## Required follow-up test matrix

For every interaction family, test: allowed role, denied role, loading, empty, server error, duplicate submission, browser back/refresh, mobile layout, record created/updated/deleted, audit trail, notification side effect, and permissions after direct navigation. No source-only audit can certify these outcomes.

