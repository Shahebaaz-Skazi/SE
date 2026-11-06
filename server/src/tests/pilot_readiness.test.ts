import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';
import prisma from '../prisma';

describe('Pilot Readiness Phase E Test Suite', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign(
    { id: 'usr-1-gmail', username: 'owner_sonali', role: Role.OWNER, name: 'Sonali Owner' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const accountantToken = jwt.sign(
    { id: 'usr-3-gmail', username: 'accountant_amit', role: Role.ACCOUNTANT, name: 'Amit Accountant' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const supervisorToken = jwt.sign(
    { id: 'usr-4-gmail', username: 'sup_kiran', role: Role.SUPERVISOR, name: 'Kiran Supervisor' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  beforeAll((done) => {
    server = app.listen(0, () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      done();
    });
  });

  afterAll(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  // -------------------------------------------------------------------
  // 1. CLEAN PRODUCTION SETUP & FIRST-RUN WIZARD
  // -------------------------------------------------------------------
  describe('1. Clean Production Setup & Mode Separation', () => {
    test('GET /system/setup-status returns system status and unconfirmed rules count', async () => {
      const res = await fetch(`${baseUrl}/system/setup-status`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveProperty('isFirstRun');
      expect(data).toHaveProperty('isProduction');
      expect(data).toHaveProperty('counts');
      expect(typeof data.unconfirmedRulesCount).toBe('number');
    });

    test('POST /system/first-run-setup initializes production company profile and owner', async () => {
      const res = await fetch(`${baseUrl}/system/first-run-setup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          companyName: 'Sonali Enterprises Labor Solutions',
          gstin: '27AABCS1234F1Z8',
          address: 'Plot 42, MIDC Bhosari, Pune - 411026',
          bankName: 'HDFC Bank Ltd',
          accountNumber: '50200012345678',
          ifsc: 'HDFC0000123',
          financialYear: '2026-27',
          ownerName: 'Sonali Patil',
          ownerEmail: 'director@sonalienterprises.in',
          ownerPassword: 'ProductionPassword2026!',
        }),
      });

      expect(res.status).toBe(201);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.mode).toBe('PRODUCTION');
      expect(data.message).toContain('ZERO demo records exist');
    });
  });

  // -------------------------------------------------------------------
  // 2. REAL DATA IMPORT KIT
  // -------------------------------------------------------------------
  describe('2. Real Data Import Kit with Dry-Run, Duplicate Check & Rollback', () => {
    test('GET /import/templates/:type downloads valid CSV template with notes', async () => {
      const res = await fetch(`${baseUrl}/import/templates/workers`);
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).toContain('WorkerCode,FullName,Phone,AadhaarNo');
      expect(text).toContain('# NOTE:');
    });

    test('POST /import/preview detects errors in deliberately messy file', async () => {
      const messyRows = [
        { WorkerCode: '', FullName: 'No Code Worker', DailyWage: '500' }, // Missing code
        { WorkerCode: 'EMP-MESSY-1', FullName: '', DailyWage: '500' },     // Missing name
        { WorkerCode: 'EMP-MESSY-2', FullName: 'Negative Wage', DailyWage: '-200' }, // Invalid wage
        { WorkerCode: 'EMP-MESSY-3', FullName: 'Bad Aadhaar', DailyWage: '600', AadhaarNo: '123' }, // Bad Aadhaar
      ];

      const res = await fetch(`${baseUrl}/import/preview`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          entityType: 'WORKERS',
          rawRows: messyRows,
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.errorCount).toBeGreaterThanOrEqual(4);
      expect(data.canCommit).toBe(false);
      expect(data.errors.some((e: any) => e.field === 'WorkerCode')).toBe(true);
      expect(data.errors.some((e: any) => e.field === 'DailyWage')).toBe(true);
      expect(data.errors.some((e: any) => e.field === 'AadhaarNo')).toBe(true);
    });

    test('POST /import/execute imports valid records and POST /import/rollback reverses it', async () => {
      const uniqueCode1 = `EMP-TEST-${Date.now()}-1`;
      const uniqueCode2 = `EMP-TEST-${Date.now()}-2`;

      const validRows = [
        {
          workerCode: uniqueCode1,
          name: 'Import Test Worker 1',
          dailyWage: 650,
          skillCategory: 'SKILLED',
          gender: 'MALE',
          phone: '9822000001',
        },
        {
          workerCode: uniqueCode2,
          name: 'Import Test Worker 2',
          dailyWage: 550,
          skillCategory: 'SEMI_SKILLED',
          gender: 'FEMALE',
          phone: '9822000002',
        },
      ];

      // 1. Commit import
      const impRes = await fetch(`${baseUrl}/import/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          entityType: 'WORKERS',
          rows: validRows,
          fileName: 'workers_test.csv',
        }),
      });

      expect(impRes.status).toBe(201);
      const impData = await impRes.json();
      expect(impData.createdCount).toBe(2);
      expect(impData.createdRecordIds.length).toBe(2);

      // Verify workers exist in database
      const countInDb = await prisma.worker.count({
        where: { id: { in: impData.createdRecordIds } },
      });
      expect(countInDb).toBe(2);

      // 2. Fetch the created ImportBatch
      const batch = await prisma.importBatch.findFirst({
        where: { entityType: 'WORKERS' },
        orderBy: { createdAt: 'desc' },
      });
      expect(batch).toBeDefined();

      // 3. Rollback the batch
      const rollRes = await fetch(`${baseUrl}/import/rollback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ batchId: batch!.id }),
      });

      expect(rollRes.status).toBe(200);
      const rollData = await rollRes.json();
      expect(rollData.deletedCount).toBe(2);

      // Verify workers are deleted after rollback
      const countAfterRollback = await prisma.worker.count({
        where: { id: { in: impData.createdRecordIds } },
      });
      expect(countAfterRollback).toBe(0);
    });
  });

  // -------------------------------------------------------------------
  // 3. PARALLEL-RUN RECONCILIATION
  // -------------------------------------------------------------------
  describe('3. Parallel-Run Reconciliation Engine', () => {
    test('POST /reconciliation/payroll reconciles client sheet and identifies rule causes', async () => {
      const clientRows = [
        {
          workerCode: 'EMP-001',
          name: 'Santosh Shinde',
          grossWage: 18000,
          pf: 2160, // Client deducted 12% on full 18,000 uncapped
          esi: 135,
          pt: 200,
          netPay: 15505,
        },
        {
          workerCode: 'EMP-999', // Missing worker
          name: 'Ghost Worker',
          netPay: 12000,
        },
      ];

      const res = await fetch(`${baseUrl}/reconciliation/payroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          month: '2026-06',
          clientPayrollRows: clientRows,
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveProperty('summary');
      expect(data.comparisons.length).toBe(2);
      expect(data.comparisons[1].status).toBe('MISSING_IN_SYSTEM');
    });
  });

  // -------------------------------------------------------------------
  // 4. RULES CONFIRMATION CENTER
  // -------------------------------------------------------------------
  describe('4. Rules Confirmation Center', () => {
    test('GET /rules/all returns statutory and company policy rules', async () => {
      const res = await fetch(`${baseUrl}/rules/all`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.rules.length).toBeGreaterThanOrEqual(7);
      expect(data.rules.some((r: any) => r.ruleKey === 'PF_WAGE_CEILING')).toBe(true);
    });

    test('POST /rules/:ruleKey/confirm records CA sign-off with license number', async () => {
      const res = await fetch(`${baseUrl}/rules/PF_WAGE_CEILING/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          confirmedByName: 'CA R. K. Joshi & Associates',
          confirmedByLicense: 'ICAI-M-089421',
          notes: 'Verified against EPF & MP Act 1952 ceiling notification.',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.rule.isConfirmed).toBe(true);
      expect(data.rule.confirmedByName).toBe('CA R. K. Joshi & Associates');
    });
  });

  // -------------------------------------------------------------------
  // 5. BACKUP AND RESTORE
  // -------------------------------------------------------------------
  describe('5. Backup Creation & Automated Scratch Restore Drill', () => {
    test('POST /system/backup/now creates backup file and GET /system/backups lists it', async () => {
      const createRes = await fetch(`${baseUrl}/system/backup/now`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(createRes.status).toBe(200);
      const createData = await createRes.json();
      expect(createData.success).toBe(true);
      expect(createData.filename).toContain('backup_sonali_erp_');

      const listRes = await fetch(`${baseUrl}/system/backups`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(listRes.status).toBe(200);
      const listData = await listRes.json();
      expect(Array.isArray(listData)).toBe(true);
      expect(listData.length).toBeGreaterThan(0);
    });

    test('POST /system/backup/restore-test conducts automated restore drill into scratch database', async () => {
      const res = await fetch(`${baseUrl}/system/backup/restore-test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.drillResult).toBe('PASSED');
      expect(data.restoredTableCount).toBeGreaterThanOrEqual(50);
      expect(data.message).toContain('Restore drill passed');
    }, 45000); // 45s timeout for database restore drill
  });

  // -------------------------------------------------------------------
  // 6. OPERATIONS, SAFETY & HEALTH
  // -------------------------------------------------------------------
  describe('6. Operations, Safety, Health & Security', () => {
    test('GET /system/health returns healthy database latency and memory', async () => {
      const res = await fetch(`${baseUrl}/system/health`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('HEALTHY');
      expect(data.database.connected).toBe(true);
      expect(typeof data.database.latencyMs).toBe('number');
    });

    test('Failed login tracking triggers account lockout warning', async () => {
      // 1. Attempt with wrong password
      const res1 = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'owner@gmail.com', password: 'WrongPassword999!' }),
      });
      expect(res1.status).toBe(401);
      const data1 = await res1.json();
      expect(data1.error).toContain('attempts before temporary account lockout');
    });

    test('POST /system/maintenance-mode toggles maintenance mode', async () => {
      const toggleOn = await fetch(`${baseUrl}/system/maintenance-mode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ enabled: true }),
      });
      expect(toggleOn.status).toBe(200);
      expect((await toggleOn.json()).maintenanceMode).toBe(true);

      // Verify non-owner blocked during maintenance mode
      const loginSupervisor = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'supervisor@gmail.com', password: 'password123' }),
      });
      expect(loginSupervisor.status).toBe(503);
      expect((await loginSupervisor.json()).error).toContain('undergoing scheduled maintenance');

      // Toggle off maintenance mode
      const toggleOff = await fetch(`${baseUrl}/system/maintenance-mode`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ enabled: false }),
      });
      expect(toggleOff.status).toBe(200);
    });
  });
});
