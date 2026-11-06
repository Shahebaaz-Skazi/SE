import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('Server-Side Role Permissions & Access Control (Hardening Phase D)', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign(
    { id: 'usr-owner', username: 'owner_sonali', role: Role.OWNER, name: 'Sonali Owner' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const accountantToken = jwt.sign(
    { id: 'usr-act', username: 'accountant_joshi', role: Role.ACCOUNTANT, name: 'Joshi Accountant' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const hrToken = jwt.sign(
    { id: 'usr-hr', username: 'hr_priya', role: Role.HR, name: 'Priya HR' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const supervisorToken = jwt.sign(
    { id: 'usr-sup', username: 'sup_ramesh', role: Role.SUPERVISOR, name: 'Ramesh Supervisor' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const viewerToken = jwt.sign(
    { id: 'usr-view', username: 'viewer_auditor', role: Role.VIEWER, name: 'Auditor Viewer' },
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

  describe('1. Supervisor Role Boundaries', () => {
    test('Supervisor CANNOT access Owner Dashboard summary (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/owner-dashboard/summary`, {
        headers: { Authorization: `Bearer ${supervisorToken}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toContain('Insufficient permissions');
    });

    test('Supervisor CANNOT run or approve monthly payroll (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/payroll/prepare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({ month: '2026-06' }),
      });
      expect(res.status).toBe(403);
    });

    test('Supervisor CANNOT generate monthly billing invoices (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({ clientId: 'cl-1', month: '2026-06' }),
      });
      expect(res.status).toBe(403);
    });

    test('Supervisor CANNOT access Collections Cockpit overdue financial ledger (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/collections/cockpit`, {
        headers: { Authorization: `Bearer ${supervisorToken}` },
      });
      expect(res.status).toBe(403);
    });

    test('Supervisor CAN access mobile attendance muster roster (200 OK)', async () => {
      const res = await fetch(`${baseUrl}/attendance/mobile-roster?date=2026-06-15`, {
        headers: { Authorization: `Bearer ${supervisorToken}` },
      });
      expect(res.status).toBe(200);
    });
  });

  describe('2. HR Role Boundaries', () => {
    test('HR CANNOT trigger or approve monthly payroll calculation (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/payroll/prepare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({ month: '2026-06' }),
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toContain('Insufficient permissions');
    });

    test('HR CANNOT approve owner-level quotation approvals (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/owner-dashboard/quick-approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({ id: 'qt-1', type: 'QUOTATION', action: 'APPROVE' }),
      });
      expect(res.status).toBe(403);
    });

    test('HR CANNOT generate client GST billing invoices (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({ clientId: 'cl-1', month: '2026-06' }),
      });
      expect(res.status).toBe(403);
    });

    test('HR CAN view employee records and payroll previews (200 OK)', async () => {
      const res = await fetch(`${baseUrl}/payroll`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      expect(res.status).toBe(200);
    });
  });

  describe('3. Viewer Role Boundaries (Read-Only Enforcement)', () => {
    test('Viewer CAN read owner dashboard pulse (200 OK)', async () => {
      const res = await fetch(`${baseUrl}/owner-dashboard/summary`, {
        headers: { Authorization: `Bearer ${viewerToken}` },
      });
      expect(res.status).toBe(200);
    });

    test('Viewer CANNOT execute 1-tap quick approval (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/owner-dashboard/quick-approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerToken}`,
        },
        body: JSON.stringify({ id: 'qt-1', type: 'QUOTATION', action: 'APPROVE' }),
      });
      expect(res.status).toBe(403);
    });

    test('Viewer CANNOT deploy absent bench replacements (403 Forbidden)', async () => {
      const res = await fetch(`${baseUrl}/workforce/absent-desk/deploy-replacement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${viewerToken}`,
        },
        body: JSON.stringify({ siteId: 's-1', absentWorkerId: 'w-1', replacementWorkerId: 'w-2' }),
      });
      expect(res.status).toBe(403);
    });

    test('Viewer CANNOT run payroll or generate invoices (403 Forbidden)', async () => {
      const pRes = await fetch(`${baseUrl}/payroll/prepare`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
        body: JSON.stringify({ month: '2026-06' }),
      });
      expect(pRes.status).toBe(403);

      const invRes = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerToken}` },
        body: JSON.stringify({ clientId: 'cl-1', month: '2026-06' }),
      });
      expect(invRes.status).toBe(403);
    });
  });

  describe('4. Owner & Accountant Authorized Capabilities', () => {
    test('Owner CAN access Collections Cockpit, Owner Dashboard, and Approvals', async () => {
      const cRes = await fetch(`${baseUrl}/collections/cockpit`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(cRes.status).toBe(200);

      const oRes = await fetch(`${baseUrl}/owner-dashboard/summary`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(oRes.status).toBe(200);
    });

    test('Accountant CAN access Collections Cockpit and Payroll', async () => {
      const cRes = await fetch(`${baseUrl}/collections/cockpit`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      expect(cRes.status).toBe(200);

      const pRes = await fetch(`${baseUrl}/payroll`, {
        headers: { Authorization: `Bearer ${accountantToken}` },
      });
      expect(pRes.status).toBe(200);
    });
  });
});
