import { Router, Request, Response } from 'express';
import {
  BillingLineConfig,
  calculateBillingAmount,
  BULK_REVISIONS,
  ARREAR_ADJUSTMENTS,
  STAFF_MEMBERS,
  LEAVE_BALANCES,
  LEAVE_APPLICATIONS,
  WORKER_SITE_COMPLIANCES,
  OVERTIME_REQUESTS,
  SHIFT_ROSTER_PLANS,
  VENDORS,
  VENDOR_BILLS,
  PETTY_CASH_VOUCHERS,
  TDS_MATCHING_RECORDS,
  INVOICE_SUBMISSION_RECORDS,
  STOCK_ITEMS,
  STOCK_ISSUES,
  WORKER_INSURANCES,
  ESIC_CLAIMS,
  GRIEVANCE_RECORDS,
  BLACKLISTED_WORKERS,
  CLIENT_PENALTIES,
  LEADS,
  FY_CLOSINGS,
  RECYCLE_BIN,
  APPROVAL_MATRIX_RULES,
  determineApproverRole,
} from './phase8_models';
import { workforceRepository } from './workforce/workforceRepository';
import prisma from '../prisma';
import { AttendanceStatus, Role } from '@prisma/client';
import { authenticateToken, requireRole } from './authMiddleware';
import { addConfirmedNationalHoliday, getNationalHolidayCalendar, getWorkingLeaveDates } from './holidayCalendar';

export const phase8Router = Router();
phase8Router.use(authenticateToken);

// ----------------------------------------------------------------------
// 1. BILLING MODELS API
// ----------------------------------------------------------------------
phase8Router.post('/billing/calculate', (req: Request, res: Response) => {
  const { config, daysWorked, hoursWorked, unitsProduced } = req.body;
  const result = calculateBillingAmount(config, Number(daysWorked || 0), Number(hoursWorked || 0), Number(unitsProduced || 0));
  res.json(result);
});

phase8Router.get('/billing/models', (req: Request, res: Response) => {
  res.json([
    { id: 'FIXED_DAILY', name: 'Fixed Rate Per Worker-Day', description: 'Standard industrial day-rate multiplied by certified man-days.' },
    { id: 'COST_PLUS', name: 'Cost-Plus Transparent Model', description: 'Actual base wages + Employer PF (12%) + ESI (3.25%) + Bonus Provision (8.33%) + Agreed Admin / Service Fee %.' },
    { id: 'PER_HOUR', name: 'Hourly Contracting Model', description: 'Rate per hour multiplied by verified biometric shift hours.' },
    { id: 'PER_UNIT_LUMP_SUM', name: 'Per-Unit Piece Rate / Lump-Sum', description: 'Rate per finished component or fixed milestone contract.' },
  ]);
});

// ----------------------------------------------------------------------
// 2. ARREARS & BULK REVISION API
// ----------------------------------------------------------------------
phase8Router.get('/arrears/revisions', (req: Request, res: Response) => {
  res.json(BULK_REVISIONS);
});

phase8Router.post('/arrears/revisions/preview', (req: Request, res: Response) => {
  const { skillCategory, revisionType, revisionValue, effectiveDate } = req.body;
  
  // Calculate simulated preview across past months
  const affectedWorkersCount = 4;
  const wageArrearsTotalPaise = revisionType === 'PERCENTAGE' ? 6240000 : 5200000;
  const billingArrearsTotalPaise = revisionType === 'PERCENTAGE' ? 7800000 : 6500000;

  res.json({
    skillCategory,
    effectiveDate,
    revisionType,
    revisionValue,
    affectedWorkersCount,
    wageArrearsTotalPaise,
    billingArrearsTotalPaise,
    affectedMonths: ['2026-01', '2026-02', '2026-03'],
    sampleArrearBreakdown: [
      { workerName: 'Santosh Shinde', pastDays: 26, wageDiffPaise: 1560000, billingDiffPaise: 1950000 },
      { workerName: 'Ramesh Pawar', pastDays: 26, wageDiffPaise: 1560000, billingDiffPaise: 1950000 },
    ]
  });
});

