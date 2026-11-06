import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('Finance, Invoices, Payroll & Workforce Operational Closure Suite', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign(
    { id: 'usr-1', email: 'owner@sonali.com', name: 'Sonali Patil', role: Role.OWNER },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const hrToken = jwt.sign(
    { id: 'usr-2', email: 'hr@sonali.com', name: 'Rahul HR', role: Role.HR },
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

  afterAll((done) => {
    server.close(done);
  });

  describe('Tax Invoices End-to-End Workflow', () => {
    let createdInvoiceId = '';

    it('GET /api/invoices should return list of invoices', async () => {
      const res = await fetch(`${baseUrl}/invoices`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThanOrEqual(1);
      expect(data[0]).toHaveProperty('invoiceNo');
      expect(data[0]).toHaveProperty('grandTotal');
    });

    it('POST /api/invoices should create an invoice with accurate GST calculation', async () => {
      const payload = {
        clientId: 'client-1',
        poNumber: 'PO-TEST-001',
        description: 'Test Industrial Fabrication Support - 4 Welders',
        workerCount: 4,
        daysWorked: 20,
        ratePerDay: 750,
      };

      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify(payload),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.subtotal).toBe(4 * 20 * 750); // 60,000
      expect(body.gst).toBe(Math.round(60000 * 0.18)); // 10,800
      expect(body.grandTotal).toBe(70800);
      expect(body.status).toBe('Pending');
      createdInvoiceId = body.id;
    });

    it('POST /api/invoices/:id/pay should mark invoice as Paid and record payment details', async () => {
      const res = await fetch(`${baseUrl}/invoices/${createdInvoiceId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ paymentReference: 'NEFT-TEST-9999', paidDate: '2026-04-14' }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.invoice.status).toBe('Paid');
      expect(body.invoice.paymentReference).toBe('NEFT-TEST-9999');
    });

    it('POST /api/invoices/:id/pay should reject duplicate payment attempts with 400', async () => {
      const res = await fetch(`${baseUrl}/invoices/${createdInvoiceId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ paymentReference: 'NEFT-DUPLICATE-9999' }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('already marked as Paid');
    });

    it('POST /api/invoices should calculate IGST for inter-state client (Gujarat)', async () => {
      const payload = {
        clientId: 'client-2', // Bharat Forge Ltd., Gujarat -> Inter-State
        description: 'Chassis Press Line Support - Gujarat Plant',
        workerCount: 5,
        daysWorked: 20,
        ratePerDay: 800,
      };

      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify(payload),
      });

      expect(res.status).toBe(201);
      const body = await res.json();
      expect(body.subtotal).toBe(5 * 20 * 800); // 80,000
      expect(body.gst).toBe(Math.round(80000 * 0.18)); // 14,400
      expect(body.grandTotal).toBe(94400);
      expect(body.igstPaise).toBe(14400 * 100);
      expect(body.cgstPaise).toBe(0);
      expect(body.sgstPaise).toBe(0);
    });

    it('POST /api/invoices should reject non-positive numeric inputs with 400', async () => {
      const payload = {
        clientId: 'client-1',
        description: 'Invalid numbers test',
        workerCount: -2,
        daysWorked: 20,
        ratePerDay: 750,
      };

      const res = await fetch(`${baseUrl}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify(payload),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('positive numbers');
    });
  });

  describe('Monthly Payroll & Salary Disbursement Workflow', () => {
    const testMonth = `test-${Date.now()}`;

    it('GET /api/payroll should return payroll records for active workers', async () => {
      const res = await fetch(`${baseUrl}/payroll?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
      expect(data[0]).toHaveProperty('grossPay');
      expect(data[0]).toHaveProperty('netPay');
      expect(data[0]).toHaveProperty('pf');
      expect(data[0]).toHaveProperty('esic');
    });

    it('POST /api/payroll/:id/pay should mark an individual salary as Paid', async () => {
      const listRes = await fetch(`${baseUrl}/payroll?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      const list = await listRes.json();
      const pendingRecord = list.find((p: any) => p.status === 'Pending');
      expect(pendingRecord).toBeDefined();

      const res = await fetch(`${baseUrl}/payroll/${pendingRecord.id}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.record.status).toBe('Paid');
    });

    it('POST /api/payroll/:id/pay should reject duplicate salary payment with 400', async () => {
      const listRes = await fetch(`${baseUrl}/payroll?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      const list = await listRes.json();
      const paidRecord = list.find((p: any) => p.status === 'Paid');
      expect(paidRecord).toBeDefined();

      const res = await fetch(`${baseUrl}/payroll/${paidRecord.id}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('already marked as Paid');
    });

    it('GET /api/payroll/export-bank-file should return a valid CSV file and mark records as Prepared for Payment (not Paid)', async () => {
      const res = await fetch(`${baseUrl}/payroll/export-bank-file?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/csv');
      const text = await res.text();
      expect(text).toContain('BeneficiaryName');
      expect(text).toContain('NetPayRupees');

      // Safeguard: Check that export did NOT mark them Paid, but rather Prepared for Payment
      const checkRes = await fetch(`${baseUrl}/payroll?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      const checkData = await checkRes.json();
      const preparedCount = checkData.filter((p: any) => p.status === 'Prepared for Payment').length;
      expect(preparedCount).toBeGreaterThan(0);
    });

    it('POST /api/payroll/pay-all should reject calls without payment batch reference proof with 400', async () => {
      const res = await fetch(`${baseUrl}/payroll/pay-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ month: testMonth, paymentBatchReference: '' }),
      });

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('Payment batch reference');
    });

    it('POST /api/payroll/pay-all should batch disburse all remaining salaries when proof of payment reference is provided', async () => {
      const res = await fetch(`${baseUrl}/payroll/pay-all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ month: testMonth, paymentBatchReference: 'NEFT-AXIS-2026-TEST' }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.paymentBatchReference).toBe('NEFT-AXIS-2026-TEST');

      const checkRes = await fetch(`${baseUrl}/payroll?month=${testMonth}`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      const checkData = await checkRes.json();
      const anyUnpaid = checkData.some((p: any) => p.status !== 'Paid');
      expect(anyUnpaid).toBe(false);
      expect(checkData[0].paymentReference).toBeDefined();
    });
  });

  describe('Profit & Loss Live Calculations & Billing Models', () => {
    it('GET /api/financials/pnl should return financial trends and live margin calculations', async () => {
      const res = await fetch(`${baseUrl}/financials/pnl`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty('history');
      expect(body).toHaveProperty('current');
      expect(body.current.revenue).toBeGreaterThan(0);
    });

    it('POST /api/billing/apply should apply selected model to client rate card', async () => {
      const res = await fetch(`${baseUrl}/billing/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({ modelId: 'COST_PLUS', modelName: 'Cost-Plus Transparent Model', clientId: 'client-1' }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
    });
  });

  describe('Workforce Onboarding Activation & Offboarding Lifecycle', () => {
    it('GET /api/workforce/onboarding/candidates should return candidates list', async () => {
      const res = await fetch(`${baseUrl}/workforce/onboarding/candidates`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
    });

    it('POST /api/workforce/onboarding/candidates/:id/activate should promote candidate to active worker in repository', async () => {
      // Create a dedicated fit candidate to test activation
      const testPhone = `9822${Math.floor(100000 + Math.random() * 900000)}`;
      const createRes = await fetch(`${baseUrl}/workforce/onboarding/candidates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: 'Amol Dnyaneshwar Kadam',
          phone: testPhone,
          skill: 'Skilled Welder',
          expectedWage: 750,
          department: 'Assembly',
        }),
      });

      const candData = await createRes.json();
      const newCandId = candData.id;

      const actRes = await fetch(`${baseUrl}/workforce/onboarding/candidates/${newCandId}/activate`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(actRes.status).toBe(200);
      const actBody = await actRes.json();
      expect(actBody.success).toBe(true);
      expect(actBody.worker.name).toBe('Amol Dnyaneshwar Kadam');
      expect(actBody.candidate.status).toBe('Activated');

      // Verify worker is now in /api/workers
      const workersRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const workersList = await workersRes.json();
      const found = workersList.find((w: any) => w.name === 'Amol Dnyaneshwar Kadam');
      expect(found).toBeDefined();
      expect(found.status).toBe('Active');
    });

    it('PUT /api/workforce/workers/:id/status should toggle worker status', async () => {
      const workersRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const workersList = await workersRes.json();
      const worker = workersList[0];
      const newStatus = worker.status === 'Active' ? 'Inactive' : 'Active';

      const res = await fetch(`${baseUrl}/workforce/workers/${worker.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.worker.status).toBe(newStatus);
    });

    it('Offboarding workflow: create record and complete offboarding setting worker Inactive', async () => {
      const workersRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const workersList = await workersRes.json();
      const activeWorker = workersList.find((w: any) => w.status === 'Active') || workersList[0];

      // Create exit record
      const offbCreateRes = await fetch(`${baseUrl}/workforce/offboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: activeWorker.id,
          workerName: activeWorker.name,
          skill: activeWorker.skillCategory,
          department: activeWorker.department,
          exitType: 'Resignation',
          pendingWages: 15000,
        }),
      });

      expect(offbCreateRes.status).toBe(201);
      const offbData = await offbCreateRes.json();
      const offbId = offbData.id;

      // Complete offboarding
      const compRes = await fetch(`${baseUrl}/workforce/offboarding/${offbId}/complete`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(compRes.status).toBe(200);
      const compData = await compRes.json();
      expect(compData.success).toBe(true);
      expect(compData.record.completionStatus).toBe('Completed');

      // Verify worker status is now Inactive
      const verifyRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const updatedWorkers = await verifyRes.json();
      const target = updatedWorkers.find((w: any) => w.id === activeWorker.id);
      expect(target.status).toBe('Inactive');
    });

    it('PUT /api/workforce/workers/:id should update worker profile details', async () => {
      const workersRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const workersList = await workersRes.json();
      const worker = workersList[0];

      const res = await fetch(`${baseUrl}/workforce/workers/${worker.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: `${worker.name} (Updated)`,
          dailyWage: 820,
          department: 'Maintenance',
        }),
      });

      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body.worker.name).toContain('(Updated)');
      expect(body.worker.dailyWagePaise).toBe(82000);
      expect(body.worker.department).toBe('Maintenance');
    });

    it('POST /api/workforce/offboarding/:id/cancel should cancel offboarding and restore worker to Active', async () => {
      const workersRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      const workersList = await workersRes.json();
      const inactiveWorker = workersList.find((w: any) => w.status === 'Inactive') || workersList[0];

      // Create an in-progress offboarding record
      const offbRes = await fetch(`${baseUrl}/workforce/offboarding`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: inactiveWorker.id,
          workerName: inactiveWorker.name,
          exitType: 'Resignation',
          completionStatus: 'In Progress',
        }),
      });

      expect(offbRes.status).toBe(201);
      const offb = await offbRes.json();

      // Cancel the offboarding
      const cancelRes = await fetch(`${baseUrl}/workforce/offboarding/${offb.id}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(cancelRes.status).toBe(200);
      const cancelData = await cancelRes.json();
      expect(cancelData.success).toBe(true);
      expect(cancelData.record.completionStatus).toBe('Cancelled');

      // Verify worker is restored to Active
      const checkRes = await fetch(`${baseUrl}/workers`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      const checkList = await checkRes.json();
      const restored = checkList.find((w: any) => w.id === inactiveWorker.id);
      expect(restored.status).toBe('Active');
    });
  });

  describe('Financials P&L and Billing Integration', () => {
    it('GET /api/financials/pnl should compute live metrics and return historical comparison', async () => {
      const res = await fetch(`${baseUrl}/financials/pnl`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data).toHaveProperty('history');
      expect(Array.isArray(data.history)).toBe(true);
      expect(data.history.length).toBeGreaterThanOrEqual(3);
      expect(data).toHaveProperty('current');
      expect(data.current).toHaveProperty('revenue');
      expect(data.current).toHaveProperty('workerWages');
      expect(data.current).toHaveProperty('netProfit');
      expect(data.current).toHaveProperty('marginPercent');
    });

    it('POST /api/billing/apply should successfully apply model configuration to client rate card', async () => {
      const res = await fetch(`${baseUrl}/billing/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          modelId: 'COST_PLUS',
          modelName: 'Transparent Cost-Plus',
          clientId: 'client-1',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.message).toContain('applied');
      expect(data.clientId).toBe('client-1');
    });
  });

  describe('Cross-Module Workforce -> Deployments -> Attendance Flow', () => {
    let createdWorkerId = '';

    it('should reflect newly created worker on bench and deploy to site', async () => {
      // 1. Create a worker
      const createRes = await fetch(`${baseUrl}/workforce/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: 'Sunil E2E Test Worker',
          phone: '9876543210',
          skillCategory: 'Skilled Welder',
          department: 'Fabrication',
          dailyWagePaise: 75000,
        }),
      });

      expect(createRes.status).toBe(201);
      const workerData = await createRes.json();
      createdWorkerId = workerData.id;

      // 2. Worker appears in bench listing
      const benchRes = await fetch(`${baseUrl}/deployments/bench?skill=Skilled Welder`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(benchRes.status).toBe(200);
      const benchList = await benchRes.json();
      const benchMatch = benchList.find((w: any) => w.id === createdWorkerId);
      expect(benchMatch).toBeDefined();

      // 3. Deploy worker to PO site with overrideValidation
      const deployRes = await fetch(`${baseUrl}/deployments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: createdWorkerId,
          purchaseOrderId: 'po-1',
          siteId: 'site-tm-1',
          shift: 'Morning',
          startDate: '2026-04-14',
          overrideValidation: true,
        }),
      });

      expect(deployRes.status).toBe(200);
      const depData = await deployRes.json();
      expect(depData.workerId).toBe(createdWorkerId);

      // 4. Verify worker is now in active deployments list
      const depListRes = await fetch(`${baseUrl}/deployments`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      const allDeps = await depListRes.json();
      const deployedMatch = allDeps.find((d: any) => d.workerId === createdWorkerId && d.status === 'ACTIVE');
      expect(deployedMatch).toBeDefined();

      // 5. Verify worker appears in daily attendance for site-tm-1
      const attRes = await fetch(`${baseUrl}/attendance/daily?siteId=site-tm-1&date=2026-04-14`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      expect(attRes.status).toBe(200);
      const attData = await attRes.json();
      const attWorker = (attData.workers || []).find((w: any) => w.workerId === createdWorkerId);
      expect(attWorker).toBeDefined();
      expect(attWorker.workerName).toBe('Sunil E2E Test Worker');

      // 6. Mark attendance for this deployed worker
      const markRes = await fetch(`${baseUrl}/attendance/mark`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          siteId: 'site-tm-1',
          date: '2026-04-14',
          records: [
            {
              workerId: createdWorkerId,
              status: 'Present',
              overtimeHours: 2,
              nightShift: false,
            },
          ],
        }),
      });

      expect(markRes.status).toBe(200);
      const markData = await markRes.json();
      expect(markData.success).toBe(true);

      // 7. Verify certified comparison reconciles the marked day
      const certRes = await fetch(`${baseUrl}/attendance/certified?siteId=site-tm-1&month=2026-04`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      expect(certRes.status).toBe(200);
      const certData = await certRes.json();
      const certEntry = (certData.comparison || []).find((c: any) => c.workerId === createdWorkerId);
      expect(certEntry).toBeDefined();
      expect(certEntry.companyDays).toBeGreaterThanOrEqual(1);
    });
  });
});
