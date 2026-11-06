# Sonali Enterprises ERP - Technical Architecture & Engineering Manual

## 1. System Overview
Sonali Enterprises ERP is an industrial workforce management, contracting, and compliance ERP purpose-built for labour-supply operations in Pune, Maharashtra (serving major automotive OEMs like Tata Motors).

The system models:
- Complete worker lifecycle (Recruitment → Medical/Police Verification → Deployment → Shift Attendance → Certified Musters → Separation)
- Commercial contracts (Client Rate Cards, Revisions, Quotations, Multi-Site POs, Value Consumption, Statutory Invoices, Form B Registers)

---

## 2. Core Architecture Layers

```
┌─────────────────────────────────────────────────────────────┐
│                       Presentation Layer                    │
│      React 18 + Vite + Tailwind CSS (Responsive PWA)       │
│  Role-Based UI Guards (Owner, Accountant, HR, Supervisor)  │
│      Multi-Language (English, मराठी, हिंदी for Supervisors) │
└──────────────────────────────┬──────────────────────────────┘
                               │ JSON REST API / JWT
┌──────────────────────────────▼──────────────────────────────┐
│                        API Gateway & Security               │
│  Express + Zod Schemas + JWT Bearer + RBAC Middleware       │
│  Rate Limiting + Masked PII (Aadhaar/Bank) + Audit Logging  │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    Business & Domain Logic                  │
│  - Financial Engine: Integer Paise Math (Never Floats)      │
│  - GST Engine: Intra-State (CGST+SGST) vs Inter-State (IGST)│
│  - Deployment Guard: Overlap, Inactive, Expired Medical/Pol │
│  - Attendance Lock & Two-Set Audit (Company vs Certified)   │
│  - Number Series: Atomic Sequences per Financial Year       │
│  - Domain Events Broker & Cron Schedulers                   │
└──────────────────────────────┬──────────────────────────────┘
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                  Storage & Communication Interfaces         │
│  - Database: PostgreSQL (Prisma ORM) / Standalone In-Memory │
│  - File Storage: Local Disk (S3 / GCS Swappable Interface)  │
│  - Communication: Email, WhatsApp, SMS Log-Only Adapters    │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Financial Integrity (Integer Paise Rule)
To eliminate IEEE-754 floating point rounding discrepancies:
- All monetary balances, daily wage rates, invoices, credit notes, and advances are stored and computed strictly as **Integer Paise** (`1 INR = 100 Paise`).
- Division and percentage calculations (e.g. 9% CGST, 12% PF) use `Math.round()` on integer paise at the final computation boundary.

---

## 4. Attendance Two-Set Ledger Architecture
Industrial labour contracting requires auditing company gate attendance against client certified payments:
1. **Company-Recorded Days**: Captured daily by site supervisors on mobile/desktop. Locked at month-end.
2. **Client-Certified Days**: Entered by Accountant/Owner upon receiving the official client certification sheet.
3. **Variance Audit**: The system maintains both sets side-by-side, visually flagging discrepancies without silently overriding worker attendance records.

---

## 5. Security & RBAC Enforcement
Every endpoint enforces server-side permission checks via the `requireRole` middleware:
- **OWNER**: Full administrative and financial access, month-end attendance locking, PO closures.
- **ACCOUNTANT**: Quotations, PO amendments, client-certified attendance, invoicing, and reports.
- **HR**: Worker onboarding/offboarding, clearances, requirements, and deployments.
- **SUPERVISOR**: Shift attendance marking strictly restricted to assigned sites (`assignedSites`).
- **VIEWER**: Read-only access across all operational modules.

---

## 6. Communication & Storage Adapters
Third-party providers are abstracted behind pluggable service interfaces:
- `CommunicationAdapter`: Handles WhatsApp, Email, and SMS with fallback logging to `COMMUNICATION_LOGS`.
- `FileStorageService`: Local disk implementation validating MIME types and sizes (5MB cap), ready to plug AWS S3 or Cloud Storage without code rewrites.

---

## 7. Production Office Server Deployment
The system can be deployed on a local office Linux/Windows workstation or cloud server using `docker-compose.prod.yml`:
- Reverse Proxy: Nginx Alpine with SSL termination (`ports 80 & 443`)
- Application: Node.js 20 LTS TypeScript container
- Database: PostgreSQL 15 Alpine with persistent volume mounts
- Daily Automated Backups: Managed via `scripts/backup.sh` with 30-day pruning.
