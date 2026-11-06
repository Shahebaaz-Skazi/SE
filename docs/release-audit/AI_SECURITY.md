# Sonali AI Security Audit

## Status: BLOCKED

The repository contains AI conversation, memory, attachment, and action models plus local-model configuration. AI requests and attachments now have bounded in-process limits. No local model runtime or synthetic adversarial document test was available.

Do not treat planned AI behaviour as implemented. AI must remain an authenticated, permission-aware advisory layer. All high-impact actions require typed allowlisted backend tools, server-side authorization, explicit human confirmation, idempotency, audit records, and tested failure handling. Payroll/payment/deployment approval must never be autonomous.
