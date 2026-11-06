# Sonali AI Architecture

## Current safe boundary

Sonali AI is a permission-aware adviser. The first document vertical slice accepts private chat attachments, classifies them from validated metadata, and links them to a user-owned conversation. It does not create, approve, amend, or deploy business records.

`React chat -> authenticated API -> private attachment store + PostgreSQL metadata -> validated read/action-plan services -> existing ERP approval workflow`

The LLM is advisory only. It receives bounded authorised context and cannot execute SQL, shell commands, filesystem paths, or unrestricted ERP writes.

## Known blockers

- Worker and assignment state is still split between Prisma and legacy JSON paths.
- Some Phase 8 operations retain in-memory state.
- Existing general uploads lack per-document object authorisation.

AI write actions remain disabled until these owners are consolidated and their state transitions are verified.
