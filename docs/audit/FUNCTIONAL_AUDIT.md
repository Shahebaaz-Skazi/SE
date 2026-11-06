# Functional Audit

Status: initial source audit; end-to-end verification is blocked by PostgreSQL availability.

| ID | Module | Finding | Severity | Status |
|---|---|---|---|---|
| FUNC-001 | Workforce/KYC | Routes and UI cover recruitment, supervisor attribution, documents, verification, deployment, and offboarding, but some routes still resolve static/sample workers or JSON repositories. | High | Open |
| FUNC-002 | Workforce | Worker creation derives recruiter from JWT, which supports supervisor accountability. | Medium positive | Code evidence only |
| FUNC-003 | Attendance | Offline attendance queue uses browser localStorage; conflict/retry/duplicate behavior needs multi-user verification. | High | Open |
| FUNC-004 | Finance | Quotation, PO, invoice, payment, payroll, and month-end routes exist with Prisma models and transaction patterns. | High | Code evidence only |
| FUNC-005 | Auth | Exact user lookup and password verification are now enforced in source; API behavior remains unexecuted. | Critical | Pending verification |
| FUNC-006 | KYC | Manual review is explicitly role-gated; provider/AI claims require provider-backed tests before acceptance. | High | Open |
| FUNC-007 | Cross-module | Static sample arrays and hardcoded settings remain in the legacy application surface, so some screens may not represent durable database state. | High | Open |

No module is marked fully verified solely because a click handler, route, or unit test exists.
