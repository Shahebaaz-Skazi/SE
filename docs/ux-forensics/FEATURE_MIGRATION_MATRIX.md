# Feature Migration Matrix

| Current feature/view | Option A | Option B | Migration risk | Required confirmation |
|---|---|---|---|---|
| Workforce command center | Workforce overview exception panel | People home | Medium | which cards are operational vs navigation-only |
| Workers / worker history / KYC | Workforce directory + worker detail tabs | People → worker workspace | High | canonical worker record navigation |
| Onboarding | Workforce onboarding workflow | People → onboarding | Medium | required steps and ownership |
| Deployments / requirements / exits | Workforce contextual task tabs | People + Project context | High | deployment/release authorizations |
| PPE issue/return/history | Workforce custody; Operations stock remains stock | People custody + Control stock | High | serial/stock reconciliation model |
| Project 360 | Project record workspace under Workforce/Commercial links | Projects | High | project completion and commercial ownership |
| Attendance/supervisor attendance | one Attendance workspace with explicit modes | People daily operations; Project context | High | mobile/site role workflow |
| Quotes/PO/invoices/collections | Commercial hub standardized | Projects + Money | High | source-of-truth and permissions |
| Payroll/month end/tax/P&L | Payroll hub standardized | Money | High | payroll lock/evidence dependencies |
| Approvals | Operations queue/contextual approval links | Control queue | Medium | approval scope and deep links |
| Safety/stock/welfare/leads | Operations role-scoped modules | Control | Medium | whether leads fit business or control |
| Users/rules/import/reconciliation/reports | Admin & Support | Control | Medium | owner-only boundaries |
| AI inbox/quick requests | global assistant, contextual suggestions only | same | Medium | action confirmation and audit policy |

No view is proposed for deletion. Every move must preserve `allowedModules`, `allowedSubtabs`, backend role guards, audit records, and direct alias compatibility until migration is complete.

