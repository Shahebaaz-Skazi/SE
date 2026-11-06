# Domain Ownership Matrix

**Status:** Architecture proposal only — no application source, role policy, service, or database model was changed for this document.

## Decision rules

1. A record has one canonical business home. Other screens may show a scoped, read-only summary and a context-preserving action link.
2. An approval belongs to the originating record; the approval queue is an aggregate inbox, not a second editor.
3. PPE stock, PPE custody, and safety incidents remain separate records: inventory, worker custody, and compliance respectively.
4. Existing `allowedModules`, `allowedSubtabs`, backend route guards, audit records, and legacy aliases must remain effective throughout migration.
5. This matrix describes discoverable navigation features. It does **not** claim that persistence, financial correctness, or authorization is production-ready; the current release verdict remains NO-GO.

## Canonical ownership matrix

| ID | Current location / component | Proposed canonical home | Contextual locations (read-only or scoped action) | Backend / record dependency | Primary roles | Move class | Required test | Status |
|---|---|---|---|---|---|---|---|---|
| D-01 | Home / `Dashboard.jsx` | **Dashboard** | every module can link back with filtered KPIs | dashboard, notification, search APIs | all permitted | UI-only | role-specific KPI and no-data states | proposed |
| D-02 | `OwnerDashboard.jsx`, `SonaliAiInbox.jsx` | **Dashboard > Owner oversight** and global AI bubble | context-aware assistant in any record | dashboard, AI/session/audit APIs | owner; AI scoped by access | controlled | prompt permission, confirmation, memory isolation | proposed |
| W-01 | Workforce Operations / `WorkforceCommandCenter.jsx` | **Workforce landing overview**, not a permanent business sub-domain | worker directory, project staffing, KYC exception links | worker, deployment, KYC, site APIs | owner, HR | UI-only pilot candidate | permitted cards, empty states, deep links, no lost entry points | proposed |
| W-02 | All Workers / `Workers.jsx` | **Workforce > Worker directory** | project workforce list; assignment picker; global search | worker/profile/document APIs | owner, HR, supervisor, viewer by scope | controlled | record ownership/site-scope and direct-link denial | proposed |
| W-03 | Worker History / `WorkerHistory.jsx` | **Worker record > History** | project workforce row; payroll employee lookup; PPE lookup | worker, payroll, PPE, deployment, document APIs | owner, HR, supervisor, viewer by scope | controlled | one worker record aggregates only authorised data | proposed |
| W-04 | KYC section, Quick Verification Workspace | **Worker record > Verification** | onboarding step; compliance exception list | KYC, document, audit APIs | HR/supervisor as policy permits; owner review-only | controlled/high-risk | document scope, state transition, external check failure | proposed |
| W-05 | Add Worker / `Onboarding.jsx` | **Workforce > Onboard worker** | Controls menu and client requirement fulfilment shortcut | worker, onboarding, document APIs | owner, HR | UI-only | draft, duplicate, validation, resume, final review | retained workflow |
| W-06 | Assign Workers / `Deployments.jsx` | **Projects & Sites > Staffing** | worker profile and requirement record | deployment, site, worker availability APIs | owner, HR, supervisor | controlled | capacity, conflicting deployment, release/transfer audit | proposed |
| W-07 | Client Requirements / `Requirements.jsx` | **Projects & Sites > Site requirements** when a site/project exists; client relationship context otherwise | Client Relationships > Account context; project staffing planner | client/site/requirement APIs | existing authorised roles only | controlled | requirement-to-client/site/project/quote/assignment trace | proposed |
| W-08 | Worker Exit / `Offboarding.jsx` | **Workforce > Exit & settlement** | worker profile and project release action | worker, deployment, PPE, payroll APIs | owner, HR | UI-only | open PPE/payroll/deployment blocking conditions | proposed |
| W-09 | Workforce PPE / `PpeManagement.jsx` | **Worker record > PPE custody** | project workforce list and PPE register | PPE issue/return and worker APIs | owner, HR, supervisor | controlled/high-risk | stock decrement, return, duplicate/serial custody | proposed |
| P-01 | Project 360 / `Project360.jsx` | **Projects & Sites > Project register** | client relationship, worker, finance, attendance records | sites, requirements, deployments, documents, finance APIs | existing authorised roles only | controlled/high-risk | project scope, direct project URL, complete/no-activity states | proposed |
| P-02 | Project detail > Workforce | **Project record > Workforce** | Worker directory and Staffing | worker/deployment APIs | scope-dependent | UI-only presentation | site-scope and availability totals | proposed |
| P-03 | Project detail > Commercials | **Sales & Billing** is canonical; **Project record > Commercial summary** is read-only | quotation, PO, invoice and collection records | quotation, PO, invoice, receipt APIs | owner, accountant; limited viewers | controlled/high-risk | totals reconcile with finance source records | proposed |
| P-04 | Project detail > Documents | **Project record > Documents** | worker/project finance evidence where authorised | document ID/download/audit APIs | scope-dependent | controlled/high-risk | object-level document permission and audit log | proposed |
| P-05 | Project detail > Activity | **Project record > Activity** | approval/audit timeline | audit/activity APIs | scope-dependent | controlled | chronological completeness and no data leakage | proposed |
| A-01 | Daily Attendance / `Attendance.jsx` | **Attendance > Daily register** | project record attendance summary; payroll eligibility | attendance, deployment, site APIs | owner, HR, supervisor, accountant, viewer by policy | UI-only | holiday/lock/correction/duplicate submission | retained workflow |
| A-02 | Holiday Calendar / `NationalHolidayCalendar.jsx` | **Attendance > Calendar & closures** | daily register preflight and payroll calendar | holiday/calendar APIs | owner, HR, supervisor, viewer | UI-only | Sunday automation, national holiday override, timezone | retained workflow |
| A-03 | Supervisor Attendance / `SupervisorAttendance.jsx` | **Attendance > Site marking** | project/site workforce context | attendance, deployment, offline queue APIs | supervisor, HR, owner | controlled | offline conflict, site scope, sync idempotency | proposed |
| A-04 | Absent Today / `AbsentDesk.jsx` | **Attendance > Exceptions** | project staffing and owner alerts | attendance, worker, deployment APIs | owner, HR, supervisor | UI-only | absence resolution and notification clearing | retained workflow |
| A-05 | Shifts & Overtime / `OvertimeRoster.jsx` | **Attendance > Rosters & overtime** | payroll wage inputs; project workforce | shift, OT, attendance APIs | owner, HR, supervisor, accountant | controlled | approval, lock, payroll handoff | proposed |
| A-06 | Leave Requests / `LeaveManagement.jsx` | **Attendance > Leave** | worker profile and payroll input | leave, attendance APIs | owner, HR, supervisor | UI-only | balance, approval, overlaps, payroll effect | retained workflow |
| A-07 | Gate Pass & Safety / `GatePassTraining.jsx` | **Attendance > Site access** | Safety register compliance link | gate pass, training, worker/site APIs | owner, HR, supervisor | controlled | expired clearance, site scope, audit | proposed |
| F-01 | Quotations / `Quotations.jsx` | **Sales & Billing > Quotations** | client/project commercial summary | client, site, quotation, document APIs | owner, accountant, authorised HR | UI-only | client rate vs worker pay, taxes, approval/versioning | retained workflow |
| F-02 | Work Orders / `PurchaseOrders.jsx` | **Sales & Billing > Purchase orders** | project commercial summary | PO, quotation, site APIs | owner, accountant | UI-only | quotation linkage, value/date validation, status changes | retained workflow |
| F-03 | Invoices / `Invoices.jsx` | **Sales & Billing > Invoices** | project commercial summary; collection record | invoice, PO, attendance, receipt APIs | owner, accountant | controlled/high-risk | absent PO guards, partial/reversal, total reconciliation | proposed |
| F-04 | Payments / `CollectionsCockpit.jsx` | **Sales & Billing > Collections** | invoice and project collection summary | receipt, invoice, bank reference APIs | owner, accountant | UI-only | partial, duplicate reference, reversal, aging | retained workflow |
| F-05 | Margin Check / `MarginGuard.jsx` | **Sales & Billing > Margin controls** | owner dashboard insight; project summary | quotes, billing/pay rates, payroll actuals | owner | controlled/high-risk | rate-versus-actual reconciliation and permissions | proposed |
| F-06 | Billing Rates / `BillingModels.jsx` | **Sales & Billing > Commercial rate cards** | quote and project commercial context | billing/rate-card APIs | owner, accountant | controlled/high-risk | fixed rupee client/pay rates, effective dates, audit | proposed |
| F-07 | Pay Revisions / `ArrearsRevision.jsx` | **Payroll & Accounts > Pay revisions** | worker payroll and finance margin impact | wage revision, payroll, worker APIs | owner, accountant | controlled/high-risk | retroactive periods, locked payroll, audit | proposed |
| F-08 | Invoice Submissions / `InvoiceSubmissions.jsx` | **Sales & Billing > Client submissions** | invoice record and project summary | invoice submission/document APIs | owner, accountant | UI-only | attachment, resubmission, due date | retained workflow |
| R-01 | Monthly Payroll / `Payroll.jsx` | **Payroll & Accounts > Payroll runs** | worker pay history, project payroll summary | payroll, attendance, payment evidence APIs | owner, accountant, authorised HR | controlled/high-risk | lock, bank evidence, paid state, payslip generation | proposed |
| R-02 | Month-End Checklist / `MonthEndWizard.jsx` | **Payroll & Accounts > Month close** | dashboard close status | attendance, payroll, accounting APIs | owner, accountant | controlled/high-risk | prerequisite rules and immutable close evidence | proposed |
| R-03 | Profit & Loss / `ProfitLoss.jsx` | **Payroll & Accounts > P&L** | owner dashboard financial summary | financial/reporting APIs | owner | UI-only | totals reconcile to invoice/payroll/cash sources | retained workflow |
| R-04 | Expenses & Cash Book / `PayablesCashBook.jsx` | **Payroll & Accounts > Expenses & cash** | project cost context where linked | expense, payables, cashbook APIs | owner, accountant | UI-only | date, evidence, duplicate, approval | retained workflow |
| R-05 | Tax & GST / `AccountingTax.jsx` | **Payroll & Accounts > Tax & GST** | finance invoice context | tax/GST APIs | owner, accountant | UI-only | period lock, adjustment, report reconciliation | retained workflow |
| R-06 | Client Penalties / `ClientPenalties.jsx` | **Payroll & Accounts > Client deductions** | project financial summary | penalty, invoice/payroll APIs | owner, accountant | controlled | source evidence and double-deduction prevention | proposed |
| O-01 | Pending Approvals / `Approvals.jsx` | **Global Approval Queue**; no business-domain owner | originating record action; dashboard count; notifications | approval/audit/domain record APIs | existing approval policy only | controlled | type-specific authority, stale action, return/reject reason | proposed |
| O-02 | Team / `StaffHR.jsx` | **Administration > Internal staff** | onboarding recruiter/supervisor selection | staff, user, role, access APIs | existing authorised roles only | controlled/high-risk | granular subtab grant/revoke and session invalidation | proposed |
| O-03 | Safety Stock & PPE / `StockInventory.jsx` | **Safety & Equipment > Equipment inventory** | worker PPE custody read-only | stock, PPE issue/return APIs | existing authorised roles only | controlled/high-risk | stock/custody reconciliation, reorder, return condition | proposed |
| O-04 | Safety Register / `SafetyRegister.jsx` | **Safety & Equipment > Safety register** | project and worker context; global approval queue | safety, fine, evidence, notification APIs | existing authorised roles only | controlled/high-risk | worker/vehicle fine, evidence, appeal, closure | proposed |
| O-05 | Worker Welfare / `WorkerWelfare.jsx` | **Workforce > Welfare context** | worker profile | welfare, worker APIs | existing authorised roles only | UI-only | confidentiality and case lifecycle | retained workflow |
| O-06 | Client Leads / `LeadsPipeline.jsx` | **Client Relationships > Leads** | client/project conversion workflow | lead/client APIs | existing authorised roles only | controlled | conversion duplicate and client permissions | proposed |
| S-01 | Users & Roles / `UserManagement.jsx` | **Administration > Users & roles** | none | user/access APIs | owner | controlled/high-risk | module/subtab grant, direct-route denial, edit audit | proposed |
| S-02 | Reports / `ReportsHub.jsx` | **Reports** | every domain's authorised export | report/export APIs | existing report policy only | UI-only | scoped data and export audit | retained workflow |
| S-03 | Confirm Rules / `RulesConfirmationCenter.jsx` | **Administration > Business rules** | policy warnings and owner dashboard | rules/configuration APIs | owner | controlled/high-risk | confirmation/version/rollback and applicability | proposed |
| S-04 | Import Data / `DataImportKit.jsx` | **Administration > Data import** | reconciliation stage | import/staging APIs | owner | controlled/high-risk | parse, preview, idempotency, commit truthfulness | proposed |
| S-05 | Check Imported Data / `ParallelReconciliation.jsx` | **Administration > Import reconciliation** | import record detail | import/reconciliation APIs | owner | controlled/high-risk | mismatch, retry, audit, no fake commit | proposed |
| S-06 | System Health / `SystemOperationsHealth.jsx` | **Administration > System health** | owner-only dashboard alert | health/observability APIs | owner | UI-only | unavailable service and sensitive-detail handling | retained workflow |
| S-07 | Help & Training / `TrainingHelpHub.jsx` | **Help & Training** | contextual help links in every workspace | training/content APIs | all roles | UI-only | access to role-relevant material | retained workflow |
| S-08 | Templates / `DocumentTemplates.jsx` | **Administration > Templates** | quote/invoice/payslip document flows | template/document APIs | owner | controlled | versioning, template permissions, rendering failure | proposed |
| S-09 | Security & Roles / `SecurityMatrix.jsx` | **Administration > Security policy** | Users & roles cross-link | security/config APIs | owner | controlled/high-risk | access rule consistency and change audit | proposed |
| X-01 | Notifications / `App.jsx` | global **Alerts** panel | originating record deep link | notification APIs | all permitted | UI-only | read/dismiss after direct completion, outside-click | retained workflow |
| X-02 | Global search / `GlobalSearch.jsx` | global **Search** | worker/client/project/finance results | search APIs | all permitted, scoped | controlled | no unauthorised results or deep links | proposed |
| X-03 | Controls / `QuickActionMenu.jsx` | global **Controls** menu | only authoritative workflow entries | navigation/action APIs | role/subtab scoped | UI-only | menu position, allowed action, action-to-record trace | proposed |
| C-01 | Client endpoints, `Requirements.jsx`, `LeadsPipeline.jsx`, client selectors in commercial/project pages | **Client Relationships**; account-level relationship context only | Projects & Sites for delivery/site requirements; Sales & Billing for commercial documents | client, requirement, site, quote, PO APIs | existing authorised roles only | controlled/high-risk | client-to-project linkage, duplicate identity, scoped field visibility | unresolved; no standalone client component confirmed |

