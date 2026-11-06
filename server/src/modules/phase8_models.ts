// ======================================================================
// SONALI ENTERPRISES ERP - PHASE 8 BUSINESS FUNCTIONS DATA MODELS & ENGINES
// ======================================================================

export type BillingModelType = 'FIXED_DAILY' | 'COST_PLUS' | 'PER_HOUR' | 'PER_UNIT_LUMP_SUM';

// ----------------------------------------------------------------------
// 1. BILLING MODELS ENGINE
// ----------------------------------------------------------------------
export interface BillingLineConfig {
  billingModel: BillingModelType;
  fixedDailyRatePaise?: number;
  // Cost Plus parameters
  dailyWagePaise?: number;
  costPlusAdminPercent?: number;      // e.g. 10%
  costPlusAdminFixedPaise?: number;   // e.g. ₹50/day
  // Per hour / Per unit
  hourlyRatePaise?: number;
  unitRatePaise?: number;
}

export function calculateBillingAmount(
  config: BillingLineConfig,
  daysWorked: number,
  hoursWorked: number = 0,
  unitsProduced: number = 0
): {
  totalPaise: number;
  breakdown: {
    wagesPaise: number;
    pfEmployerPaise: number;
    esiEmployerPaise: number;
    bonusProvisionPaise: number;
    adminChargePaise: number;
    hourlyOrUnitPaise: number;
  };
} {
  switch (config.billingModel) {
    case 'FIXED_DAILY': {
      const rate = config.fixedDailyRatePaise || 70000;
      const totalPaise = Math.round(daysWorked * rate);
      return {
        totalPaise,
        breakdown: { wagesPaise: totalPaise, pfEmployerPaise: 0, esiEmployerPaise: 0, bonusProvisionPaise: 0, adminChargePaise: 0, hourlyOrUnitPaise: 0 }
      };
    }
    case 'COST_PLUS': {
      const dailyWage = config.dailyWagePaise || 50000;
      const wagesPaise = Math.round(daysWorked * dailyWage);
      const pfEmployerPaise = Math.round(wagesPaise * 0.12);        // 12% PF
      const esiEmployerPaise = Math.round(wagesPaise * 0.0325);     // 3.25% ESI
      const bonusProvisionPaise = Math.round(wagesPaise * 0.0833);  // 8.33% statutory bonus
      const baseCost = wagesPaise + pfEmployerPaise + esiEmployerPaise + bonusProvisionPaise;

      let adminChargePaise = 0;
      if (config.costPlusAdminPercent) {
        adminChargePaise = Math.round(baseCost * (config.costPlusAdminPercent / 100));
      } else if (config.costPlusAdminFixedPaise) {
        adminChargePaise = Math.round(daysWorked * config.costPlusAdminFixedPaise);
      } else {
        adminChargePaise = Math.round(baseCost * 0.10); // default 10% admin fee
      }

      const totalPaise = baseCost + adminChargePaise;
      return {
        totalPaise,
        breakdown: { wagesPaise, pfEmployerPaise, esiEmployerPaise, bonusProvisionPaise, adminChargePaise, hourlyOrUnitPaise: 0 }
      };
    }
    case 'PER_HOUR': {
      const rate = config.hourlyRatePaise || 9000; // e.g. ₹90/hr
      const totalPaise = Math.round(hoursWorked * rate);
      return {
        totalPaise,
        breakdown: { wagesPaise: 0, pfEmployerPaise: 0, esiEmployerPaise: 0, bonusProvisionPaise: 0, adminChargePaise: 0, hourlyOrUnitPaise: totalPaise }
      };
    }
    case 'PER_UNIT_LUMP_SUM': {
      const rate = config.unitRatePaise || 1500; // e.g. ₹15/part
      const totalPaise = Math.round(unitsProduced * rate);
      return {
        totalPaise,
        breakdown: { wagesPaise: 0, pfEmployerPaise: 0, esiEmployerPaise: 0, bonusProvisionPaise: 0, adminChargePaise: 0, hourlyOrUnitPaise: totalPaise }
      };
    }
    default:
      return { totalPaise: 0, breakdown: { wagesPaise: 0, pfEmployerPaise: 0, esiEmployerPaise: 0, bonusProvisionPaise: 0, adminChargePaise: 0, hourlyOrUnitPaise: 0 } };
  }
}

