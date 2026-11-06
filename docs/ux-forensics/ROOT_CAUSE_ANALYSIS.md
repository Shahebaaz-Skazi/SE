# Technical Root Cause Analysis

## Primary causes

1. **State-based routing without route identity.** `src/App.jsx` uses `activePage`/`activeSubTab` and a 55-key `SUBPAGE_ROUTING_MAP`; state changes can come from many components. This makes destinations easy to add but difficult to trace, deep-link, test, or deduplicate.
2. **Six independently designed hub shells.** Workforce and Attendance use large card grids; Finance/Payroll/Operations/Settings use `SegmentedControl`. This is two competing navigation paradigms at the same hierarchy level.
3. **Monolithic screens absorb multiple workflows.** Source scan: `Workers.jsx` 2,402 lines/79 interaction markers; `WorkforceCommandCenter.jsx` 1,941/65; `SupervisorAttendance.jsx` 1,312/64; `Deployments.jsx` 1,541/57; `Invoices.jsx` 1,444/42; `Quotations.jsx` 1,096/51. Local state inside each acts as another router.
4. **Feature-by-feature entry points.** Dashboard cards, sidebar, quick controls, global search, notification links, AI requests, project controls, and hub tabs often point to the same capability with inconsistent labels.
5. **Record context is not first-class.** Project 360 keeps commercial/workforce/documents as modal tabs; worker profile/history/PPE/verification are split across multiple components. This causes repeated lookup and navigation.
6. **Navigation follows implementation grouping more than user tasks.** Operations stores approvals, team, safety stock, welfare and leads; PPE appears in both Workforce and Operations; project financial detail crosses into Finance.
7. **Frontend navigation and authorization are interwoven.** `App.navigate`, `Sidebar.isModuleAllowed`, hub role lists, and `isSubtabAllowed` all influence visibility. This is valuable defense-in-depth but makes moving a feature risky unless the authorization matrix is centralized.

## Incremental feasibility

An incremental consolidation is feasible: retain backend APIs and `SUBPAGE_ROUTING_MAP`, introduce stable record workspaces, and convert duplicated cards to contextual links. A full rewrite is not supported by the evidence and would be high-risk because the application exposes 95 backend endpoints and many role-specific gates.

