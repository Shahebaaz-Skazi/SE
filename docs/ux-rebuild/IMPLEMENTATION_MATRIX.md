# UX Reconstruction Implementation Matrix

## Checkpoint 1–4 status

| Feature | Original location | New location | Component change | Authorization | Status | Evidence / remaining problem |
|---|---|---|---|---|---|---|
| Workforce landing | Workforce Hub → Workforce Operations → All Workers → Recruiter dashboard | Workforce Hub → All Workers → Master worker directory | `WorkforceHub.jsx`, `Workers.jsx`, `featureFlags.js` | Existing role/subtab guards unchanged | Pilot implemented; browser acceptance pending | `VITE_WORKFORCE_DIRECTORY_LANDING=false` restores the prior command-center/recruiter defaults. Legacy `command-center` remains resolvable. |
| Workforce navigation | nine large navigation cards | one compact horizontal workspace navigation | `WorkspaceNavigation.jsx`, `WorkforceHub.jsx` | Existing `isSubtabAllowed` unchanged | Implemented | Same operations, fewer visual decisions; tab remains role-scoped |
| Attendance navigation | seven large workspace cards | compact horizontal workspace navigation | `AttendanceHub.jsx` | Existing guards unchanged | Implemented | No functional moves |
| Sales & Billing navigation | segmented bar with no workspace context | named compact workspace navigation | `FinanceHub.jsx` | Existing guards unchanged | Implemented | No functional moves |
| Payroll navigation | segmented bar with no workspace context | named compact workspace navigation | `PayrollHub.jsx` | Existing guards unchanged | Implemented | No functional moves |
| Operations navigation | segmented bar with no workspace context | named compact workspace navigation | `OperationsHub.jsx` | Existing guards unchanged | Implemented | No functional moves |
| Reports/settings navigation | segmented bar with no workspace context | named compact workspace navigation | `SettingsHub.jsx` | Existing guards unchanged | Implemented | No functional moves |
| Worker profile/KYC context | Workers selected-worker modal tabs | One selected-worker record showing verification and employment context together | `Workers.jsx` | Existing `canManageWorkforce` guard unchanged | Implemented | Removes KYC/employment tab decision; Worker History remains separate |
| Project 360 record | multi-tab modal with nested inner scroll | In-page project record with contextual sections and `?project=<id>` state | `Project360.jsx`, `ProjectRecordWorkspace` | Existing role checks unchanged | Implemented, browser validation pending | Seven former sections remain available without local tab navigation; old unreachable modal markup awaits safe removal after browser verification |
| PPE custody vs stock | Workforce PPE / Operations Safety Stock | Unchanged | None | Existing guards | Deferred | Business boundary documented: custody vs stock |
| Worker onboarding shortcuts | Hub tab + quick controls + dashboard | Preserved | None | Existing guards | Retained shortcut | All resolve to authoritative onboarding workflow |
| Domain navigation rollout | Broad mixed sidebar labels | Business-domain labels that open existing authorised workspaces | `Sidebar.jsx`, `App.jsx`, `featureFlags.js` | Existing module/subtab guards remain the only enforcement | Implemented; browser acceptance pending | `VITE_DOMAIN_NAVIGATION=false` restores the prior sidebar wording and placement. |
| Projects & Sites entry | Workforce subtab only | Sidebar `Projects & Sites` entry -> existing `workforce/projects` | `Sidebar.jsx`, `App.jsx` alias | Existing Workforce/Project 360 guard | Implemented | Project 360 remains the existing authoritative project workspace. |
| Client Relationships entry | Workforce requirements and Operations leads | Sidebar client entry -> existing requirements; leads state is recognised as related context | `Sidebar.jsx`, `App.jsx` alias | Existing Workforce requirement and Operations leads guards | Implemented with source-workspace limitations | No standalone client-record component/API was introduced. |
| Global Approval Queue entry | Operations subtab | Sidebar `Approval Queue` -> existing `operations/approvals` | `Sidebar.jsx`, `App.jsx` alias | Existing Operations approval guard | Implemented | Originating records remain authoritative. |
| Safety & Equipment entry | Operations stock/safety subtabs | Sidebar `Safety & Equipment` -> existing inventory/safety workspace | `Sidebar.jsx`, `App.jsx` alias | Existing Operations inventory/safety guard | Implemented | Worker PPE custody remains in Workforce. |
| Reports and Administration entries | Combined Reports & Settings section | Reports -> existing reports; Administration -> Users & Roles for owner / Team for HR | `Sidebar.jsx`, `App.jsx` | Existing Settings/Operations guards | Implemented | No new admin permission is granted. |

## Before / after task paths

