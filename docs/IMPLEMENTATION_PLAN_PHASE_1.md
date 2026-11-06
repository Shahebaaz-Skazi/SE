# Phase 1 Implementation Plan: Backend Foundation & App Shell

This document outlines the step-by-step technical plan to implement Phase 1 of the full-stack transition.

## 1. Project Setup & Infrastructure
- Initialize a `backend/` directory within the repository (or set up a monorepo structure).
- Initialize `package.json` for the backend with TypeScript, Fastify (or Express), Zod, and Prisma dependencies.
- Create `docker-compose.yml` in the root to spin up a local PostgreSQL instance.

## 2. Database Schema Design (Prisma)
Create the `schema.prisma` covering ALL modules to establish the full data foundation immediately. Key models will include:
- **Core**: `User` (Auth & Roles), `Session`, `RolePermission`.
- **System**: `AuditLog`, `NumberSeries`, `SystemSetting`, `DomainEvent`, `ScheduledJob`.
- **Business**: `Client`, `ClientSite`, `Contact`.
- **Worker Lifecycle**: `Worker`, `WorkerDocument`, `WorkerWageHistory`, `OnboardingRecord`, `OffboardingRecord`.
- **Operations**: `ContractRate`, `Quotation`, `QuotationLineItem`, `PurchaseOrder`, `Requirement`, `Deployment`.
- **Execution**: `Attendance` (daily records), `AttendanceLock`.
- **Financials**: `Advance`, `AdvanceRecovery`, `Payroll`, `Invoice`, `InvoiceLineItem`, `PaymentReceipt`, `Expense`.

## 3. Backend Core Services
- **Authentication**: 
  - Implement login/logout API endpoints using `bcrypt` for password hashing.
  - Implement Session or JWT token generation and validation middleware.
- **RBAC (Role-Based Access Control)**:
  - Create authorization middleware to check permissions against endpoints.
- **Audit Logging**:
  - Create a generic service/middleware to intercept CUD (Create/Update/Delete) operations and write to `AuditLog`.
- **Number Series Generator**:
  - Implement an atomic transaction service to generate sequence numbers (e.g., `INV/2026-27/0001`) with locking to prevent duplicates.
- **Domain Events & Jobs**:
  - Set up a basic event emitter publishing to the `DomainEvent` table.
  - Integrate a lightweight job scheduler (like `node-cron` or set up `pg-boss` if persistence is strict) that polls for tasks.

## 4. API Endpoints for App Shell
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me` (returns current user & permissions)
- `GET /api/settings` (returns global configurable settings)

## 5. Seed Data Generation
- Write a Prisma seed script (`seed.ts`) that populates:
  - Default Admin user (for login).
  - Essential `SystemSetting` rows (placeholder tax rates, minimum wages).
  - Initial `NumberSeries` rows for the current financial year.
  - Realistic dummy data mapping to the existing `dummyData.js` (Clients, Workers, POs) to ensure the UI has data to render once connected.

## 6. Frontend Integration
- Install React Query (`@tanstack/react-query`) and Axios.
- Implement an `api` utility module with Axios interceptors to attach auth tokens.
- Replace the entry point in `App.jsx` to wrap the app in React Query Provider.
- Create a `Login.jsx` page.
- Implement an Auth guard component that wraps the main layout and redirects to Login if unauthenticated.
- Fetch user context and settings on app load instead of relying on hardcoded UI states.
