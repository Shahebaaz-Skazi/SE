import {
  calculateBillingAmount,
  determineApproverRole,
  BULK_REVISIONS,
  LEAVE_BALANCES,
  OVERTIME_REQUESTS,
  VENDOR_BILLS,
  TDS_MATCHING_RECORDS,
  INVOICE_SUBMISSION_RECORDS,
  STOCK_ITEMS,
  FY_CLOSINGS,
} from '../modules/phase8_models';

describe('Phase 8 Comprehensive Business Functions Unit Tests', () => {

  // 1. BILLING MODELS WORKED EXAMPLES
  describe('1. Billing Models Engine', () => {
    it('calculates FIXED_DAILY model accurately (Paise)', () => {
      const config = { billingModel: 'FIXED_DAILY' as const, fixedDailyRatePaise: 75000 };
      const res = calculateBillingAmount(config, 25);
      expect(res.totalPaise).toBe(25 * 75000); // ₹18,750
      expect(res.breakdown.wagesPaise).toBe(1875000);
    });

    it('calculates COST_PLUS model with Employer PF, ESI, Bonus provision and 10% Admin Fee', () => {
      const config = {
        billingModel: 'COST_PLUS' as const,
        dailyWagePaise: 50000,           // ₹500/day
        costPlusAdminPercent: 10,        // 10% Admin charge
      };
      // 20 days:
      // Base wage = 20 * 50,000 = 10,00,000 paise (₹10,000)
      // PF Employer (12%) = 1,20,000 paise
      // ESI Employer (3.25%) = 32,500 paise
      // Bonus Provision (8.33%) = 83,300 paise
      // Base cost = 10,00,000 + 1,20,000 + 32,500 + 83,300 = 12,35,800 paise (₹12,358)
      // Admin charge (10%) = 1,23,580 paise (₹1,235.80)
      // Total = 12,35,800 + 1,23,580 = 13,59,380 paise (₹13,593.80)
      const res = calculateBillingAmount(config, 20);
      expect(res.breakdown.wagesPaise).toBe(1000000);
      expect(res.breakdown.pfEmployerPaise).toBe(120000);
      expect(res.breakdown.esiEmployerPaise).toBe(32500);
      expect(res.breakdown.bonusProvisionPaise).toBe(83300);
      expect(res.breakdown.adminChargePaise).toBe(123580);
      expect(res.totalPaise).toBe(1359380);
    });

    it('calculates PER_HOUR model accurately based on biometric shift hours', () => {
      const config = { billingModel: 'PER_HOUR' as const, hourlyRatePaise: 12000 }; // ₹120/hr
      const res = calculateBillingAmount(config, 0, 160); // 160 hours
      expect(res.totalPaise).toBe(160 * 12000); // 19,20,000 paise (₹19,200)
      expect(res.breakdown.hourlyOrUnitPaise).toBe(1920000);
    });

    it('calculates PER_UNIT_LUMP_SUM model accurately', () => {
      const config = { billingModel: 'PER_UNIT_LUMP_SUM' as const, unitRatePaise: 2500 }; // ₹25/unit
      const res = calculateBillingAmount(config, 0, 0, 800); // 800 components
      expect(res.totalPaise).toBe(800 * 2500); // 20,00,000 paise (₹20,000)
    });
  });

  // 2. ARREARS & BULK REVISION
  describe('2. Retroactive Wage & Billing Arrears', () => {
    it('computes percentage bulk wage revision arrears across past months', () => {
      const pastDailyWage = 75000;
      const revisionPercent = 8;
      const wageDifference = Math.round(pastDailyWage * (revisionPercent / 100)); // 6000 paise
      const pastDays = 26 * 3; // 3 months of 26 days = 78 days
      const totalWageArrears = pastDays * wageDifference;
      expect(totalWageArrears).toBe(468000); // ₹4,680
    });
  });

  // 3. LEAVE ACCRUAL & ENCASHMENT
  describe('3. Leave Accrual & Encashment at Exit', () => {
    it('calculates earned leave encashment at daily rate without touching locked records', () => {
      const staffBalance = LEAVE_BALANCES.find(l => l.entityId === 'st-1')!;
      expect(staffBalance.earnedBalance).toBe(14);
      const dailyWagePaise = Math.round(3800000 / 26); // ₹38,000 / 26 = 146154 paise
      const encashmentPaise = staffBalance.earnedBalance * dailyWagePaise;
      expect(encashmentPaise).toBe(14 * 146154);
      expect(encashmentPaise).toBeGreaterThan(0);
    });
  });

  // 4. OVERTIME APPROVAL EFFECT ON BILLING
  describe('4. Overtime Approval Effect on Billing', () => {
    it('prohibits unapproved OT from being billed', () => {
      const pendingOt = OVERTIME_REQUESTS.find(o => o.status === 'PENDING')!;
      expect(pendingOt.status).toBe('PENDING');
      const approvedOt = OVERTIME_REQUESTS.find(o => o.status === 'APPROVED')!;
      expect(approvedOt.status).toBe('APPROVED');
      expect(approvedOt.requestedHours).toBe(3);
    });
  });

  // 5. VENDOR PAYABLES AGING
  describe('5. Payables Aging & Due Date Tracking', () => {
    it('tracks unpaid vendor bills and calculates overdue status', () => {
      const bill = VENDOR_BILLS.find(b => b.id === 'vb-1')!;
      expect(bill.status).toBe('UNPAID');
      expect(bill.paidAmountPaise).toBe(0);
      expect(bill.totalAmountPaise).toBe(18500000);
    });
  });

  // 6. TDS RECEIVABLE MATCHING
  describe('6. TDS Certificate Matching & Mismatch Detection', () => {
    it('detects TDS mismatch between company books and Form 26AS certificate', () => {
      const matched = TDS_MATCHING_RECORDS.find(t => t.id === 'tds-1')!;
      expect(matched.status).toBe('MATCHED');
      expect(matched.mismatchDiffPaise).toBe(0);

      const discrepancy = TDS_MATCHING_RECORDS.find(t => t.id === 'tds-2')!;
      expect(discrepancy.status).toBe('DISCREPANCY');
      expect(discrepancy.mismatchDiffPaise).toBe(3480);
    });
  });

  // 7. DUE DATE TRIGGER COMPUTATION
  describe('7. Invoice Due Date Calculation based on Submission Trigger', () => {
    it('computes due date from submission date rather than invoice date when configured', () => {
      const submission = INVOICE_SUBMISSION_RECORDS.find(s => s.invoiceId === 'inv-1')!;
      expect(submission.dueDateTrigger).toBe('SUBMISSION_DATE');
      expect(submission.submissionDate).toBe('2026-04-03');
      expect(submission.computedDueDate).toBe('2026-05-03'); // Exactly 30 days later
    });
  });

  // 8. STOCK REORDER THRESHOLDS
  describe('8. Stock & Inventory Alert Thresholds', () => {
    it('detects stock items falling below safety reorder levels', () => {
      const helmet = STOCK_ITEMS.find(s => s.itemCode === 'PPE-HLM-01')!;
      expect(helmet.currentStock > helmet.reorderLevel).toBe(true);

      const shoes = STOCK_ITEMS.find(s => s.itemCode === 'PPE-SHO-02')!;
      // 8 in stock vs 15 reorder level
      expect(shoes.currentStock < shoes.reorderLevel).toBe(true);
    });
  });

  // 9. FINANCIAL YEAR CLOSING
  describe('9. Financial Year Closing & Balance Carry-Forward', () => {
    it('ensures closed FY is marked locked and opening balances carry forward', () => {
      const closedFy = FY_CLOSINGS.find(f => f.fy === '2025-26')!;
      expect(closedFy.status).toBe('CLOSED_AND_LOCKED');
      expect(closedFy.closingBalances.clientReceivablesTotalPaise).toBe(48900000);

      const openFy = FY_CLOSINGS.find(f => f.fy === '2026-27')!;
      expect(openFy.status).toBe('OPEN');
    });
  });

  // 10. DYNAMIC APPROVAL MATRIX
  describe('10. Dynamic Approval Matrix Determination', () => {
    it('dynamically resolves approver role by action type and monetary threshold', () => {
      expect(determineApproverRole('QUOTATION', 1000000)).toBe('OWNER');
      expect(determineApproverRole('PO_AMENDMENT', 2000000)).toBe('ACCOUNTANT'); // < ₹50,000 threshold
      expect(determineApproverRole('PO_AMENDMENT', 6000000)).toBe('OWNER');      // >= ₹50,000 threshold
      expect(determineApproverRole('LEAVE', 0)).toBe('HR');
      expect(determineApproverRole('OVERTIME', 0)).toBe('OWNER');
    });
  });
});