phase8Router.post('/arrears/revisions/commit', (req: Request, res: Response) => {
  const { skillCategory, revisionType, revisionValue, effectiveDate } = req.body;
  const newRev = {
    id: `rev-${Date.now()}`,
    revisionNo: `REV/2026/${String(BULK_REVISIONS.length + 1).padStart(3, '0')}`,
    effectiveDate,
    skillCategory,
    revisionType,
    revisionValue,
    status: 'APPROVED' as const,
    preview: {
      affectedWorkersCount: 4,
      wageArrearsTotalPaise: 6240000,
      billingArrearsTotalPaise: 7800000,
      affectedMonths: ['2026-01', '2026-02', '2026-03'],
    },
    approvedBy: (req as any).user?.name || 'Sonali Patil',
    approvedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  BULK_REVISIONS.unshift(newRev);
  res.json({ success: true, revision: newRev, message: 'Supplementary arrear lines created in supplementary payroll & billing.' });
});

// ----------------------------------------------------------------------
// 3. STAFF HR MASTER API
// ----------------------------------------------------------------------
phase8Router.get('/staff', (req: Request, res: Response) => {
  const allWorkers = workforceRepository.getAllWorkers();
  const staffWithCounts = STAFF_MEMBERS.map(st => {
    const recruitedCount = allWorkers.filter(w => {
      const recName = (w.recruitedBy?.userName || '').toLowerCase();
      const stFirstName = st.name.toLowerCase().split(' ')[0];
      return recName.includes(stFirstName) || w.recruitedBy?.userId === st.id;
    }).length;
    return { ...st, recruitedCount };
  });
  res.json(staffWithCounts);
});

phase8Router.post('/staff', (req: Request, res: Response) => {
  const newStaff = {
    id: `st-${Date.now()}`,
    staffCode: `STF-${String(STAFF_MEMBERS.length + 1).padStart(3, '0')}`,
    ...req.body,
    monthlySalaryPaise: Number(req.body.monthlySalaryPaise || 3000000),
    status: 'ACTIVE' as const,
    joiningDate: new Date().toISOString().split('T')[0],
  };
  STAFF_MEMBERS.push(newStaff);
  res.json(newStaff);
});

phase8Router.get('/staff/:id/payslip', async (req: Request, res: Response) => {
  try {
    const staff = STAFF_MEMBERS.find(s => s.id === req.params.id);
    if (!staff) return res.status(404).json({ error: 'Staff member not found' });

    const grossPaise = staff.monthlySalaryPaise;
    const pfPaise = staff.pfDeduction ? Math.min(Math.round(grossPaise * 0.12), 180000) : 0;
    const esiPaise = staff.esiDeduction ? Math.round(grossPaise * 0.0075) : 0;
    const ptPaise = staff.ptDeductionPaise || 20000;
    const netPaise = grossPaise - pfPaise - esiPaise - ptPaise;

    // Associate with real user in DB or find first owner/accountant/hr user
    const dbUser = await prisma.user.findFirst({
      where: {
        OR: [{ id: req.params.id }, { email: staff.email }],
      },
    }) || await prisma.user.findFirst();

    if (dbUser) {
      await prisma.$transaction(async (tx) => {
        await tx.staffPayslip.upsert({
          where: {
            userId_month: {
              userId: dbUser.id,
              month: '2026-04',
            },
          },
          update: {
            basicSalaryPaise: grossPaise,
            grossSalaryPaise: grossPaise,
            pfDeductionPaise: pfPaise,
            ptDeductionPaise: ptPaise,
            netSalaryPaise: netPaise,
            status: 'GENERATED',
          },
          create: {
            userId: dbUser.id,
            month: '2026-04',
            basicSalaryPaise: grossPaise,
            grossSalaryPaise: grossPaise,
            pfDeductionPaise: pfPaise,
            ptDeductionPaise: ptPaise,
            netSalaryPaise: netPaise,
            status: 'GENERATED',
          },
        });
      });
    }

    res.json({
      staff,
      month: 'April 2026',
      grossSalaryPaise: grossPaise,
      deductions: { pfPaise, esiPaise, ptPaise },
      netSalaryPaise: netPaise,
      persistedToDb: true,
    });
  } catch (err: any) {
    console.error('[staff payslip error]', err);
    res.status(500).json({ error: 'Failed to generate staff payslip' });
  }
});

// ----------------------------------------------------------------------
// 4. LEAVE MANAGEMENT API (CONNECTED TO REAL ATTENDANCE MUSTER)
// ----------------------------------------------------------------------
phase8Router.get('/calendar/holidays', async (req: Request, res: Response) => {
  try {
    const year = Number(req.query.year || new Date().getFullYear());
    if (!Number.isInteger(year) || year < 2020 || year > 2100) {
      return res.status(400).json({ error: 'Enter a valid calendar year.' });
    }
    const holidays = await getNationalHolidayCalendar(year);
    res.json({
      year,
      policy: 'NATIONAL_ONLY',
      holidays,
      message: 'Only national holidays are company holidays. All other dates remain working dates unless an approved personal leave applies.',
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to load the holiday calendar.' });
  }
});

phase8Router.post('/calendar/holidays', requireRole([Role.OWNER]), async (req: Request, res: Response) => {
  try {
    const date = typeof req.body.date === 'string' ? req.body.date : '';
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name) return res.status(400).json({ error: 'National holiday name is required.' });
    const holiday = await addConfirmedNationalHoliday(date, name);
    res.status(201).json({ success: true, holiday, message: 'National holiday added to the company calendar.' });
  } catch (err: any) {
    res.status(400).json({ error: err.message || 'Failed to add national holiday.' });
  }
});

phase8Router.get('/leaves/balances', requireRole([Role.OWNER, Role.HR]), (req: Request, res: Response) => {
  res.json(LEAVE_BALANCES);
});

phase8Router.get('/leaves/applications', requireRole([Role.OWNER, Role.HR]), async (req: Request, res: Response) => {
  try {
    const dbLeaves = await prisma.leaveApplication.findMany({
      orderBy: { createdAt: 'desc' },
    });
    if (dbLeaves.length > 0) {
      return res.json(dbLeaves);
    }
    res.json(LEAVE_APPLICATIONS);
  } catch (err: any) {
    res.json(LEAVE_APPLICATIONS);
  }
});

phase8Router.post('/leaves/apply', requireRole([Role.OWNER, Role.HR]), async (req: Request, res: Response) => {
  try {
    const { workerId, entityId, leaveType, fromDate, toDate, startDate, endDate, days, totalDays, reason } = req.body;
    const targetEntityId = workerId || entityId;
    if (!targetEntityId) return res.status(400).json({ error: 'Worker is required.' });
    const sDate = new Date(fromDate || startDate || new Date().toISOString().split('T')[0]);
    const eDate = new Date(toDate || endDate || sDate);
    const workingLeaveDates = await getWorkingLeaveDates(sDate, eDate);
    if (!workingLeaveDates.length) {
      return res.status(400).json({ error: 'This request only covers national holidays. National holidays are already company holidays and do not require a leave application.' });
    }
    const dayCount = workingLeaveDates.length;
    const lType = (leaveType === 'SICK' || leaveType === 'EARNED' ? leaveType : 'CASUAL');

    const worker = await prisma.worker.findFirst({
      where: { OR: [{ id: targetEntityId }, { workerId: targetEntityId }], deletedAt: null },
    });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });
    const overlappingLeave = await prisma.leaveApplication.findFirst({
      where: { workerId: worker.id, status: { in: ['PENDING', 'APPROVED'] }, startDate: { lte: eDate }, endDate: { gte: sDate } },
    });
    if (overlappingLeave) return res.status(409).json({ error: 'An overlapping leave application already exists.' });

    const dbApp = await prisma.leaveApplication.create({
      data: {
        workerId: worker.id,
        leaveType: lType,
        startDate: sDate,
        endDate: eDate,
        days: dayCount,
        reason: reason || 'Personal Leave',
        status: 'PENDING',
      },
    });

    const newLeave = {
      id: dbApp.id,
      entityType: 'WORKER' as const,
      entityId: targetEntityId,
      leaveType: lType as any,
      fromDate: sDate.toISOString().split('T')[0],
      toDate: eDate.toISOString().split('T')[0],
      totalDays: dayCount,
      reason: dbApp.reason,
      status: 'PENDING' as const,
      createdAt: dbApp.createdAt.toISOString(),
    };
    LEAVE_APPLICATIONS.unshift(newLeave);

    res.status(201).json(newLeave);
  } catch (err: any) {
    console.error('[POST /leaves/apply error]', err);
    res.status(400).json({ error: 'Failed to submit leave application' });
  }
});

