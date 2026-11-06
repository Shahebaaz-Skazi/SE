import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('Role-Based Access Control (RBAC) Security Verification Matrix', () => {
  let server: any;
  let baseUrl: string;

  const createToken = (role: Role, id: string = 'usr-test') =>
    jwt.sign(
      { id, email: `${role.toLowerCase()}@sonali.com`, name: `${role} Test User`, role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

  const ownerToken = createToken(Role.OWNER, 'usr-owner');
  const hrToken = createToken(Role.HR, 'usr-hr');
  const accountantToken = createToken(Role.ACCOUNTANT, 'usr-accountant');
  const supervisorToken = createToken(Role.SUPERVISOR, 'usr-supervisor');
  const viewerToken = createToken(Role.VIEWER, 'usr-viewer');

  beforeAll((done) => {
    server = app.listen(0, () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      done();
    });
  });

  afterAll((done) => {
    server.close(done);
  });

  describe('1. Unauthenticated Access Protection', () => {
    it('rejects access to /api/workers without token with 401', async () => {
      const res = await fetch(`${baseUrl}/workers`);
      expect(res.status).toBe(401);
    });

    it('rejects access to /api/invoices without token with 401', async () => {
      const res = await fetch(`${baseUrl}/invoices`);
      expect(res.status).toBe(401);
    });

    it('rejects access to /api/payroll without token with 401', async () => {
      const res = await fetch(`${baseUrl}/payroll`);
      expect(res.status).toBe(401);
    });
  });

  describe('2. Invoices & Billing Endpoints Authorization Matrix', () => {
    it('allows OWNER to create an invoice (201)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          clientId: 'client-1',
          poNumber: 'PO-RBAC-01',
          description: 'Owner test billing',
          workerCount: 2,
          daysWorked: 10,
          ratePerDay: 700,
        }),
      });
      expect(res.status).toBe(201);
    });

    it('allows ACCOUNTANT to create an invoice (201)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          clientId: 'client-1',
          poNumber: 'PO-RBAC-02',
          description: 'Accountant test billing',
          workerCount: 2,
          daysWorked: 10,
          ratePerDay: 700,
        }),
      });
      expect(res.status).toBe(201);
    });

    it('forbids HR from creating an invoice (403)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          clientId: 'client-1',
          poNumber: 'PO-RBAC-03',
          description: 'HR unauthorized invoice',
          workerCount: 2,
          daysWorked: 10,
          ratePerDay: 700,
        }),
      });
      expect(res.status).toBe(403);
    });

    it('forbids SUPERVISOR from creating an invoice (403)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({
          clientId: 'client-1',
          poNumber: 'PO-RBAC-04',
          description: 'Supervisor unauthorized invoice',
          workerCount: 2,
          daysWorked: 10,
          ratePerDay: 700,
        }),
      });
      expect(res.status).toBe(403);
    });

    it('forbids VIEWER from creating an invoice (403)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerToken}`,
        },
        body: JSON.stringify({
          clientId: 'client-1',
          poNumber: 'PO-RBAC-05',
          description: 'Viewer unauthorized invoice',
          workerCount: 2,
          daysWorked: 10,
          ratePerDay: 700,
        }),
      });
      expect(res.status).toBe(403);
    });
  });

  describe('3. Payroll Disbursement Authorization Matrix', () => {
    it('allows OWNER to access payroll records (200)', async () => {
      const res = await fetch(`${baseUrl}/payroll`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(res.status).toBe(200);
    });

    it('allows ACCOUNTANT to access payroll records (200)', async () => {
      const res = await fetch(`${baseUrl}/payroll`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      expect(res.status).toBe(200);
    });

    it('forbids HR from executing bulk salary payment (403)', async () => {
      const res = await fetch(`${baseUrl}/payroll/pay-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          month: '2026-04',
          paymentBatchReference: 'UTR-HR-UNAUTH-001',
        }),
      });
      expect(res.status).toBe(403);
    });

    it('forbids SUPERVISOR from executing bulk salary payment (403)', async () => {
      const res = await fetch(`${baseUrl}/payroll/pay-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({
          month: '2026-04',
          paymentBatchReference: 'UTR-SUP-UNAUTH-001',
        }),
      });
      expect(res.status).toBe(403);
    });

    it('forbids VIEWER from executing bulk salary payment (403)', async () => {
      const res = await fetch(`${baseUrl}/payroll/pay-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerToken}`,
        },
        body: JSON.stringify({
          month: '2026-04',
          paymentBatchReference: 'UTR-VIEW-UNAUTH-001',
        }),
      });
      expect(res.status).toBe(403);
    });
  });

  describe('4. Workforce & Worker Management Authorization Matrix', () => {
    it('allows OWNER to create workers (201)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          name: 'RBAC Owner Worker',
          phone: '9811122233',
          skill: 'Fitter',
          dailyWage: 600,
        }),
      });
      expect(res.status).toBe(201);
    });

    it('allows HR to create workers (201)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: 'RBAC HR Worker',
          phone: '9822233344',
          skill: 'Welder',
          dailyWage: 650,
        }),
      });
      expect(res.status).toBe(201);
    });

    it('allows SUPERVISOR to create workers (201)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({
          name: 'RBAC Supervisor Worker',
          phone: '9833344455',
          skill: 'Helper',
          dailyWage: 500,
        }),
      });
      expect(res.status).toBe(201);
    });

    it('forbids ACCOUNTANT from creating workers (403)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accountantToken}`,
        },
        body: JSON.stringify({
          name: 'RBAC Accountant Worker',
          phone: '9844455566',
          skill: 'Electrician',
          dailyWage: 700,
        }),
      });
      expect(res.status).toBe(403);
    });

    it('forbids VIEWER from creating workers (403)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerToken}`,
        },
        body: JSON.stringify({
          name: 'RBAC Viewer Worker',
          phone: '9855566677',
          skill: 'Painter',
          dailyWage: 550,
        }),
      });
      expect(res.status).toBe(403);
    });
  });

  describe('5. Read-Only Viewer Access Scope', () => {
    it('allows VIEWER to read workers list (200)', async () => {
      const res = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    it('allows VIEWER to read invoices list (200)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });

    it('allows VIEWER to read payroll list (200)', async () => {
      const res = await fetch(`${baseUrl}/payroll`, {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });
});
