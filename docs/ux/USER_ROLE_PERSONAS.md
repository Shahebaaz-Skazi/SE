# User Role Personas

These are role/task profiles derived from configured roles and source-level UI
permissions. They are not substitutes for interviews with Sonali employees.

| Role | Observed access | Primary jobs | UX needs | Must not infer |
|---|---|---|---|---|
| Owner | All modules; owner-only controls within hubs | Review exceptions, approvals, cash/payroll, setup | Business summary and direct routes to urgent decisions | That every financial/statutory action is approvable without backend checks |
| HR | Workforce, attendance, operations | Register workers, track documents, assign workers | Plain forms, lifecycle, missing-document queue, correction steps | Finance/security/owner setup access |
| Supervisor | Workforce worker/assignment tabs, attendance, safety stock | Find workers, site attendance, deployment context | Fast site tasks, current-site context, touch-safe actions | Ability to bypass KYC or approvals |
| Accountant | Finance, payroll, source-declared approvals | Invoices, payments, payroll, tax/cashbook | Clear amount/status language and strong confirmation | Workforce or policy-administration access |
| Viewer | Workforce worker list and dashboard | Read authorised information | Read-only cues and straightforward search | Edit, export, or financial access without backend scope |

## Shared principles

1. Show the next useful task before secondary administration.
2. Use the same worker/client/status wording in every role view.
3. Keep backend role/object checks authoritative; frontend visibility is a
   usability aid, not a security boundary.
4. When a prerequisite is missing, explain why and offer a permitted next step.

