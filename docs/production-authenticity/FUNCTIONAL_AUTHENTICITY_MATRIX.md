# Functional Authenticity Matrix

| Area | UI/API evidence | Store | Classification | Verification |
|---|---|---|---|---|
| Dashboard KPIs | `Dashboard.jsx` → `/api/dashboard/stats` | Prisma queries in `index.ts` | REAL-UNVERIFIED | Build/type-check only; no DB reconciliation |
| Project board | `Dashboard.jsx` → `/api/dashboard/projects` | Prisma | REAL-UNVERIFIED | No browser/API test |
| Worker onboarding | Workforce routes | Prisma plus legacy JSON paths | PARTIAL | Mixed persistence prevents release claim |
| KYC | KYC routes/repository | JSON-backed cache | PARTIAL | Restart/durability not verified |
| Attendance upload | `Attendance.jsx` | Disabled backend preview | NOT IMPLEMENTED | HTTP 410 source evidence |
| Import commit | `ImportExport.jsx` → `/api/import/commit` | None | NOT IMPLEMENTED | Explicit HTTP 501 after repair |
| Invoice generation | `Invoices.jsx` → finance routes | Prisma | REAL-UNVERIFIED | Contract repair built; no transaction test |
| Worker document download | `/api/documents/worker/:id/download` | disk plus Prisma metadata | PARTIAL | Source-level role/scope checks; no negative test |
| Sonali AI chat/memory | AI routes/service | Prisma memory; optional local LLM | PARTIAL | No configured provider proof |
| WhatsApp deployment notice | notification service | Prisma queue + Meta API | REAL-UNVERIFIED | Credentials/provider response not tested |
