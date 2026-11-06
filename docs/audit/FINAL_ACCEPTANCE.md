# Final Acceptance

This is an acceptance template, not a sign-off. The application is **not accepted** for production at the current audit checkpoint.

## Required evidence before acceptance

- [ ] PostgreSQL health, migrations, isolated integration suites, and restore drill pass.
- [ ] No default or fallback production credentials/secrets remain.
- [ ] Authentication, refresh, logout/revocation, brute-force controls, and direct API RBAC tests pass.
- [ ] Company/site/object-level authorization is proven for workers, documents, attendance, payroll, invoices, and exports.
- [ ] Core workforce flow passes after refresh: recruit → document → verify → deploy → availability/status → transfer/offboard.
- [ ] Finance flow passes: quotation → approval → PO → invoice → payment/overdue tracking.
- [ ] Audit log is durable and tamper-evident enough for the agreed operating model.
- [ ] Upload retention, scanning, authorization, backup, and restore behavior pass.
- [ ] Browser visual, keyboard, responsive, and accessibility evidence is recorded.
- [ ] Windows/Tailscale/Nginx/backup/restart runbook is tested on a non-production environment.

Acceptance owner, date, environment, commit, and evidence links must be recorded when all boxes are complete.
