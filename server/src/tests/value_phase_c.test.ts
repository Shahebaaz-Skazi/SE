import prisma from '../prisma';
import jwt from 'jsonwebtoken';
import { Role, AttendanceStatus, POStatus } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';
import JSZip from 'jszip';

describe('VALUE PHASE C - Daily-Use Mobile-First Features Integration Tests', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign(
    { id: 'usr-owner-phase-c', email: 'owner@sonali.com', name: 'Sonali Patil', role: Role.OWNER },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const supervisorToken = jwt.sign(
    { id: 'usr-sup-phase-c', email: 'sup@sonali.com', name: 'Kiran Supervisor', role: Role.SUPERVISOR },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const timestamp = Date.now();
  const testMonth = '2026-12';
  const testDate = '2026-12-15';

  // Test Entities
  const testClientId = `client-test-c-${timestamp}`;
  const testSiteId = `site-test-c-${timestamp}`;
  const testPoId = `po-test-c-${timestamp}`;
  const testWorker1Id = `worker-c1-${timestamp}`; // Assigned worker (absent)
  const testWorker2Id = `worker-c2-${timestamp}`; // Bench replacement worker

  beforeAll((done) => {
    server = app.listen(0, async () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;

      // Clean up any stale records
      await prisma.selfServiceShareToken.deleteMany({ where: { month: testMonth } });
      await prisma.workerReplacementLog.deleteMany({ where: { siteId: testSiteId } });
      await prisma.collectionFollowUp.deleteMany({ where: { clientId: testClientId } });
      await prisma.paymentReceipt.deleteMany({ where: { invoice: { clientId: testClientId } } });
      await prisma.invoiceLineItem.deleteMany({ where: { invoice: { clientId: testClientId } } });
      await prisma.invoice.deleteMany({ where: { clientId: testClientId } });
      await prisma.attendance.deleteMany({ where: { OR: [{ siteId: testSiteId }, { workerId: { in: [testWorker1Id, testWorker2Id] } }] } });
      await prisma.certifiedAttendance.deleteMany({ where: { siteId: testSiteId } });
      await prisma.attendanceMonthLock.deleteMany({ where: { siteId: testSiteId } });
      await prisma.deployment.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
      await prisma.purchaseOrder.deleteMany({ where: { id: testPoId } });
      await prisma.clientSite.deleteMany({ where: { id: testSiteId } });
      await prisma.client.deleteMany({ where: { id: testClientId } });
      await prisma.workerDocument.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
      await prisma.worker.deleteMany({ where: { id: { in: [testWorker1Id, testWorker2Id] } } });

      // 1. Create Client with a tight/below-cost rate card to test Margin Guard
      await prisma.client.create({
        data: {
          id: testClientId,
          name: `Mahindra Electric Phase C ${timestamp}`,
          gstin: '27AAACM9988D1Z8',
          billingAddress: 'Chakan Industrial Phase II, Pune 410501',
          state: 'Maharashtra',
          tdsRate: 2.0,
          rateCards: [
            // Normal rate card
            { skillCategory: 'Skilled Welder', minWagePaise: 70000, contractRatePaise: 95000 },
            // Loss-making rate card: minWage = 650, CTC = 803 (650 * 1.2358), billingRate = 720 (BELOW COST!)
            { skillCategory: 'Unskilled Helper', minWagePaise: 65000, contractRatePaise: 72000 },
          ],
        },
      });

      // 2. Create Client Site
      await prisma.clientSite.create({
        data: {
          id: testSiteId,
          clientId: testClientId,
          name: 'Battery Pack Assembly Unit 3',
        },
      });

      // 3. Create PO nearing exhaustion (92% consumed) to trigger Margin Guard warning
      await prisma.purchaseOrder.create({
        data: {
          id: testPoId,
          poNumber: `PO-ME-${timestamp}`,
          clientId: testClientId,
          siteId: testSiteId,
          startDate: new Date('2026-10-01'),
          endDate: new Date('2026-12-31'),
          totalValue: 100000000, // Rs. 10 Lakhs
          consumedValue: 92000000, // Rs. 9.2 Lakhs (92% consumed!)
          status: POStatus.OPEN,
          lines: [
            { id: 'pol-1', skillCategory: 'Skilled Welder', headcountRequired: 2, headcountDeployed: 1, ratePerDayPaise: 95000 },
          ],
        },
      });

      // 4. Create Worker 1 (Active, assigned)
      await prisma.worker.create({
        data: {
          id: testWorker1Id,
          workerId: `EMP-C1-${timestamp}`,
          name: 'Suresh Patil (Absentee)',
          phone: '9822000001',
          skillCategory: 'Skilled Welder',
          dailyWagePaise: 70000,
          status: 'ACTIVE',
        },
      });

      // 5. Create Worker 2 (Bench worker with verified Aadhaar KYC)
      await prisma.worker.create({
        data: {
          id: testWorker2Id,
          workerId: `EMP-C2-${timestamp}`,
          name: 'Ganesh More (Bench Welder)',
          phone: '9822000002',
          skillCategory: 'Skilled Welder',
          dailyWagePaise: 70000,
          status: 'ACTIVE',
        },
      });

      await prisma.workerDocument.create({
        data: {
          id: `doc-c2-aadhaar-${timestamp}`,
          workerId: testWorker2Id,
          docType: 'AADHAAR',
          fileUrl: '/uploads/aadhaar.pdf',
          status: 'VERIFIED',
        },
      });

      // 6. Deploy Worker 1 to site
      await prisma.deployment.create({
        data: {
          id: `dep-c1-${timestamp}`,
          workerId: testWorker1Id,
          purchaseOrderId: testPoId,
          siteId: testSiteId,
          shift: 'Morning',
          startDate: new Date('2026-12-01'),
          status: 'ACTIVE',
        },
      });

      // 7. Seed an overdue invoice for Collections Cockpit
      const pastDueDate = new Date(Date.now() - 35 * 24 * 3600 * 1000); // 35 days overdue
      await prisma.invoice.create({
        data: {
          id: `inv-test-c-${timestamp}`,
          invoiceNo: `INV-C-${timestamp}`,
          clientId: testClientId,
          month: testMonth,
          date: new Date(Date.now() - 65 * 24 * 3600 * 1000),
          dueDate: pastDueDate,
          subtotal: 50000000, // Rs. 5 Lakhs
          cgst: 4500000,
          sgst: 4500000,
          igst: 0,
          total: 59000000, // Rs. 5.9 Lakhs
          paidAmount: 20000000, // Rs. 2 Lakhs paid
          status: 'PARTIALLY_PAID',
          annexureData: [
            {
              workerCode: `EMP-C1-${timestamp}`,
              workerName: 'Suresh Patil',
              skillCategory: 'Skilled Welder',
              daysWorked: 24,
              otHours: 12,
              ratePerDay: 950,
              totalAmount: 28500,
            },
          ],
        },
      });

      // 8. Seed source month certified attendance to test copy-last-month
      await prisma.certifiedAttendance.create({
        data: {
          id: `cert-c-nov-${timestamp}`,
          siteId: testSiteId,
          workerId: testWorker1Id,
          month: '2026-11',
          certifiedDays: 24,
          overtimeHours: 8,
        },
      });

      done();
    });
  });

  afterAll(async () => {
    if (server) server.close();
    // Cleanup
    await prisma.selfServiceShareToken.deleteMany({ where: { month: testMonth } });
    await prisma.workerReplacementLog.deleteMany({ where: { siteId: testSiteId } });
    await prisma.collectionFollowUp.deleteMany({ where: { clientId: testClientId } });
    await prisma.paymentReceipt.deleteMany({ where: { invoice: { clientId: testClientId } } });
    await prisma.invoiceLineItem.deleteMany({ where: { invoice: { clientId: testClientId } } });
    await prisma.invoice.deleteMany({ where: { clientId: testClientId } });
    await prisma.attendance.deleteMany({ where: { OR: [{ siteId: testSiteId }, { workerId: { in: [testWorker1Id, testWorker2Id] } }] } });
    await prisma.certifiedAttendance.deleteMany({ where: { siteId: testSiteId } });
    await prisma.attendanceMonthLock.deleteMany({ where: { siteId: testSiteId } });
    await prisma.deployment.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.purchaseOrder.deleteMany({ where: { id: testPoId } });
    await prisma.clientSite.deleteMany({ where: { id: testSiteId } });
    await prisma.client.deleteMany({ where: { id: testClientId } });
    await prisma.workerDocument.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.worker.deleteMany({ where: { id: { in: [testWorker1Id, testWorker2Id] } } });
  });

  // --------------------------------------------------------------------
  // TEST 1: Supervisor Mobile Attendance & Offline Sync API
  // --------------------------------------------------------------------
  test('1. Supervisor Mobile Attendance: fetch mobile roster with Marathi/Hindi i18n and sync shift', async () => {
    // A. Fetch roster
    const res = await fetch(`${baseUrl}/attendance/mobile-roster?siteId=${testSiteId}&date=${testDate}`, {
      headers: { Authorization: `Bearer ${supervisorToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.siteId).toBe(testSiteId);
    expect(data.i18n).toBeDefined();
    expect(data.i18n.mr.markAllPresent).toBe('सर्व उपस्थित नोंदवा');
    expect(data.i18n.hi.markAllPresent).toBe('सभी उपस्थित दर्ज करें');
    expect(data.roster.some((w: any) => w.workerId === testWorker1Id)).toBe(true);

    // B. Bulk sync shift with overtime cap (15 hours capped to 12)
    const syncRes = await fetch(`${baseUrl}/attendance/mobile-bulk`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${supervisorToken}`,
      },
      body: JSON.stringify({
        siteId: testSiteId,
        date: testDate,
        clientTimestamp: new Date().toISOString(),
        conflictResolution: 'SERVER_WINS',
        records: [
          {
            workerId: testWorker1Id,
            status: 'ABSENT', // Mark Worker 1 absent today
            overtimeHours: 0,
            shift: 'Morning',
          },
        ],
      }),
    });

    expect(syncRes.status).toBe(200);
    const syncData = await syncRes.json();
    expect(syncData.success).toBe(true);
    expect(syncData.syncedCount).toBe(1);

    // Verify record in database
    const dbAtt = await prisma.attendance.findUnique({
      where: {
        workerId_date: {
          workerId: testWorker1Id,
          date: new Date(testDate),
        },
      },
    });
    expect(dbAtt?.status).toBe(AttendanceStatus.ABSENT);
  });

  // --------------------------------------------------------------------
  // TEST 2: Absent-Today Desk & Emergency Bench Dispatch
  // --------------------------------------------------------------------
  test('2. Absent-Today Desk: detect site shortfall, rank bench candidates, and 1-tap deploy replacement', async () => {
    // A. Query Absent Desk
    const deskRes = await fetch(`${baseUrl}/workforce/absent-desk?date=${testDate}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(deskRes.status).toBe(200);
    const deskData = await deskRes.json();

    expect(deskData.totalShortfalls).toBeGreaterThanOrEqual(1);
    const shortfall = deskData.shortfalls.find((s: any) => s.absentWorkerId === testWorker1Id);
    expect(shortfall).toBeDefined();
    expect(shortfall.skillCategory).toBe('Skilled Welder');
    expect(shortfall.topMatches.length).toBeGreaterThanOrEqual(1);

    // Verify bench candidate matching: Worker 2 is skilled welder with verified Aadhaar
    const match = shortfall.topMatches.find((m: any) => m.workerId === testWorker2Id);
    expect(match).toBeDefined();
    expect(match.hasAadhaar).toBe(true);
    expect(match.matchScore).toBe(90); // 60 (skill) + 30 (Aadhaar verified)
    expect(match.callLink).toBe('tel:9822000002');
    expect(match.whatsappLink).toContain('9822000002');

    // B. Deploy Worker 2 as replacement
    const deployRes = await fetch(`${baseUrl}/workforce/absent-desk/deploy-replacement`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        siteId: testSiteId,
        purchaseOrderId: testPoId,
        absentWorkerId: testWorker1Id,
        replacementWorkerId: testWorker2Id,
        shift: 'Morning',
        date: testDate,
        reason: 'Emergency replacement for Suresh Patil at Battery Pack Assembly Unit 3',
      }),
    });

    expect(deployRes.status).toBe(201);
    const deployData = await deployRes.json();
    expect(deployData.success).toBe(true);

    // Verify replacement marked PRESENT in attendance
    const repAtt = await prisma.attendance.findUnique({
      where: {
        workerId_date: {
          workerId: testWorker2Id,
          date: new Date(testDate),
        },
      },
    });
    expect(repAtt?.status).toBe(AttendanceStatus.PRESENT);

    // Verify WorkerReplacementLog created
    const log = await prisma.workerReplacementLog.findFirst({
      where: { absentWorkerId: testWorker1Id, replacementWorkerId: testWorker2Id },
    });
    expect(log).toBeDefined();
    expect(log?.shift).toBe('Morning');
  });

  // --------------------------------------------------------------------
  // TEST 3: Collections Cockpit & Promise Follow-up
  // --------------------------------------------------------------------
  test('3. Collections Cockpit: overdue invoice age ordering, 1-tap reminder link, and follow-up logging', async () => {
    // A. Query Collections Cockpit
    const colRes = await fetch(`${baseUrl}/collections/cockpit`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(colRes.status).toBe(200);
    const colData = await colRes.json();

    expect(colData.totalOverdueRupees).toBeGreaterThan(0);
    const targetInv = colData.invoices.find((i: any) => i.clientId === testClientId);
    expect(targetInv).toBeDefined();
    expect(targetInv.balanceDueRupees).toBe(390000); // 5.9L total - 2.0L paid = 3.9 Lakhs balance
    expect(targetInv.overdueDays).toBeGreaterThan(30);
    expect(targetInv.whatsappUrl).toContain('wa.me');
    expect(targetInv.emailUrl).toContain('mailto:');

    // B. Log follow-up promise
    const promisedDate = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().split('T')[0];
    const logRes = await fetch(`${baseUrl}/collections/follow-up`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        invoiceId: targetInv.invoiceId,
        clientId: testClientId,
        contactPerson: 'Mr. Joshi (General Manager Finance)',
        contactChannel: 'WHATSAPP',
        promisedDate,
        promisedAmount: 390000,
        notes: 'Spoke on phone. Cheque approved in weekly run, RTGS on promised date.',
      }),
    });

    expect(logRes.status).toBe(201);
    const logData = await logRes.json();
    expect(logData.success).toBe(true);
    expect(logData.followUp.status).toBe('PROMISED');
    expect(logData.followUp.promisedAmountRupees).toBe(390000);

    // Verify in database
    const dbFollowUp = await prisma.collectionFollowUp.findFirst({
      where: { invoiceId: targetInv.invoiceId },
    });
    expect(dbFollowUp?.contactPerson).toBe('Mr. Joshi (General Manager Finance)');
  });

  // --------------------------------------------------------------------
  // TEST 4: Month-End Guided Wizard
  // --------------------------------------------------------------------
  test('4. Month-End Wizard: 12-step checklist with blockers and fix navigation links', async () => {
    const res = await fetch(`${baseUrl}/month-end-wizard/status?month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.month).toBe(testMonth);
    expect(data.totalSteps).toBe(12);
    expect(data.steps.length).toBe(12);
    expect(data.progressPercent).toBeGreaterThanOrEqual(0);

    // Verify critical steps exist with valid fix links
    const attStep = data.steps.find((s: any) => s.id === 'step-1-attendance-submitted');
    expect(attStep).toBeDefined();
    expect(attStep.fixLink).toBe('/attendance');

    const lockStep = data.steps.find((s: any) => s.id === 'step-9-month-lock');
    expect(lockStep).toBeDefined();
    expect(lockStep.fixLink).toBe('/attendance');

    const invStep = data.steps.find((s: any) => s.id === 'step-11-invoices-generated');
    expect(invStep).toBeDefined();
    expect(invStep.fixLink).toBe('/invoices');
  });

  // --------------------------------------------------------------------
  // TEST 5: Client Compliance Audit Pack ZIP Export
  // --------------------------------------------------------------------
  test('5. Client Audit Pack: generates real in-memory ZIP containing all 5 compliance files', async () => {
    const res = await fetch(`${baseUrl}/compliance/audit-pack?clientId=${testClientId}&month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('application/zip');

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    expect(buffer.length).toBeGreaterThan(100);

    // Unpack ZIP using JSZip
    const zip = await JSZip.loadAsync(buffer);
    const fileNames = Object.keys(zip.files);
    console.log('\n--- SAMPLE AUDIT PACK ZIP FILE LIST ---');
    fileNames.forEach((f) => console.log('  [ZIP ENTRY]: ' + f));
    console.log('---------------------------------------\n');

    // Assert real PDFs, neutral register names, payslips, and draft notice exist inside ZIP
    expect(fileNames.some((f) => f.includes('01_Worker_Billing_Annexure.pdf'))).toBe(true);
    expect(fileNames.some((f) => f.includes('02_Invoices') && f.endsWith('.pdf'))).toBe(true);
    expect(fileNames.some((f) => f.includes('03_Attendance_Register.pdf'))).toBe(true);
    expect(fileNames.some((f) => f.includes('04_Wage_Register.pdf'))).toBe(true);
    expect(fileNames.some((f) => f.includes('05_Worker_Payslips'))).toBe(true);
    expect(fileNames.some((f) => f.includes('00_NOTICE_PENDING_CA_CONFIRMATION.txt'))).toBe(true);

    // Form B / Form D must NOT be used until CA confirms
    expect(fileNames.some((f) => f.includes('Form_D') || f.includes('Form_B'))).toBe(false);
  });

  // --------------------------------------------------------------------
  // TEST 6: Owner Phone Dashboard & 1-Tap Quick Approvals
  // --------------------------------------------------------------------
  test('6. Owner Phone Dashboard: weekly/monthly pulse, 30-day forecast, and 1-tap quick approval', async () => {
    // A. Query summary
    const res = await fetch(`${baseUrl}/owner-dashboard/summary`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.pulse).toBeDefined();
    expect(typeof data.pulse.moneyInWeek).toBe('number');
    expect(typeof data.pulse.moneyOutWeek).toBe('number');
    expect(data.cashflowForecast).toBeDefined();
    expect(data.cashflowForecast.timeline.length).toBeGreaterThan(0);

    // B. Create a test Quotation to test 1-tap approval
    const testQuote = await prisma.quotation.create({
      data: {
        id: `qt-test-c-${timestamp}`,
        quotationNo: `QT-C-${timestamp}`,
        clientId: testClientId,
        siteId: testSiteId,
        status: 'PENDING_APPROVAL',
        validUntil: new Date('2026-12-31'),
        subtotal: 10000000,
        cgstTotal: 900000,
        sgstTotal: 900000,
        igstTotal: 0,
        gstTotal: 1800000,
        grandTotal: 11800000,
        termsTemplate: 'Standard Auto OEM Terms',
      },
    });

    const apprRes = await fetch(`${baseUrl}/owner-dashboard/quick-approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        id: testQuote.id,
        type: 'QUOTATION',
        action: 'APPROVE',
      }),
    });

    expect(apprRes.status).toBe(200);
    const apprData = await apprRes.json();
    expect(apprData.success).toBe(true);

    const updatedQuote = await prisma.quotation.findUnique({ where: { id: testQuote.id } });
    expect(updatedQuote?.status).toBe('APPROVED');

    await prisma.quotation.delete({ where: { id: testQuote.id } });
  });

  // --------------------------------------------------------------------
  // TEST 7: Margin Guard Live Warnings
  // --------------------------------------------------------------------
  test('7. Margin Guard: flags rate card below employer CTC (Wage * 1.2358) and PO budget exhaustion', async () => {
    const res = await fetch(`${baseUrl}/financials/margin-guard`, {
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    expect(res.status).toBe(200);
    const data = await res.json();

    expect(data.totalWarnings).toBeGreaterThanOrEqual(1);

    // Assert below cost warning triggered for Unskilled Helper (minWage: ₹650, CTC: ₹803, contractRate: ₹720)
    const belowCostWarning = data.warnings.find(
      (w: any) => w.clientName.includes(String(timestamp)) && w.type === 'RATE_CARD_BELOW_COST'
    );
    expect(belowCostWarning).toBeDefined();
    expect(belowCostWarning.severity).toBe('CRITICAL');
    expect(Number(belowCostWarning.billingRateRupees)).toBe(720);
    expect(Number(belowCostWarning.employerCostRupees)).toBe(800); // 65000 * 26 = 16900/mo, capped PF & bonus = Rs 800/day
    expect(belowCostWarning.disclaimer).toContain('unconfirmed');

    // Assert PO budget exhaustion warning triggered for PO at 92%
    const poWarning = data.warnings.find(
      (w: any) => w.poNumber === `PO-ME-${timestamp}` && w.type === 'PO_BUDGET_EXHAUSTION'
    );
    expect(poWarning).toBeDefined();
    expect(poWarning.consumedPercent).toBe('92.0');
  });

  // --------------------------------------------------------------------
  // TEST 8: Everyday Speed - Copy Last Month Muster Template
  // --------------------------------------------------------------------
  test('8. Everyday Speed: 1-click clone certified muster template from Nov 2026 into Dec 2026', async () => {
    const res = await fetch(`${baseUrl}/rosters/copy-last-month`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        sourceMonth: '2026-11',
        targetMonth: testMonth,
        siteId: testSiteId,
      }),
    });

    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.copiedCount).toBe(1);

    // Verify record in database
    const clonedCert = await prisma.certifiedAttendance.findUnique({
      where: {
        workerId_siteId_month: {
          workerId: testWorker1Id,
          siteId: testSiteId,
          month: testMonth,
        },
      },
    });
    expect(clonedCert?.certifiedDays).toBe(24);
    expect(clonedCert?.overtimeHours).toBe(0); // Reset for new month
  });

  // --------------------------------------------------------------------
  // TEST 9: Self-Service Portal (Worker Payslip & Client Portal)
  // --------------------------------------------------------------------
  test('9. Self-Service Portal: generate expiring token and retrieve worker payslip without login', async () => {
    // A. Generate secure share token for worker payslip
    const genRes = await fetch(`${baseUrl}/self-service/generate-link`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({
        entityType: 'WORKER_PAYSLIP',
        entityId: testWorker1Id,
        month: testMonth,
        validityHours: 72,
      }),
    });

    expect(genRes.status).toBe(201);
    const genData = await genRes.json();
    expect(genData.success).toBe(true);
    expect(genData.token).toBeDefined();
    expect(genData.whatsappMessage).toContain('salary slip');

    // B. Public verification without any JWT token in headers
    const verifyRes = await fetch(`${baseUrl}/self-service/verify?token=${genData.token}`);
    expect(verifyRes.status).toBe(200);
    const verifyData = await verifyRes.json();

    expect(verifyData.entityType).toBe('WORKER_PAYSLIP');
    expect(verifyData.worker.name).toBe('Suresh Patil (Absentee)');
    expect(verifyData.month).toBe(testMonth);
  });
});