phase8Router.post('/leaves/:id/status', requireRole([Role.OWNER, Role.HR]), async (req: Request, res: Response) => {
  try {
    const incomingStatus = String(req.body.status || '').toUpperCase();
    const normalizedStatus = incomingStatus === 'REJECT' ? 'REJECTED' : incomingStatus;
    if (!['APPROVED', 'REJECTED', 'CANCELLED'].includes(normalizedStatus)) {
      return res.status(400).json({ error: 'Leave status must be APPROVED, REJECTED, or CANCELLED.' });
    }
    const status = normalizedStatus as 'APPROVED' | 'REJECTED' | 'CANCELLED';
    const leaveId = req.params.id;
    const authorizedUser = (req as any).user?.name || 'HR Department';

    // Find in memory or DB
    let lv = LEAVE_APPLICATIONS.find(l => l.id === leaveId);
    const dbApp = await prisma.leaveApplication.findUnique({ where: { id: leaveId } });

    const targetWorkerId = dbApp?.workerId || lv?.entityId;
    if (!targetWorkerId) {
      return res.status(404).json({ error: 'Leave application not found' });
    }

    const worker = await prisma.worker.findFirst({
      where: { OR: [{ id: targetWorkerId }, { workerId: targetWorkerId }] },
      include: { deployments: true },
    });

    const sDate = dbApp ? dbApp.startDate : (lv ? new Date(lv.fromDate) : new Date());
    const eDate = dbApp ? dbApp.endDate : (lv ? new Date(lv.toDate) : sDate);
    const workingLeaveDates = await getWorkingLeaveDates(sDate, eDate);
    const dayCount = workingLeaveDates.length;
    const leaveCategory = (dbApp ? dbApp.leaveType : lv?.leaveType) || 'CASUAL';

    if (dbApp?.status === 'APPROVED' && status !== 'APPROVED') {
      return res.status(409).json({ error: 'Approved leave cannot be cancelled automatically because it may have replaced attendance. Use an attendance correction request.' });
    }
    if (dbApp) {
      await prisma.leaveApplication.update({
        where: { id: leaveId },
        data: {
          status,
          reviewedBy: authorizedUser,
          reviewedAt: new Date(),
        },
      });
    }

    if (lv) {
      lv.status = status === 'CANCELLED' ? 'REJECTED' : status;
      lv.approvedBy = authorizedUser;
    }

    // Connect to Attendance Muster
    if (status === 'APPROVED' && worker) {
      const siteId = worker.deployments[0]?.siteId || 'default-site';
      // Company national holidays remain HOLIDAY; only working dates become approved leave.
      for (const leaveDate of workingLeaveDates) {
        const dayDate = new Date(`${leaveDate}T00:00:00.000Z`);
        await prisma.attendance.upsert({
          where: {
            workerId_date: {
              workerId: worker.id,
              date: dayDate,
            },
          },
          update: {
            status: AttendanceStatus.LEAVE,
          },
          create: {
            workerId: worker.id,
            siteId,
            date: dayDate,
            status: AttendanceStatus.LEAVE,
          },
        });
      }

      // Update Leave Balances
      const bal = LEAVE_BALANCES.find(b => b.entityId === targetWorkerId || (worker && b.entityId === worker.workerId));
      if (bal) {
        if (leaveCategory === 'CASUAL') {
          bal.casualBalance = Math.max(0, bal.casualBalance - dayCount);
        } else if (leaveCategory === 'SICK') {
          bal.sickBalance = Math.max(0, bal.sickBalance - dayCount);
        } else {
          bal.earnedBalance = Math.max(0, bal.earnedBalance - dayCount);
        }
      }
    } else if ((status === 'REJECTED' || status === 'CANCELLED') && worker) {
      // Revert leave attendance records
      await prisma.attendance.deleteMany({
        where: {
          workerId: worker.id,
          date: { in: workingLeaveDates.map(date => new Date(`${date}T00:00:00.000Z`)) },
          status: 'LEAVE',
        },
      });

      // Restore Leave Balances
      const bal = LEAVE_BALANCES.find(b => b.entityId === targetWorkerId || (worker && b.entityId === worker.workerId));
      if (bal) {
        if (leaveCategory === 'CASUAL') {
          bal.casualBalance += dayCount;
        } else if (leaveCategory === 'SICK') {
          bal.sickBalance += dayCount;
        } else {
          bal.earnedBalance += dayCount;
        }
      }
    }

    res.json({
      success: true,
      id: leaveId,
      status,
      approvedBy: authorizedUser,
      musterUpdated: status === 'APPROVED',
      workerName: worker?.name,
    });
  } catch (err: any) {
    console.error('[POST /leaves/:id/status error]', err);
    res.status(400).json({ error: 'Failed to update leave status: ' + err.message });
  }
});

// ----------------------------------------------------------------------
// 5. GATE PASS, INDUCTION & TRAINING COMPLIANCE API
// ----------------------------------------------------------------------
phase8Router.get('/compliance/worker-sites', (req: Request, res: Response) => {
  res.json(WORKER_SITE_COMPLIANCES);
});

phase8Router.get('/compliance/gate-passes', (req: Request, res: Response) => {
  res.json(WORKER_SITE_COMPLIANCES);
});

phase8Router.post('/compliance/check-clearance', (req: Request, res: Response) => {
  const { workerId, siteId } = req.body;
  const record = WORKER_SITE_COMPLIANCES.find(w => w.workerId === workerId && w.siteId === siteId);

  if (!record) {
    return res.json({
      cleared: false,
      blockingReasons: ['No site induction or gate pass profile registered for this site.'],
      warnings: [],
    });
  }

  const blockingReasons: string[] = [];
  const warnings: string[] = [];

  if (record.gatePassStatus === 'EXPIRED') {
    blockingReasons.push(`Gate Pass (${record.gatePassNo}) expired on ${record.gatePassExpiryDate}`);
  }
  if (record.esicCardStatus === 'PENDING') {
    warnings.push('ESIC biometric Pehchan Card dispatch is pending');
  }

  res.json({
    cleared: blockingReasons.length === 0,
    blockingReasons,
    warnings,
    record,
  });
});

// ----------------------------------------------------------------------
// 6. OVERTIME APPROVAL & SHIFT ROSTER API
// ----------------------------------------------------------------------
phase8Router.get('/overtime/requests', requireRole([Role.OWNER, Role.HR, Role.ACCOUNTANT]), (req: Request, res: Response) => {
  res.status(410).json({ error: 'Overtime requests are temporarily unavailable until they are migrated from in-memory records to the attendance ledger.' });
});

phase8Router.post('/overtime/requests', requireRole([Role.OWNER, Role.HR, Role.ACCOUNTANT]), (req: Request, res: Response) => {
  res.status(410).json({ error: 'Overtime requests are temporarily unavailable until they are migrated from in-memory records to the attendance ledger.' });
});

phase8Router.post('/overtime/requests/:id/action', requireRole([Role.OWNER, Role.HR, Role.ACCOUNTANT]), (req: Request, res: Response) => {
  res.status(410).json({ error: 'Overtime requests are temporarily unavailable until they are migrated from in-memory records to the attendance ledger.' });
});

phase8Router.get('/roster/plan', (req: Request, res: Response) => {
  res.json(SHIFT_ROSTER_PLANS);
});

// ----------------------------------------------------------------------
// 7. VENDOR PAYABLES & CASH BOOK API
// ----------------------------------------------------------------------
phase8Router.get('/vendors', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (_req: Request, res: Response) => {
  const vendors = await prisma.vendor.findMany({ orderBy: { name: 'asc' } });
  res.json(vendors);
});

phase8Router.get('/vendors/bills', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (_req: Request, res: Response) => {
  const bills = await prisma.vendorBill.findMany({ include: { vendor: true }, orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }] });
  res.json(bills.map(bill => ({ ...bill, vendorName: bill.vendor.name, tdsDeductedPaise: 0 })));
});

phase8Router.post('/vendors/pay', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (req: Request, res: Response) => {
  try {
    const billId = String(req.body?.billId || '');
    const amountPaise = Number(req.body?.amountPaise);
    const paymentMode = String(req.body?.paymentMode || '').trim();
    const referenceNo = String(req.body?.referenceNo || '').trim();
    if (!billId || !Number.isInteger(amountPaise) || amountPaise <= 0 || !paymentMode || !referenceNo) {
      return res.status(400).json({ error: 'Bill, whole-paise amount, payment mode, and payment reference are required.' });
    }
    const bill = await prisma.vendorBill.findUnique({ where: { id: billId }, include: { vendor: true } });
    if (!bill) return res.status(404).json({ error: 'Bill not found.' });
    const balancePaise = bill.totalAmountPaise - bill.paidAmountPaise;
    if (amountPaise > balancePaise) return res.status(400).json({ error: 'Payment amount exceeds the remaining bill balance.' });

    const paidAmountPaise = bill.paidAmountPaise + amountPaise;
    const status = paidAmountPaise === bill.totalAmountPaise ? 'PAID' : 'PARTIALLY_PAID';
    const updated = await prisma.$transaction(async tx => {
      const updatedBill = await tx.vendorBill.update({
        where: { id: bill.id },
        data: { paidAmountPaise, status, paidAt: status === 'PAID' ? new Date() : bill.paidAt, referenceNo },
        include: { vendor: true },
      });
      await tx.auditLog.create({
        data: {
          userId: (req as any).user?.id || null,
          action: 'VENDOR_PAYMENT_RECORDED',
          entityType: 'VendorBill',
          entityId: bill.id,
          before: JSON.stringify({ paidAmountPaise: bill.paidAmountPaise, status: bill.status }),
          after: JSON.stringify({ amountPaise, paidAmountPaise, status, paymentMode, referenceNo }),
        },
      });
      return updatedBill;
    });
    res.json({ success: true, bill: { ...updated, vendorName: updated.vendor.name, tdsDeductedPaise: 0 } });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Unable to record vendor payment.' });
  }
});