// ----------------------------------------------------------------------
// 2. ARREARS & BULK REVISION ENGINE
// ----------------------------------------------------------------------
export interface BulkRevisionRecord {
  id: string;
  revisionNo: string;
  effectiveDate: string; // YYYY-MM-DD
  skillCategory: string;
  clientId?: string;
  siteId?: string;
  revisionType: 'PERCENTAGE' | 'FIXED_ADDITION';
  revisionValue: number; // e.g. 10 (for 10%) or 5000 (for ₹50/day in paise)
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  preview: {
    affectedWorkersCount: number;
    wageArrearsTotalPaise: number;
    billingArrearsTotalPaise: number;
    affectedMonths: string[];
  };
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export const BULK_REVISIONS: BulkRevisionRecord[] = [
  {
    id: 'rev-1',
    revisionNo: 'REV/2026/001',
    effectiveDate: '2026-01-01',
    skillCategory: 'Skilled Welder',
    clientId: 'client-1',
    siteId: 'site-tm-1',
    revisionType: 'PERCENTAGE',
    revisionValue: 8, // +8%
    status: 'APPROVED',
    preview: {
      affectedWorkersCount: 4,
      wageArrearsTotalPaise: 6240000,    // ₹62,400 wage arrears
      billingArrearsTotalPaise: 7800000, // ₹78,000 supplementary client bill
      affectedMonths: ['2026-01', '2026-02', '2026-03'],
    },
    approvedBy: 'Sonali Patil',
    approvedAt: '2026-04-05T10:00:00Z',
    createdAt: '2026-04-04T12:00:00Z',
  }
];

// Supplementary adjustments created by revisions
export interface ArrearAdjustment {
  id: string;
  revisionId: string;
  workerId: string;
  month: string;
  pastDaysWorked: number;
  wageArrearPaise: number;
  billingArrearPaise: number;
  appliedInSupplementaryRun: boolean;
}

export const ARREAR_ADJUSTMENTS: ArrearAdjustment[] = [
  { id: 'arr-1', revisionId: 'rev-1', workerId: 'w-1', month: '2026-03', pastDaysWorked: 26, wageArrearPaise: 1560000, billingArrearPaise: 1950000, appliedInSupplementaryRun: true },
  { id: 'arr-2', revisionId: 'rev-1', workerId: 'w-4', month: '2026-03', pastDaysWorked: 26, wageArrearPaise: 1560000, billingArrearPaise: 1950000, appliedInSupplementaryRun: true },
];

// ----------------------------------------------------------------------
// 3. INTERNAL STAFF HR MASTER
// ----------------------------------------------------------------------
export interface StaffMember {
  id: string;
  staffCode: string;
  name: string;
  phone: string;
  email: string;
  department: 'Office Management' | 'Plant Supervision' | 'Accounts & Billing' | 'Fleet & Transport';
  designation: string;
  monthlySalaryPaise: number;
  pfDeduction: boolean;
  esiDeduction: boolean;
  ptDeductionPaise: number;
  bankAccount: string;
  ifscCode: string;
  linkedUserId?: string;
  status: 'ACTIVE' | 'RESIGNED' | 'ON_LEAVE';
  joiningDate: string;
}

export const STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'st-1',
    staffCode: 'STF-001',
    name: 'Sachin Kulkarni',
    phone: '9822101010',
    email: 'sachin.ops@sonali.com',
    department: 'Plant Supervision',
    designation: 'Senior Plant Supervisor',
    monthlySalaryPaise: 3800000, // ₹38,000/mo
    pfDeduction: true,
    esiDeduction: false, // Above ESI ceiling
    ptDeductionPaise: 20000, // ₹200
    bankAccount: '998822110044',
    ifscCode: 'MAHB0000123',
    linkedUserId: 'usr-4',
    status: 'ACTIVE',
    joiningDate: '2024-06-01',
  },
  {
    id: 'st-2',
    staffCode: 'STF-002',
    name: 'Pooja Deshmukh',
    phone: '9822202020',
    email: 'pooja.acc@sonali.com',
    department: 'Accounts & Billing',
    designation: 'Senior Accountant',
    monthlySalaryPaise: 4200000, // ₹42,000/mo
    pfDeduction: true,
    esiDeduction: false,
    ptDeductionPaise: 20000,
    bankAccount: '112233445566',
    ifscCode: 'SBIN0001234',
    linkedUserId: 'usr-3',
    status: 'ACTIVE',
    joiningDate: '2023-11-15',
  },
  {
    id: 'st-3',
    staffCode: 'STF-003',
    name: 'Santosh Shirole',
    phone: '9822303030',
    email: 'santosh.driver@sonali.com',
    department: 'Fleet & Transport',
    designation: 'Operations Van Driver',
    monthlySalaryPaise: 2200000, // ₹22,000/mo
    pfDeduction: true,
    esiDeduction: true,
    ptDeductionPaise: 20000,
    bankAccount: '556677889900',
    ifscCode: 'MAHB0000123',
    status: 'ACTIVE',
    joiningDate: '2025-02-01',
  },
];