| Task | Before | After | Avoidable navigation removed | Backend action | Browser verification |
|---|---|---|---:|---|---|
| Open worker directory from Workers sidebar | Workers → Overview/Command Center → locate directory path | Workers → All Workers | 1 default navigation layer | worker list fetch | BLOCKED: manual test required |
| Start a worker-related operation | Workers → card-grid selection → target screen | Workers → compact labeled workspace selector → target screen | visual navigation grid removed; clicks unchanged | unchanged | BLOCKED |
| Open attendance workspace | Attendance → card-grid selection | Attendance → compact workspace selector | visual navigation grid removed | unchanged | BLOCKED |
| Open finance/payroll/operations/settings task | sidebar → unlabeled segmented tabs | sidebar → named compact workspace selector | no route changes; context clarified | unchanged | BLOCKED |
| Open project documents | project register → project modal → Documents tab | project register → project → Project documents section | modal and local-tab layer removed | existing project detail fetch | BLOCKED |

## Controlled Workforce pilot (2026-11-04)

The approved pilot changes only the initial presentation of the existing worker experience:

- `src/config/featureFlags.js` enables the directory landing by default and disables it when `VITE_WORKFORCE_DIRECTORY_LANDING=false`.
- `WorkforceHub.jsx` defaults to the existing `workers` subtab only when enabled; direct and legacy `command-center` navigation continues to open the existing Command Center.
- `Workers.jsx` defaults to its existing Master Worker Directory mode and lists it first; the existing Recruiter Dashboard remains available and unchanged.
- The workforce workflow guide remains available in the Command Center and when the flag is disabled; it is not placed above the direct directory landing.
- No backend API, schema, authentication, permission rule, calculation, design token, or route mapping changed.

See `WORKFORCE_PILOT_RESULTS.md` for baseline, test evidence, role matrix, manual browser steps, and rollback.

## Rollback

For this pilot, set `VITE_WORKFORCE_DIRECTORY_LANDING=false` and rebuild/reload the frontend. This restores the prior Workforce Command Center and Recruiter Dashboard defaults without modifying a route, API, database record, permission, or persisted state. The older Project 360 rollback notes remain separate from this pilot.

For the domain-navigation rollout, set `VITE_DOMAIN_NAVIGATION=false` and rebuild/reload the frontend. This restores the prior sidebar grouping and labels. All newly added domain aliases remain safe because they resolve to the same existing hubs and tabs.

## Remaining checkpoints

1. Extract a stable worker record workspace from `Workers.jsx`.
2. Remove unreachable legacy Project 360 detail markup after browser task evidence.
3. Consolidate PPE/history/assignment entry points after UAT evidence.
4. Run browser/manual task verification for every role and smaller screen.

## Business-domain navigation implementation (2026-11-05)

This reversible frontend migration exposes the approved domains without changing
API contracts, persistence, calculations, existing roles, subtab grants, or
visual tokens. `VITE_DOMAIN_NAVIGATION=false` restores the earlier sidebar
grouping; protected legacy destinations continue to resolve through their
existing parent hubs.

| New primary destination | Reused authoritative components | Previous protected location | Status / boundary |
|---|---|---|---|
| Workers | `Workers`, `Onboarding`, `WorkerHistory`, `PpeManagement`, `Offboarding` | Workforce Hub | Implemented. Project register, deployment and requirements are no longer primary Worker tabs when the flag is on. |
| Clients | Existing `/clients` and `/projects` reads, `Requirements`, `LeadsPipeline` | Requirements / Operations Leads | Implemented. Contact fields are not exposed by the current read API, so no client editor or fabricated contact data was added. |
| Projects & Sites | `Project360`, `Deployments`, `Requirements` | Workforce Hub | Implemented. Commercial records stay authoritative in Sales & Billing. |
| Safety & Equipment | `StockInventory`, `SafetyRegister` | Operations Hub | Implemented. Worker PPE custody stays in Workers. |
| Reports | `ReportsHub` | Settings Hub | Implemented as a standalone navigation destination, retaining existing report access. |
| Administration | `StaffHR`, `UserManagement`, rules/import/reconciliation/health/templates/security components | Operations and Settings | Implemented. Existing role and subtab checks remain the enforcement point. |

### Compatibility and rollback

- Existing direct destinations such as `projects`, `deployments`, `requirements`,
  `stock-inventory`, `safety-register`, `staff-hr`, `reports`, and settings
  subtabs remain routed to their original source hub and original handlers.
- `client-relationships` remains a protected alias for the existing Workforce
  requirements screen. The new **Clients** navigation destination is separate.
- Project links from Clients set the existing `?project=<id>` query state before
  opening the existing Project 360 component.
- Roll back the visible primary navigation only by setting
  `VITE_DOMAIN_NAVIGATION=false` and rebuilding the frontend. No records,
  permissions, database schema, or service configuration are changed.
