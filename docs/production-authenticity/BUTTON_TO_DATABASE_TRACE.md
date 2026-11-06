# Button-to-Database Trace

| Action | Frontend | API/service | Expected durable result | Audit state |
|---|---|---|---|---|
| Attendance invoice preview | `Invoices.jsx:loadAttendancePreview` | finance payroll route | Derived preview only | API contract repaired; persistence not applicable |
| Generate invoice | `Invoices.jsx:handleGenerateInvoice` | finance route / Prisma | Invoice and audit event | REAL-UNVERIFIED |
| Commit import | `ImportExport.jsx:handleCommit` | `/api/import/commit` | Imported records | Correctly blocked (501); no false success |
| Bulk attendance preview | `Attendance.jsx:handleSimulateExcelUpload` | `/attendance/bulk-upload-preview` | Validation preview | BLOCKED (410) |
| Deployment notification | deployment routes | `notifyWorkerOfDeployment` → Prisma/Meta | Queue record then provider delivery | REAL-UNVERIFIED |
| Download worker document | worker history | document download route → filesystem + audit log | Authorized file stream/audit record | PARTIAL |

Every remaining row needs valid, invalid, unauthorized, duplicate, restart, and persisted-outcome testing against an isolated database.