// ----------------------------------------------------------------------
// 4. LEAVE MANAGEMENT MASTER
// ----------------------------------------------------------------------
export type LeaveType = 'CASUAL' | 'SICK' | 'EARNED';

export interface LeaveBalance {
  entityType: 'WORKER' | 'STAFF';
  entityId: string;
  year: number;
  casualBalance: number;
  sickBalance: number;
  earnedBalance: number;
}

export const LEAVE_BALANCES: LeaveBalance[] = [
  { entityType: 'STAFF', entityId: 'st-1', year: 2026, casualBalance: 8, sickBalance: 6, earnedBalance: 14 },
  { entityType: 'STAFF', entityId: 'st-2', year: 2026, casualBalance: 10, sickBalance: 7, earnedBalance: 18 },
  { entityType: 'WORKER', entityId: 'w-1', year: 2026, casualBalance: 4, sickBalance: 5, earnedBalance: 10 },
  { entityType: 'WORKER', entityId: 'w-4', year: 2026, casualBalance: 6, sickBalance: 4, earnedBalance: 12 },
];

export interface LeaveApplication {
  id: string;
  entityType: 'WORKER' | 'STAFF';
  entityId: string;
  leaveType: LeaveType;
  fromDate: string;
  toDate: string;
  totalDays: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  createdAt: string;
}

export const LEAVE_APPLICATIONS: LeaveApplication[] = [
  {
    id: 'lv-1',
    entityType: 'STAFF',
    entityId: 'st-1',
    leaveType: 'CASUAL',
    fromDate: '2026-04-28',
    toDate: '2026-04-29',
    totalDays: 2,
    reason: 'Family wedding event in Kolhapur',
    status: 'APPROVED',
    approvedBy: 'Sonali Patil',
    createdAt: '2026-04-20T10:00:00Z',
  },
  {
    id: 'lv-2',
    entityType: 'WORKER',
    entityId: 'w-1',
    leaveType: 'SICK',
    fromDate: '2026-05-02',
    toDate: '2026-05-03',
    totalDays: 2,
    reason: 'Medical rest advised by physician',
    status: 'PENDING',
    createdAt: '2026-04-25T08:00:00Z',
  }
];

// ----------------------------------------------------------------------
// 5. GATE PASS, INDUCTION & TRAINING MASTER
// ----------------------------------------------------------------------
export interface WorkerSiteCompliance {
  id: string;
  workerId: string;
  siteId: string;
  gatePassNo: string;
  gatePassIssueDate: string;
  gatePassExpiryDate: string;
  gatePassStatus: 'VALID' | 'EXPIRED' | 'PENDING';
  safetyInductionDate: string;
  safetyTrainingValidity: string;
  esicCardStatus: 'GENERATED' | 'DISPATCHED' | 'PENDING';
  certificates: {
    name: string; // e.g. "TIG/MIG 6G Welding Certificate", "Overhead Crane Operator"
    certNo: string;
    validUntil: string;
    isValid: boolean;
  }[];
}

export const WORKER_SITE_COMPLIANCES: WorkerSiteCompliance[] = [
  {
    id: 'wsc-1',
    workerId: 'w-1', // Santosh Shinde
    siteId: 'site-tm-1',
    gatePassNo: 'TM-GP-8834',
    gatePassIssueDate: '2026-01-01',
    gatePassExpiryDate: '2026-12-31',
    gatePassStatus: 'VALID',
    safetyInductionDate: '2026-01-02',
    safetyTrainingValidity: '2027-01-02',
    esicCardStatus: 'DISPATCHED',
    certificates: [
      { name: 'TIG 6G Welder Certification (Boiler Board)', certNo: 'WLD-6G-2024', validUntil: '2027-06-30', isValid: true }
    ],
  },
  {
    id: 'wsc-2',
    workerId: 'w-3', // Anil Jadhav (Expired Gate Pass edge case!)
    siteId: 'site-tm-1',
    gatePassNo: 'TM-GP-5512',
    gatePassIssueDate: '2025-01-01',
    gatePassExpiryDate: '2026-01-01', // Expired!
    gatePassStatus: 'EXPIRED',
    safetyInductionDate: '2025-01-02',
    safetyTrainingValidity: '2026-01-02',
    esicCardStatus: 'PENDING',
    certificates: [],
  }
];

