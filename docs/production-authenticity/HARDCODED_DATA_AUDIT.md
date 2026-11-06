# Hardcoded Data Audit

- `DASH-001` repaired static dashboard decision data. The dashboard now uses API data or says unavailable.
- `server/src/index.ts` contains legacy worker/document seed-style records and `inMemoryAuditLogs`; these cannot be treated as live enterprise records.
- `server/src/modules/workforce_routes.ts:/workforce/supervisors` returns a static supervisor array. **P1:** it must be replaced by scoped database users before production.
- `src/pages/Attendance.jsx` and `src/pages/ImportExport.jsx` intentionally manufacture sample rows for preview; neither is a production file-ingestion path.
- Dashboard API values are only source-inspected. Their query scope and reconciliation are unverified until isolated DB tests run.
