# Final Navigation Proposal — Amended Architecture Review

**Status:** revised architecture and pilot specification only. No application source, API contract, persistence, authorization rule, theme, colour, typography, branding, or shared component appearance is changed by this document.

## What changed from the earlier eight-domain proposal

The earlier proposal was an accepted inventory baseline, not an approved information architecture. It incorrectly combined client relationships with project/site delivery, placed a global approval queue inside a catch-all safety/operations domain, and joined Reports with Administration.

| Earlier proposed structure | Revised structure | Why the revision is justified |
|---|---|---|
| Dashboard | Dashboard | retained as a cross-domain summary, not a record owner |
| Workforce | Workforce | retained; Workforce Operations becomes a landing overview under review, not an extra owner |
| Projects & Clients | **Projects & Sites** + **Client Relationships** | account-wide relationship work is not the same as an individual site/project delivery record |
| Attendance | Attendance | retained |
| Sales & Billing | Sales & Billing | retained as commercial record authority |
| Payroll & Accounts | Payroll & Accounts | retained |
| Safety & Operations | **Safety & Equipment**; approvals global; internal staff in Administration; welfare worker-contextual | avoids a catch-all operational bucket |
| Reports & Administration | **Reports** + **Administration**; Help & Training contextual/global | report consumption is distinct from privileged configuration |

The revised structure has more than eight visible destinations by design. Reducing top-level count is not a success criterion; clear business responsibility and reliable task completion are.

## Revised navigation model

### Global, not a business domain

| Surface | Responsibility | Ownership rule |
|---|---|---|
| Dashboard | role-relevant status, alerts and shortcuts | summary only; it does not own business records |
| Approval Queue | aggregate tasks awaiting a decision | the originating quotation, leave, payroll, safety, or other record remains authoritative |
| Search | permitted record discovery | results and deep links must respect existing module/subtab and backend checks |
| Controls | role-scoped entry points to authoritative workflows | no alternate editor or hidden action path |
| Help & Training | contextual task guidance | available from every allowed workspace; not an Administration prerequisite |
| Sonali AI | permission-aware advice and confirmation-gated actions | it may route to authorised records only; no independent business data owner |

### Business domains

| Domain | Primary responsibility | Authoritative records | Intended user roles | Primary daily tasks | Recommended sections | Contextual links | Relocated features | Ambiguity | Risk |
|---|---|---|---|---|---|---|---|---|---|
| **Workforce** | worker lifecycle and people records | worker, onboarding, verification, worker PPE custody, exit/welfare references | existing roles and current subtab rules only | find worker, onboard, check verification, inspect history, issue/return PPE, exit settlement | Overview; Worker directory; Onboard worker; Verification queue; PPE custody; Exit & settlement | Project staffing, attendance, payroll, safety incident, equipment inventory | Worker History becomes worker-record context; Welfare becomes worker-contextual | whether every KYC action belongs to HR/supervisor is policy-dependent | controlled/high |
| **Projects & Sites** | delivery execution for a specific site/project | project/site, site requirement, deployment, project documents/activity | existing authorised roles only | find project, plan staffing, fulfil demand, see attendance and delivery activity | Project register; Project record; Site requirements; Staffing; Documents; Activity | Client relationship; Sales & Billing commercial ledger; Workforce; Attendance; Safety | Project 360; Assign Workers; project/site part of Requirements | whether a requirement can exist before a site/project is chosen | controlled/high |
| **Client Relationships** | account-wide client relationship before and across projects | client account/lead and account-level requirement intake where supported | existing authorised roles only | find client, track lead, view client-linked projects and commercial relationship | Leads; Client context; Account relationship; linked projects; request intake | Projects & Sites for executable requirements; Sales & Billing for quotes/PO/invoices | Client Leads; account context from Client Requirements | no confirmed standalone client-record component; client fields/access scope need policy confirmation | high — no implementation until confirmed |
| **Attendance** | daily time, site attendance and exceptions | attendance, closure calendar, leave, roster/OT, gate/site access | existing authorised roles only | mark attendance, correct exceptions, manage leave/OT, check closure | Daily register; Site marking; Exceptions; Calendar & closures; Rosters & overtime; Leave; Site access | Worker record; Project record; Payroll | no ownership move | Sunday/national holiday exception policy remains business policy | controlled |
| **Sales & Billing** | quote-to-cash and commercial source records | quotation, PO, invoice, collection, commercial rate card, submission | existing authorised roles only | create/review quote, log PO, invoice, record receipt, review rate/margin | Quotations; Purchase orders; Invoices; Collections; Rate cards; Margin controls; Submissions | Client and Project contextual read-only commercial ledger | no ownership move; project commercial views become contextual only | final client-rate/worker-pay/revision controls remain policy-sensitive | controlled/high |
| **Payroll & Accounts** | pay run, accounting entries and financial close | payroll run, payslip/payment evidence, pay revision, expense/cash, tax, penalty, P&L | existing authorised roles only | prepare payroll, reconcile payment evidence, close period, check tax/cash | Payroll runs; Month close; Pay revisions; Expenses & cash; Tax & GST; Client deductions; P&L | Worker pay history; Project cost summary; Sales & Billing | Pay Revisions moves from Finance navigation only | finance/payroll ownership of penalty effects needs policy confirmation | controlled/high |
| **Safety & Equipment** | safety compliance and physical equipment stock | safety incident/fine, safety evidence, equipment inventory | existing authorised roles only | record safety issue/fine, inspect stock, reconcile issued/returned items | Safety register; Incidents & fines; Equipment inventory; Reconciliation | Worker PPE custody; Project safety context; Approval Queue | Safety Register and Safety Stock & PPE; not Team or Approvals | inventory identity policy (quantity/batch/serial) remains unconfirmed | controlled/high |
| **Reports** | authorised consumption of operational/financial output | report request/export history only; not source business records | existing report policy only | run scoped report, export authorised summary | Operational reports; Financial reports; saved/export history | every domain has report links | Reports isolated from Administration | report scopes and retention are policy-dependent | UI-only initially |
| **Administration** | privileged configuration and internal staff/system controls | user/role configuration, internal staff, rules, import/reconciliation, templates, security, health | existing privileged roles only | manage staff/user access, confirm rules, import/check data, monitor system | Internal staff; Users & roles; Rules; Imports; Reconciliation; Templates; Security; System health | onboarding supervisor/recruiter selectors; global health alerts | Team moves here; Settings functions remain | do not merge Internal Staff and System Users without policy/data review | controlled/high |