// ----------------------------------------------------------------------
// 6. OVERTIME APPROVAL & SHIFT ROSTER
// ----------------------------------------------------------------------
export interface OvertimeRequest {
  id: string;
  workerId: string;
  siteId: string;
  date: string;
  requestedHours: number;
  reason: string;
  requestedBy: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
  createdAt: string;
}

export const OVERTIME_REQUESTS: OvertimeRequest[] = [
  {
    id: 'ot-req-1',
    workerId: 'w-1',
    siteId: 'site-tm-1',
    date: '2026-04-20',
    requestedHours: 3,
    reason: 'Tata Motors paint-shop breakdown urgent rework',
    requestedBy: 'Kiran Supervisor',
    status: 'APPROVED',
    approvedBy: 'Sonali Patil',
    createdAt: '2026-04-20T17:00:00Z',
  },
  {
    id: 'ot-req-2',
    workerId: 'w-4',
    siteId: 'site-tm-1',
    date: '2026-04-21',
    requestedHours: 4,
    reason: 'Assembly line conveyor overtime clearance',
    requestedBy: 'Kiran Supervisor',
    status: 'PENDING',
    createdAt: '2026-04-21T16:30:00Z',
  }
];

export interface ShiftRosterPlan {
  id: string;
  siteId: string;
  date: string;
  workerId: string;
  shiftName: 'Morning (06:00-14:00)' | 'Evening (14:00-22:00)' | 'Night (22:00-06:00)' | 'General (08:30-17:00)';
  hasConflict: boolean;
  conflictDetails?: string;
}

export const SHIFT_ROSTER_PLANS: ShiftRosterPlan[] = [
  { id: 'rst-1', siteId: 'site-tm-1', date: '2026-05-01', workerId: 'w-1', shiftName: 'Morning (06:00-14:00)', hasConflict: false },
  { id: 'rst-2', siteId: 'site-tm-1', date: '2026-05-01', workerId: 'w-4', shiftName: 'General (08:30-17:00)', hasConflict: false },
  // Edge Case: Conflict detected (Double shift within 24h)
  { id: 'rst-3', siteId: 'site-tm-1', date: '2026-05-01', workerId: 'w-2', shiftName: 'Night (22:00-06:00)', hasConflict: true, conflictDetails: 'Rest period < 12 hrs from previous shift' },
];

// ----------------------------------------------------------------------
// 7. VENDOR PAYABLES & CASH BOOK
// ----------------------------------------------------------------------
export interface Vendor {
  id: string;
  name: string;
  category: 'Safety PPE' | 'Uniforms & Boots' | 'Transport & Fuel' | 'Hostel & Catering' | 'General Spares';
  gstin: string;
  phone: string;
  balancePayablePaise: number;
}

export const VENDORS: Vendor[] = [
  { id: 'v-1', name: 'SafeGuard Industrial Equipment Ltd', category: 'Safety PPE', gstin: '27AABCS9988D1Z2', phone: '9822445566', balancePayablePaise: 18500000 },
  { id: 'v-2', name: 'Pune StitchCraft Uniforms', category: 'Uniforms & Boots', gstin: '27AABCP1122D1Z8', phone: '9822556677', balancePayablePaise: 9400000 },
  { id: 'v-3', name: 'Shree Sai Fleet Transport Services', category: 'Transport & Fuel', gstin: '27AABCS3344D1Z5', phone: '9822667788', balancePayablePaise: 32000000 },
];

export interface VendorBill {
  id: string;
  billNo: string;
  vendorId: string;
  billDate: string;
  dueDate: string;
  totalAmountPaise: number;
  paidAmountPaise: number;
  status: 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';
}

export const VENDOR_BILLS: VendorBill[] = [
  { id: 'vb-1', billNo: 'SGE/2026/089', vendorId: 'v-1', billDate: '2026-03-20', dueDate: '2026-04-19', totalAmountPaise: 18500000, paidAmountPaise: 0, status: 'UNPAID' },
  { id: 'vb-2', billNo: 'PSC/2026/104', vendorId: 'v-2', billDate: '2026-04-01', dueDate: '2026-05-01', totalAmountPaise: 14400000, paidAmountPaise: 5000000, status: 'PARTIALLY_PAID' },
];

