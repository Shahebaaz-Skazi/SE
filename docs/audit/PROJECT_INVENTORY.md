# Project Inventory

Audit date: 2026-10-24. Status: initial inventory; audit remains in progress.

## Repository

- Frontend: React 19, Vite 8, JavaScript/JSX, Tailwind CSS, Axios, Recharts.
- Backend: Node.js, Express 4, TypeScript, Prisma 5, PostgreSQL, JWT, bcryptjs, Multer.
- Deployment assets: Dockerfiles, Docker Compose, Nginx configuration, TLS files, backup scripts, Windows-oriented operational documentation.
- Persistence: Prisma/PostgreSQL is the intended primary store; legacy/integrated JSON repositories remain under `server/data`; browser `localStorage` is used for tokens, cached identity, theme, and offline attendance queue.
- Tests: Jest/ts-jest suites under `server/src/tests`, Playwright/browser scripts under `scripts`.

## Product modules discovered

Dashboard, workforce command center, workers, onboarding, deployments, offboarding, requirements, attendance, supervisor attendance, absent desk, overtime, leave, gate pass/training, quotations, purchase orders, invoices, collections, payroll, month-end, profit/loss, accounting/tax, approvals, HR, inventory, welfare, leads, reports, import/export, KYC/document verification, AI precheck, automation, user management, security matrix, rules, system health, and self-service.

## Entry points

- Frontend entry: `src/main.jsx`; application shell and navigation: `src/App.jsx`.
- API entry: `server/src/index.ts`; module routers are mounted below `/api`.
- Prisma schema: `server/prisma/schema.prisma`; migrations: `server/prisma/migrations`.

## Environment and integrations

Environment names are documented in `.env.production.example` and include database connection, JWT signing, backup, lockout, and optional KYC/provider settings. Secret values were not copied into this audit. External/provider adapters include PAN, DigiLocker, Aadhaar offline validation, OCR, Gemini extraction, and self-service links; provider availability and credentials were not verified in this pass.

## Data handling note

The repository contains local PostgreSQL files, uploads, backups, sample documents, and corrupt JSON archives. They were not modified or included in audit output.
