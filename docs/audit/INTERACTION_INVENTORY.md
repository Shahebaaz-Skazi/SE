# Interaction Inventory

Status: initial static inventory; click-by-click verification is pending browser/runtime availability.

| ID | Area | Interaction surface | Expected outcome | Current evidence/status |
|---|---|---|---|---|
| INT-WF-001 | Workforce | Add worker | Creates worker with authenticated recruiter attribution | Route exists; persistence and refresh behavior not verified |
| INT-WF-002 | Workforce | Worker search/filter | Returns correct scoped worker list | Route/UI exist; query and scope behavior not verified |
| INT-WF-003 | Workforce | Deploy/transfer worker | Updates deployment, status, availability, and audit trail consistently | Transactional-looking routes exist; E2E blocked |
| INT-KYC-001 | KYC | Upload document | Stores document and creates pending verification state | Upload/precheck routes exist; authorization/storage isolation incomplete |
| INT-KYC-002 | KYC | Manual verification | Records reviewer, status, notes, and audit evidence | Role guard exists; DB verification blocked |
| INT-ATT-001 | Attendance | Mark/bulk attendance | Validates date/site/worker and persists idempotently | Routes/tests exist; DB unavailable |
| INT-FIN-001 | Finance | Create/approve quotation | Enforces role/status transitions and persists totals | Routes/tests exist; business workflow not run |
| INT-FIN-002 | Finance | Create invoice/payment | Maintains totals, status, and payment linkage | Prisma models/routes exist; E2E blocked |
| INT-AUTH-001 | Auth | Login/refresh/logout | Exact credentials, expiring tokens, revocation | Security corrections applied; API test blocked |
| INT-OPS-001 | Operations | Import/export | Validates rows and restricts sensitive exports | Routes exist; content and authorization review pending |

This inventory will be expanded with a unique row for every discovered control during browser testing.
