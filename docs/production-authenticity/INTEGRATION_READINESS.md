# Integration Readiness

| Integration | Actual behavior | Status |
|---|---|---|
| WhatsApp Cloud API | Queues a Prisma message, sends only with phone number ID/token/template or permitted session text; otherwise remains queued with reason | REAL-UNVERIFIED |
| Local LLM chat | Optional configured endpoint, otherwise local rules | PARTIAL |
| Statement extraction | Optional local endpoint for PDF/image; local parser for CSV/JSON/text | PARTIAL |
| Government KYC | No provider proof in this audit | BLOCKED |

No external calls were made. Credentials were not exposed or tested. Provider webhooks, retries, and idempotency remain unverified.
