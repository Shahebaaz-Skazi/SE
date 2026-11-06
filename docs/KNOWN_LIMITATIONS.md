# Sonali Enterprises ERP - Known Limitations & Roadmap

This document outlines items currently stubbed, deferred, or awaiting final client input before production deployment.

---

## 1. Statutory Rules Awaiting Client & CA Confirmation
The business logic handles the following statutory structures, but specific numerical rules require client/CA sign-off (see [docs/OPEN_QUESTIONS.md](file:///f:/Sonali_enterprises/docs/OPEN_QUESTIONS.md)):
1. **Payout Basis (Company vs Certified Days):** The system tracks both supervisor attendance and client certified days. Confirmation is required regarding whether workers are paid based on company days or client-approved days when there is a mismatch.
2. **Absconding Policy:** The number of consecutive unexcused absent days before an operative is automatically flagged as absconding (currently defaults to 5 days review flag).
3. **Labour Welfare Fund (LWF) & Bonus Provisions:** Annual bonus provision percentage (8.33% to 20%) and semi-annual LWF rates for Maharashtra.

---

## 2. Infrastructure & Communication Adapters
1. **Email, WhatsApp & SMS:**
   - Communication adapters currently use a **manual log-only implementation** (`COMMUNICATION_LOGS`).
   - Pluggable hooks are ready for Twilio, Meta Cloud API, AWS SES, or Interakt once API keys and WhatsApp Business templates are provisioned by the client.
2. **File Storage:**
   - Uploads are currently saved to the local filesystem (`uploads/`) with MIME and 5MB size validation.
   - For multi-server clusters, swap with an S3/Google Cloud Storage adapter using the provided storage interface.

---

## 3. Database Transition
- The system currently operates in **Standalone In-Memory High-Availability Mode** for seamless instant zero-config evaluation.
- When ready to run with persistent PostgreSQL, simply launch Docker Desktop and run `docker-compose.prod.yml` or standard `docker-compose up -d`. Full Prisma schema and migrations are ready in `server/prisma/schema.prisma`.