export interface PettyCashVoucher {
  id: string;
  voucherNo: string;
  date: string;
  type: 'CASH_IN' | 'CASH_OUT';
  category: 'Site Tea & Hospitality' | 'Emergency Medical Aid' | 'Vehicle Diesel' | 'Postage & Courier' | 'Tools Repair';
  amountPaise: number;
  paidToOrReceivedFrom: string;
  remarks: string;
}

export const PETTY_CASH_VOUCHERS: PettyCashVoucher[] = [
  { id: 'pcv-1', voucherNo: 'PCV-001', date: '2026-04-20', type: 'CASH_IN', category: 'Postage & Courier', amountPaise: 2000000, paidToOrReceivedFrom: 'Bank Cash Withdrawal', remarks: 'Replenished weekly site petty cash' },
  { id: 'pcv-2', voucherNo: 'PCV-002', date: '2026-04-21', type: 'CASH_OUT', category: 'Site Tea & Hospitality', amountPaise: 35000, paidToOrReceivedFrom: 'Ganesh Tea Stall', remarks: 'Supervisor & safety meeting snacks' },
  { id: 'pcv-3', voucherNo: 'PCV-003', date: '2026-04-22', type: 'CASH_OUT', category: 'Emergency Medical Aid', amountPaise: 120000, paidToOrReceivedFrom: 'MedPlus Chemist', remarks: 'First aid box replenishment' },
];

// ----------------------------------------------------------------------
// 8. ACCOUNTING & TAX EXPORTS (TALLY / GST / TDS)
// ----------------------------------------------------------------------
export interface TdsCertificateMatch {
  id: string;
  clientId: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  fy: string;
  certificateNo: string;
  booksTdsPaise: number;
  form26asTdsPaise: number;
  mismatchDiffPaise: number;
  status: 'MATCHED' | 'DISCREPANCY';
}

export const TDS_MATCHING_RECORDS: TdsCertificateMatch[] = [
  { id: 'tds-1', clientId: 'client-1', quarter: 'Q4', fy: '2025-26', certificateNo: 'TDS-TM-2025-Q4', booksTdsPaise: 174640, form26asTdsPaise: 174640, mismatchDiffPaise: 0, status: 'MATCHED' },
  { id: 'tds-2', clientId: 'client-2', quarter: 'Q4', fy: '2025-26', certificateNo: 'TDS-BF-2025-Q4', booksTdsPaise: 42480, form26asTdsPaise: 39000, mismatchDiffPaise: 3480, status: 'DISCREPANCY' },
];

// ----------------------------------------------------------------------
// 9. INVOICE SUBMISSION TRACKING
// ----------------------------------------------------------------------
export interface InvoiceSubmissionTracker {
  invoiceId: string;
  invoiceNo: string;
  clientId: string;
  invoiceDate: string;
  submissionDate?: string;
  submissionMode: 'Client Procurement Portal' | 'Physical Gate Inward' | 'Registered SpeedPost' | 'Email';
  sesGrnNumber?: string;
  clientBillRef?: string;
  creditDays: number; // e.g. 30 days
  dueDateTrigger: 'INVOICE_DATE' | 'SUBMISSION_DATE' | 'ACCEPTANCE_DATE';
  computedDueDate: string;
  status: 'SUBMITTED' | 'ACCEPTED_FOR_PAYMENT' | 'REJECTED' | 'PENDING_SUBMISSION';
  rejectionReason?: string;
}

export const INVOICE_SUBMISSION_RECORDS: InvoiceSubmissionTracker[] = [
  {
    invoiceId: 'inv-1',
    invoiceNo: 'INV/2026-27/0001',
    clientId: 'client-1',
    invoiceDate: '2026-04-01',
    submissionDate: '2026-04-03',
    submissionMode: 'Client Procurement Portal',
    sesGrnNumber: 'SES-TM-908234',
    clientBillRef: 'SAP-BL-7789',
    creditDays: 30,
    dueDateTrigger: 'SUBMISSION_DATE',
    computedDueDate: '2026-05-03', // 30 days from April 3
    status: 'ACCEPTED_FOR_PAYMENT',
  },
  {
    invoiceId: 'inv-2',
    invoiceNo: 'INV/2026-27/0002',
    clientId: 'client-2',
    invoiceDate: '2026-04-10',
    submissionDate: '2026-04-15',
    submissionMode: 'Physical Gate Inward',
    creditDays: 45,
    dueDateTrigger: 'SUBMISSION_DATE',
    computedDueDate: '2026-05-30',
    status: 'SUBMITTED',
  }
];