## Explicit overlaps and canonical resolution

| Overlap | Canonical record owner | Other locations must do |
|---|---|---|
| Worker directory, Worker History, project workforce | Worker record | project shows assigned workers; payroll/PPE show scoped worker links; no duplicate profile editor |
| KYC and onboarding | Worker lifecycle | onboarding starts/continues the record; record verification is the continuing source of truth |
| Requirements, assignment, deployment | Project/site staffing requirement | worker record shows assignment history; attendance consumes deployment data |
| PPE inventory, issue/return, safety | stock inventory; worker custody; safety incident | reconcile by item/serial and reference rather than copying state |
| Quotation, PO, invoice, collection | Sales & Billing | Project 360 exposes a full read-only commercial ledger plus authorised context actions |
| Attendance and payroll | Attendance is source for time; Payroll owns pay run | Project shows metrics only; payroll must expose source attendance evidence |
| Approvals | originating business record | aggregate queue, notification, dashboard, and AI only route to the same decision record |
| Client leads, client requirements, project | Client Relationships owns account context; Projects & Sites owns executable site/project requirements | lead converts to a client relationship; a requirement must show whether it is client-level intake or a specific project/site demand |

## Evidence and migration safeguards

- Release evidence identifies mixed persistence, incomplete object-level document proof, unavailable database integration evidence, and unverified financial/AI/WhatsApp paths. No domain move may be treated as a production readiness fix.
- Preserve all `SUBPAGE_ROUTING_MAP` aliases during migration. Alias resolution must redirect to the equivalent new canonical location without bypassing `isSubtabAllowed` or backend guards.
- UI-only work can change labels, ordering, navigation containers, contextual links, and explanatory text only. It must not mutate records or alter API payloads.
- Controlled/high-risk work requires a feature flag, migration mapping, role-by-role browser/API tests, audit event verification, and rollback to the previous destination.

