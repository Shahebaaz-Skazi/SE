# Remediation Tracker

| ID | Severity | Finding | Status | Required next proof |
|---|---|---|---|---|
| PERSIST-001 | P0 | Mixed JSON/in-memory/Prisma business persistence | Open | Migration, reconciliation, isolated DB/restart/concurrency tests |
| DOC-001 | P1 | Document security lacks executed object-level test evidence | Open | Synthetic role/record tests and upload lifecycle tests |
| AUTH-001 | P1 | Optional offline demo auth fallback | Open | Production build config assert and e2e API-down test |
| IMP-001 | P1 | Import commit reported success without write | Fixed | Add regression API test |
| ATT-001 | P1 | Attendance spreadsheet import not implemented | Open | Real file parse, validation, staged commit, audit, idempotency |
| FIN-001 | P1 | Invoice preview read undefined `poNumber` | Fixed | Isolated finance API test |
| DASH-001 | P1 | Dashboard showed fabricated business facts | Fixed | Browser/API reconciliation test |
| AI-001 | P1 | AI/provider behavior not verified | Open | Sandbox/provider and permission tests |
| WHATSAPP-001 | P1 | Delivery confirmation/webhook not verified | Open | Sandbox send, callback, retry/idempotency tests |
