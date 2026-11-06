import prisma from '../prisma';
import jwt from 'jsonwebtoken';
import { Role, AttendanceStatus, AdvanceStatus, POStatus } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('REPAIR PHASE B - Core Business Cycle End-to-End Integration Tests', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign(
    { id: 'usr-owner-phase-b', email: 'owner@sonali.com', name: 'Sonali Patil', role: Role.OWNER },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const timestamp = Date.now();
  const testMonth = '2026-11';

  // Test Entities
  const testClientId = `client-test-b-${timestamp}`;
  const testPoId = `po-test-b-${timestamp}`;
  const testWorker1Id = `worker-b1-${timestamp}`;
  const testWorker2Id = `worker-b2-${timestamp}`;
  const testSiteId = `site-test-b-${timestamp}`;

  beforeAll((done) => {
    server = app.listen(0, async () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;

      // Clean up any stale test entities
      await prisma.clientPenalty.deleteMany({ where: { clientId: testClientId } });
      await prisma.offboardingRecord.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
      await prisma.advanceRecovery.deleteMany({ where: { advance: { workerId: { in: [testWorker1Id, testWorker2Id] } } } });
      await prisma.advance.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
      await prisma.payrollLine.deleteMany({ where: { OR: [{ workerId: { in: [testWorker1Id, testWorker2Id] } }, { payrollRun: { monthStr: testMonth } }] } });
      await prisma.payrollRun.deleteMany({ where: { monthStr: testMonth } });
      await prisma.paymentReceipt.deleteMany({ where: { OR: [{ notes: { contains: String(timestamp) } }, { invoice: { clientId: testClientId } }] } });
      await prisma.invoiceLineItem.deleteMany({ where: { invoice: { clientId: testClientId } } });
      await prisma.invoice.deleteMany({ where: { clientId: testClientId } });
      await prisma.attendance.deleteMany({ where: { OR: [{ siteId: testSiteId }, { workerId: { in: [testWorker1Id, testWorker2Id] } }] } });
      await prisma.certifiedAttendance.deleteMany({ where: { siteId: testSiteId } });
      await prisma.attendanceMonthLock.deleteMany({ where: { siteId: testSiteId } });
      await prisma.deployment.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
      await prisma.purchaseOrder.deleteMany({ where: { id: testPoId } });
      await prisma.clientSite.deleteMany({ where: { id: testSiteId } });
      await prisma.client.deleteMany({ where: { id: testClientId } });
      await prisma.worker.deleteMany({ where: { id: { in: [testWorker1Id, testWorker2Id] } } });

      // Seed test Client with 2% TDS rate and Maharashtra GSTIN
      await prisma.client.create({
        data: {
          id: testClientId,
          name: `Tata AutoComp Phase B ${timestamp}`,
          gstin: '27AAACT2727Q1ZB',
          billingAddress: 'Plot 14, MIDC Chakan, Pune 410501',
          state: 'Maharashtra',
          tdsRate: 2.0,
          rateCards: [
            { skillCategory: 'CNC Operator', dailyRatePaise: 100000 },
            { skillCategory: 'Welder', dailyRatePaise: 80000 }
          ]
        }
      });

      // Seed Client Site
      await prisma.clientSite.create({
        data: {
          id: testSiteId,
          clientId: testClientId,
          name: 'Chakan Plant Unit 2',
          address: 'MIDC Chakan, Pune',
        }
      });

      // Seed Purchase Order with budget limit of Rs 100,000 (10,000,000 paise)
      await prisma.purchaseOrder.create({
        data: {
          id: testPoId,
          clientId: testClientId,
          poNumber: `PO-TAC-${timestamp.toString().slice(-4)}`,
          totalValue: 10000000, // Rs 100,000 in paise
          consumedValue: 2000000, // Rs 20,000 already consumed in paise
          startDate: new Date('2026-11-01'),
          endDate: new Date('2026-11-30'),
          status: POStatus.OPEN,
          lines: [
            {
              lineId: 'LINE-01',
              role: 'CNC Operator',
              headcountRequired: 2,
              ratePerDayPaise: 100000, // Rs 1,000/day
              totalValuePaise: 10000000,
            }
          ]
        }
      });

      // Seed 2 Workers
      await prisma.worker.createMany({
        data: [
          {
            id: testWorker1Id,
            workerId: `W1-${timestamp.toString().slice(-4)}`,
            name: 'Ashok Patil',
            phone: `9822${timestamp.toString().slice(-6)}`,
            skillCategory: 'CNC Operator',
            dailyWagePaise: 80000, // Rs 800/day wage
            status: 'ACTIVE',
            kycStatus: 'VERIFIED',
          },
          {
            id: testWorker2Id,
            workerId: `W2-${timestamp.toString().slice(-4)}`,
            name: 'Vikas Jadhav',
            phone: `9823${timestamp.toString().slice(-6)}`,
            skillCategory: 'CNC Operator',
            dailyWagePaise: 75000, // Rs 750/day wage
            status: 'ACTIVE',
            kycStatus: 'VERIFIED',
          }
        ]
      });

      // Deploy Workers to PO and Site
      await prisma.deployment.createMany({
        data: [
          {
            id: `dep-1-${timestamp}`,
            workerId: testWorker1Id,
            purchaseOrderId: testPoId,
            siteId: testSiteId,
            startDate: new Date('2026-11-01'),
            status: 'ACTIVE',
          },
          {
            id: `dep-2-${timestamp}`,
            workerId: testWorker2Id,
            purchaseOrderId: testPoId,
            siteId: testSiteId,
            startDate: new Date('2026-11-01'),
            status: 'ACTIVE',
          }
        ]
      });

      done();
    });
  });

  afterAll(async () => {
    // Cleanup
    await prisma.clientPenalty.deleteMany({ where: { clientId: testClientId } });
    await prisma.offboardingRecord.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.advanceRecovery.deleteMany({ where: { advance: { workerId: { in: [testWorker1Id, testWorker2Id] } } } });
    await prisma.advance.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.payrollLine.deleteMany({ where: { OR: [{ workerId: { in: [testWorker1Id, testWorker2Id] } }, { payrollRun: { monthStr: testMonth } }] } });
    await prisma.payrollRun.deleteMany({ where: { monthStr: testMonth } });
    await prisma.paymentReceipt.deleteMany({ where: { OR: [{ notes: { contains: String(timestamp) } }, { invoice: { clientId: testClientId } }] } });
    await prisma.invoiceLineItem.deleteMany({ where: { invoice: { clientId: testClientId } } });
    await prisma.invoice.deleteMany({ where: { clientId: testClientId } });
    await prisma.attendance.deleteMany({ where: { OR: [{ siteId: testSiteId }, { workerId: { in: [testWorker1Id, testWorker2Id] } }] } });
    await prisma.certifiedAttendance.deleteMany({ where: { siteId: testSiteId } });
    await prisma.attendanceMonthLock.deleteMany({ where: { siteId: testSiteId } });
    await prisma.deployment.deleteMany({ where: { workerId: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.purchaseOrder.deleteMany({ where: { id: testPoId } });
    await prisma.clientSite.deleteMany({ where: { id: testSiteId } });
    await prisma.client.deleteMany({ where: { id: testClientId } });
    await prisma.worker.deleteMany({ where: { id: { in: [testWorker1Id, testWorker2Id] } } });
    await prisma.$disconnect();

    if (server) {
      await new Promise<void>((res) => server.close(res));
    }
  });

  // FLOW 1: Month Lock Lifecycle
  test('Flow 1: Month Selector & Month Lock Transitions (Draft -> Submitted -> Reviewed -> Locked)', async () => {
    // 1. Check initial lock status (Open/Draft)
    const initRes = await fetch(`${baseUrl}/attendance/month-lock?month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(initRes.status).toBe(200);
    const initData = await initRes.json();
    expect(['OPEN', 'Draft']).toContain(initData.status);

    // 2. Transition to SUBMITTED
    const subRes = await fetch(`${baseUrl}/attendance/month-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ siteId: testSiteId, month: testMonth, action: 'SUBMIT' })
    });
    expect(subRes.status).toBe(200);
    const subData = await subRes.json();
    expect(subData.status).toBe('Submitted');

    // 3. Transition to REVIEWED
    const revRes = await fetch(`${baseUrl}/attendance/month-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ siteId: testSiteId, month: testMonth, action: 'REVIEW' })
    });
    expect(revRes.status).toBe(200);
    const revData = await revRes.json();
    expect(revData.status).toBe('Reviewed');

    // 4. Transition to LOCKED
    const lockRes = await fetch(`${baseUrl}/attendance/month-status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ siteId: testSiteId, month: testMonth, action: 'LOCK' })
    });
    expect(lockRes.status).toBe(200);
    const lockData = await lockRes.json();
    expect(lockData.status).toBe('Locked');

    // Verify GET /attendance/month-lock returns LOCKED
    const finalLock = await fetch(`${baseUrl}/attendance/month-lock?month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    const finalLockData = await finalLock.json();
    expect(finalLockData.status).toBe('LOCKED');
  });

  // FLOW 2: Leave Approval to Attendance Synchronization
  test('Flow 2: Leave Approval to Attendance Sync and Cancellation Reversal', async () => {
    // Apply leave for Worker 1 on 2026-11-15
    const applyRes = await fetch(`${baseUrl}/leaves/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        workerId: testWorker1Id,
        leaveType: 'CASUAL',
        startDate: '2026-11-15',
        endDate: '2026-11-15',
        reason: 'Family function',
      })
    });
    expect(applyRes.status).toBe(201);
    const applyData = await applyRes.json();
    const leaveId = applyData.id;

    // Approve leave: must mark LEAVE in Attendance table in PostgreSQL
    const approveRes = await fetch(`${baseUrl}/leaves/${leaveId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ status: 'APPROVED', rejectionReason: null })
    });
    expect(approveRes.status).toBe(200);

    // Verify Attendance table contains status 'LEAVE' for that worker and date
    const attRec = await prisma.attendance.findFirst({
      where: {
        workerId: testWorker1Id,
        date: new Date('2026-11-15'),
      }
    });
    expect(attRec).toBeDefined();
    expect(attRec?.status).toBe(AttendanceStatus.LEAVE);

    // Cancel / Reject leave: must reverse attendance record
    const cancelRes = await fetch(`${baseUrl}/leaves/${leaveId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ status: 'REJECTED', rejectionReason: 'Plant workload peak' })
    });
    expect(cancelRes.status).toBe(200);

    // Verify Attendance status is no longer LEAVE
    const revertedAtt = await prisma.attendance.findFirst({
      where: {
        workerId: testWorker1Id,
        date: new Date('2026-11-15'),
      }
    });
    expect(revertedAtt?.status).not.toBe(AttendanceStatus.LEAVE);
  });

  // FLOW 3: Real Attendance & 2x Overtime Calculation to Statutory Payroll Run
  test('Flow 3: Attendance-Driven Payroll with 2x OT, PF/ESI/PT, and Employer CTC Cost', async () => {
    // Seed attendance for Worker 1 in 2026-11:
    // 20 Present days, 10 Overtime hours
    const attendanceDates = [];
    for (let day = 1; day <= 20; day++) {
      const dStr = `2026-11-${String(day).padStart(2, '0')}`;
      attendanceDates.push({
        id: `att-w1-${dStr}-${timestamp}`,
        workerId: testWorker1Id,
        siteId: testSiteId,
        date: new Date(dStr),
        status: AttendanceStatus.PRESENT,
        shift: 'General',
        overtimeHours: day <= 5 ? 2 : 0, // 5 days * 2 hrs = 10 hrs OT
        nightShift: false,
      });
    }
    await prisma.attendance.createMany({ data: attendanceDates });

    // Seed an advance of Rs 3,000 given to Worker 1
    await prisma.advance.create({
      data: {
        id: `adv-${timestamp}`,
        workerId: testWorker1Id,
        amount: 300000, // Rs 3,000 in paise
        recovered: 0,
        status: AdvanceStatus.OPEN,
        reason: 'Festival advance',
      }
    });

    // Run POST /api/payroll/prepare for month 2026-11
    const prepRes = await fetch(`${baseUrl}/payroll/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ month: testMonth })
    });
    expect(prepRes.status).toBe(200);
    const prepData = await prepRes.json();
    expect(prepData.success).toBe(true);

    // Query Worker 1's payroll line
    const pLine = await prisma.payrollLine.findFirst({
      where: { workerId: testWorker1Id },
      include: { payrollRun: true }
    });
    expect(pLine).toBeDefined();

    // WORKED NUMERIC PROOF:
    // Daily wage = Rs 800 (80,000 paise)
    // Days worked = 20 -> Base pay = 20 * 800 = Rs 16,000 (1,600,000 paise)
    // OT = 10 hrs at 2x rate -> (800 / 8) * 2 * 10 = 100 * 20 = Rs 2,000 (200,000 paise)
    // Gross Pay = 16,000 + 2,000 = Rs 18,000 (1,800,000 paise)
    expect(pLine?.grossPay).toBe(1800000);

    // Employee Deductions:
    // PF = 12% capped at Rs 1,800 (180,000 paise)
    expect(pLine?.pfDeduction).toBe(180000);
    // ESI = 0.75% of 18,000 = Rs 135 (13,500 paise)
    expect(pLine?.esiDeduction).toBe(13500);
    // PT = Rs 200 (20,000 paise)
    expect(pLine?.ptDeduction).toBe(20000);
    // Advance = Rs 3,000 (300,000 paise)
    expect(pLine?.advanceDeduction).toBe(300000);

    // Net Pay = 18,000 - 1,800 - 135 - 200 - 3,000 = Rs 12,865 (1,286,500 paise)
    expect(pLine?.netPay).toBe(1286500);

    // Employer Statutory Costs:
    // Employer PF = 12% capped at Rs 1,800 (180,000 paise)
    expect(pLine?.employerPf).toBe(180000);
    // Employer ESI = 3.25% of 18,000 = Rs 585 (58,500 paise)
    expect(pLine?.employerEsi).toBe(58500);
    // Statutory Bonus Provision = 8.33% of 18,000 = Rs 1,500 (150,000 paise)
    expect(pLine?.bonusProvision).toBe(150000);
    // Total Employer Cost = 18,000 + 1,800 + 585 + 1,500 = Rs 21,885 (2,188,500 paise)
    expect(pLine?.employerCost).toBe(2188500);
  });

  // FLOW 4: Bank Bounce Handling, Re-Payout, and Bank File Revert
  test('Flow 4: Salary Bank Bounce, Retry Payout, and Bank File Revert with Reason', async () => {
    const pLine = await prisma.payrollLine.findFirst({
      where: { workerId: testWorker1Id }
    });
    expect(pLine).toBeDefined();

    // 1. Mark line as Bounced (Bank Transfer Failed)
    const bounceRes = await fetch(`${baseUrl}/payroll/lines/${pLine?.id}/bounce`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ failureReason: 'Invalid Beneficiary IFSC code' })
    });
    expect(bounceRes.status).toBe(200);
    const bounceData = await bounceRes.json();
    expect(bounceData.status).toBe('FAILED');
    expect(bounceData.failureReason).toBe('Invalid Beneficiary IFSC code');

    // 2. Retry Payout with new UTR
    const retryRes = await fetch(`${baseUrl}/payroll/lines/${pLine?.id}/retry-pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ paymentReference: 'UTR-AXIS-RETRY-998877' })
    });
    expect(retryRes.status).toBe(200);
    const retryData = await retryRes.json();
    expect(retryData.status).toBe('Paid');
    expect(retryData.paymentReference).toBe('UTR-AXIS-RETRY-998877');

    // 3. Revert Bank File Run with mandatory reason
    const revertRes = await fetch(`${baseUrl}/payroll/revert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        month: testMonth,
        revertReason: 'Client notified overtime discrepancy; run reverted for muster recount.',
      })
    });
    expect(revertRes.status).toBe(200);
    const revertData = await revertRes.json();
    expect(revertData.reverted).toBe(true);

    const revertedRun = await prisma.payrollRun.findFirst({ where: { monthStr: testMonth } });
    expect(revertedRun?.revertReason).toContain('Client notified overtime discrepancy');
  });

  // FLOW 5: Client Penalty to Billing Debit Note Linkage
  test('Flow 5: Register Client Penalty and Verify Invoice Debit Note Deductions', async () => {
    // Register client penalty of Rs 5,000 (500,000 paise)
    const penRes = await fetch(`${baseUrl}/penalties`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        clientId: testClientId,
        penaltyType: 'SAFETY_VIOLATION',
        amount: 5000,
        reason: 'Worker spotted without safety helmet at shopfloor',
        clientCertified: true,
        deductionMonth: testMonth,
      })
    });
    expect(penRes.status).toBe(200);
    const penData = await penRes.json();
    expect(penData.id).toBeDefined();
    const penaltyId = penData.id;

    // Verify penalty is stored in PostgreSQL
    const savedPen = await prisma.clientPenalty.findUnique({ where: { id: penaltyId } });
    expect(savedPen).toBeDefined();
    expect(savedPen?.amountPaise).toBe(500000);
    expect(savedPen?.status).toBe('REGISTERED');
  });

  // FLOW 6: Attendance-Driven Invoicing with Worker Annexure and PO Balance Guard
  test('Flow 6: Generate Attendance-Driven Monthly Invoice with Worker Annexure and PO Budget Protection', async () => {
    // Seed Client Certified Attendance for Worker 1: 22 days, 8 OT hours
    await prisma.certifiedAttendance.create({
      data: {
        id: `cca-${timestamp}`,
        siteId: testSiteId,
        workerId: testWorker1Id,
        month: testMonth,
        certifiedDays: 22,
        overtimeHours: 8,
      }
    });

    // Worker 2 has only Company Muster (20 days) -> Tests Policy Fallback
    const w2Dates = [];
    for (let day = 1; day <= 20; day++) {
      const dStr = `2026-11-${String(day).padStart(2, '0')}`;
      w2Dates.push({
        id: `att-w2-${dStr}-${timestamp}`,
        workerId: testWorker2Id,
        siteId: testSiteId,
        date: new Date(dStr),
        status: AttendanceStatus.PRESENT,
        shift: 'General',
        overtimeHours: 0,
        nightShift: false,
      });
    }
    await prisma.attendance.createMany({ data: w2Dates });

    // 1. Preview Attendance-Driven Invoicing
    const prevRes = await fetch(`${baseUrl}/invoices/attendance-preview?poId=${testPoId}&month=${testMonth}&allowCompanyFallback=true`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(prevRes.status).toBe(200);
    const prevData = await prevRes.json();
    expect(prevData.workerCount).toBe(2);
    expect(prevData.annexure.length).toBe(2);

    // Worker 1: 22 certified days + 8 hrs OT at Rs 1,000/day
    // Base = 22 * 1,000 = 22,000. OT = (1000/8) * 8 = 1,000. Total = Rs 23,000
    const w1Annex = prevData.annexure.find((a: any) => a.workerId === testWorker1Id);
    expect(w1Annex.daySource).toBe('CERTIFIED_ATTENDANCE');
    expect(w1Annex.totalAmount).toBe(23000);

    // Worker 2: Policy Fallback to Company Muster: 20 days at Rs 1,000/day = Rs 20,000
    const w2Annex = prevData.annexure.find((a: any) => a.workerId === testWorker2Id);
    expect(w2Annex.daySource).toBe('POLICY_FALLBACK_COMPANY_MUSTER');
    expect(w2Annex.totalAmount).toBe(20000);

    // Subtotal before penalty = 23,000 + 20,000 = Rs 43,000
    expect(prevData.subtotalBeforePenalties).toBe(43000);
    // Penalty deduction = Rs 5,000
    expect(prevData.totalPenaltyDeductions).toBe(5000);
    // Taxable subtotal = 43,000 - 5,000 = Rs 38,000
    expect(prevData.subtotal).toBe(38000);
    // GST 18% (Intra-state Maharashtra: CGST 9% + SGST 9% = Rs 3,420 + Rs 3,420 = Rs 6,840)
    expect(prevData.cgst).toBe(3420);
    expect(prevData.sgst).toBe(3420);
    // Grand Total = 38,000 + 6,840 = Rs 44,840
    expect(prevData.grandTotal).toBe(44840);
    expect(prevData.poExceeded).toBe(false);

    // 2. Generate Invoice
    const genRes = await fetch(`${baseUrl}/invoices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        poId: testPoId,
        month: testMonth,
        applyPenalties: true,
        allowCompanyFallback: true,
        notes: 'Monthly Workforce Invoice per Certified Muster',
      })
    });
    expect(genRes.status).toBe(201);
    const genData = await genRes.json();
    expect(genData.invoiceNo).toBeDefined();
    expect(genData.grandTotal).toBe(44840);

    const invoiceId = genData.id;

    // Verify PO Consumed Value incremented:
    // Original consumed: 20,000 + 44,840 = Rs 64,840 (6,484,000 paise)
    const poUpdated = await prisma.purchaseOrder.findUnique({ where: { id: testPoId } });
    expect(poUpdated?.consumedValue).toBe(6484000);

    // Verify Penalty is marked as deducted and linked
    const billedPen = await prisma.clientPenalty.findFirst({ where: { clientId: testClientId } });
    expect(billedPen?.status).toBe('DEDUCTED_FROM_INVOICE');
    expect(billedPen?.appliedInvoiceId).toBe(invoiceId);
  });

  // FLOW 7: Partial Payment, Client TDS Rate (Sec 194C), Short Payment, and Receipt Reversal
  test('Flow 7: Record Partial Payment with 2% TDS, Aging Schedule, and Receipt Reversal', async () => {
    const inv = await prisma.invoice.findFirst({ where: { clientId: testClientId } });
    expect(inv).toBeDefined();

    // WORKED NUMERIC PROOF:
    // Invoice grand total: Rs 44,840 (4,484,000 paise)
    // TDS deducted by client: 2% of Rs 38,000 taxable base = Rs 760 (76,000 paise)
    // Net amount paid by client via NEFT: Rs 20,000 (2,000,000 paise)
    // Total settled by client: 20,000 + 760 = Rs 20,760
    // Remaining balance due: 44,840 - 20,760 = Rs 24,080 (2,408,000 paise)
    const payRes = await fetch(`${baseUrl}/invoices/${inv?.id}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        amount: 20000,
        tdsDeducted: 760,
        tdsRate: 2.0,
        tdsReason: 'Standard Sec 194C Corporate Contractor Rate',
        shortPaymentReason: 'Client retention of 50% milestone',
        paymentMode: 'NEFT',
        paymentReference: `NEFT-TAC-${timestamp}`,
        paidDate: '2026-11-28',
        notes: `Timestamp: ${timestamp}`,
      })
    });
    expect(payRes.status).toBe(200);
    const payData = await payRes.json();
    expect(payData.invoice.status).toBe('PARTIALLY_PAID');
    expect(payData.invoice.paidAmount).toBe(20760);
    expect(payData.invoice.balanceDue).toBe(24080);

    // 1. Check TDS Ledger
    const tdsRes = await fetch(`${baseUrl}/financials/tds-ledger?month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(tdsRes.status).toBe(200);
    const tdsData = await tdsRes.json();
    expect(tdsData.totalTdsReceivable).toBeGreaterThanOrEqual(760);
    const clientSummary = tdsData.clientSummaries.find((c: any) => c.clientId === testClientId);
    expect(clientSummary).toBeDefined();
    expect(clientSummary.totalTdsDeducted).toBe(760);

    // 2. Check Receivables Aging Schedule
    const agingRes = await fetch(`${baseUrl}/financials/aging`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(agingRes.status).toBe(200);
    const agingData = await agingRes.json();
    const clientAging = agingData.clientAging.find((c: any) => c.clientId === testClientId);
    expect(clientAging).toBeDefined();
    expect(clientAging.totalOutstanding).toBe(24080);
    expect(clientAging.b0_30).toBe(24080); // Current month invoice falls into 0-30 day bucket

    // 3. Receipt Reversal
    const receipt = await prisma.paymentReceipt.findFirst({
      where: { invoiceId: inv?.id, isReversed: false }
    });
    expect(receipt).toBeDefined();

    const revRes = await fetch(`${baseUrl}/invoices/${inv?.id}/receipts/${receipt?.id}/reverse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({ reversalReason: 'Cheque bounced due to signature mismatch' })
    });
    expect(revRes.status).toBe(200);
    const revData = await revRes.json();
    expect(['PENDING', 'Pending']).toContain(revData.invoice.status);
    expect(revData.invoice.balanceDue).toBe(44840); // Restored to full amount
    expect(revData.invoice.paidAmount).toBe(0);
  });

  // FLOW 8: Profit & Loss Statement (P&L) with Real Employer Costs and Client/PO Margins
  test('Flow 8: Profit & Loss Statement Reflects Real Invoiced Revenue and Employer CTC', async () => {
    const pnlRes = await fetch(`${baseUrl}/financials/pnl?month=${testMonth}`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(pnlRes.status).toBe(200);
    const pnlData = await pnlRes.json();
    expect(pnlData.current).toBeDefined();

    const curr = pnlData.current;
    // Revenue from our generated invoice (Taxable value: Rs 38,000)
    expect(curr.revenue).toBeGreaterThanOrEqual(38000);

    // Verify clientMargins breakdown
    const clientM = curr.clientMargins.find((m: any) => m.clientId === testClientId);
    expect(clientM).toBeDefined();
    expect(clientM.revenue).toBe(38000);
    expect(clientM.netProfit).toBeDefined();
    expect(Number(clientM.marginPercent)).toBeGreaterThan(0);

    // Verify poMargins breakdown
    const poM = curr.poMargins.find((m: any) => m.poId === testPoId);
    expect(poM).toBeDefined();
    expect(poM.revenue).toBe(38000);
  });

  // FLOW 9: Offboarding Settlement Auto-Calculation & Manual Override Guard
  test('Flow 9: Worker Offboarding Settlement Calculation and Manual Override Audit Guard', async () => {
    // Calculate settlement for Worker 2 on 2026-11-20
    const calcRes = await fetch(`${baseUrl}/workforce/offboarding/calculate-settlement?workerId=${testWorker2Id}&lastDate=2026-11-20`, {
      headers: { Authorization: `Bearer ${ownerToken}` }
    });
    expect(calcRes.status).toBe(200);
    const calcData = await calcRes.json();

    // WORKED NUMERIC PROOF:
    // Worker 2 worked 20 days at Rs 750/day (75,000 paise)
    // Pending wages = 20 * 750 = Rs 15,000 (1,500,000 paise)
    expect(calcData.daysWorked).toBe(20);
    expect(calcData.dailyWage).toBe(750);
    expect(calcData.pendingWages).toBe(15000);
    expect(calcData.advanceDeduction).toBe(0);
    expect(calcData.netSettlement).toBe(15000);

    // 1. Attempt manual override WITHOUT reason -> Must be rejected with HTTP 400
    const invalidOverride = await fetch(`${baseUrl}/workforce/offboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        workerId: testWorker2Id,
        exitType: 'Resignation',
        lastDate: '2026-11-20',
        reason: 'Relocating to native village',
        daysWorked: 20,
        dailyWage: 750,
        pendingWages: 15000,
        advanceDeductions: 0,
        assetDeductions: 0,
        netSettlement: 18000, // Manually inflated amount without explanation
        manualOverrideReason: null,
      })
    });
    expect(invalidOverride.status).toBe(400);
    const errData = await invalidOverride.json();
    expect(errData.error).toContain('Manual override reason is mandatory');

    // 2. Submit manual override WITH valid rationale -> Succeeded and persisted
    const validOverride = await fetch(`${baseUrl}/workforce/offboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` },
      body: JSON.stringify({
        workerId: testWorker2Id,
        exitType: 'Resignation',
        lastDate: '2026-11-20',
        reason: 'Relocating to native village',
        daysWorked: 20,
        dailyWage: 750,
        pendingWages: 15000,
        advanceDeductions: 0,
        assetDeductions: 0,
        netSettlement: 18000,
        manualOverrideReason: 'Plant manager approved Rs 3,000 festive separation ex-gratia bonus',
        clearance: { idCard: true, uniform: true, noDues: true, exitInterview: true }
      })
    });
    expect(validOverride.status).toBe(201);
    const validData = await validOverride.json();
    expect(validData.id).toBeDefined();

    const offId = validData.id;

    // 3. Complete Offboarding -> Worker marked INACTIVE in PostgreSQL
    const completeRes = await fetch(`${baseUrl}/workforce/offboarding/${offId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ownerToken}` }
    });
    expect(completeRes.status).toBe(200);

    const updatedWorker = await prisma.worker.findUnique({ where: { id: testWorker2Id } });
    expect(updatedWorker?.status).toBe('INACTIVE');
  });

  // FLOW 10: Complete Full-Cycle End-to-End Test
  test('Flow 10: Full-Cycle End-to-End Business Cycle Verification', async () => {
    // Verify that every table in the chain contains verified records
    const finalClient = await prisma.client.findUnique({ where: { id: testClientId } });
    const finalPo = await prisma.purchaseOrder.findUnique({ where: { id: testPoId } });
    const finalInvoice = await prisma.invoice.findFirst({ where: { clientId: testClientId } });
    const finalOffboarding = await prisma.offboardingRecord.findFirst({ where: { workerId: testWorker2Id } });

    expect(finalClient?.id).toBe(testClientId);
    expect(finalPo?.consumedValue).toBeGreaterThan(0);
    expect(finalInvoice?.annexureData).toBeDefined();
    expect(finalOffboarding?.status).toBe('COMPLETED');
  });
});
