# Real Task Click Depth — Checkpoint 2

**Measurement status:** source-derived estimates. Browser automation is unavailable in this environment; no visual or persisted-data acceptance is claimed.

| Task | Previous path | New path | Previous estimate | New estimate | Backend operation | Status |
|---|---|---:|---:|---:|---|---|
| Add worker | Workers → Add Worker → form | unchanged | 2 | 2 | worker create/onboarding | manual verify |
| Find worker | Workers → All Workers → search → worker | unchanged | 2–3 | 2–3 | worker list/detail | manual verify |
| Edit worker | directory → worker → Employment tab → Edit | directory → worker → Edit | 3 | 2 | worker update | manual verify |
| Review verification | directory → worker → KYC tab | directory → worker | 3 | 2 | KYC read/record | manual verify |
| Assign worker | Workers → Assign Workers → form | unchanged | 2 | 2 | deployment | manual verify |
| View assignment history | Workers → Worker History → search | unchanged | 3 | 3 | worker history | deferred record extraction |
| Find project | Workers → Project 360 → search | unchanged | 2–3 | 2–3 | project list | manual verify |
| Project documents | project register → project modal → Documents tab | project register → project → Project documents section | 3 | 2 | project detail | manual verify |
| Project payroll/costs | project register → project modal → Payroll tab | project register → project → Payroll and cost section | 3 | 2 | project detail | manual verify |
| PPE records | Workers → PPE or History → search | unchanged | 2–3 | 2–3 | PPE/history | boundary still unresolved |
| Worker exit | Workers → Worker Exit → search | unchanged | 2–3 | 2–3 | offboarding | manual verify |

## Manual acceptance checklist

1. Test Owner, HR, Supervisor, Accountant and Viewer accounts.
2. Open Workers at 1366×768 and confirm the compact bar exposes all authorised items.
3. Open a worker and confirm identity/employment and KYC load without an internal tab change.
4. Verify KYC update, edit, and supervisor transfer persist after reopening the worker.
5. Confirm an Owner cannot perform workforce-manager actions.
6. Open a project, use browser back/forward, edit allowed site details, and post an allowed activity record.
7. Refresh after each operation and verify data and audit-trail persistence.
8. Test keyboard focus, Escape close, horizontal workspace-navigation scrolling, and narrow desktop/tablet widths.
