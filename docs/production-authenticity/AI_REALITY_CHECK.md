# Sonali AI Reality Check

- `sonaliAiService.ts` calls a local endpoint only when `LOCAL_LLM_CHAT_ENDPOINT` is configured; otherwise it returns deterministic `LOCAL_RULES` replies.
- It tells the model not to claim an ERP change occurred and only exposes navigation/draft actions.
- AI memories use Prisma and block passwords, OTPs, PINs, CVVs, and payment credentials.
- Document/statement extraction requires `LOCAL_LLM_STATEMENT_ENDPOINT` for PDF/images; CSV, JSON, and text have local parsers.

## AI-001 — P1

No configured model, retrieval authorization, action receipt, adverse-prompt, or provider-failure test was run. AI is **PARTIAL** and must not be advertised as performing autonomous business writes.
