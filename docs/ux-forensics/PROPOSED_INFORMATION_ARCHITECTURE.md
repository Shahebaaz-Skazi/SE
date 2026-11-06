# Proposed Information Architecture (No Implementation)

## Option A — Conservative consolidation

Keep the seven sidebar destinations and current APIs. Standardize every hub on one tab pattern, remove navigation-only overview cards, and turn repeat dashboard/command-center cards into contextual shortcuts.

| Top-level workspace | Consolidated contents |
|---|---|
| Dashboard | exception queue, metrics, live project list; no general navigation card grids |
| Workforce | Directory, Onboarding, Assignments, PPE custody, Requirements, Exit; worker detail has profile/KYC/history/pay/PPE as record tabs |
| Attendance | Daily site operation, exceptions, leave/OT, calendar/gate controls; Supervisor mode is an explicit entry mode |
| Commercial | Quotes, POs, invoices, receipts, rate cards/margins, submissions; project references contextualize records |
| Payroll & Accounts | payroll close, bank evidence, expenses, statutory/tax, P&L/penalties |
| Operations | approvals, safety incidents, inventory, staff/welfare, leads |
| Admin & Support | users, access, rules, imports/reconciliation, reports, health, templates/training |

**Benefits:** low backend risk; preserves permissions; replaces only presentation/navigation. **Risks:** may retain overly broad hubs. **Expected click impact:** estimated only; duplicate overview → workspace clicks can disappear where an action is already contextually available.

## Option B — Major task-centric restructuring

Use five primary workspaces: **Home**, **People**, **Projects**, **Money**, **Control**.

| Workspace | Existing features relocated |
|---|---|
| Home | exception queue, tasks, owner/role dashboard, project status |
| People | worker directory, onboarding, KYC, deployment availability, attendance/leave/OT, PPE custody, exit |
| Projects | client/site, requirements, quotations, POs, workforce deployment, project attendance, documents, project timeline/commercials |
| Money | invoices/collections, payroll, bank evidence/payslips, expenses, tax, P&L, rate cards, penalties |
| Control | approvals, safety/stock, users/access, rules, import/reconciliation, reports, health, training, leads/welfare as permission-scoped operational registers |

**Benefits:** aligns navigation with entities and decisions; Project 360 becomes a true stable project workspace; worker profile becomes a true stable worker workspace. **Risks:** highest migration/retraining risk, complex authorization remap, potential confusion around whether attendance belongs to People or Projects. Requires formal record ownership rules and extensive regression testing.

## Recommendation

Adopt **Option A first**. It addresses the documented second/third navigation layers while retaining known roles, APIs, and business-stage boundaries. Build stable Worker and Project detail contexts as an Option A foundation; only then evaluate Option B with measured task data.

