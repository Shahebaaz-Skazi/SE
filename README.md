# Sonali Enterprises ERP - Production-Grade Labor Contracting Platform

Enterprise Resource Planning (ERP) platform designed for blue-collar labor contracting and industrial workforce operations in Maharashtra, India. It powers the full business lifecycle: workforce onboarding & KYC, biometric & mobile muster attendance, certified client billing, statutory payroll compliance (PF, ESIC, PT, Bonus, Gratuity), GST tax invoicing, payment tracking with TDS (Section 194C), collections cockpit, and executive financial cashflow monitoring.

---

## Architecture & Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Lucide Icons, Recharts, TanStack Query.
- **Backend:** Node.js, Express, TypeScript, Prisma ORM (PostgreSQL), JWT Authentication with Role-Based Access Control (RBAC).
- **Database:** PostgreSQL (with baseline Prisma migrations & relational schema).
- **PDF Generation:** PDFKit binary vector document generator for invoices, annexures, wage registers, and worker payslips.
- **Testing:** Jest & Supertest (backend unit/integration) and Playwright (end-to-end multi-viewport browser testing).

---

## 1. Fresh Machine Setup Guide

Follow these exact steps from a clean clone to install, configure, migrate, seed, and launch the application.

### Step 1: Clone Repository & Install Dependencies

```bash
git clone <repository_url>
cd Sonali_enterprises

# Install root dependencies (Frontend & Playwright)
npm install

# Install server dependencies
cd server
npm install
cd ..
```

### Step 2: Environment Configuration

Create or update `server/.env`:

```env
DATABASE_URL="postgresql://postgres@127.0.0.1:5433/sonali_erp?schema=public"
JWT_SECRET="your_super_secret_jwt_key_here"
JWT_REFRESH_SECRET="your_super_secret_refresh_key_here"
PORT=3000
```

> **Note:** Adjust the PostgreSQL host, port, username, and password in `DATABASE_URL` to match your local installation.

### Step 3: Database Creation & Migration

Ensure PostgreSQL is running, then create the database:

```sql
CREATE DATABASE sonali_erp;
```

Generate Prisma client artifacts and execute the baseline migration:

```bash
cd server
npm run prisma:generate
npx prisma migrate deploy
```

Verify migration status:

```bash
npx prisma migrate status
# Expected output: "Database schema is up to date!"
```

### Step 4: Seed Database

Populate realistic industrial clients, purchase orders, workers, muster attendance records, quotations, and role-based users:

```bash
npm run seed
cd ..
```

### Step 5: Start Development Servers

Run backend and frontend services in separate terminal windows:

**Backend API Server (Port 3000):**
```bash
cd server
npm run dev
# Server running on http://127.0.0.1:3000
```

**Frontend Application (Port 5000):**
```bash
npm run dev
# Vite server running on http://localhost:5000
```

---

## 2. Initial Role Accounts

The seed script creates role-boundary accounts only when `SEED_ADMIN_PASSWORD` is supplied. There are no safe default passwords in this repository. Set a unique password through the server environment, seed the database, and rotate it through the user-management workflow before operational use.

| Role | Seeded email | Password | Allowed Capabilities |
| :--- | :--- | :--- | :--- |
| **Director / Owner** | `owner@gmail.com` | `SEED_ADMIN_PASSWORD` during setup | Full administrative control, 1-tap mobile approvals, cashflow forecast, executive P&L |
| **Accountant** | `accountant@gmail.com` | Set during controlled provisioning | Payroll preparation, tax invoicing, TDS receivable ledger, aging analysis, bank export |
| **HR Manager** | `hr@gmail.com` | Set during controlled provisioning | Worker KYC onboarding, deployment, attendance review, leaves, staff directory |
| **Supervisor** | `supervisor@gmail.com` | Set during controlled provisioning | Mobile shopfloor muster, offline attendance queue, absent replacement |
| **Viewer / Auditor** | `viewer@sonali.com` | Set during controlled provisioning | Read-only dashboards, compliance verification, audit reports (no mutations) |

---

## 3. Database Migration & Upgrade Procedure

All production database schema changes are managed via formal Prisma migrations rather than `db push`.

### Step 1: Pre-Migration Backup (Mandatory)

Always create a full relational snapshot prior to executing migrations in staging or production:

```bash
# On Linux / macOS
pg_dump -h 127.0.0.1 -p 5433 -U postgres -F c -b -v -f "./backups/sonali_erp_pre_migrate_$(date +%Y%m%d_%H%M%S).dump" sonali_erp

# On Windows PowerShell
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
& "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe" -U postgres -p 5433 -F c -b -v -f "./backups/sonali_erp_pre_migrate_$timestamp.dump" sonali_erp
```

### Step 2: Apply Migrations

```bash
cd server
npx prisma migrate deploy
```

### Step 3: Validate Migration Status

```bash
npx prisma migrate status
```

### Step 4: Emergency Rollback Procedure (If Migration Fails)

If a schema migration introduces critical runtime errors, restore the pre-migration snapshot:

```bash
# Terminate existing connections and restore
& "C:\Program Files\PostgreSQL\18\bin\dropdb.exe" -U postgres -p 5433 sonali_erp
& "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres -p 5433 sonali_erp
& "C:\Program Files\PostgreSQL\18\bin\pg_restore.exe" -U postgres -p 5433 -d sonali_erp --clean --if-exists "./backups/<dump_file>.dump"
```

---

## 4. Automated Verification & Testing

### Backend Unit & Integration Tests (Jest)

Runs statutory engine wage ceiling tests, offline conflict detection tests, self-service security token tests, and server-side RBAC permission matrix:

```bash
cd server
npm test
```

Specific test suites:
- `npm test src/tests/statutory_rules.test.ts` (Wage ceilings & statutory engine)
- `npm test src/tests/attendance_conflict.test.ts` (Offline conflict detection & resolution)
- `npm test src/tests/self_service_security.test.ts` (Token hashing, revoking, rate limiting)
- `npm test src/tests/permissions_matrix.test.ts` (Server-side RBAC boundary enforcement)

### Playwright End-to-End Suite (Mobile 390px & Desktop)

Validates all 7 critical user flows with zero console errors and automated visual proof captures:

```bash
node scripts/run_hardening_d_e2e.mjs
```

Screenshots are automatically saved to `docs/screenshots/`:
1. `01_login_owner_desktop.png` (Owner executive cockpit)
2. `01_login_supervisor_mobile.png` (Supervisor 390px mobile muster)
3. `02_supervisor_mobile_offline_sync.png` (Offline queue & sync badge)
4. `03_absent_desk_replacement.png` (Absent worker shortfall & candidate dispatch)
5. `04_invoice_partial_payment_tds.png` (GST invoice payment modal with Section 194C TDS)
6. `05_month_end_wizard_blocker.png` (Month-end preflight audit checklist)
7. `06_owner_dashboard_approval.png` (Owner 1-tap quick approval panel)
8. `07_self_service_worker_portal.png` (Worker mobile payslip self-service view)
