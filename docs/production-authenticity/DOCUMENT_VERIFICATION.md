# Document Verification

`/api/documents/worker/:id/download` denies direct `/uploads` access, checks role, scopes supervisors, validates storage path, and writes an audit event. This is a positive source-level control.

## DOC-001 — P1

- Record-level authorization has not been exercised with synthetic owner, HR, supervisor, accountant, and unrelated-supervisor accounts.
- Upload replacement/deletion, malformed file, interrupted upload, antivirus/storage failure, and restart persistence have not been verified.
- Government verification must remain manual or explicitly unconfigured until a supported provider returns verified evidence.

Classification: **PARTIAL**, release blocker for sensitive worker documents.
