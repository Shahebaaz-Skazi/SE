# Click-Depth Audit

**Status:** Estimated from `App.navigate`, hub local state, and static event handlers. Browser automation was unavailable; counts exclude mandatory typing and confirmation, and must be manually validated.

| Everyday task | From role home | From relevant hub | From related record | Assessment |
|---|---:|---:|---:|---|
| Find worker | 2 (Workers → All Workers) | 1 | 0–1 | reasonable |
| Onboard worker | 2 (Workers → Add Worker) | 1 | 0 | duplicate entry buttons exist |
| Verify worker documents | 3–4 | 2–3 | 1–2 | possibly excessive due worker/detail/workspace layers |
| Assign worker | 2 | 1 | 1 | reasonable, validate command-center alternate |
| Release/offboard worker | 2 | 1 | 1–2 | reasonable |
| View worker history | 2 | 1 | 1 | worker record could make this contextual |
| Issue/return PPE | 2–3 | 1–2 | 1 | two top-level locations raise discovery cost |
| Inspect project | 2 (Workers → Project 360) | 1 | 0 | record opens a modal with five tabs |
| View project quotation/PO | 3–4 | 2–3 | 1–2 | project commercial tab vs finance navigation conflicts |
| Mark daily attendance | 2 | 1 | 0 | role/device alternatives need validation |
| Mark supervisor attendance | 2 | 1 | 0 | same business action through separate screen |
| Cover absence | 2 | 1 | 1 | no source-proven replacement completion path |
| Approve leave | 2 | 1 | 1 | reasonable |
| Manage overtime | 2 | 1 | 1 | reasonable |
| Create quotation | 2 | 1 | 0 | reasonable |
| Create work order | 2 | 1 | 1 | quote/PO relationship needs end-to-end test |
| Generate invoice | 2–3 | 1–2 | 1 | invoice local tab/modal adds a level |
| Record client payment | 2–3 | 1–2 | 1 | collections and invoices overlap |
| Run payroll | 2 | 1 | 1–2 | payroll internal stages required but potentially opaque |
| Approve business item | 1–2 | 1 | 0–1 | dashboard/notifications/operations provide alternatives |
| Create system user | 2 | 1 | 0 | reasonable |
| Import data/reconcile | 2–3 | 1–2 | 1 | staged, likely appropriate |

Manual procedure: log in per role; start from Dashboard, respective hub, then related record; record every click, modal transition, required field, backtrack, and data save in UAT video. Do not treat estimates as measured counts.

