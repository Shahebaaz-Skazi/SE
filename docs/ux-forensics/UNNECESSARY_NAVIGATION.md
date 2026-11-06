# Unnecessary Navigation Containers

## Confirmed candidates for consolidation review

| Container | Why it exists in code | What it exposes | Risk/problem | Preliminary classification |
|---|---|---|---|---|
| Workforce Hub overview (`WorkforceHub.jsx` → `WorkforceCommandCenter.jsx`) | default workforce landing | workforce map, assignments, document control, medical network, automation | The hub already selects a workspace; the command center adds a second navigation-oriented layer | likely navigation-only intermediary |
| Dashboard owner insights/cards | summary and shortcuts | approvals, workforce, attendance, collections, payroll, system health | same destinations are also sidebar/hub tabs; useful as exceptions, confusing when used as generic menu | retain as exception queue, not menu |
| Workers and Worker History | directory and history | worker profile, record/history/PPE | user may need both to inspect same person; separate lookup entry points | possible contextual merge |
| Project 360 detail modal | project aggregation | five project tabs and redirect/control cards | a modal becomes a full workspace with its own tabs; hard to link/bookmark and duplicates finance/attendance actions | modal may be wrong container, not necessarily duplicate capability |
| Finance tabs versus page-local Invoice tabs | hub organization plus invoice subviews | invoices, TDS ledger, aging | two different navigation models for one commercial workflow | likely simplify under invoices or a commercial record view |
| PPE in Workforce and Safety Stock & PPE in Operations | workforce issue view vs stock view | assignment/return vs inventory | same business asset appears in two top-level areas | related but distinct ownership; needs explicit boundary |
| Daily Attendance and Supervisor Attendance | general/admin vs mobile/site entry | similar roster work | two entry modes risk divergent workflows and navigation | intentional role/device alternative if shared source of truth confirmed |
| Add Worker tab plus Onboard Worker quick action/cards | rapid access | onboarding form | repeated path to the same workflow | intentional shortcut; retain only one primary visual entry per context |

## Containers not classified as removable

Onboarding steps, quotation review states, payroll release stages, and project record tabs may represent necessary workflow or record boundaries. They cannot be removed only because they are nested; browser/task testing must establish whether each stage preserves needed context or merely forces extra navigation.

