# Cognitive Load Audit

| Major area | Immediate choices | Main load issue | Necessary complexity | Accidental complexity |
|---|---|---|---|---|
| Dashboard | action buttons, AI insights, metrics, project cards, floating AI | users cannot reliably distinguish summary, navigation and action | urgent exceptions and KPIs | dashboard cards behaving as a second menu |
| Workforce Hub | 9 large workspace cards plus selected-page controls | overview and command-center can add another choice layer | distinct lifecycle stages | hub + command center + internal navigator hierarchy |
| Workers | recruiter view, filters, worker actions, verification layers | high density in a 2,402-line component | large directory needs filters | profile/history/KYC navigation is dispersed |
| Project 360 | filters/cards → modal → 5 tabs + control cards | modal is treated as full application | project aggregation | redirects/secondary screens for information that should be visible in record context |
| Attendance | 7 hub choices; daily/supervisor modes | staff must choose which attendance interface is correct | separate site/admin modes may be needed | role/device purpose is not made explicit before entry |
| Finance | 8 hub tabs + invoice local tabs/modals | record lifecycle is split between hub and record-level selectors | quote-to-cash stages | collections, invoice aging, payment controls have overlapping routes |
| Payroll | 6 tabs + payroll internal stages | close process is hard to scan | controlled sequencing is required | checklists and stages separated without one unified status/context |
| Operations | 6 unrelated functions | label does not predict contents | approvals/safety are operational | stock/PPE and workforce PPE ambiguity |
| Settings | 9 admin/support functions | reporting, import, rules and training compete | each is distinct | broad label disguises different tasks and permissions |

## Findings

- Repeated navigation controls make users decide *where* a function lives before they can perform it.
- Cards are used as both information and navigation; visual hierarchy alone cannot establish intent.
- The application should reduce duplicate *entry points*, not hide mandatory business states behind dropdowns.
- Clear record context (worker/project) is the main opportunity to reduce cognitive load without removing functionality.

