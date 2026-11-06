# Sonali Enterprises ERP — Production Deployment & Operations Guide

This guide is written for non-expert system administrators and IT personnel deploying and managing Sonali Enterprises ERP on an on-premise office server (Windows Server or Ubuntu Linux).

---

## 1. System Requirements

| Component | Minimum Requirement | Recommended (100+ Workers) |
|---|---|---|
| **CPU** | 2 Cores (x86_64) | 4 Cores |
| **RAM** | 4 GB | 8 GB |
| **Storage** | 30 GB SSD | 100 GB SSD (for backups & docs) |
| **OS** | Windows 10/11 Pro, Windows Server 2019/2022, or Ubuntu 22.04/24.04 LTS | Ubuntu 24.04 LTS |
| **Software** | Docker Engine & Docker Compose (or Docker Desktop for Windows) | Docker Compose v2.20+ |

---

## 2. Fresh Installation Walkthrough (Step-by-Step)

### Step 2.1: Clone or Copy the Codebase
Extract the release bundle to your server storage drive:
- Windows: `C:\sonali-erp`
- Linux: `/opt/sonali-erp`

### Step 2.2: Generate Environment Configuration
Copy `.env.production.example` to `.env`:
```bash
# Linux
cp .env.production.example .env

# Windows PowerShell
Copy-Item .env.production.example .env
```
Open `.env` and change `DB_PASSWORD`, `JWT_SECRET`, and `JWT_REFRESH_SECRET` to secure keys.

### Step 2.3: Generate Self-Signed SSL Certificates (for Office LAN)
If you don't yet have an official domain SSL certificate, generate a self-signed key and certificate for your office LAN IP:
```bash
mkdir -p nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/server.key \
  -out nginx/ssl/server.crt \
  -subj "/C=IN/ST=Maharashtra/L=Pune/O=Sonali Enterprises/CN=sonali-erp.local"
```

### Step 2.4: Launch the ERP System
Start all 4 services (Database, Backend API, Frontend App, and Nginx SSL Reverse Proxy):
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Step 2.5: Verify Service Health
Check that all containers are healthy and running:
```bash
docker compose -f docker-compose.prod.yml ps
```
Open your browser and visit:
- `https://localhost` or `https://<YOUR_OFFICE_SERVER_IP>`
- Accept the local self-signed certificate warning if applicable.
- You will be greeted by the **First-Run Production Initializer Wizard**.

---

## 3. Production vs Demo Mode Verification

When the database is first initialized in **Clean Production Mode**:
- `Worker`, `Client`, `PurchaseOrder`, and `Invoice` count is **ZERO (0)**.
- Default number series (`INV`, `PO`, `QT`, `EMP`, `ADV`) are initialized.
- Statutory compliance rules are created in `UNCONFIRMED` state pending CA confirmation.
- No dummy records are loaded unless explicitly chosen in the first-run wizard.

To verify clean production mode from the command line:
```bash
docker exec -it sonali-erp-backend-prod npx tsx -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function verify() {
  const [c, w, po, inv] = await Promise.all([
    prisma.client.count(), prisma.worker.count(),
    prisma.purchaseOrder.count(), prisma.invoice.count()
  ]);
  console.log({ clients: c, workers: w, purchaseOrders: po, invoices: inv });
}
verify();"
```

---

## 4. Software Update Procedure (Backup-Before-Migrate)

> **CRITICAL RULE**: Never update the application without taking a verified database snapshot first.

### Step 4.1: Take a Pre-Update Snapshot
Run the automated backup script:
```bash
docker exec -it sonali-erp-backend-prod node -e "
const { execSync } = require('child_process');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupPath = '/app/backups/pre-update-' + timestamp + '.sql';
console.log('Taking backup to ' + backupPath);
execSync('pg_dump -U postgres -h postgres -d sonali_erp_prod -F c -f ' + backupPath);
console.log('Backup completed successfully.');
"
```

### Step 4.2: Pull New Release & Deploy Prisma Migrations
```bash
git pull origin main
docker compose -f docker-compose.prod.yml build backend frontend
docker exec -it sonali-erp-backend-prod npx prisma migrate deploy
docker compose -f docker-compose.prod.yml up -d
```

---

## 5. Emergency Rollback Procedure

If a software update or migration encounters unexpected anomalies:

### Step 5.1: Stop Web Traffic
Put the system into maintenance mode or stop the app containers:
```bash
docker compose -f docker-compose.prod.yml stop backend frontend
```

### Step 5.2: Restore Previous Database Snapshot
Run the automated restore drill into the production database:
```bash
docker exec -it sonali-erp-postgres-prod pg_restore \
  -U postgres -d sonali_erp_prod --clean --if-exists /app/backups/<YOUR_PRE_UPDATE_BACKUP>.sql
```

### Step 5.3: Rollback Code Container
Checkout the previous stable git commit or tag:
```bash
git checkout <PREVIOUS_COMMIT_TAG>
docker compose -f docker-compose.prod.yml up -d --build
```
Verify row counts and integrity via the **System Operations & Health** page (`/settings/health`).

---

## 6. Daily Backup & Disaster Recovery Drill

1. **Scheduled Automatic Backups**:
   - The ERP automatically writes compressed daily snapshots to `/app/backups/`.
   - Configure a daily cron or Windows Task Scheduler task to copy `/app/backups/` to an off-site USB drive or secure cloud storage.

2. **One-Click Backup Now**:
   - Go to **Settings > System Health & Backups** and click **Trigger Database Backup Now**.

3. **Automated Restore Drill**:
   - Run `node scripts/restore_drill.mjs` anytime. It spins up a scratch database `sonali_restore_drill_scratch`, performs a complete table restore, verifies all 62 schema tables, and cleanly drops the scratch database.