## Record-workspace pattern: contextual, progressive, not a nested mini-application

### Worker record

1. **Immediate summary:** name/ID/status, current assignment, readiness, contact, next blocking item.
2. **Key evidence at a glance:** verification, PPE custody, current payroll state, latest attendance and open safety/exit conditions.
3. **Progressive detail:** Documents, Verification, Assignments, Attendance, Pay, PPE, Safety, Activity. Show sections only when relevant and authorised.
4. **Actions:** only the existing authoritative actions; no duplicate profile, payroll, stock or safety editor.

### Project record

1. **Immediate summary:** client, site, project dates/status, staffing filled/open, current attendance, next blocker.
2. **Key evidence at a glance:** requirement, deployed workforce, current PO/quotation/invoice/collection totals, documents and safety events.
3. **Progressive detail:** Workforce, Attendance, Commercial ledger, Documents, Safety, Activity.
4. **Actions:** staffing and site actions live in Projects & Sites; commercial rows link to authoritative Sales & Billing records; the project never owns a second PO/invoice editor.

## Client, requirement, staffing and PO linkage model

This is a navigation/traceability model only. It does not change business rules or schemas.

```text
Client relationship / lead
        │
        ├── account-level request intake (only if no project/site selected)
        │
        └── Project / Site
                ├── site requirement (roles, quantity, dates, status)
                ├── staffing/deployments
                ├── quotation / purchase order / invoice / collection links
                └── attendance, safety and activity
```

- A **Client** is the account relationship across one or more projects/sites.
- A **Project/Site** is the delivery execution record. It owns executable staffing demand once the site/project exists.
- A **Requirement** must expose its parent: client intake or project/site demand. It must not silently appear in both places as two records.
- A **PO** remains a Sales & Billing commercial record linked to the relevant client and project/site where data supports that relationship.
- The project record may show a complete commercial ledger, but every detail action opens the authoritative quotation, PO, invoice, or collection record in Sales & Billing.

## Current feature preservation and legacy compatibility

All 55 mapped features remain retained in `DOMAIN_OWNERSHIP_MATRIX.md`. This proposal changes their *future placement* only. It does not authorise deleting components, APIs, permissions, deep links, `SUBPAGE_ROUTING_MAP` aliases, or page-local actions.