// ----------------------------------------------------------------------
// 10. STOCK & INVENTORY MASTER
// ----------------------------------------------------------------------
export interface StockItem {
  id: string;
  itemCode: string;
  name: string;
  category: 'Safety PPE' | 'Workforce Uniform' | 'Hand Tools' | 'ID & Badges';
  unit: 'Pieces' | 'Pairs' | 'Sets';
  currentStock: number;
  reorderLevel: number;
  costPerUnitPaise: number;
}

export const STOCK_ITEMS: StockItem[] = [
  { id: 'stk-1', itemCode: 'PPE-HLM-01', name: 'Industrial Safety Helmet (IS 2925 Yellow)', category: 'Safety PPE', unit: 'Pieces', currentStock: 35, reorderLevel: 20, costPerUnitPaise: 24000 },
  { id: 'stk-2', itemCode: 'PPE-SHO-02', name: 'Steel Toe Safety Shoes (Size 8 & 9)', category: 'Safety PPE', unit: 'Pairs', currentStock: 8, reorderLevel: 15, costPerUnitPaise: 68000 }, // Under reorder level!
  { id: 'stk-3', itemCode: 'UNF-JCK-03', name: 'High-Vis Industrial Boiler Suit with SE Logo', category: 'Workforce Uniform', unit: 'Sets', currentStock: 42, reorderLevel: 25, costPerUnitPaise: 55000 },
  { id: 'stk-4', itemCode: 'PPE-GLV-04', name: 'Heat Resistant Welding Leather Gloves', category: 'Safety PPE', unit: 'Pairs', currentStock: 50, reorderLevel: 30, costPerUnitPaise: 18000 },
];

export interface StockIssueRecord {
  id: string;
  issueNo: string;
  workerId: string;
  itemId: string;
  quantity: number;
  issueDate: string;
  policy: 'COMPANY_PROVIDED_FREE' | 'SALARY_DEDUCTION';
  returnStatus: 'ISSUED' | 'RETURNED';
}

export const STOCK_ISSUES: StockIssueRecord[] = [
  { id: 'iss-1', issueNo: 'ISS-001', workerId: 'w-1', itemId: 'stk-1', quantity: 1, issueDate: '2026-04-01', policy: 'COMPANY_PROVIDED_FREE', returnStatus: 'ISSUED' },
  { id: 'iss-2', issueNo: 'ISS-002', workerId: 'w-1', itemId: 'stk-2', quantity: 1, issueDate: '2026-04-01', policy: 'COMPANY_PROVIDED_FREE', returnStatus: 'ISSUED' },
  { id: 'iss-3', issueNo: 'ISS-003', workerId: 'w-4', itemId: 'stk-3', quantity: 2, issueDate: '2026-04-05', policy: 'COMPANY_PROVIDED_FREE', returnStatus: 'ISSUED' },
];

// ----------------------------------------------------------------------
// 11. WORKER WELFARE, CONDUCT & CONDUCT
// ----------------------------------------------------------------------
export interface WorkerInsuranceRecord {
  id: string;
  workerId: string;
  policyType: 'Group Personal Accident (GPA)' | 'Workmen Compensation (WC)';
  policyNo: string;
  coverageAmountPaise: number;
  validUntil: string;
}

export const WORKER_INSURANCES: WorkerInsuranceRecord[] = [
  { id: 'ins-1', workerId: 'w-1', policyType: 'Group Personal Accident (GPA)', policyNo: 'GPA-BAJAJ-88902', coverageAmountPaise: 50000000, validUntil: '2027-03-31' },
  { id: 'ins-2', workerId: 'w-4', policyType: 'Group Personal Accident (GPA)', policyNo: 'GPA-BAJAJ-88902', coverageAmountPaise: 50000000, validUntil: '2027-03-31' },
];

export interface EsicClaimRecord {
  id: string;
  claimNo: string;
  workerId: string;
  accidentDate: string;
  hospitalName: string;
  esicIpNo: string;
  claimStatus: 'FILED' | 'APPROVED' | 'DISBURSED' | 'REJECTED';
  disbursedAmountPaise: number;
}

export const ESIC_CLAIMS: EsicClaimRecord[] = [
  {
    id: 'clm-1',
    claimNo: 'ESIC-CLM-2026-01',
    workerId: 'w-2',
    accidentDate: '2026-03-12',
    hospitalName: 'ESIC Hospital Mohan Nagar, Chinchwad',
    esicIpNo: '3128904512',
    claimStatus: 'APPROVED',
    disbursedAmountPaise: 450000,
  }
];

