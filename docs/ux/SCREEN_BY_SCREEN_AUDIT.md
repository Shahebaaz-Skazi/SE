# Screen-by-Screen Audit

Legend: S = source inspected, B = browser baseline, I = first implementation,
T = blocked by the local API/database, A = accessibility review pending.

| Screen | Role | Purpose | Improvement | Status | Blocker/evidence |
|---|---|---|---|---|---|
| Login | All | Sign in | Plain sign-in error and no demo password | S/B/I | Real database unavailable |
| Dashboard | All | Summary/launch point | Honest data-source state and role task cards | S/B | Desktop/mobile baseline |
| Owner Dashboard | Owner | Owner summary/approvals | Consolidate with task-led Home | S | T |
| Workforce Command Center | Owner, HR | Workforce overview | Rename Overview | S/I | T |
| Workers | Owner, HR, Supervisor, Viewer | Find/view workers | Clear authoritative record route | S/I | `WORKFLOW-001` |
| Onboarding | Owner, HR | Add worker | Guided, draft-safe intake | S | `WORKFLOW-001` |
| Deployments | Owner, HR, Supervisor | Assign worker | Single entry under Workers | S/I | T |
| Requirements | Owner, HR | Staffing request | Link request to assignment next step | S | T |
| Offboarding | Owner, HR | Release/exit worker | Show dependencies and final-pay status | S/I | T |
| Attendance | Most roles | Daily attendance | Clarify daily vs supervisor attendance | S/I | T |
| Supervisor Attendance | Owner, HR, Supervisor | Site muster | Add current-site context | S | T/A |
| Absent Desk | Owner, HR, Supervisor | Review absences | Rename Absent Today | S/I | T |
| Overtime Roster | Operational roles | Shifts/overtime | Rename Shifts & Overtime | S/I | T |
| Leave Management | Owner, HR, Supervisor | Leave requests | Standard status/approval language | S | T |
| Gate Pass Training | Owner, HR, Supervisor | Gate/safety actions | Keep under Attendance | S/I | T |
| Quotations | Owner, Accountant | Commercial quote | Plain workflow and approval state | S/I | T |
| Purchase Orders | Owner, Accountant | Work orders | Rename PO to Work Orders | S/I | T |
| Invoices | Owner, Accountant | Client bills | Explain billable-source prerequisite | S/I | `WORKFLOW-005/006` |
| Collections Cockpit | Owner, Accountant | Payments | Rename Payments | S/I | T |
| Margin Guard | Owner | Margin review | Rename Margin Check | S/I | T |
| Billing Models | Finance users | Billing rates | Plain wording | S/I | T |
| Arrears Revision | Finance users | Pay revisions | Rename Pay Revisions | S/I | T |
| Invoice Submissions | Finance users | Submission tracking | Plain wording | S/I | T |
| Payroll | Owner, HR, Accountant | Monthly payroll | Expose task state and next step | S/I | T |
| Month End Wizard | Payroll users | Period close | Rename Month-End Checklist | S/I | `WORKFLOW-004` |
| Profit & Loss | Owner | Financial review | Preserve owner-only cues | S/I | T |
| Payables Cash Book | Payroll users | Expenses/cash | Rename Expenses & Cash Book | S/I | T |
| Accounting Tax | Payroll users | Tax/GST | Rename Tax & GST | S/I | T |
| Client Penalties | Payroll users | Penalties | Simplify label | S/I | T |
| Approvals | Owner, Accountant | Pending approvals | Centralise transition/audit logic | S/I | `WORKFLOW-008` |
| Staff HR | Owner, HR | Team management | Rename Team | S/I | T |
| Stock Inventory | Owner, HR, Supervisor | PPE/safety stock | Rename Safety Stock & PPE | S/I | In-memory risk |
| Worker Welfare | Owner, HR | Welfare records | Plain wording | S/I | T |
| Leads Pipeline | Owner | Client opportunities | Rename Client Leads | S/I | T |
| Reports Hub | Shared | Reports | Separate from Help route | S/I | Backend scopes pending |
| Document Templates | Shared | Templates | Keep in Reports & Settings | S | T |
| Import Export | Privileged | Imports/exports | Safe import guidance/confirmation | S | T |
| Data Tools | Privileged | Data maintenance | Plain labels and risk warnings | S | T |
| Security Matrix | Owner | Roles/security | Explain impact before save | S | T/A |
| Data Import Kit | Owner | Import data | Rename Import Data | S/I | T |
| Rules Confirmation | Owner | Confirm rules | Rename Confirm Rules | S/I | T |
| Parallel Reconciliation | Owner | Compare data | Rename Check Imported Data | S/I | T |
| System Operations Health | Owner | Health/backups | Rename System Health | S/I | T |
| Training Help Hub | Shared | Help/training | Direct navigation added | S/I | Browser check pending |
| User Management | Owner | Users/roles | Rename Users & Roles | S/I | T |
| First Run Setup | Owner | Initial setup | Guided explainers later | S | Auth verified earlier |
| Self Service Portal | Signed external user | External verification | Preserve separate signed-token workflow | S | Not browser-tested |