## Amendment — architecture review corrections (2026-11-04)

### Revised ownership boundaries

| Concern | Earlier proposal | Revised decision | Evidence / remaining ambiguity |
|---|---|---|---|
| Clients versus Projects | combined **Projects & Clients** area | separate **Client Relationships** and **Projects & Sites** domains | `Requirements.jsx`, `LeadsPipeline.jsx`, project/commercial client selectors demonstrate both account-wide and site/project work. No dedicated client-record component is confirmed, so this is a controlled future relocation, not a UI-only new screen. |
| Approvals | placed inside Safety & Operations | global aggregate queue with originating record ownership | `Approvals.jsx` reads a cross-domain approval list. It must route to the source record rather than become the source editor. |
| Safety, equipment, staff | combined Safety & Operations | **Safety & Equipment**; Internal Staff belongs to Administration; welfare stays worker-contextual | `StockInventory.jsx`, `SafetyRegister.jsx`, and `StaffHR.jsx` have different records and APIs. |
| Reports and administration | combined Reports & Administration | separate **Reports** and **Administration** | Reports are role-scoped consumption; rules, users, security, imports, templates and health are control/configuration functions. |
| Workforce Operations | retained as a Workforce domain | investigate as a landing overview only, not a permanent operational owner | `WorkforceCommandCenter.jsx` aggregates hierarchy, assignments, document queue and sites already owned elsewhere. It has no independent record type. |

### Safest UI-only work while policy is unresolved

- Keep all current APIs, components, permissions, tabs and aliases unchanged.
- Present client, project, worker and commercial summaries as context cards with existing destination links only.
- Label the existing Workforce Command Center as a workforce overview and do not add another persistent business owner for it.
- Make Help & Training a global/contextual link in existing workspaces rather than placing it beneath Administration.
- Do not expose a new Client primary destination until the authoritative client record, field visibility, and client-to-site/project relationship rules are approved.