export interface GrievanceRecord {
  id: string;
  grievanceNo: string;
  workerId: string;
  category: 'Wage Dispute' | 'Overtime Discrepancy' | 'Safety Gear Issue' | 'Hostel Facilities';
  details: string;
  filingDate: string;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED';
  resolutionNotes?: string;
}

export const GRIEVANCE_RECORDS: GrievanceRecord[] = [
  {
    id: 'grv-1',
    grievanceNo: 'GRV-2026-01',
    workerId: 'w-1',
    category: 'Overtime Discrepancy',
    details: 'Supervisor forgot to punch 2 hours OT on April 15 gate slip',
    filingDate: '2026-04-18',
    status: 'RESOLVED',
    resolutionNotes: 'Verified gate punch card and added 2 hours OT to April supplementary register.',
  }
];

// Blacklist indicator
export interface BlacklistRecord {
  workerId: string;
  isBlacklisted: boolean;
  reason?: string;
  approvedBy?: string;
  blacklistedDate?: string;
}

export const BLACKLISTED_WORKERS: BlacklistRecord[] = [
  { workerId: 'w-3', isBlacklisted: false },
  { workerId: 'w-99', isBlacklisted: true, reason: 'Repeated alcohol consumption on plant premises', approvedBy: 'Sonali Patil', blacklistedDate: '2026-02-14' },
];

// ----------------------------------------------------------------------
// 12. CLIENT PENALTIES & COMPLAINTS
// ----------------------------------------------------------------------
export interface ClientPenaltyRecord {
  id: string;
  penaltyNo: string;
  clientId: string;
  siteId: string;
  poId: string;
  penaltyAmountPaise: number;
  reason: string;
  policyTreatment: 'COMPANY_ABSORBED' | 'RECOVERED_FROM_WORKERS';
  debitNoteRef: string;
  status: 'PENDING_APPROVAL' | 'APPROVED';
}

export const CLIENT_PENALTIES: ClientPenaltyRecord[] = [
  {
    id: 'pen-1',
    penaltyNo: 'PEN-TM-001',
    clientId: 'client-1',
    siteId: 'site-tm-1',
    poId: 'po-1',
    penaltyAmountPaise: 1500000, // ₹15,000 penalty
    reason: 'Shortage of 2 welders on critical second shift on April 12',
    policyTreatment: 'COMPANY_ABSORBED',
    debitNoteRef: 'DN-TM-4412',
    status: 'APPROVED',
  }
];

// ----------------------------------------------------------------------
// 13. LEADS & BUSINESS DEVELOPMENT PIPELINE
// ----------------------------------------------------------------------
export interface LeadRecord {
  id: string;
  leadNo: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  source: 'Direct Client Inquiry' | 'Tender / GeM' | 'Vendor Referral' | 'Industrial Zone Field Visit';
  requirementDetails: string;
  estimatedHeadcount: number;
  estimatedMonthlyValuePaise: number;
  status: 'NEW_ENQUIRY' | 'SITE_SURVEY' | 'QUOTATION_SUBMITTED' | 'NEGOTIATION' | 'CONVERTED' | 'LOST';
  followUpDate: string;
  notes: string[];
  createdAt: string;
}

export const LEADS: LeadRecord[] = [
  {
    id: 'ld-1',
    leadNo: 'LEAD-2026-01',
    companyName: 'Mahindra CIE Automotive Ltd',
    contactPerson: 'Kailash Joshi (Procurement GM)',
    phone: '9822778899',
    email: 'kailash.j@mahindracie.com',
    source: 'Vendor Referral',
    requirementDetails: 'Requires 25 skilled press operators and CNC machine handlers for Chakan plant',
    estimatedHeadcount: 25,
    estimatedMonthlyValuePaise: 45000000, // ₹4.5 Lakhs/mo
    status: 'QUOTATION_SUBMITTED',
    followUpDate: '2026-05-02',
    notes: ['Initial plant visit conducted on April 14.', 'Quotation QT/2026-27/0004 submitted for review.'],
    createdAt: '2026-04-12T09:00:00Z',
  },
  {
    id: 'ld-2',
    leadNo: 'LEAD-2026-02',
    companyName: 'Kirloskar Pneumatic Co. Ltd',
    contactPerson: 'Sanjay Patwardhan',
    phone: '9822889900',
    email: 'sanjay.p@kirloskar.com',
    source: 'Direct Client Inquiry',
    requirementDetails: 'Warehouse material handling helpers (12 headcount) for Hadapsar facility',
    estimatedHeadcount: 12,
    estimatedMonthlyValuePaise: 18000000,
    status: 'SITE_SURVEY',
    followUpDate: '2026-05-05',
    notes: ['Site inspection scheduled for May 2nd.'],
    createdAt: '2026-04-18T11:00:00Z',
  }
];