| Existing location | Revised location strategy | Compatibility requirement |
|---|---|---|
| Workforce Command Center | Workforce landing overview under evaluation | `workforce/command-center` stays resolvable |
| Worker History/KYC/PPE | contextual Worker record sections | old `worker-history`, KYC, PPE routes remain available until controlled migration proves parity |
| Project 360 | Projects & Sites project record | `workforce/projects` and project query state remain compatible |
| Requirements/Deployments | Projects & Sites only after controlled migration | current workforce aliases continue to open authorised screens |
| Client Leads | Client Relationships after policy/UI confirmation | old Operations alias remains |
| Approvals | global queue | `operations/approvals`, dashboard and notification paths continue to work |
| StaffHR | Administration | existing Operations route remains an alias |
| Safety inventory/register | Safety & Equipment | existing Operations routes remain aliases |
| Reports/Settings/Training | Reports, Administration, and contextual Help | current settings/training paths remain |

## Safest UI-only work before policy decisions

1. Add no new domain or role. Re-label current entry points and add contextual links that use existing `onNavigate` destinations.
2. Keep the visual identity untouched: no colour, typography, brand, theme, component-style, or layout-system change.
3. Show worker/project commercial information as existing-data summaries with links, never as a new editor.
4. Keep approvals as a global queue and add only source-record links; do not modify approval policy.
5. Make Help & Training available through the existing global/contextual route, not through Administration.
6. Label Workforce Command Center as an overview while evidence is gathered; do not create another operational record type.

## Small implementation pilot — Workforce landing overview

### Purpose and scope

Test whether **Workforce Operations** is needed as a separate navigation destination or is simply the previous Workforce Command Center. The pilot changes placement only:

- Under a frontend feature flag, show the existing `WorkforceCommandCenter.jsx` as the initial **Workforce overview** for roles that already see it.
- Remove its duplicate-looking tab label from the visible workspace list only under the flag; retain its existing cards/actions in the overview.
- Keep **All Workers**, **Project 360**, **Worker History**, **PPE**, **Add Worker**, **Assign Workers**, **Client Requirements**, and **Worker Exit** unchanged.
- Keep `workforce/command-center` as an alias that opens the flagged overview. With the flag off, retain today's exact tab behaviour.

### Constraints

- Reuse only existing components: `WorkforceHub.jsx`, `WorkforceCommandCenter.jsx`, `WorkspaceNavigation.jsx`, `App.jsx` routing/alias handling, and existing access checks.
- Do not change backend logic, API contracts, persistence, worker/project records, role grants, or audit policy.
- Preserve all existing visual identity and shared component appearance.
- Feature flag can be a local/configured frontend boolean with a one-step rollback by disabling it.

### Measurable success criterion

For an allowed user, reaching the workforce summary then opening **All Workers** or **Assign Workers** should require one visible navigation choice after entering Workforce, rather than first interpreting a duplicate Operations workspace. No current route or action may disappear.

### Exact test cases

| Case | Steps | Expected result |
|---|---|---|
| Owner — overview entry | Enable flag; sign in as owner; select Workers sidebar | existing Command Center content loads as Workforce overview; all permitted existing task links work |
| HR — overview entry | Enable flag; sign in as HR; select Workers sidebar | same authorised overview appears; no newly visible restricted function |
| Supervisor — denied overview | Enable flag; sign in as supervisor; select Workers sidebar and direct-navigate `command-center` | current role/subtab policy is preserved; no command-center data is exposed if currently denied |
| Viewer — denied write paths | Enable flag; sign in as viewer; open Worker directory and attempt visible navigation | only current authorised tabs/actions remain; no onboarding/assignment/PPE write path is granted |
| Legacy route | With flag on, invoke `navigate('command-center')` or equivalent old link | opens Workforce overview; no blank/error state |
| Flag rollback | Disable flag and reload as owner/HR | current tab list/default and routing return exactly to pre-pilot behaviour |
| Browser responsiveness | Test 1440px, 1024px, 768px and 390px widths | no clipped controls, inaccessible tabs, or overlay regression |
| Data/action regression | Open worker directory, project, onboarding and assignment from overview and direct routes | same component, API requests and record data as before; no duplicate request/action observed |

### Pilot evidence to collect

- Role-by-role screenshots and browser recordings for the table above.
- Console/network capture proving no API contract change or unexpected failed request.
- Click-path count and task completion observation for "open worker directory" and "open assignment" before/after flag.
- Confirmation that disabling the flag restores the exact current navigation.

## Unresolved policy questions — no implementation decision implied

1. Which current roles may see account-level client information versus a specific site/project?
2. Can requirements exist at client level before a project/site is opened, and how are they promoted/linked?
3. Which fields constitute the authoritative client rate, worker pay, company charge, revision and payroll lock evidence?
4. Is equipment controlled by quantity, batch or serial custody?
5. Which approval types and actions may be delegated?

The safe action until these are answered is the UI-only pilot above. It does not alter permissions or business rules.