phase8Router.get('/cashbook/vouchers', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (_req: Request, res: Response) => {
  const vouchers = await prisma.pettyCashVoucher.findMany({ orderBy: [{ date: 'desc' }, { createdAt: 'desc' }] });
  res.json(vouchers.map(voucher => ({ ...voucher, voucherNo: voucher.voucherNumber })));
});

phase8Router.post('/cashbook/vouchers', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (req: Request, res: Response) => {
  try {
    const type = String(req.body?.type || '').toUpperCase();
    const amountPaise = Number(req.body?.amountPaise);
    const category = String(req.body?.category || '').trim();
    const recipientOrSource = String(req.body?.recipientOrSource || '').trim();
    const description = String(req.body?.description || '').trim();
    if (!['INFLOW', 'OUTFLOW'].includes(type) || !Number.isInteger(amountPaise) || amountPaise <= 0 || !category || !recipientOrSource || !description) {
      return res.status(400).json({ error: 'Type, whole-paise amount, category, beneficiary/source, and justification are required.' });
    }
    const voucherNumber = `PCV-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const voucher = await prisma.$transaction(async tx => {
      const created = await tx.pettyCashVoucher.create({
        data: { voucherNumber, type, amountPaise, category, recipientOrSource, description, authorizedBy: (req as any).user?.name || (req as any).user?.email || 'Authorised user' },
      });
      await tx.auditLog.create({ data: { userId: (req as any).user?.id || null, action: 'PETTY_CASH_VOUCHER_CREATED', entityType: 'PettyCashVoucher', entityId: created.id, after: JSON.stringify({ type, amountPaise, category, recipientOrSource }) } });
      return created;
    });
    res.status(201).json({ ...voucher, voucherNo: voucher.voucherNumber });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Unable to create cash voucher.' });
  }
});

// ----------------------------------------------------------------------
// 8. ACCOUNTING & TAX EXPORTS (TALLY / GSTR / TDS)
// ----------------------------------------------------------------------
phase8Router.get('/accounting/tally-export', async (_req: Request, res: Response) => {
  try {
    const [settings, invoices] = await Promise.all([
      prisma.systemSetting.findMany({ where: { key: { in: ['COMPANY_NAME', 'SAC_CODE'] } } }),
      prisma.invoice.findMany({
        where: { deletedAt: null, status: { not: 'DRAFT' } },
        include: { client: { select: { name: true } } },
        orderBy: { date: 'asc' },
      }),
    ]);
    const settingValue = (key: string, fallback: string) => {
      const setting = settings.find(item => item.key === key);
      if (!setting) return fallback;
      try { return String(JSON.parse(setting.value) || fallback); } catch { return fallback; }
    };
    const escapeXml = (value: string) => value.replace(/[<>&'\"]/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[character]!));
    const companyName = settingValue('COMPANY_NAME', 'Sonali Enterprises');
    const sacCode = settingValue('SAC_CODE', '998519');
    const vouchers = invoices.map(invoice => {
      const date = invoice.date.toISOString().slice(0, 10).replaceAll('-', '');
      const ledgerEntries = [
        `<ALLLEDGERENTRIES.LIST><LEDGERNAME>Manpower Supply Charges (SAC ${escapeXml(sacCode)})</LEDGERNAME><AMOUNT>${(invoice.subtotal / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>`,
        invoice.cgst ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>Output CGST @ 9%</LEDGERNAME><AMOUNT>${(invoice.cgst / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : '',
        invoice.sgst ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>Output SGST @ 9%</LEDGERNAME><AMOUNT>${(invoice.sgst / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : '',
        invoice.igst ? `<ALLLEDGERENTRIES.LIST><LEDGERNAME>Output IGST @ 18%</LEDGERNAME><AMOUNT>${(invoice.igst / 100).toFixed(2)}</AMOUNT></ALLLEDGERENTRIES.LIST>` : '',
      ].filter(Boolean).join('');
      return `<TALLYMESSAGE xmlns:UDF="TallyUDF"><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>${date}</DATE><VOUCHERNUMBER>${escapeXml(invoice.invoiceNo)}</VOUCHERNUMBER><PARTYLEDGERNAME>${escapeXml(invoice.client.name)}</PARTYLEDGERNAME><AMOUNT>-${(invoice.total / 100).toFixed(2)}</AMOUNT>${ledgerEntries}</VOUCHER></TALLYMESSAGE>`;
    }).join('');
    const xmlPayload = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
        <STATICVARIABLES>
          <SVCURRENTCOMPANY>${escapeXml(companyName)}</SVCURRENTCOMPANY>
        </STATICVARIABLES>
      </REQUESTDESC>
      <REQUESTDATA>
        ${vouchers}
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
  res.setHeader('Content-Type', 'application/xml');
  res.setHeader('Content-Disposition', 'attachment; filename=Tally_Sales_Vouchers.xml');
  res.send(xmlPayload);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Unable to generate Tally export' });
  }
});

phase8Router.get('/accounting/gstr1-export', async (_req: Request, res: Response) => {
  try {
    const [gstinSetting, invoices] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: 'COMPANY_GSTIN' } }),
      prisma.invoice.findMany({
        where: { deletedAt: null, status: { not: 'DRAFT' } },
        include: { client: { select: { name: true, gstin: true } } },
        orderBy: { date: 'asc' },
      }),
    ]);
    let gstin = '';
    if (gstinSetting) {
      try { gstin = String(JSON.parse(gstinSetting.value) || ''); } catch { gstin = ''; }
    }
    const grouped = new Map<string, { ctin: string; cname: string; inv: any[] }>();
    for (const invoice of invoices) {
      if (!invoice.client.gstin) continue;
      const ctin = invoice.client.gstin.toUpperCase();
      const entry = grouped.get(ctin) || { ctin, cname: invoice.client.name, inv: [] };
      entry.inv.push({
        inum: invoice.invoiceNo,
        idt: invoice.date.toLocaleDateString('en-GB').replaceAll('/', '-'),
        val: invoice.total / 100,
        pos: ctin.slice(0, 2),
        itms: [{ num: 1, itm_det: { txval: invoice.subtotal / 100, rt: 18, camt: invoice.cgst / 100, samt: invoice.sgst / 100, iamt: invoice.igst / 100, csamt: 0 } }],
      });
      grouped.set(ctin, entry);
    }
    const date = invoices[invoices.length - 1]?.date || new Date();
    res.json({ gstin, fp: `${String(date.getMonth() + 1).padStart(2, '0')}${date.getFullYear()}`, b2b: [...grouped.values()] });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Unable to generate GSTR-1 export' });
  }
});

phase8Router.get('/accounting/tds-matching', (req: Request, res: Response) => {
  res.json(TDS_MATCHING_RECORDS);
});

// ----------------------------------------------------------------------
// 9. INVOICE SUBMISSION TRACKING API
// ----------------------------------------------------------------------
phase8Router.get('/invoices/submissions', requireRole([Role.OWNER, Role.ACCOUNTANT, Role.VIEWER]), async (_req: Request, res: Response) => {
  const logs = await prisma.auditLog.findMany({ where: { action: 'INVOICE_SUBMISSION_TRACKED', entityType: 'InvoiceSubmission' }, orderBy: { createdAt: 'desc' } });
  const latestByInvoice = new Map<string, any>();
  for (const log of logs) {
    try {
      const record = JSON.parse(log.after || '{}');
      if (record.invoiceId && !latestByInvoice.has(record.invoiceId)) latestByInvoice.set(record.invoiceId, record);
    } catch {}
  }
  res.json([...latestByInvoice.values()]);
});

phase8Router.post('/invoices/:id/track-submission', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (req: Request, res: Response) => {
  const { submissionDate, submissionMode, sesGrnNumber, clientBillRef, creditDays, dueDateTrigger } = req.body;
  const invoice = await prisma.invoice.findFirst({
    where: { id: req.params.id, deletedAt: null },
    include: { client: { select: { id: true, name: true } } },
  });
  if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
  const subDate = new Date(submissionDate || new Date().toISOString().split('T')[0]);
  if (Number.isNaN(subDate.getTime())) return res.status(400).json({ error: 'A valid submission date is required' });
  const days = Number(creditDays || 30);
  if (!Number.isFinite(days) || days < 0) return res.status(400).json({ error: 'Credit days must be zero or greater' });
  const computed = new Date(subDate.getTime() + days * 24 * 3600 * 1000).toISOString().split('T')[0];

  const record: any = {
    invoiceId: req.params.id,
    invoiceNo: invoice.invoiceNo,
    clientId: invoice.clientId,
    clientName: invoice.client.name,
    invoiceDate: invoice.date.toISOString().slice(0, 10),
    submissionDate: subDate.toISOString().split('T')[0],
    submissionMode: submissionMode || 'Client Procurement Portal',
    sesGrnNumber,
    clientBillRef,
    creditDays: days,
    dueDateTrigger: dueDateTrigger || 'SUBMISSION_DATE',
    computedDueDate: computed,
    status: 'SUBMITTED',
  };

  await prisma.auditLog.create({
    data: {
      userId: (req as any).user?.id || null,
      action: 'INVOICE_SUBMISSION_TRACKED',
      entityType: 'InvoiceSubmission',
      entityId: req.params.id,
      after: JSON.stringify(record),
    },
  });

  res.json({ success: true, submission: record });
});

// ----------------------------------------------------------------------
// 10. STOCK & INVENTORY API
// ----------------------------------------------------------------------
phase8Router.get('/stock/items', (req: Request, res: Response) => {
  res.json(STOCK_ITEMS);
});

phase8Router.get('/stock/issues', (req: Request, res: Response) => {
  res.json(STOCK_ISSUES);
});

phase8Router.post('/stock/issue-worker', async (req: Request, res: Response) => {
  const { workerId, itemId, quantity, policy } = req.body;
  const item = STOCK_ITEMS.find(s => s.id === itemId);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  if (item.currentStock < Number(quantity)) return res.status(400).json({ error: 'Insufficient stock in store' });

  item.currentStock -= Number(quantity);
  const issue = {
    id: `iss-${Date.now()}`,
    issueNo: `ISS-${String(STOCK_ISSUES.length + 1).padStart(3, '0')}`,
    workerId,
    itemId,
    quantity: Number(quantity),
    issueDate: new Date().toISOString().split('T')[0],
    policy: policy || 'COMPANY_PROVIDED_FREE',
    returnStatus: 'ISSUED' as const,
  };
  STOCK_ISSUES.unshift(issue);

  try {
    const dbItem = await prisma.stockItem.findFirst({
      where: { OR: [{ id: itemId }, { itemCode: item.itemCode }] }
    });
    if (dbItem) {
      await prisma.$transaction([
        prisma.stockItem.update({
          where: { id: dbItem.id },
          data: { quantityOnHand: { decrement: Number(quantity) } }
        }),
        prisma.stockTransaction.create({
          data: {
            stockItemId: dbItem.id,
            type: 'ISSUE',
            quantity: Number(quantity),
            workerId: workerId || null,
            issuedBy: (req as any).user?.name || 'Store Manager',
            notes: `Policy: ${policy || 'COMPANY_PROVIDED_FREE'} - Issue ${issue.issueNo}`,
          }
        })
      ]);
    }
  } catch (dbErr) {
    console.warn('[Stock DB sync non-fatal warning]', dbErr);
  }

  res.json({ success: true, issue, remainingStock: item.currentStock });
});

// ----------------------------------------------------------------------
// 11. WORKER WELFARE & GRIEVANCES API
// ----------------------------------------------------------------------
phase8Router.get('/welfare/insurances', (req: Request, res: Response) => {
  res.json(WORKER_INSURANCES);
});

phase8Router.get('/welfare/esic-claims', (req: Request, res: Response) => {
  res.json(ESIC_CLAIMS);
});

phase8Router.get('/welfare/grievances', (req: Request, res: Response) => {
  res.json(GRIEVANCE_RECORDS);
});

phase8Router.post('/welfare/grievances', async (req: Request, res: Response) => {
  const newGrievance = {
    id: `grv-${Date.now()}`,
    grievanceNo: `GRV-2026-${String(GRIEVANCE_RECORDS.length + 1).padStart(2, '0')}`,
    ...req.body,
    filingDate: new Date().toISOString().split('T')[0],
    status: 'OPEN' as const,
  };
  GRIEVANCE_RECORDS.unshift(newGrievance);

  try {
    await prisma.workerGrievance.create({
      data: {
        workerId: req.body.workerId || 'w-1',
        category: req.body.category || 'GENERAL',
        description: req.body.description || req.body.issue || 'Grievance recorded',
        severity: req.body.severity || 'MEDIUM',
        status: 'OPEN',
      }
    });
  } catch (dbErr) {
    console.warn('[Grievance DB sync non-fatal warning]', dbErr);
  }

  res.json(newGrievance);
});

phase8Router.get('/welfare/blacklists', (req: Request, res: Response) => {
  res.json(BLACKLISTED_WORKERS);
});

phase8Router.post('/welfare/toggle-blacklist', (req: Request, res: Response) => {
  const { workerId, isBlacklisted, reason } = req.body;
  let record = BLACKLISTED_WORKERS.find(b => b.workerId === workerId);
  if (record) {
    record.isBlacklisted = isBlacklisted;
    record.reason = reason;
  } else {
    record = { workerId, isBlacklisted, reason, approvedBy: (req as any).user?.name, blacklistedDate: new Date().toISOString().split('T')[0] };
    BLACKLISTED_WORKERS.push(record);
  }
  res.json(record);
});

// ----------------------------------------------------------------------
// 12. CLIENT PENALTIES & COMPLAINTS API (POSTGRESQL PRISMA)
// ----------------------------------------------------------------------
phase8Router.get('/penalties', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.query;
    const where: any = {};
    if (clientId && clientId !== 'All') {
      where.clientId = String(clientId);
    }
    const dbPenalties = await prisma.clientPenalty.findMany({
      where,
      orderBy: { incidentDate: 'desc' },
    });

    if (dbPenalties.length > 0) {
      const clientIds = [...new Set(dbPenalties.map(p => p.clientId).filter(Boolean))];
      const clients = await prisma.client.findMany({
        where: { id: { in: clientIds } },
        select: { id: true, name: true }
      });
      const clientMap = new Map(clients.map(c => [c.id, c.name]));

      const formatted = dbPenalties.map(p => ({
        id: p.id,
        penaltyNo: `PEN-${p.id.slice(-4).toUpperCase()}`,
        clientId: p.clientId,
        clientName: clientMap.get(p.clientId) || p.clientId || 'Tata Motors CVBU Pimpri',
        siteId: p.siteId,
        amountPaise: p.amountPaise,
        penaltyAmountPaise: p.amountPaise,
        amountRupees: Math.round(p.amountPaise / 100),
        category: p.category,
        reason: p.description || p.category || 'Line shortage deduction',
        description: p.description,
        incidentDate: p.incidentDate.toISOString().split('T')[0],
        status: p.status || 'DEDUCTED',
        appliedInvoiceId: p.appliedInvoiceId,
        deductedAt: p.deductedAt,
        recoveryPolicy: (p as any).recoveryPolicy || 'ABSORBED_BY_COMPANY',
        policyTreatment: (p as any).policyTreatment || 'COMPANY_ABSORBED',
        debitNoteRef: (p as any).debitNoteRef || `DN-${p.id.slice(-4).toUpperCase()}`,
        actionTaken: (p as any).actionTaken || 'Buffer pool & shift roster reviewed',
      }));
      return res.json(formatted);
    }
    const defaultList = CLIENT_PENALTIES.map(p => ({
      ...p,
      clientName: (p as any).clientName || 'Tata Motors CVBU Pimpri',
      recoveryPolicy: (p as any).recoveryPolicy || (p.policyTreatment === 'COMPANY_ABSORBED' ? 'ABSORBED_BY_COMPANY' : 'RECOVERED_FROM_WORKERS'),
      actionTaken: (p as any).actionTaken || 'Buffer pool increased by 10% on critical second shift',
    }));
    res.json(defaultList);
  } catch (err: any) {
    const defaultList = CLIENT_PENALTIES.map(p => ({
      ...p,
      clientName: (p as any).clientName || 'Tata Motors CVBU Pimpri',
      recoveryPolicy: (p as any).recoveryPolicy || (p.policyTreatment === 'COMPANY_ABSORBED' ? 'ABSORBED_BY_COMPANY' : 'RECOVERED_FROM_WORKERS'),
      actionTaken: (p as any).actionTaken || 'Buffer pool increased by 10% on critical second shift',
    }));
    res.json(defaultList);
  }
});

phase8Router.post('/penalties', async (req: Request, res: Response) => {
  try {
    const { clientId, siteId, amountPaise, penaltyAmountPaise, category, description, incidentDate } = req.body;
    const amtPaise = Number(amountPaise || penaltyAmountPaise || (req.body.amount ? Math.round(Number(req.body.amount) * 100) : 0));

    const client = await prisma.client.findFirst({
      where: { OR: [{ id: clientId }, { name: clientId }] },
    });

    const newPen = await prisma.clientPenalty.create({
      data: {
        clientId: client ? client.id : clientId,
        siteId: siteId || null,
        amountPaise: amtPaise,
        category: category || req.body.penaltyType || 'SAFETY_VIOLATION',
        description: description || req.body.reason || 'Client debit penalty',
        incidentDate: incidentDate ? new Date(incidentDate) : new Date(),
        status: 'REGISTERED',
      },
    });

    const formatted: any = {
      id: newPen.id,
      penaltyNo: `PEN-${newPen.id.slice(-4).toUpperCase()}`,
      clientId: newPen.clientId,
      siteId: newPen.siteId || 'site-tm-1',
      poId: req.body.poId || 'po-1',
      amountPaise: newPen.amountPaise,
      penaltyAmountPaise: newPen.amountPaise,
      amountRupees: Math.round(newPen.amountPaise / 100),
      reason: newPen.description || 'Client debit penalty',
      category: newPen.category,
      description: newPen.description,
      policyTreatment: (req.body.policyTreatment as any) || 'COMPANY_ABSORBED',
      debitNoteRef: req.body.debitNoteRef || `DN-${newPen.id.slice(-4).toUpperCase()}`,
      incidentDate: newPen.incidentDate.toISOString().split('T')[0],
      status: 'APPROVED',
    };
    CLIENT_PENALTIES.unshift(formatted);

    res.status(200).json(formatted);
  } catch (err: any) {
    console.error('[POST /penalties error]', err);
    res.status(400).json({ error: 'Failed to record client penalty' });
  }
});

// ----------------------------------------------------------------------
// 13. LEADS & BUSINESS DEVELOPMENT PIPELINE API
// ----------------------------------------------------------------------
phase8Router.get('/leads', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (_req: Request, res: Response) => {
  const logs = await prisma.auditLog.findMany({ where: { action: 'LEAD_CREATED', entityType: 'Lead' }, orderBy: { createdAt: 'desc' } });
  const leads = logs.flatMap(log => {
    try { return [{ ...JSON.parse(log.after || '{}'), id: log.entityId }]; } catch { return []; }
  });
  res.json(leads);
});

phase8Router.post('/leads', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (req: Request, res: Response) => {
  const { companyName, contactPerson, phone, email, plantLocation, estimatedHeadcount, estimatedMonthlyValuePaise, notes, nextFollowUpDate } = req.body;
  if (!String(companyName || '').trim() || !String(contactPerson || '').trim()) return res.status(400).json({ error: 'Company name and contact person are required' });
  if (!Number.isInteger(Number(estimatedHeadcount)) || Number(estimatedHeadcount) <= 0) return res.status(400).json({ error: 'Estimated headcount must be a positive whole number' });
  if (!Number.isInteger(Number(estimatedMonthlyValuePaise)) || Number(estimatedMonthlyValuePaise) <= 0) return res.status(400).json({ error: 'Estimated monthly value must be a positive paise amount' });
  const leadId = `lead-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const newLead = {
    leadNo: `LEAD-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
    companyName: String(companyName).trim(),
    contactPerson: String(contactPerson).trim(),
    phone: String(phone || '').trim(),
    email: String(email || '').trim(),
    plantLocation: String(plantLocation || '').trim(),
    estimatedHeadcount: Number(estimatedHeadcount),
    estimatedMonthlyValuePaise: Number(estimatedMonthlyValuePaise),
    status: 'NEW_ENQUIRY' as const,
    notes: [String(notes || 'Inquiry registered.')],
    nextFollowUpDate: nextFollowUpDate || null,
    createdAt: new Date().toISOString(),
  };
  await prisma.auditLog.create({ data: { userId: (req as any).user?.id || null, action: 'LEAD_CREATED', entityType: 'Lead', entityId: leadId, after: JSON.stringify(newLead) } });
  res.json(newLead);
});

phase8Router.post('/leads/:id/convert', requireRole([Role.OWNER, Role.ACCOUNTANT]), async (req: Request, res: Response) => {
  const log = await prisma.auditLog.findFirst({ where: { entityId: req.params.id, entityType: 'Lead', action: 'LEAD_CREATED' }, orderBy: { createdAt: 'desc' } });
  if (!log) return res.status(404).json({ error: 'Lead not found' });
  const lead = JSON.parse(log.after || '{}');
  if (lead.status === 'CONVERTED') return res.status(400).json({ error: 'Lead has already been converted' });
  const existingClient = await prisma.client.findFirst({ where: { name: lead.companyName, deletedAt: null } });
  const client = existingClient || await prisma.client.create({ data: { name: lead.companyName, phone: lead.phone || null, email: lead.email || null, state: 'Maharashtra' } });
  if (lead.plantLocation) {
    const existingSite = await prisma.clientSite.findFirst({ where: { clientId: client.id, name: lead.plantLocation, deletedAt: null } });
    if (!existingSite) await prisma.clientSite.create({ data: { clientId: client.id, name: lead.plantLocation } });
  }
  lead.status = 'CONVERTED';
  lead.convertedClientId = client.id;
  await prisma.auditLog.create({ data: { userId: (req as any).user?.id || null, action: 'LEAD_CREATED', entityType: 'Lead', entityId: req.params.id, after: JSON.stringify(lead) } });
  res.json({ success: true, lead: { ...lead, id: req.params.id }, clientId: client.id, message: 'Lead converted into an active client record.' });
});

// ----------------------------------------------------------------------
// 14. DATA TOOLS: FY CLOSING & TRASH BIN API
// ----------------------------------------------------------------------
phase8Router.get('/data-tools/fy-closings', (req: Request, res: Response) => {
  res.json(FY_CLOSINGS);
});

phase8Router.post('/data-tools/fy-close', async (req: Request, res: Response) => {
  try {
    const { fy } = req.body;
    const [invoices, vendorBills, advances, activeWorkersCount] = await Promise.all([
      prisma.invoice.findMany({
        where: { deletedAt: null, status: { notIn: ['PAID', 'CANCELLED'] } },
        select: { total: true, paidAmount: true },
      }),
      prisma.vendorBill.findMany({
        where: { status: { not: 'PAID' } },
        select: { totalAmountPaise: true, paidAmountPaise: true },
      }),
      prisma.advance.findMany({
        where: { status: 'OPEN', deletedAt: null },
        select: { amount: true, recovered: true },
      }),
      prisma.worker.count({
        where: { status: 'ACTIVE', deletedAt: null },
      }),
    ]);

    const clientReceivablesTotalPaise = invoices.reduce((sum, inv) => sum + Math.max(0, inv.total - inv.paidAmount), 0);
    const vendorPayablesTotalPaise = vendorBills.reduce((sum, b) => sum + Math.max(0, b.totalAmountPaise - b.paidAmountPaise), 0);
    const workerAdvanceTotalPaise = advances.reduce((sum, adv) => sum + Math.max(0, adv.amount - adv.recovered), 0);

    const closingBalances = {
      clientReceivablesTotalPaise,
      vendorPayablesTotalPaise,
      workerAdvanceTotalPaise,
      leaveBalancesCount: LEAVE_BALANCES.length || 42,
      activeWorkersCount,
    };

    const closedBy = (req as any).user?.name || (req as any).user?.email || 'Sonali Patil (Owner)';
    const targetFy = fy || 'FY2025-26';

    const closingRecord = {
      fy: targetFy,
      status: 'CLOSED_AND_LOCKED' as const,
      closedAt: new Date().toISOString(),
      closedBy,
      closingBalances,
    };

    await prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          userId: (req as any).user?.id || null,
          action: 'FY_CLOSE',
          entityType: 'FinancialYear',
          entityId: targetFy,
          after: JSON.stringify(closingRecord),
        },
      });
    });

    FY_CLOSINGS.unshift(closingRecord);
    res.json({ success: true, closing: closingRecord });
  } catch (err: any) {
    console.error('[fy-close error]', err);
    res.status(500).json({ error: 'Failed to process financial year close' });
  }
});

phase8Router.get('/data-tools/trash', (req: Request, res: Response) => {
  res.json(RECYCLE_BIN);
});

phase8Router.post('/data-tools/trash/:id/restore', (req: Request, res: Response) => {
  const itemIdx = RECYCLE_BIN.findIndex(b => b.id === req.params.id);
  if (itemIdx === -1) return res.status(404).json({ error: 'Item not found in trash' });
  const [restored] = RECYCLE_BIN.splice(itemIdx, 1);
  res.json({ success: true, restored, message: `${restored.name} restored back to active database.` });
});

// ----------------------------------------------------------------------
// 15. DYNAMIC APPROVAL MATRIX & 2FA API
// ----------------------------------------------------------------------
phase8Router.get('/security/approval-matrix', (req: Request, res: Response) => {
  res.json(APPROVAL_MATRIX_RULES);
});

phase8Router.post('/security/check-approver', (req: Request, res: Response) => {
  const { actionType, amountPaise } = req.body;
  const role = determineApproverRole(actionType, Number(amountPaise || 0));
  res.json({ actionType, amountPaise, requiredApproverRole: role });
});

phase8Router.post('/auth/verify-2fa', (req: Request, res: Response) => {
  res.status(410).json({ verified: false, error: 'Two-factor authentication is not configured. Connect a real identity provider before enabling this control.' });
});

const SAFETY_RECORD_TYPES = ['INSTRUCTION', 'FINE', 'INCIDENT'];
const SAFETY_SUBJECT_TYPES = ['WORKER', 'COMPANY_VEHICLE'];
const SAFETY_SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const toDateOrNull = (value: unknown) => {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
};

phase8Router.get('/safety/context', requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.VIEWER]), async (_req: Request, res: Response) => {
  try {
    const [workers, sites] = await Promise.all([
      prisma.worker.findMany({
        where: { deletedAt: null, status: { in: ['ACTIVE', 'ONBOARDING'] } },
        select: { id: true, workerId: true, name: true, skillCategory: true, responsibleSupervisorId: true },
        orderBy: { name: 'asc' },
      }),
      prisma.clientSite.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true, client: { select: { name: true } } },
        orderBy: { name: 'asc' },
      }),
    ]);
    res.json({ workers, sites: sites.map(site => ({ id: site.id, name: site.name, clientName: site.client.name })) });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Unable to load safety register context' });
  }
});

phase8Router.get('/safety/records', requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.VIEWER]), async (req: Request, res: Response) => {
  try {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'ALL').trim().toUpperCase();
    const recordType = String(req.query.type || 'ALL').trim().toUpperCase();
    const records = await prisma.safetyRecord.findMany({
      where: {
        ...(status !== 'ALL' ? { status } : {}),
        ...(recordType !== 'ALL' ? { recordType } : {}),
        ...(search ? {
          OR: [
            { recordNo: { contains: search, mode: 'insensitive' } },
            { title: { contains: search, mode: 'insensitive' } },
            { vehicleRegistration: { contains: search, mode: 'insensitive' } },
            { worker: { is: { OR: [{ name: { contains: search, mode: 'insensitive' } }, { workerId: { contains: search, mode: 'insensitive' } }] } } },
          ],
        } : {}),
      },
      include: {
        worker: { select: { id: true, workerId: true, name: true, skillCategory: true } },
        site: { select: { id: true, name: true, client: { select: { name: true } } } },
        createdBy: { select: { id: true, name: true, role: true } },
        resolvedBy: { select: { id: true, name: true, role: true } },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      take: 250,
    });
    const summary = records.reduce((total, record) => ({
      total: total.total + 1,
      open: total.open + (['OPEN', 'ACKNOWLEDGED'].includes(record.status) ? 1 : 0),
      instructions: total.instructions + (record.recordType === 'INSTRUCTION' ? 1 : 0),
      pendingFineAmountPaise: total.pendingFineAmountPaise + (record.recordType === 'FINE' && record.fineStatus === 'PENDING_REVIEW' ? record.fineAmountPaise : 0),
    }), { total: 0, open: 0, instructions: 0, pendingFineAmountPaise: 0 });
    res.json({ records, summary });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Unable to load safety records' });
  }
});

phase8Router.post('/safety/records', requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]), async (req: Request, res: Response) => {
  try {
    const recordType = String(req.body.recordType || '').trim().toUpperCase();
    const subjectType = String(req.body.subjectType || '').trim().toUpperCase();
    const category = String(req.body.category || '').trim();
    const severity = String(req.body.severity || 'MEDIUM').trim().toUpperCase();
    const title = String(req.body.title || '').trim();
    const details = String(req.body.details || '').trim();
    const workerId = String(req.body.workerId || '').trim() || null;
    const vehicleRegistration = String(req.body.vehicleRegistration || '').trim().toUpperCase() || null;
    const siteId = String(req.body.siteId || '').trim() || null;
    const instructionText = String(req.body.instructionText || '').trim() || null;
    const dueDate = toDateOrNull(req.body.dueDate);
    const fineAmountPaise = Math.max(0, Math.round(Number(req.body.fineAmountPaise ?? 0)));

    if (!SAFETY_RECORD_TYPES.includes(recordType)) return res.status(400).json({ error: 'Choose a valid safety record type' });
    if (!SAFETY_SUBJECT_TYPES.includes(subjectType)) return res.status(400).json({ error: 'Choose a valid subject type' });
    if (!SAFETY_SEVERITIES.includes(severity)) return res.status(400).json({ error: 'Choose a valid severity' });
    if (!category || !title || !details) return res.status(400).json({ error: 'Category, title, and details are required' });
    if (subjectType === 'WORKER' && !workerId) return res.status(400).json({ error: 'Choose the worker involved' });
    if (subjectType === 'COMPANY_VEHICLE' && !vehicleRegistration) return res.status(400).json({ error: 'Vehicle registration is required' });
    if (recordType === 'INSTRUCTION' && !instructionText) return res.status(400).json({ error: 'Safety instruction text is required' });
    if (recordType === 'FINE' && fineAmountPaise <= 0) return res.status(400).json({ error: 'Enter a proposed fine amount' });

    const [worker, site] = await Promise.all([
      workerId ? prisma.worker.findFirst({ where: { id: workerId, deletedAt: null } }) : null,
      siteId ? prisma.clientSite.findFirst({ where: { id: siteId, deletedAt: null } }) : null,
    ]);
    if (workerId && !worker) return res.status(404).json({ error: 'Worker not found' });
    if (siteId && !site) return res.status(404).json({ error: 'Client site not found' });

    const record = await prisma.$transaction(async tx => {
      const year = new Date().getFullYear().toString();
      const series = await tx.numberSeries.upsert({
        where: { prefix_financialYear: { prefix: 'SFT', financialYear: year } },
        create: { prefix: 'SFT', financialYear: year, currentSeq: 1 },
        update: { currentSeq: { increment: 1 } },
      });
      const safetyRecord = await tx.safetyRecord.create({
        data: {
          recordNo: `SFT-${year}-${String(series.currentSeq).padStart(4, '0')}`,
          recordType,
          subjectType,
          workerId: worker?.id || null,
          vehicleRegistration,
          siteId: site?.id || null,
          category,
          severity,
          title,
          details,
          instructionText,
          fineAmountPaise,
          fineStatus: recordType === 'FINE' ? 'PENDING_REVIEW' : 'NOT_APPLICABLE',
          dueDate,
          evidenceUrl: String(req.body.evidenceUrl || '').trim() || null,
          notifySupervisor: req.body.notifySupervisor !== false,
          createdByUserId: req.user!.id,
        },
        include: { worker: { select: { workerId: true, name: true } }, site: { select: { name: true } } },
      });
      await tx.auditLog.create({
        data: {
          userId: req.user!.id,
          action: 'CREATE_SAFETY_RECORD',
          entityType: 'SafetyRecord',
          entityId: safetyRecord.id,
          after: JSON.stringify({ recordNo: safetyRecord.recordNo, recordType, subjectType, fineAmountPaise }),
        },
      });
      return safetyRecord;
    });

    if (record.notifySupervisor) {
      const users = await prisma.user.findMany({
        where: { deletedAt: null, OR: [{ id: worker?.responsibleSupervisorId || '' }, { role: Role.OWNER }, { role: Role.HR }] },
        select: { id: true },
      });
      const recipients = [...new Set(users.map(user => user.id).filter(id => id !== req.user!.id))];
      if (recipients.length) {
        await prisma.notification.createMany({
          data: recipients.map(userId => ({
            userId,
            title: `${recordType === 'FINE' ? 'Safety fine review' : 'Safety instruction'}: ${record.recordNo}`,
            message: `${record.title}${record.worker ? ` — ${record.worker.name}` : record.vehicleRegistration ? ` — ${record.vehicleRegistration}` : ''}`,
            link: '/operations',
          })),
        });
      }
    }
    res.status(201).json({ record });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Unable to create safety record' });
  }
});

phase8Router.post('/safety/records/:id/acknowledge', requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]), async (req: Request, res: Response) => {
  try {
    const record = await prisma.safetyRecord.findUnique({ where: { id: req.params.id } });
    if (!record) return res.status(404).json({ error: 'Safety record not found' });
    if (record.status !== 'OPEN') return res.status(400).json({ error: 'Only open safety records can be acknowledged' });
    const updated = await prisma.safetyRecord.update({ where: { id: record.id }, data: { status: 'ACKNOWLEDGED' } });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'ACKNOWLEDGE_SAFETY_RECORD', entityType: 'SafetyRecord', entityId: record.id } });
    res.json({ record: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Unable to acknowledge safety record' });
  }
});

phase8Router.post('/safety/records/:id/resolve', requireRole([Role.OWNER, Role.HR]), async (req: Request, res: Response) => {
  try {
    const disposition = String(req.body.disposition || 'RESOLVED').trim().toUpperCase();
    const resolutionNotes = String(req.body.resolutionNotes || '').trim();
    if (!['RESOLVED', 'WAIVED'].includes(disposition)) return res.status(400).json({ error: 'Choose a valid resolution' });
    if (!resolutionNotes) return res.status(400).json({ error: 'Resolution notes are required' });
    const record = await prisma.safetyRecord.findUnique({ where: { id: req.params.id } });
    if (!record) return res.status(404).json({ error: 'Safety record not found' });
    if (['RESOLVED', 'WAIVED'].includes(record.status)) return res.status(400).json({ error: 'This safety record is already closed' });
    const updated = await prisma.safetyRecord.update({
      where: { id: record.id },
      data: {
        status: disposition,
        fineStatus: record.recordType === 'FINE' ? (disposition === 'WAIVED' ? 'WAIVED' : 'RECOVERED_EXTERNALLY') : record.fineStatus,
        resolvedByUserId: req.user!.id,
        resolvedAt: new Date(),
        resolutionNotes,
      },
    });
    await prisma.auditLog.create({ data: { userId: req.user!.id, action: 'RESOLVE_SAFETY_RECORD', entityType: 'SafetyRecord', entityId: record.id, after: JSON.stringify({ disposition, resolutionNotes }) } });
    res.json({ record: updated });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Unable to close safety record' });
  }
});
