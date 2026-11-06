# Domain Navigation Rollout Results

**Date:** 2026-11-05  
**Scope:** frontend navigation placement only  
**Feature flag:** `VITE_DOMAIN_NAVIGATION` (enabled unless explicitly set to `false`)

## Delivered navigation map

| New visible destination | Existing destination used | Authoritative records remain in |
|---|---|---|
| Workers | `workforce` default landing / worker directory | Workforce |
| Projects & Sites | `workforce/projects` | Project 360 and Sales & Billing for commercial records |
| Client Relationships | `workforce/requirements` | Existing client-requirement source records; client leads remain Operations records |
| Attendance | `attendance` | Attendance |
| Sales & Billing | `finance` | Sales & Billing |
| Payroll & Accounts | `payroll` | Payroll & Accounts |
| Approval Queue | `operations/approvals` | Originating record's domain |
| Safety & Equipment | `operations/inventory` and existing Safety Register tab | Operations stock/safety records |
| Reports | `settings/reports` | Source domain records |
| Administration | `settings/users` for owners; `operations/staff` for HR | Existing Users & Roles / Team records |
| Help & Training | `settings/training` | Contextual guidance only |

## Compatibility and permissions

- No backend route, API request, database schema, business calculation, authentication rule, or RBAC rule changed.
- New sidebar entries call `App.navigate` and resolve to existing hubs/tabs before existing module and subtab guards run.
- Legacy entries are retained under `Operations (Legacy)` and `Settings (Legacy)` while acceptance testing is pending.
- Existing direct aliases such as `projects`, `requirements`, `approvals`, `stock-inventory`, `reports`, and `user-management` are unchanged.
- New aliases are additive: `projects-sites`, `client-relationships`, `approval-queue`, `safety-equipment`, and `administration`.
- `administration` does not invent access: it opens the existing Users & Roles tab only when Settings is already allowed; otherwise it opens the existing HR Team tab only when Operations is already allowed.

## Validation completed

- `npm run build` — passed.
- `npm run lint` — passed with pre-existing repository warnings; no blocking errors reported.
- Static route review — completed against `SUBPAGE_ROUTING_MAP`, `isModuleAllowed`, and `isSubtabAllowed`.

## Browser acceptance still required

Browser execution was not available in this session. Test the following before hiding the retained legacy entries:

1. Owner: open every new sidebar destination; verify the expected existing workspace opens and no page has two active sidebar items.
2. HR: confirm Administration opens Team, Projects & Sites and Client Relationships preserve the existing restricted tabs, and no owner-only settings become visible.
3. Accountant: confirm Reports opens reports, Approval Queue behaves as before, and no Workforce/Settings access is granted.
4. Supervisor and Viewer: verify denied tabs remain inaccessible both through sidebar and direct alias navigation.
5. At 1440px and 1024px widths, confirm all sidebar labels remain readable and the content scrolls normally.
6. Set `VITE_DOMAIN_NAVIGATION=false`, rebuild, and confirm the former sidebar grouping returns without route/action regressions.

## Rollback

Set `VITE_DOMAIN_NAVIGATION=false` and rebuild/reload the frontend. This reverts only the new domain sidebar presentation; it does not touch records, APIs, permissions, existing workspace tabs, or legacy links.
