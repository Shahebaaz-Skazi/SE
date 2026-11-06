# Document Security Audit

## Status: PARTIAL / NO-GO

**Remediation completed (2026-11-01):**
- Direct `/uploads/*` delivery is denied. Files must be requested through an ERP record; guessed filenames no longer grant access.
- Worker-document download is record-scoped at `GET /api/documents/worker/:id/download`. It authenticates the caller, limits roles to Owner/HR/Supervisor, applies Supervisor worker/site scope, validates resolved storage paths, and records a database audit event.
- Payroll statement imports, payment proof, and payslip artifacts now use authenticated record-scoped endpoints with Owner/Accountant access and audit logging.
- AI attachments remain private and are scoped to the owning AI conversation user.

**Still release-blocking:**
- KYC pre-check, compliance, rule-confirmation, and other legacy document metadata are not yet migrated to one authoritative document model with company ownership, retention, malware scan, deletion, preview, and download policy.
- Browser/API negative tests for cross-role, cross-worker, cross-site, guessed ID, traversal, deleted-record, and expired-session cases have not executed against an isolated database.
- Existing WhatsApp payment proof delivery must be redesigned around an expiring recipient-safe link or approved media upload; it must not re-expose private ERP evidence URLs.
