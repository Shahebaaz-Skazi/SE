import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient, Role, WorkerStatus, POStatus, QuoteStatus, InvoiceStatus, AttendanceStatus, PayrollStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding PostgreSQL database: sonali_erp...');

  // Clean existing data in reverse order of foreign key dependencies
  await prisma.$transaction([
    prisma.selfServiceAccessLog.deleteMany(),
    prisma.selfServiceShareToken.deleteMany(),
    prisma.workerReplacementLog.deleteMany(),
    prisma.collectionFollowUp.deleteMany(),
    prisma.attendanceConflict.deleteMany(),
    prisma.reconciliationBatch.deleteMany(),
    prisma.ruleConfirmation.deleteMany(),
    prisma.importBatch.deleteMany(),
    prisma.statutoryRuleConfig.deleteMany(),
    prisma.scheduledJob.deleteMany(),
    prisma.task.deleteMany(),
    prisma.asset.deleteMany(),
    prisma.complianceDocument.deleteMany(),
    prisma.expense.deleteMany(),
    prisma.lead.deleteMany(),
    prisma.idempotencyKey.deleteMany(),
    prisma.staffPayslip.deleteMany(),
    prisma.pettyCashVoucher.deleteMany(),
    prisma.vendorBill.deleteMany(),
    prisma.vendor.deleteMany(),
    prisma.clientPenalty.deleteMany(),
    prisma.stockTransaction.deleteMany(),
    prisma.stockItem.deleteMany(),
    prisma.leaveApplication.deleteMany(),
    prisma.overtimeRequest.deleteMany(),
    prisma.workerGrievance.deleteMany(),
    prisma.gatePassInduction.deleteMany(),
    prisma.documentTemplate.deleteMany(),
    prisma.paymentReceipt.deleteMany(),
    prisma.invoiceLineItem.deleteMany(),
    prisma.invoice.deleteMany(),
    prisma.payrollLine.deleteMany(),
    prisma.payrollRun.deleteMany(),
    prisma.advanceRecovery.deleteMany(),
    prisma.advance.deleteMany(),
    prisma.attendanceCorrectionRequest.deleteMany(),
    prisma.attendanceMonthLock.deleteMany(),
    prisma.certifiedAttendance.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.deployment.deleteMany(),
    prisma.requirement.deleteMany(),
    prisma.purchaseOrder.deleteMany(),
    prisma.quotationLineItem.deleteMany(),
    prisma.quotation.deleteMany(),
    prisma.offboardingRecord.deleteMany(),
    prisma.kycChecklistConfig.deleteMany(),
    prisma.kycConsentRecord.deleteMany(),
    prisma.workerKycVerification.deleteMany(),
    prisma.workerDocument.deleteMany(),
    prisma.worker.deleteMany(),
    prisma.contractRate.deleteMany(),
    prisma.clientSite.deleteMany(),
    prisma.client.deleteMany(),
    prisma.approval.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.domainEvent.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.numberSeries.deleteMany(),
    prisma.systemSetting.deleteMany(),
    prisma.session.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // 1. Users
  const seedPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!seedPassword || seedPassword.length < 12) {
    throw new Error('SEED_ADMIN_PASSWORD must be configured with at least 12 characters before seeding');
  }
  const passwordHash = await bcrypt.hash(seedPassword, 12);
  const users = await prisma.$transaction([
    prisma.user.create({
      data: {
        id: 'usr-1-gmail',
        email: 'owner@gmail.com',
        passwordHash,
        name: 'Sonali Patil',
        role: Role.OWNER,
        assignedSites: JSON.stringify(['site-tm-1', 'site-tm-2', 'site-bf-1', 'site-mha-1', 'site-tx-1']),
      },
    }),
    prisma.user.create({
      data: {
        id: 'usr-3-gmail',
        email: 'accountant@gmail.com',
        passwordHash,
        name: 'Amit Accountant',
        role: Role.ACCOUNTANT,
        assignedSites: JSON.stringify([]),
      },
    }),
    prisma.user.create({
      data: {
        id: 'usr-2-gmail',
        email: 'hr@gmail.com',
        passwordHash,
        name: 'Rahul HR',
        role: Role.HR,
        assignedSites: JSON.stringify([]),
      },
    }),
    prisma.user.create({
      data: {
        id: 'usr-4-gmail',
        email: 'supervisor@gmail.com',
        passwordHash,
        name: 'Kiran Supervisor',
        role: Role.SUPERVISOR,
        assignedSites: JSON.stringify(['site-tm-1', 'site-tm-2']),
      },
    }),
    prisma.user.create({
      data: {
        id: 'usr-6-gmail',
        email: 'supervisor2@gmail.com',
        passwordHash,
        name: 'Sachin Supervisor',
        role: Role.SUPERVISOR,
        assignedSites: JSON.stringify(['site-tx-1', 'site-tx-2']),
      },
    }),
    prisma.user.create({
      data: {
        id: 'usr-7-gmail',
        email: 'recruiter@gmail.com',
        passwordHash,
        name: 'Priya Sharma',
        role: Role.HR,
        assignedSites: JSON.stringify(['site-tm-3']),
      },
    }),
  ]);

  // 2. System Settings
  const settingsData = [
    { key: 'COMPANY_NAME', value: '"Sonali Enterprises"' },
    { key: 'COMPANY_LEGAL_NAME', value: '"Pratik Ravindra Salvi"' },
    { key: 'COMPANY_GSTIN', value: '"27GFYPS8107D1ZR"' },
    { key: 'COMPANY_PAN', value: '"GFYPS8107D"' },
    { key: 'COMPANY_STATE', value: '"Maharashtra"' },
    { key: 'COMPANY_STATE_CODE', value: '"27"' },
    { key: 'COMPANY_ADDRESS', value: '"Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune, Maharashtra - 411062"' },
    { key: 'COMPANY_EMAIL', value: '"sonalient10@gmail.com"' },
    { key: 'COMPANY_PHONE', value: '"(020) 66305559"' },
    { key: 'PF_EMPLOYER_RATE', value: '12' },
    { key: 'PF_EMPLOYEE_RATE', value: '12' },
    { key: 'ESI_EMPLOYER_RATE', value: '3.25' },
    { key: 'ESI_EMPLOYEE_RATE', value: '0.75' },
    { key: 'OVERTIME_MULTIPLIER', value: '2' },
    { key: 'OVERTIME_MAX_HOURS_PER_DAY', value: '4' },
    { key: 'SAC_CODE', value: '"998519"' },
    { key: 'GST_RATE', value: '18' },
  ];

  for (const s of settingsData) {
    await prisma.systemSetting.create({
      data: {
        key: s.key,
        value: s.value,
        effectiveFrom: new Date('2024-04-01'),
      },
    });
  }

  // 3. Number Series
  await prisma.numberSeries.createMany({
    data: [
      { prefix: 'INV', financialYear: '2026-27', currentSeq: 5 },
      { prefix: 'QT', financialYear: '2026-27', currentSeq: 4 },
      { prefix: 'PV', financialYear: '2026-27', currentSeq: 12 },
    ],
  });

  // 4. Clients and Sites
  const clientTata = await prisma.client.create({
    data: {
      id: 'client-1',
      name: 'Tata Motors Passenger Vehicles Ltd',
      gstin: '27AAACT2727Q1ZW',
      state: 'Maharashtra',
      billingAddress: 'Pune Plant PCBU, Chikhali, Pune, Maharashtra 410501',
      rateCards: [
        { skillCategory: 'Unskilled Helper', minWagePaise: 45000, contractRatePaise: 55000 },
        { skillCategory: 'Semi-skilled Fitter', minWagePaise: 55000, contractRatePaise: 68000 },
        { skillCategory: 'Skilled Welder', minWagePaise: 65000, contractRatePaise: 82000 },
        { skillCategory: 'Quality Inspector', minWagePaise: 80000, contractRatePaise: 95000 },
        { skillCategory: 'Industrial Electrician', minWagePaise: 70000, contractRatePaise: 88000 },
      ],
      sites: {
        create: [
          { id: 'site-tm-1', name: 'Pune Plant PCBU - TCF/PDI', address: 'Pune Plant PCBU, Chikhali, Pune, Maharashtra 410501' },
          { id: 'site-tm-2', name: 'Chikhali Commercial Vehicle Depot', address: 'Chikhali, Pune' },
          { id: 'site-tm-3', name: 'Bhosari Component Assembly', address: 'Bhosari Industrial Estate, Pune' },
          { id: 'site-tm-4', name: 'Chakan Industrial Robot Bay 4', address: 'Chakan Phase II, Pune' },
        ],
      },
    },
  });

  const clientBharat = await prisma.client.create({
    data: {
      id: 'client-2',
      name: 'Bharat Forge Ltd',
      gstin: '24AAACB1234D1ZP', // Gujarat -> Inter-state IGST
      state: 'Gujarat',
      billingAddress: 'Mundra Special Economic Zone, Kutch, Gujarat 370421',
      phone: '+91 2838 255000',
      email: 'vendor-accounts@bharatforge.com',
      rateCards: [
        { skillCategory: 'Heavy Press Operator', minWagePaise: 75000, contractRatePaise: 95000 },
        { skillCategory: 'Precision Tool Fitter', minWagePaise: 60000, contractRatePaise: 78000 },
        { skillCategory: 'Quality Inspector', minWagePaise: 75000, contractRatePaise: 92000 },
      ],
      sites: {
        create: [
          { id: 'site-bf-1', name: 'Forging Shop Mundra', address: 'Plot 4, Mundra SEZ, Gujarat' },
          { id: 'site-bf-2', name: 'Heavy Press Division Baramati', address: 'Baramati MIDC, Maharashtra' },
        ],
      },
    },
  });

  await prisma.client.create({
    data: {
      id: 'client-axles-india',
      name: 'Axles India Ltd',
      gstin: '33AAACA3173D1ZB',
      state: 'Tamil Nadu',
      billingAddress: 'Vadamavandal Village, Nemendi PO, Cheyyar, Thiruvannamalai, Tamil Nadu - 604410',
      sites: {
        create: [
          { id: 'site-axles-pimpri', name: 'Pimpri Operations - D Block', address: 'Pimpri, Pune, Maharashtra' },
        ],
      },
    },
  });

  const clientMahindra = await prisma.client.create({
    data: {
      id: 'client-3',
      name: 'Mahindra Heavy Auto Ltd',
      gstin: '27AABCM5678E1Z9',
      state: 'Maharashtra',
      billingAddress: 'Chakan Plant Gateway, Pune, Maharashtra 410501',
      phone: '+91 2135 641000',
      email: 'purchase.chakan@mahindra.com',
      rateCards: [
        { skillCategory: 'CNC Operator', minWagePaise: 75000, contractRatePaise: 95000 },
        { skillCategory: 'Assembly Fitter', minWagePaise: 60000, contractRatePaise: 75000 },
        { skillCategory: 'Lathe Turner', minWagePaise: 58000, contractRatePaise: 72000 },
      ],
      sites: {
        create: [
          { id: 'site-mha-1', name: 'Chakan Assembly Plant 2', address: 'Chakan MIDC Phase 1, Pune' },
          { id: 'site-mha-2', name: 'Talegaon High-Tonnage Press Line', address: 'Talegaon Dabhade, Pune' },
        ],
      },
    },
  });

  const clientThermax = await prisma.client.create({
    data: {
      id: 'client-4',
      name: 'Thermax Ltd',
      gstin: '27AABCT9999F1Z3',
      state: 'Maharashtra',
      billingAddress: 'D-13 MIDC Industrial Area, Chinchwad, Pune 411019',
      phone: '+91 20 6612 2999',
      email: 'vendor-desk@thermaxglobal.com',
      rateCards: [
        { skillCategory: 'Pressure Welder', minWagePaise: 80000, contractRatePaise: 98000 },
        { skillCategory: 'Boiler Attendant', minWagePaise: 65000, contractRatePaise: 82000 },
        { skillCategory: 'HVAC Technician', minWagePaise: 70000, contractRatePaise: 88000 },
      ],
      sites: {
        create: [
          { id: 'site-tx-1', name: 'Bhosari Boiler & Heat Recovery Plant', address: 'MIDC Bhosari, Pune' },
          { id: 'site-tx-2', name: 'Chinchwad Clean Energy Systems', address: 'Chinchwad, Pune' },
        ],
      },
    },
  });

  // 5. Workers Generation (104 workers)
  const FIRST_NAMES = [
    'Santosh', 'Prakash', 'Anil', 'Rajesh', 'Suresh', 'Mahesh', 'Vinod', 'Dinesh', 'Amol', 'Ganesh',
    'Sandip', 'Manoj', 'Nitin', 'Ajay', 'Vijay', 'Rohit', 'Deepak', 'Prashant', 'Sachin', 'Ravindra',
    'Sunil', 'Ashok', 'Kailash', 'Sanjay', 'Vikas', 'Pramod', 'Avinash', 'Sambhaji', 'Pandurang', 'Tanaji',
    'Balasaheb', 'Dnyaneshwar', 'Tukaram', 'Maruti', 'Vitthal', 'Namdev', 'Baburao', 'Shankar', 'Narayan', 'Ramchandra',
    'Sudhir', 'Baban', 'Kiran', 'Satish', 'Subhash', 'Datta', 'Arun', 'Chandrakant', 'Bhagwan', 'Anand'
  ];
  const LAST_NAMES = [
    'Shinde', 'Gaikwad', 'Jadhav', 'Sharma', 'Kale', 'Patil', 'More', 'Bhosale', 'Deshmukh', 'Waghmare',
    'Salunkhe', 'Chavan', 'Rane', 'Kadam', 'Pawar', 'Jagtap', 'Jagdale', 'Thorat', 'Khandagale', 'Babar',
    'Mohite', 'Sawant', 'Suryavanshi', 'Kamble', 'Gholap', 'Gore', 'Ingale', 'Mane', 'Nikam', 'Lokhande',
    'Gawade', 'Tambe', 'Shelar', 'Karande', 'Bichukale', 'Dhumal', 'Ghadge', 'Kharat', 'Sonawane', 'Doke'
  ];
  const SKILLS = [
    { skill: 'Skilled Welder', dept: 'Maintenance', wage: 82000 },
    { skill: 'Semi-skilled Fitter', dept: 'Assembly', wage: 70000 },
    { skill: 'Industrial Electrician', dept: 'Electrical', wage: 85000 },
    { skill: 'CNC Operator', dept: 'Machining', wage: 92000 },
    { skill: 'Heavy Press Operator', dept: 'Fabrication', wage: 95000 },
    { skill: 'Quality Inspector', dept: 'Quality', wage: 90000 },
    { skill: 'Pressure Welder', dept: 'Fabrication', wage: 96000 },
    { skill: 'Boiler Attendant', dept: 'Maintenance', wage: 78000 },
    { skill: 'HVAC Technician', dept: 'Maintenance', wage: 86000 },
    { skill: 'Automotive Mechanic', dept: 'Assembly', wage: 84000 },
    { skill: 'Forklift Operator', dept: 'Logistics', wage: 80000 },
    { skill: 'Unskilled Helper', dept: 'General', wage: 54000 },
  ];

  const recruiterIds = ['usr-4-gmail', 'usr-2-gmail', 'usr-1-gmail', 'usr-6-gmail', 'usr-7-gmail'];
  const createdWorkers = [];

  for (let i = 1; i <= 104; i++) {
    const fn = FIRST_NAMES[(i - 1) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i - 1) % LAST_NAMES.length];
    const skillObj = SKILLS[(i - 1) % SKILLS.length];
    const recruiterId = recruiterIds[(i - 1) % recruiterIds.length];
    const workerId = `w-${i}`;
    const workerCode = `EMP-${String(i).padStart(3, '0')}`;
    const name = `${fn} ${ln}`;
    const phone = `98${String(10000000 + i).slice(-8)}`;

    let status: WorkerStatus = WorkerStatus.ACTIVE;
    let kycStatus = 'VERIFIED';
    if (i % 8 === 0) {
      kycStatus = 'PENDING';
      status = WorkerStatus.ONBOARDING;
    } else if (i % 13 === 0) {
      kycStatus = 'MANUAL_REVIEW';
    }

    const w = await prisma.worker.create({
      data: {
        id: workerId,
        workerId: workerCode,
        name,
        phone,
        dob: new Date('1992-06-15'),
        gender: 'Male',
        address: 'Chinchwad, Pune, Maharashtra',
        skillCategory: skillObj.skill,
        dailyWagePaise: skillObj.wage,
        department: skillObj.dept,
        recruitedByUserId: recruiterId,
        responsibleSupervisorId: recruiterId.includes('supervisor') ? recruiterId : 'usr-4-gmail',
        kycStatus,
        status,
        joiningDate: new Date('2024-01-15'),
      },
    });

    // Seed KYC Verification record
    await prisma.workerKycVerification.create({
      data: {
        workerId: w.id,
        documentType: 'AADHAAR',
        status: kycStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
        provider: 'UIDAI_OFFLINE_SECURE_QR',
        verificationMethod: 'UIDAI_SECURE_QR_SIGNED',
        maskedIdentifier: `XXXX-XXXX-${String(1000 + i).slice(-4)}`,
        verifiedFields: JSON.stringify({ name, dob: '1992-06-15', gender: 'Male', state: 'Maharashtra' }),
        verifiedAt: kycStatus === 'VERIFIED' ? new Date('2024-01-16') : null,
      },
    });

    await prisma.workerKycVerification.create({
      data: {
        workerId: w.id,
        documentType: 'BANK_ACCOUNT',
        status: kycStatus === 'VERIFIED' ? 'VERIFIED' : 'PENDING',
        provider: 'NPCI_PENNY_DROP_IMPS',
        verificationMethod: 'PENNY_DROP_IMPS',
        maskedIdentifier: `XXXXXX${String(2000 + i).slice(-4)}`,
        verifiedFields: JSON.stringify({ beneficiaryName: name, ifsc: 'SBIN0001234', bankName: 'State Bank of India' }),
        verifiedAt: kycStatus === 'VERIFIED' ? new Date('2024-01-16') : null,
      },
    });

    createdWorkers.push(w);
  }

  // 6. Quotations
  const quote1 = await prisma.quotation.create({
    data: {
      id: 'qt-2026-001',
      quotationNo: 'QT/2026-27/0001',
      clientId: clientTata.id,
      siteId: 'site-tm-1',
      status: QuoteStatus.APPROVED,
      validUntil: new Date('2026-12-31'),
      termsTemplate: 'Standard Automotive OEM Terms',
      subtotal: 58800000, // 5,88,000 INR
      cgstTotal: 5292000,
      sgstTotal: 5292000,
      igstTotal: 0,
      gstTotal: 10584000,
      grandTotal: 69384000,
      lineItems: {
        create: [
          { trade: 'Skilled Welder', headcount: 8, ratePerDayPaise: 82000, durationDays: 30, description: 'Chassis Line Welders', quantity: 8, rate: 82000, amount: 19680000 },
          { trade: 'Semi-skilled Fitter', headcount: 10, ratePerDayPaise: 68000, durationDays: 30, description: 'Assembly Fitters', quantity: 10, rate: 68000, amount: 20400000 },
          { trade: 'Unskilled Helper', headcount: 12, ratePerDayPaise: 52000, durationDays: 30, description: 'General Material Handlers', quantity: 12, rate: 52000, amount: 18720000 },
        ],
      },
    },
  });

  const quote2 = await prisma.quotation.create({
    data: {
      id: 'qt-2026-002',
      quotationNo: 'QT/2026-27/0002',
      clientId: clientMahindra.id,
      siteId: 'site-mha-1',
      status: QuoteStatus.PENDING_APPROVAL,
      validUntil: new Date('2026-12-31'),
      termsTemplate: 'Standard Heavy Industry Terms',
      subtotal: 34200000,
      cgstTotal: 3078000,
      sgstTotal: 3078000,
      igstTotal: 0,
      gstTotal: 6156000,
      grandTotal: 40356000,
      lineItems: {
        create: [
          { trade: 'CNC Operator', headcount: 6, ratePerDayPaise: 95000, durationDays: 30, description: 'CNC Machine Operators', quantity: 6, rate: 95000, amount: 17100000 },
          { trade: 'Assembly Fitter', headcount: 8, ratePerDayPaise: 75000, durationDays: 30, description: 'Powertrain Line Fitters', quantity: 8, rate: 75000, amount: 17100000 },
        ],
      },
    },
  });

  // 7. Purchase Orders & Requirements
  const po1 = await prisma.purchaseOrder.create({
    data: {
      id: 'po-tm-001',
      poNumber: 'PO-TM-2026-001',
      clientId: clientTata.id,
      siteId: 'site-tm-1',
      quotationId: quote1.id,
      startDate: new Date('2026-04-01'),
      endDate: new Date('2026-12-31'),
      totalValue: 120000000, // 12,00,000 INR
      consumedValue: 46800000,
      status: POStatus.IN_PROGRESS,
      lines: [
        { id: 'pol-1', skillCategory: 'Skilled Welder', headcountRequired: 8, headcountDeployed: 8, ratePerDayPaise: 82000 },
        { id: 'pol-2', skillCategory: 'Semi-skilled Fitter', headcountRequired: 10, headcountDeployed: 10, ratePerDayPaise: 68000 },
        { id: 'pol-3', skillCategory: 'Unskilled Helper', headcountRequired: 12, headcountDeployed: 8, ratePerDayPaise: 52000 },
      ],
      requirements: {
        create: [
          { clientId: clientTata.id, siteId: 'site-tm-1', skillCategory: 'Skilled Welder', headcount: 8, headcountFilled: 8, neededByDate: new Date('2026-04-01'), status: 'Filled' },
          { clientId: clientTata.id, siteId: 'site-tm-1', skillCategory: 'Semi-skilled Fitter', headcount: 10, headcountFilled: 10, neededByDate: new Date('2026-04-01'), status: 'Filled' },
          { clientId: clientTata.id, siteId: 'site-tm-1', skillCategory: 'Unskilled Helper', headcount: 12, headcountFilled: 8, neededByDate: new Date('2026-04-01'), status: 'Partly Filled' },
        ],
      },
    },
  });

  const po2 = await prisma.purchaseOrder.create({
    data: {
      id: 'po-mha-001',
      poNumber: 'PO-MHA-2026-002',
      clientId: clientMahindra.id,
      siteId: 'site-mha-1',
      startDate: new Date('2026-05-01'),
      endDate: new Date('2026-12-31'),
      totalValue: 80000000,
      consumedValue: 24000000,
      status: POStatus.IN_PROGRESS,
      lines: [
        { id: 'pol-m1', skillCategory: 'CNC Operator', headcountRequired: 6, headcountDeployed: 6, ratePerDayPaise: 95000 },
      ],
      requirements: {
        create: [
          { clientId: clientMahindra.id, siteId: 'site-mha-1', skillCategory: 'CNC Operator', headcount: 6, headcountFilled: 6, neededByDate: new Date('2026-05-01'), status: 'Filled' },
        ],
      },
    },
  });

  // 8. Deployments (Deploy first 32 active workers)
  const reqWelder = await prisma.requirement.findFirst({ where: { purchaseOrderId: po1.id, skillCategory: 'Skilled Welder' } });
  const reqFitter = await prisma.requirement.findFirst({ where: { purchaseOrderId: po1.id, skillCategory: 'Semi-skilled Fitter' } });
  const reqCnc = await prisma.requirement.findFirst({ where: { purchaseOrderId: po2.id } });

  // Deploy to Tata Motors Pimpri (site-tm-1)
  for (let i = 0; i < 8; i++) {
    await prisma.deployment.create({
      data: {
        id: `dep-tm-weld-${i + 1}`,
        requirementId: reqWelder!.id,
        purchaseOrderId: po1.id,
        workerId: createdWorkers[i].id,
        siteId: 'site-tm-1',
        shift: i % 2 === 0 ? 'Morning' : 'General',
        startDate: new Date('2026-04-01'),
        expectedReleaseDate: new Date('2026-12-31'),
        agreedDailyWagePaise: 82000,
        status: 'ACTIVE',
      },
    });
  }

  for (let i = 8; i < 18; i++) {
    await prisma.deployment.create({
      data: {
        id: `dep-tm-fit-${i + 1}`,
        requirementId: reqFitter!.id,
        purchaseOrderId: po1.id,
        workerId: createdWorkers[i].id,
        siteId: 'site-tm-1',
        shift: 'General',
        startDate: new Date('2026-04-01'),
        expectedReleaseDate: new Date('2026-12-31'),
        agreedDailyWagePaise: 68000,
        status: 'ACTIVE',
      },
    });
  }

  // Deploy to Mahindra Chakan (site-mha-1)
  for (let i = 18; i < 24; i++) {
    await prisma.deployment.create({
      data: {
        id: `dep-mha-cnc-${i + 1}`,
        requirementId: reqCnc!.id,
        purchaseOrderId: po2.id,
        workerId: createdWorkers[i].id,
        siteId: 'site-mha-1',
        shift: 'Morning',
        startDate: new Date('2026-05-01'),
        expectedReleaseDate: new Date('2026-12-31'),
        agreedDailyWagePaise: 95000,
        status: 'ACTIVE',
      },
    });
  }

  // 9. Real Attendance Records
  // Seed today's date attendance for deployed workers
  const todayStr = new Date().toISOString().split('T')[0];
  const todayDate = new Date(`${todayStr}T00:00:00Z`);

  for (let i = 0; i < 18; i++) {
    await prisma.attendance.create({
      data: {
        id: `att-today-${createdWorkers[i].id}`,
        workerId: createdWorkers[i].id,
        siteId: 'site-tm-1',
        date: todayDate,
        status: i === 3 ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT,
        shift: i % 2 === 0 ? 'Morning' : 'General',
        overtimeHours: i === 0 ? 2 : 0,
        nightShift: false,
        markedByUserId: 'usr-4-gmail',
        locked: false,
      },
    });
  }

  // Seed prior month (2026-04) attendance for payroll testing
  for (let day = 1; day <= 26; day++) {
    const dayStr = day < 10 ? `0${day}` : `${day}`;
    const dateObj = new Date(`2026-04-${dayStr}T00:00:00Z`);
    for (let wIdx = 0; wIdx < 18; wIdx++) {
      await prisma.attendance.create({
        data: {
          id: `att-apr26-${day}-${createdWorkers[wIdx].id}`,
          workerId: createdWorkers[wIdx].id,
          siteId: 'site-tm-1',
          date: dateObj,
          status: AttendanceStatus.PRESENT,
          shift: 'General',
          overtimeHours: day % 5 === 0 ? 2 : 0,
          markedByUserId: 'usr-4-gmail',
          locked: true,
        },
      });
    }
  }

  // Attendance Month Lock
  await prisma.attendanceMonthLock.create({
    data: {
      siteId: 'site-tm-1',
      month: '2026-04',
      status: 'Locked',
      submittedBy: 'Kiran Supervisor',
      reviewedBy: 'Rahul HR',
      lockedBy: 'Sonali Patil',
      lockedAt: new Date('2026-05-02'),
    },
  });

  // Certified Attendance
  for (let wIdx = 0; wIdx < 18; wIdx++) {
    await prisma.certifiedAttendance.create({
      data: {
        workerId: createdWorkers[wIdx].id,
        siteId: 'site-tm-1',
        month: '2026-04',
        certifiedDays: 26.0,
        overtimeHours: 10,
        recordedByUserId: 'usr-1-gmail',
      },
    });
  }

  // 10. Invoices (Real calculation)
  // Subtotal: 18 workers * 26 days * 750 INR = 3,51,000 INR = 35100000 Paise
  // Intra-state MH: CGST 9% (3159000), SGST 9% (3159000), Total: 41418000 Paise (4,14,180 INR)
  const inv1 = await prisma.invoice.create({
    data: {
      id: 'inv-se-2026-001',
      invoiceNo: 'INV-SE-2026-001',
      clientId: clientTata.id,
      purchaseOrderId: po1.id,
      poNumber: 'PO-TM-2026-001',
      billTo: 'Tata Motors Ltd',
      billToAddress: 'Pimpri Industrial Area, Pune',
      date: new Date('2026-05-01'),
      dueDate: new Date('2026-05-31'),
      subtotal: 35100000,
      cgst: 3159000,
      sgst: 3159000,
      igst: 0,
      total: 41418000,
      paidAmount: 41418000,
      status: InvoiceStatus.PAID,
      paymentReference: 'NEFT: AXISB202605151122',
      paidDate: new Date('2026-05-15'),
      paidByUserId: 'usr-3-gmail',
      paidByUserName: 'Amit Accountant',
      workerCount: 18,
      daysWorked: 26,
      ratePerDay: 75000,
      description: 'Monthly Workforce Deployment for Chassis Assembly (18 Workers)',
      lineItems: {
        create: [
          { description: 'Skilled Welders (8 workers x 26 days)', quantity: 8, rate: 82000, amount: 17056000 },
          { description: 'Semi-skilled Fitters (10 workers x 26 days)', quantity: 10, rate: 68000, amount: 17680000 },
        ],
      },
    },
  });

  // Unpaid pending invoice for overdue collections
  const inv2 = await prisma.invoice.create({
    data: {
      id: 'inv-se-2026-002',
      invoiceNo: 'INV-SE-2026-002',
      clientId: clientBharat.id,
      billTo: 'Bharat Forge Ltd',
      billToAddress: 'Mundra SEZ, Gujarat',
      date: new Date('2026-09-01'),
      dueDate: new Date('2026-09-30'),
      subtotal: 14000000,
      cgst: 0,
      sgst: 0,
      igst: 2520000, // 18% Inter-state
      total: 16520000, // 1,65,200 INR
      paidAmount: 0,
      status: InvoiceStatus.OVERDUE,
      workerCount: 6,
      daysWorked: 26,
      ratePerDay: 90000,
      description: 'Forging Shop Quality Inspection Services (6 Workers)',
      lineItems: {
        create: [
          { description: 'Quality Inspectors (6 workers x 26 days)', quantity: 6, rate: 90000, amount: 14000000 },
        ],
      },
    },
  });

  // Payment receipt with Section 194C TDS deduction
  await prisma.paymentReceipt.create({
    data: {
      receiptNo: 'RCPT-2026-001',
      clientId: clientTata.id,
      invoiceId: inv1.id,
      amount: 40589640, // 98% of total
      tdsDeducted: 828360, // 2% TDS under Sec 194C
      gstTdsDeducted: 0,
      paymentMode: 'NEFT',
      date: new Date('2026-05-15'),
      referenceNo: 'AXISB202605151122',
      notes: 'Payment received via NEFT after 2% corporate TDS deduction',
    },
  });

  // 11. Payroll Run & Lines
  const payrollRun1 = await prisma.payrollRun.create({
    data: {
      id: 'pr-2026-04',
      month: 4,
      year: 2026,
      monthStr: '2026-04',
      status: PayrollStatus.PAID,
      totalGross: 35100000,
      totalNet: 29835000,
      paymentBatchReference: 'NEFT-AXIS-20260505-BATCH01',
      paidDate: new Date('2026-05-05'),
      paidByUserId: 'usr-3-gmail',
      paidByUserName: 'Amit Accountant',
    },
  });

  for (let i = 0; i < 18; i++) {
    const w = createdWorkers[i];
    const gross = Math.round(w.dailyWagePaise * 26);
    const pf = Math.round(gross * 0.12);
    const esic = gross <= 2100000 ? Math.round(gross * 0.0075) : 0;
    const pt = 20000; // Maharashtra PT 200 INR = 20000 Paise
    const net = gross - pf - esic - pt;

    await prisma.payrollLine.create({
      data: {
        payrollRunId: payrollRun1.id,
        workerId: w.id,
        daysWorked: 26.0,
        otHours: 10,
        dailyWagePaise: w.dailyWagePaise,
        grossPay: gross,
        pfDeduction: pf,
        esiDeduction: esic,
        ptDeduction: pt,
        advanceDeduction: 0,
        netPay: net,
        status: 'Paid',
        paymentReference: 'NEFT-AXIS-20260505-BATCH01',
        paidAt: new Date('2026-05-05'),
        paidByUserId: 'usr-3-gmail',
        paidByUserName: 'Amit Accountant',
      },
    });
  }

  // 12. Petty Cash Vouchers & Vendor Bills
  const vendorSafety = await prisma.vendor.create({
    data: {
      id: 'ven-1',
      name: 'Karam Safety Solutions Pvt Ltd',
      category: 'SAFETY_PPE',
      phone: '9822001122',
      email: 'sales@karamsafety.in',
      gstin: '27AABCK4321D1Z4',
    },
  });

  await prisma.vendorBill.create({
    data: {
      vendorId: vendorSafety.id,
      billNumber: 'BILL-KARAM-2026-88',
      billDate: new Date('2026-04-10'),
      dueDate: new Date('2026-05-10'),
      totalAmountPaise: 4500000, // 45,000 INR
      paidAmountPaise: 4500000,
      status: 'PAID',
      description: 'Supply of 50 pairs of ISI certified safety boots',
      referenceNo: 'NEFT/PUNB/2026041599',
      paidAt: new Date('2026-04-15'),
    },
  });

  await prisma.pettyCashVoucher.create({
    data: {
      voucherNumber: 'PV/2026-27/001',
      type: 'OUTFLOW',
      amountPaise: 50000, // 500 INR
      category: 'SITE_CONVEYANCE',
      recipientOrSource: 'Kiran Supervisor',
      description: 'Auto conveyance for submitting signed muster roll at Tata Motors Gate 2',
      authorizedBy: 'Sonali Patil (Owner)',
      date: new Date('2026-04-28'),
    },
  });

  // 13. Stock Inventory
  const stockItemPpe = await prisma.stockItem.create({
    data: {
      itemCode: 'PPE-SHOE-ISI',
      name: 'Steel Toe Safety Shoes (Karam)',
      category: 'PPE',
      quantityOnHand: 42,
      unit: 'Pairs',
      minThreshold: 10,
    },
  });

  await prisma.stockTransaction.create({
    data: {
      stockItemId: stockItemPpe.id,
      type: 'INWARD',
      quantity: 50,
      issuedBy: 'Sonali Patil',
      notes: 'Purchased from Karam Safety (Bill #88)',
    },
  });

  // 14. Document Templates
  await prisma.documentTemplate.createMany({
    data: [
      {
        templateCode: 'APPOINTMENT_LETTER',
        name: 'Standard Labour Appointment Letter',
        category: 'HR_LEGAL',
        content: '# APPOINTMENT LETTER\n\nDear {{workerName}},\n\nWe are pleased to appoint you as {{trade}} with Sonali Enterprises at a daily wage of INR {{dailyWage}}.',
        variables: JSON.stringify(['workerName', 'trade', 'dailyWage']),
      },
      {
        templateCode: 'EXPERIENCE_CERTIFICATE',
        name: 'Work Experience & Service Certificate',
        category: 'HR_LEGAL',
        content: '# SERVICE CERTIFICATE\n\nThis is to certify that {{workerName}} worked with us from {{joiningDate}} to {{relievingDate}} as {{trade}}.',
        variables: JSON.stringify(['workerName', 'trade', 'joiningDate', 'relievingDate']),
      },
    ],
  });

  // 15. Cross-module demo records for hands-on workflow verification
  // EMP-DEMO-001 is intentionally detailed so the Worker History workspace has
  // a single employee that demonstrates documents, PPE, pay and deployments.
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const demoWorker = await prisma.worker.create({
    data: {
      id: 'worker-demo-001',
      workerId: 'EMP-DEMO-001',
      name: 'Vikram Ramesh More',
      phone: '9822012345',
      dob: new Date('1994-08-22'),
      gender: 'Male',
      address: 'Akurdi, Pune, Maharashtra 411035',
      skillCategory: 'Skilled Welder',
      dailyWagePaise: 82000,
      department: 'Fabrication',
      recruitedByUserId: 'usr-7-gmail',
      responsibleSupervisorId: 'usr-4-gmail',
      kycStatus: 'VERIFIED',
      status: WorkerStatus.ACTIVE,
      joiningDate: new Date('2026-01-15'),
    },
  });

  await prisma.workerDocument.createMany({
    data: [
      { workerId: demoWorker.id, docType: 'AADHAAR', fileUrl: '/uploads/demo/EMP-DEMO-001-aadhaar.pdf', status: 'VERIFIED' },
      { workerId: demoWorker.id, docType: 'PAN', fileUrl: '/uploads/demo/EMP-DEMO-001-pan.pdf', status: 'VERIFIED' },
      { workerId: demoWorker.id, docType: 'BANK_ACCOUNT', fileUrl: '/uploads/demo/EMP-DEMO-001-bank-proof.pdf', status: 'VERIFIED' },
      { workerId: demoWorker.id, docType: 'MEDICAL', fileUrl: '/uploads/demo/EMP-DEMO-001-medical.pdf', expiryDate: new Date('2027-03-31'), status: 'VERIFIED' },
      { workerId: demoWorker.id, docType: 'POLICE', fileUrl: '/uploads/demo/EMP-DEMO-001-police.pdf', expiryDate: new Date('2027-01-31'), status: 'VERIFIED' },
      { workerId: demoWorker.id, docType: 'PPE:Safety Helmet', fileUrl: 'ppe://issued', status: 'ISSUED' },
      { workerId: demoWorker.id, docType: 'PPE:Steel Toe Safety Shoes', fileUrl: 'ppe://issued', status: 'ISSUED' },
      { workerId: demoWorker.id, docType: 'PPE:High Visibility Vest', fileUrl: 'ppe://issued', status: 'ISSUED' },
      { workerId: createdWorkers[8].id, docType: 'MEDICAL', fileUrl: '/uploads/demo/EMP-009-medical-expired.pdf', expiryDate: new Date('2026-06-30'), status: 'EXPIRED' },
      { workerId: createdWorkers[12].id, docType: 'POLICE', fileUrl: '/uploads/demo/EMP-013-police-pending.pdf', status: 'PENDING' },
    ],
  });

  await prisma.workerKycVerification.createMany({
    data: [
      { workerId: demoWorker.id, documentType: 'AADHAAR', status: 'VERIFIED', provider: 'UIDAI_OFFLINE_SECURE_QR', verificationMethod: 'OFFLINE_QR_SIGNED', maskedIdentifier: 'XXXX-XXXX-4589', verifiedAt: new Date('2026-01-16') },
      { workerId: demoWorker.id, documentType: 'PAN', status: 'VERIFIED', provider: 'NSDL', verificationMethod: 'PORTAL_REVIEW', maskedIdentifier: 'ABCDE****F', verifiedAt: new Date('2026-01-16') },
      { workerId: demoWorker.id, documentType: 'BANK_ACCOUNT', status: 'VERIFIED', provider: 'NPCI_PENNY_DROP_IMPS', verificationMethod: 'PENNY_DROP_IMPS', maskedIdentifier: 'XXXXXX4521', verifiedAt: new Date('2026-01-17') },
      { workerId: demoWorker.id, documentType: 'MEDICAL', status: 'VERIFIED', provider: 'Aditya Birla Memorial Hospital', verificationMethod: 'MANUAL_REVIEW', expiryDate: new Date('2027-03-31'), verifiedAt: new Date('2026-01-18') },
      { workerId: demoWorker.id, documentType: 'POLICE', status: 'VERIFIED', provider: 'Pune Police', verificationMethod: 'MANUAL_REVIEW', expiryDate: new Date('2027-01-31'), verifiedAt: new Date('2026-01-18') },
      { workerId: createdWorkers[12].id, documentType: 'POLICE', status: 'MANUAL_REVIEW', provider: 'Pune Police', verificationMethod: 'MANUAL_REVIEW', manualReviewNotes: 'Address spelling needs a supervisor confirmation.', lastAttemptAt: now },
    ],
  });

  await prisma.kycChecklistConfig.createMany({
    data: [
      { roleOrSkill: 'Skilled Welder', siteId: 'site-tm-1', mandatoryDocs: JSON.stringify(['AADHAAR', 'PAN', 'BANK_ACCOUNT', 'MEDICAL', 'POLICE']), optionalDocs: JSON.stringify(['PHOTO', 'TRAINING_CERTIFICATE']) },
      { roleOrSkill: 'Unskilled Helper', siteId: 'site-tm-1', mandatoryDocs: JSON.stringify(['AADHAAR', 'BANK_ACCOUNT']), optionalDocs: JSON.stringify(['PAN']) },
    ],
  });

  const demoRequirement = await prisma.requirement.create({
    data: {
      purchaseOrderId: po1.id,
      clientId: clientTata.id,
      siteId: 'site-tm-1',
      skillCategory: 'Skilled Welder',
      headcount: 3,
      headcountFilled: 1,
      neededByDate: new Date(now.getFullYear(), now.getMonth() + 1, 15),
      status: 'Partly Filled',
    },
  });

  await prisma.deployment.create({
    data: {
      id: 'dep-demo-001',
      requirementId: demoRequirement.id,
      purchaseOrderId: po1.id,
      workerId: demoWorker.id,
      siteId: 'site-tm-1',
      shift: 'Morning',
      startDate: new Date('2026-02-01'),
      expectedReleaseDate: new Date('2026-12-31'),
      agreedDailyWagePaise: 82000,
      status: 'ACTIVE',
    },
  });

  await prisma.gatePassInduction.createMany({
    data: [
      { workerId: demoWorker.id, siteId: 'site-tm-1', passNumber: 'TM-GP-DEMO-001', safetyInductionDate: new Date('2026-02-01'), medicalFitnessDate: new Date('2026-01-18'), policeVerificationDate: new Date('2026-01-18'), expiryDate: new Date('2027-01-31'), status: 'VALID' },
      { workerId: createdWorkers[8].id, siteId: 'site-tm-1', passNumber: 'TM-GP-009', safetyInductionDate: new Date('2026-01-10'), medicalFitnessDate: new Date('2025-06-30'), expiryDate: new Date('2026-06-30'), status: 'EXPIRED' },
    ],
  });

  await prisma.stockItem.createMany({
    data: [
      { itemCode: 'PPE-HELMET-ISI', name: 'ISI Safety Helmet', category: 'PPE', quantityOnHand: 74, unit: 'Pieces', minThreshold: 15 },
      { itemCode: 'PPE-VEST-HIVIS', name: 'High Visibility Vest', category: 'PPE', quantityOnHand: 38, unit: 'Pieces', minThreshold: 15 },
      { itemCode: 'PPE-GLOVE-CUT5', name: 'Cut Resistant Gloves', category: 'PPE', quantityOnHand: 8, unit: 'Pairs', minThreshold: 20 },
    ],
  });
  const helmet = await prisma.stockItem.findUniqueOrThrow({ where: { itemCode: 'PPE-HELMET-ISI' } });
  const vest = await prisma.stockItem.findUniqueOrThrow({ where: { itemCode: 'PPE-VEST-HIVIS' } });
  await prisma.stockTransaction.createMany({
    data: [
      { stockItemId: stockItemPpe.id, type: 'ISSUE', quantity: 1, workerId: demoWorker.id, siteId: 'site-tm-1', issuedBy: 'Kiran Supervisor', notes: 'Demo PPE issue: steel toe safety shoes' },
      { stockItemId: helmet.id, type: 'ISSUE', quantity: 1, workerId: demoWorker.id, siteId: 'site-tm-1', issuedBy: 'Kiran Supervisor', notes: 'Demo PPE issue: safety helmet' },
      { stockItemId: vest.id, type: 'ISSUE', quantity: 1, workerId: demoWorker.id, siteId: 'site-tm-1', issuedBy: 'Kiran Supervisor', notes: 'Demo PPE issue: high visibility vest' },
    ],
  });

  await prisma.attendance.create({
    data: {
      id: 'att-demo-current',
      workerId: demoWorker.id,
      siteId: 'site-tm-1',
      date: todayDate,
      status: AttendanceStatus.PRESENT,
      shift: 'Morning',
      overtimeHours: 2,
      markedByUserId: 'usr-4-gmail',
    },
  });
  await prisma.attendanceCorrectionRequest.create({
    data: { siteId: 'site-tm-1', date: todayStr, workerId: createdWorkers[3].id, oldStatus: 'ABSENT', newStatus: 'PRESENT', reason: 'Supervisor submitted a signed gate-entry register.', requestedBy: 'usr-4-gmail', status: 'PENDING' },
  });
  await prisma.overtimeRequest.create({
    data: { siteId: 'site-tm-1', date: todayDate, workerId: demoWorker.id, requestedHours: 2, approvedHours: 2, reason: 'Chassis line production catch-up', status: 'APPROVED', supervisorId: 'usr-4-gmail', reviewedBy: 'usr-1-gmail', reviewedAt: now },
  });

  const advance = await prisma.advance.create({
    data: { workerId: demoWorker.id, amount: 1500000, recovered: 500000, reason: 'Emergency medical advance', status: 'OPEN' },
  });
  await prisma.advanceRecovery.create({ data: { advanceId: advance.id, amount: 500000 } });
  await prisma.leaveApplication.createMany({
    data: [
      { workerId: demoWorker.id, leaveType: 'CASUAL', startDate: new Date(now.getFullYear(), now.getMonth(), 20), endDate: new Date(now.getFullYear(), now.getMonth(), 21), days: 2, reason: 'Family function', status: 'PENDING' },
      { workerId: createdWorkers[1].id, leaveType: 'SICK', startDate: new Date('2026-09-18'), endDate: new Date('2026-09-19'), days: 2, reason: 'Viral fever', status: 'APPROVED', reviewedBy: 'Rahul HR', reviewedAt: new Date('2026-09-17') },
    ],
  });
  await prisma.workerGrievance.create({
    data: { workerId: createdWorkers[5].id, category: 'TRANSPORT', description: 'Late transport pickup reported for the night shift.', severity: 'MEDIUM', status: 'INVESTIGATING' },
  });

  const currentPayrollRun = await prisma.payrollRun.create({
    data: {
      id: 'pr-demo-current',
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      monthStr: currentMonth,
      status: PayrollStatus.PREPARED_FOR_PAYMENT,
      totalGross: 2132000,
      totalNet: 1758600,
    },
  });
  await prisma.payrollLine.create({
    data: {
      payrollRunId: currentPayrollRun.id,
      workerId: demoWorker.id,
      daysWorked: 26,
      otHours: 8,
      dailyWagePaise: demoWorker.dailyWagePaise,
      grossPay: 2132000,
      pfDeduction: 180000,
      esiDeduction: 0,
      ptDeduction: 20000,
      advanceDeduction: 173400,
      netPay: 1758600,
      status: 'Prepared for Payment',
      failureReason: 'Awaiting finance payment batch approval.',
    },
  });

  await prisma.worker.update({ where: { id: createdWorkers[103].id }, data: { status: WorkerStatus.OFFBOARDED } });
  await prisma.offboardingRecord.create({
    data: {
      workerId: createdWorkers[103].id,
      reason: 'Project completed and worker requested release',
      settlementAmount: 1225000,
      cleared: false,
      checklist: { idCardReturned: true, ppeReturned: false, finalAttendanceCertified: true, supervisorClearance: true },
      daysWorked: 15,
      dailyWagePaise: createdWorkers[103].dailyWagePaise,
      pendingWagesPaise: 1275000,
      advanceDeductionPaise: 0,
      assetDeductionPaise: 50000,
      netSettlementPaise: 1225000,
      status: 'IN_PROGRESS',
    },
  });

  await prisma.approval.createMany({
    data: [
      { entityType: 'PAYROLL_RUN', entityId: currentPayrollRun.id, action: 'PAYMENT_BATCH_RELEASE', status: 'PENDING', notes: 'Finance approval required before disbursement.', requesterId: 'usr-3-gmail' },
      { entityType: 'LEAVE_APPLICATION', entityId: 'demo-leave-review', action: 'LEAVE_APPROVAL', status: 'APPROVED', notes: 'Approved by HR for recovery leave.', requesterId: 'usr-4-gmail', approverId: 'usr-2-gmail' },
    ],
  });
  await prisma.collectionFollowUp.create({
    data: { invoiceId: inv2.id, clientId: clientBharat.id, contactPerson: 'Nilesh Desai', contactChannel: 'PHONE', promisedDate: new Date('2026-11-05'), promisedAmount: 16520000, notes: 'Client requested a revised attendance annexure before releasing payment.', status: 'PROMISED', createdById: 'usr-3-gmail', createdByName: 'Amit Accountant' },
  });
  await prisma.workerReplacementLog.create({
    data: { siteId: 'site-tm-1', purchaseOrderId: po1.id, absentWorkerId: createdWorkers[3].id, replacementWorkerId: demoWorker.id, shift: 'Morning', date: todayDate, reason: 'Absent worker replacement for production continuity', deployedById: 'usr-4-gmail', deployedByName: 'Kiran Supervisor' },
  });

  await prisma.lead.createMany({
    data: [
      { companyName: 'Atlas Industrial Components', contactPerson: 'Neha Kulkarni', phone: '9823001122', email: 'neha@atlasindustrial.in', estimatedHeadcount: 24, stage: 'QUOTE_SENT', notes: 'Needs electricians and fitters for a new Chakan line.', nextFollowUpDate: new Date('2026-11-02') },
      { companyName: 'Pioneer Foundry Works', contactPerson: 'Rohit Desai', phone: '9823002233', estimatedHeadcount: 12, stage: 'CONTACTED', notes: 'Initial discussion for furnace helpers.' },
    ],
  });
  await prisma.asset.createMany({
    data: [
      { name: 'Welding Face Shield #FS-102', category: 'PPE', assignedTo: demoWorker.id, issuedDate: new Date('2026-02-01'), status: 'ISSUED' },
      { name: 'Digital Attendance Tablet #AT-04', category: 'EQUIPMENT', assignedTo: 'site-tm-1', issuedDate: new Date('2026-01-01'), status: 'MAINTENANCE' },
    ],
  });
  await prisma.complianceDocument.createMany({
    data: [
      { title: 'EPF Registration Certificate', docType: 'STATUTORY', fileUrl: '/uploads/demo/epf-registration.pdf', expiryDate: new Date('2027-03-31') },
      { title: 'Workmen Compensation Policy', docType: 'INSURANCE', fileUrl: '/uploads/demo/workmen-compensation.pdf', expiryDate: new Date('2026-12-31') },
    ],
  });
  await prisma.expense.createMany({
    data: [
      { category: 'PPE', amount: 875000, date: new Date('2026-10-03'), description: 'Safety gloves and helmet replenishment', vendorName: 'Karam Safety Solutions Pvt Ltd' },
      { category: 'TRANSPORT', amount: 324000, date: new Date('2026-10-08'), description: 'Worker shuttle for Chakan night shift', vendorName: 'Shivneri Travels' },
    ],
  });
  await prisma.task.createMany({
    data: [
      { title: 'Review expired medical certificate', description: `EMP-009 requires a renewed medical fitness certificate.`, assignedToId: 'usr-2-gmail', dueDate: new Date('2026-10-30'), status: 'IN_PROGRESS' },
      { title: 'Release October payroll batch', description: 'Approve the prepared payroll run after finance review.', assignedToId: 'usr-1-gmail', dueDate: new Date('2026-10-31'), status: 'TODO' },
    ],
  });
  await prisma.staffPayslip.createMany({
    data: [
      { userId: 'usr-2-gmail', month: currentMonth, basicSalaryPaise: 4500000, hraPaise: 1800000, allowancesPaise: 500000, grossSalaryPaise: 6800000, pfDeductionPaise: 180000, ptDeductionPaise: 20000, netSalaryPaise: 6600000, status: 'PAID', paymentReference: 'STAFF-NEFT-001', paidAt: now },
      { userId: 'usr-4-gmail', month: currentMonth, basicSalaryPaise: 3600000, hraPaise: 1200000, allowancesPaise: 400000, grossSalaryPaise: 5200000, pfDeductionPaise: 180000, ptDeductionPaise: 20000, netSalaryPaise: 5000000, status: 'GENERATED' },
    ],
  });
  await prisma.statutoryRuleConfig.create({
    data: { effectiveFrom: new Date('2026-04-01'), status: 'CONFIRMED_BY_CA', confirmedByCaName: 'CA Meera Kulkarni', confirmedAt: new Date('2026-04-01'), notes: 'Demo statutory rule configuration for payroll validation.' },
  });

  console.log('PostgreSQL database seeded successfully with real relational records.');
}

main()
  .catch((e) => {
    console.error('Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