// ----------------------------------------------------------------------
// 14. DATA TOOLS: FINANCIAL YEAR CLOSING & RECYCLE BIN
// ----------------------------------------------------------------------
export interface FinancialYearClosing {
  fy: string;
  status: 'OPEN' | 'CLOSED_AND_LOCKED';
  closedAt?: string;
  closedBy?: string;
  closingBalances: {
    clientReceivablesTotalPaise: number;
    vendorPayablesTotalPaise: number;
    workerAdvanceTotalPaise: number;
    leaveBalancesCount: number;
  };
}

export const FY_CLOSINGS: FinancialYearClosing[] = [
  {
    fy: '2025-26',
    status: 'CLOSED_AND_LOCKED',
    closedAt: '2026-04-01T00:00:00Z',
    closedBy: 'Sonali Patil',
    closingBalances: {
      clientReceivablesTotalPaise: 48900000,
      vendorPayablesTotalPaise: 32000000,
      workerAdvanceTotalPaise: 450000,
      leaveBalancesCount: 42,
    }
  },
  {
    fy: '2026-27',
    status: 'OPEN',
    closingBalances: {
      clientReceivablesTotalPaise: 0,
      vendorPayablesTotalPaise: 0,
      workerAdvanceTotalPaise: 0,
      leaveBalancesCount: 0,
    }
  }
];

export interface RecycleBinItem {
  id: string;
  entityType: 'WORKER' | 'CLIENT' | 'PURCHASE_ORDER' | 'QUOTATION';
  entityId: string;
  name: string;
  deletedAt: string;
  deletedBy: string;
  dataSnapshot: any;
}

export const RECYCLE_BIN: RecycleBinItem[] = [
  {
    id: 'bin-1',
    entityType: 'WORKER',
    entityId: 'w-del-9',
    name: 'Ganesh Shinde (Temporary Helper)',
    deletedAt: '2026-04-10T14:00:00Z',
    deletedBy: 'Rahul HR',
    dataSnapshot: { workerId: 'EMP-009', phone: '9822001122', skill: 'Unskilled' },
  }
];

// ----------------------------------------------------------------------
// 15. DYNAMIC APPROVAL MATRIX & 2FA CONFIG
// ----------------------------------------------------------------------
export interface ApprovalMatrixRule {
  id: string;
  actionType: 'QUOTATION' | 'PO_AMENDMENT' | 'LEAVE' | 'OVERTIME' | 'PENALTY_ABSORB' | 'BULK_REVISION' | 'ADVANCE';
  minAmountPaise: number;
  approverRole: 'OWNER' | 'ACCOUNTANT' | 'HR' | 'SUPERVISOR';
  escalationHours: number;
}

export const APPROVAL_MATRIX_RULES: ApprovalMatrixRule[] = [
  { id: 'amr-1', actionType: 'QUOTATION', minAmountPaise: 0, approverRole: 'OWNER', escalationHours: 48 },
  { id: 'amr-2', actionType: 'PO_AMENDMENT', minAmountPaise: 5000000, approverRole: 'OWNER', escalationHours: 24 },
  { id: 'amr-3', actionType: 'PO_AMENDMENT', minAmountPaise: 0, approverRole: 'ACCOUNTANT', escalationHours: 24 },
  { id: 'amr-4', actionType: 'LEAVE', minAmountPaise: 0, approverRole: 'HR', escalationHours: 24 },
  { id: 'amr-5', actionType: 'OVERTIME', minAmountPaise: 0, approverRole: 'OWNER', escalationHours: 12 },
  { id: 'amr-6', actionType: 'PENALTY_ABSORB', minAmountPaise: 0, approverRole: 'OWNER', escalationHours: 24 },
  { id: 'amr-7', actionType: 'BULK_REVISION', minAmountPaise: 0, approverRole: 'OWNER', escalationHours: 48 },
  { id: 'amr-8', actionType: 'ADVANCE', minAmountPaise: 0, approverRole: 'ACCOUNTANT', escalationHours: 24 },
];

export function determineApproverRole(actionType: ApprovalMatrixRule['actionType'], amountPaise: number = 0): string {
  const matchingRules = APPROVAL_MATRIX_RULES
    .filter(r => r.actionType === actionType && amountPaise >= r.minAmountPaise)
    .sort((a, b) => b.minAmountPaise - a.minAmountPaise);

  return matchingRules[0]?.approverRole || 'OWNER';
}
