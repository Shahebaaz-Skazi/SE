# Feature Overlap Matrix

| Capability | Locations | Source-of-truth/relationship | Classification | Evidence |
|---|---|---|---|---|
| Worker creation/onboarding | Workforce Add Worker tab, quick controls, dashboard/worker buttons | all resolve to `workforce/onboarding` | Intentional alternative entry points | `App.jsx`, `WorkforceHub.jsx` |
| Worker directory/history | Workforce All Workers, Worker History, project Workforce tab | all concern workers but have different aggregate/detail contexts | Fragmented; candidate for one worker record workspace | `WorkforceHub.jsx`, `WorkerHistory.jsx`, `Project360.jsx` |
| KYC/document verification | Workers, KYC section, Quick Verification Workspace, project Documents tab | different views of worker/project records | Different stage/view; duplicated entry points require validation | `Workers.jsx`, components, `Project360.jsx` |
| Assignment/deployment | Workforce Assign Workers, command center assignments, project Workforce, attendance roster | deployment is shared downstream record | Same workflow surfaced repeatedly | `Deployments.jsx`, `WorkforceCommandCenter.jsx`, `Project360.jsx` |
| PPE | Workforce PPE, Operations Safety Stock & PPE, Worker History | issue/return, stock, worker record | Separate necessary capabilities but weakly grouped | `PpeManagement.jsx`, `StockInventory.jsx`, `WorkerHistory.jsx` |
| Attendance/payroll attendance | Attendance screens, supervisor screen, payroll/month-end, project overview | attendance feeds payroll and project metrics | Different stages; handoff visibility uncertain | Attendance/Payroll components |
| Quotations/PO/invoice | Finance tabs, Project 360 Commercials, dashboard | quote-to-cash record sequence | Necessary stages, but Project 360 repeats commercial summaries | Finance hub and `Project360.jsx` |
| Approvals | Operations Approvals, dashboard cards, quotation review, notifications/AI | approval record is central but surfaced contextually | Intentional alternative entries; standardize action entry | `Approvals.jsx`, `Dashboard.jsx`, `Quotations.jsx` |
| Import/reconciliation | Settings Import Data, Check Imported Data, legacy import/export/data-tools aliases | staged import process | Different workflow stages, not duplicate | `SettingsHub.jsx`, `App.jsx` |
| AI action/navigation | floating inbox, dashboard content, quick requests | one assistant component plus page context | Alternative UI presentation; dashboard-embedded view should not duplicate bubble | `SonaliAiInbox.jsx`, `Dashboard.jsx` |

