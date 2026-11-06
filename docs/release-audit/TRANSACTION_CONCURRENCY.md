# Transaction and Concurrency Audit

## Status: BLOCKED

No isolated PostgreSQL test instance was available to execute competing writes. The following must be tested before release: concurrent worker edits, duplicate deployment, duplicate attendance submission, payroll while attendance changes, duplicate PO/invoice/payment requests, and document replacement during reads.

Mixed in-memory repositories make cross-process correctness impossible to establish. Idempotency and transaction boundaries for every financial mutation require database-backed integration tests.
