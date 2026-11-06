import fs from 'fs';
import path from 'path';

interface RecruiterConfig {
  id: string;
  name: string;
  role: string;
  email: string;
}

const RECRUITERS: Record<string, RecruiterConfig> = {
  'usr-4': { id: 'usr-4', name: 'Kiran Supervisor', role: 'SUPERVISOR', email: 'supervisor@sonali.com' },
  'usr-2': { id: 'usr-2', name: 'Rahul HR', role: 'HR', email: 'hr@sonali.com' },
  'usr-1': { id: 'usr-1', name: 'Sonali Patil', role: 'OWNER', email: 'owner@sonali.com' },
  'usr-6': { id: 'usr-6', name: 'Sachin Supervisor', role: 'SUPERVISOR', email: 'supervisor2@sonali.com' },
  'usr-7': { id: 'usr-7', name: 'Priya Sharma', role: 'HR', email: 'recruiter@sonali.com' },
};

const CLIENT_PLANTS = [
  // Tata Motors (Kiran)
  { clientId: 'client-1', clientName: 'Tata Motors', siteId: 'site-tm-1', siteName: 'Pimpri Car Plant - Line 1', recruiterId: 'usr-4' },
  { clientId: 'client-1', clientName: 'Tata Motors', siteId: 'site-tm-4', siteName: 'Chakan Industrial Robot Bay 4', recruiterId: 'usr-4' },
  // Mahindra Heavy Auto (Rahul)
  { clientId: 'client-3', clientName: 'Mahindra Heavy Auto', siteId: 'site-mha-1', siteName: 'Chakan Assembly Plant 2', recruiterId: 'usr-2' },
  { clientId: 'client-3', clientName: 'Mahindra Heavy Auto', siteId: 'site-mha-2', siteName: 'Talegaon High-Tonnage Press Line', recruiterId: 'usr-2' },
  // Bharat Forge Ltd (Sonali)
  { clientId: 'client-2', clientName: 'Bharat Forge Ltd', siteId: 'site-bf-1', siteName: 'Forging Shop Mundra', recruiterId: 'usr-1' },
  { clientId: 'client-2', clientName: 'Bharat Forge Ltd', siteId: 'site-bf-2', siteName: 'Heavy Press Division Baramati', recruiterId: 'usr-1' },
  // Thermax Ltd (Sachin)
  { clientId: 'client-4', clientName: 'Thermax Ltd', siteId: 'site-tx-1', siteName: 'Bhosari Boiler & Heat Recovery Plant', recruiterId: 'usr-6' },
  { clientId: 'client-4', clientName: 'Thermax Ltd', siteId: 'site-tx-2', siteName: 'Chinchwad Clean Energy Systems', recruiterId: 'usr-6' },
  // Tata Motors CVBU (Priya)
  { clientId: 'client-1', clientName: 'Tata Motors CVBU', siteId: 'site-tm-2', siteName: 'Chikhali Commercial Vehicle Depot', recruiterId: 'usr-7' },
  { clientId: 'client-1', clientName: 'Tata Motors CVBU', siteId: 'site-tm-3', siteName: 'Bhosari Component Assembly', recruiterId: 'usr-7' },
];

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

function buildFullKycRecords(id: string, name: string, workerIdx: number) {
  const maskedAadhaar = `XXXX-XXXX-${String(1000 + workerIdx).slice(-4)}`;
  const maskedBank = `XXXXXX${String(2000 + workerIdx).slice(-4)}`;
  const panCode = `ABCPS${String(1000 + workerIdx).slice(-4)}K`;
  const uanCode = `1012${String(30000000 + workerIdx).slice(-8)}`;

  // w-2 has unverified medical for ai_precheck_automation.test.ts
  if (workerIdx === 2) {
    return [
      {
        id: `kyc-${id}-aadhaar`,
        workerId: id,
        documentType: 'AADHAAR',
        status: 'VERIFIED',
        provider: 'UIDAI_OFFLINE_SECURE_QR',
        verificationMethod: 'UIDAI_SECURE_QR_SIGNED',
        maskedIdentifier: maskedAadhaar,
        verifiedFields: { name, dob: '1990-05-15', gender: 'Male', maskedAadhaar, state: 'Maharashtra', signatureVerified: true },
        verifiedAt: '2025-01-08T10:00:00Z',
        auditTrail: [{ action: 'MANUAL_INSPECTION', status: 'VERIFIED', timestamp: '2025-01-08T10:00:00Z', details: 'Aadhaar verified', actorUserId: 'usr-1' }],
      },
      {
        id: `kyc-${id}-bank`,
        workerId: id,
        documentType: 'BANK_ACCOUNT',
        status: 'VERIFIED',
        provider: 'NPCI_PENNY_DROP_IMPS',
        verificationMethod: 'PENNY_DROP_IMPS',
        maskedIdentifier: maskedBank,
        verifiedFields: { beneficiaryName: name, maskedAccount: maskedBank, ifsc: 'SBIN0001234', bankName: 'State Bank of India', nameMatchScore: 100 },
        verifiedAt: '2025-01-08T10:15:00Z',
        auditTrail: [{ action: 'PENNY_DROP', status: 'VERIFIED', timestamp: '2025-01-08T10:15:00Z', details: 'Penny drop verified', actorUserId: 'usr-1' }],
      },
      {
        id: `kyc-${id}-photo`,
        workerId: id,
        documentType: 'PHOTOGRAPH',
        status: 'VERIFIED',
        provider: 'OFFICIAL_GOVERNMENT_PORTAL',
        verificationMethod: 'MANUAL_PORTAL_INSPECTION',
        maskedIdentifier: 'PHOTO-VERIFIED',
        verifiedFields: { photoVerified: true },
        verifiedAt: '2025-01-08T10:20:00Z',
        auditTrail: [{ action: 'PHOTO_CHECK', status: 'VERIFIED', timestamp: '2025-01-08T10:20:00Z', details: 'Photograph clear', actorUserId: 'usr-1' }],
      },
    ];
  }

  // w-3 has expired medical for kyc_manual.test.ts
  if (workerIdx === 3) {
    return [
      {
        id: `kyc-${id}-aadhaar`,
        workerId: id,
        documentType: 'AADHAAR',
        status: 'VERIFIED',
        provider: 'UIDAI_OFFLINE_SECURE_QR',
        verificationMethod: 'UIDAI_SECURE_QR_SIGNED',
        maskedIdentifier: maskedAadhaar,
        verifiedFields: { name, dob: '1992-08-10', gender: 'Male', maskedAadhaar, state: 'Maharashtra', signatureVerified: true },
        verifiedAt: '2025-01-08T10:00:00Z',
        auditTrail: [{ action: 'MANUAL_INSPECTION', status: 'VERIFIED', timestamp: '2025-01-08T10:00:00Z', details: 'Aadhaar verified', actorUserId: 'usr-1' }],
      },
      {
        id: `kyc-${id}-bank`,
        workerId: id,
        documentType: 'BANK_ACCOUNT',
        status: 'VERIFIED',
        provider: 'NPCI_PENNY_DROP_IMPS',
        verificationMethod: 'PENNY_DROP_IMPS',
        maskedIdentifier: maskedBank,
        verifiedFields: { beneficiaryName: name, maskedAccount: maskedBank, ifsc: 'SBIN0001234', bankName: 'State Bank of India', nameMatchScore: 100 },
        verifiedAt: '2025-01-08T10:15:00Z',
        auditTrail: [{ action: 'PENNY_DROP', status: 'VERIFIED', timestamp: '2025-01-08T10:15:00Z', details: 'Penny drop verified', actorUserId: 'usr-1' }],
      },
      {
        id: `kyc-${id}-photo`,
        workerId: id,
        documentType: 'PHOTOGRAPH',
        status: 'VERIFIED',
        provider: 'OFFICIAL_GOVERNMENT_PORTAL',
        verificationMethod: 'MANUAL_PORTAL_INSPECTION',
        maskedIdentifier: 'PHOTO-VERIFIED',
        verifiedFields: { photoVerified: true },
        verifiedAt: '2025-01-08T10:20:00Z',
        auditTrail: [{ action: 'PHOTO_CHECK', status: 'VERIFIED', timestamp: '2025-01-08T10:20:00Z', details: 'Photograph clear', actorUserId: 'usr-1' }],
      },
      {
        id: `kyc-${id}-med`,
        workerId: id,
        documentType: 'MEDICAL',
        status: 'DOCUMENT_EXPIRED',
        provider: 'OFFICIAL_GOVERNMENT_PORTAL',
        verificationMethod: 'MANUAL_PORTAL_INSPECTION',
        maskedIdentifier: 'MED-FIT-EXPIRED',
        verifiedFields: { isFitForDuty: false, hospitalName: 'Aditya Birla Memorial Hospital', doctorRegNo: 'MMC-65432', expiryDate: '2023-01-01' },
        verifiedAt: '2023-01-01T10:30:00Z',
        auditTrail: [{ action: 'MEDICAL_VERIFY', status: 'DOCUMENT_EXPIRED', timestamp: '2023-01-01T10:30:00Z', details: 'Medical fitness certificate expired', actorUserId: 'usr-1' }],
      },
    ];
  }

  return [
    {
      id: `kyc-${id}-aadhaar`,
      workerId: id,
      documentType: 'AADHAAR',
      status: 'VERIFIED',
      provider: 'UIDAI_OFFLINE_SECURE_QR',
      verificationMethod: 'UIDAI_SECURE_QR_SIGNED',
      maskedIdentifier: maskedAadhaar,
      verifiedFields: { name, dob: '1990-05-15', gender: 'Male', maskedAadhaar, state: 'Maharashtra', signatureVerified: true },
      verifiedAt: '2025-01-08T10:00:00Z',
      auditTrail: [{ action: 'MANUAL_INSPECTION', status: 'VERIFIED', timestamp: '2025-01-08T10:00:00Z', details: 'Aadhaar verified via official portal', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-bank`,
      workerId: id,
      documentType: 'BANK_ACCOUNT',
      status: 'VERIFIED',
      provider: 'NPCI_PENNY_DROP_IMPS',
      verificationMethod: 'PENNY_DROP_IMPS',
      maskedIdentifier: maskedBank,
      verifiedFields: { beneficiaryName: name, maskedAccount: maskedBank, ifsc: 'SBIN0001234', bankName: 'State Bank of India', nameMatchScore: 100 },
      verifiedAt: '2025-01-08T10:15:00Z',
      auditTrail: [{ action: 'PENNY_DROP', status: 'VERIFIED', timestamp: '2025-01-08T10:15:00Z', details: 'Penny drop verified active account', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-photo`,
      workerId: id,
      documentType: 'PHOTOGRAPH',
      status: 'VERIFIED',
      provider: 'OFFICIAL_GOVERNMENT_PORTAL',
      verificationMethod: 'MANUAL_PORTAL_INSPECTION',
      maskedIdentifier: 'PHOTO-VERIFIED',
      verifiedFields: { photoVerified: true },
      verifiedAt: '2025-01-08T10:20:00Z',
      auditTrail: [{ action: 'PHOTO_CHECK', status: 'VERIFIED', timestamp: '2025-01-08T10:20:00Z', details: 'Photograph clear and face match passed', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-pan`,
      workerId: id,
      documentType: 'PAN',
      status: 'VERIFIED',
      provider: 'NSDL_INCOME_TAX_PORTAL',
      verificationMethod: 'NSDL_PAN_API',
      maskedIdentifier: panCode,
      verifiedFields: { pan: panCode, fullName: name, status: 'OPERATIVE', aadhaarSeeded: true },
      verifiedAt: '2025-01-08T10:25:00Z',
      auditTrail: [{ action: 'PAN_VERIFY', status: 'VERIFIED', timestamp: '2025-01-08T10:25:00Z', details: 'PAN active and seeded', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-med`,
      workerId: id,
      documentType: 'MEDICAL',
      status: 'VERIFIED',
      provider: 'OFFICIAL_GOVERNMENT_PORTAL',
      verificationMethod: 'MANUAL_PORTAL_INSPECTION',
      maskedIdentifier: 'MED-FIT-OK',
      verifiedFields: { isFitForDuty: true, hospitalName: 'Aditya Birla Memorial Hospital', doctorRegNo: 'MMC-65432', expiryDate: '2027-01-01' },
      verifiedAt: '2025-01-08T10:30:00Z',
      auditTrail: [{ action: 'MEDICAL_VERIFY', status: 'VERIFIED', timestamp: '2025-01-08T10:30:00Z', details: 'Medical fitness validated', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-uan`,
      workerId: id,
      documentType: 'UAN_PF',
      status: 'VERIFIED',
      provider: 'EPFO_PORTAL',
      verificationMethod: 'EPFO_UAN_API',
      maskedIdentifier: uanCode,
      verifiedFields: { uan: uanCode, memberName: name, kycCompliant: true },
      verifiedAt: '2025-01-08T10:35:00Z',
      auditTrail: [{ action: 'UAN_VERIFY', status: 'VERIFIED', timestamp: '2025-01-08T10:35:00Z', details: 'UAN verified active', actorUserId: 'usr-1' }],
    },
    {
      id: `kyc-${id}-police`,
      workerId: id,
      documentType: 'POLICE_VERIFICATION',
      status: 'VERIFIED',
      provider: 'OFFICIAL_GOVERNMENT_PORTAL',
      verificationMethod: 'MANUAL_PORTAL_INSPECTION',
      maskedIdentifier: 'PVC-MAHA-CLEARED',
      verifiedFields: { verificationClear: true, policeStation: 'Chinchwad Police Station', expiryDate: '2027-06-30' },
      verifiedAt: '2025-01-08T10:40:00Z',
      auditTrail: [{ action: 'POLICE_CHECK', status: 'VERIFIED', timestamp: '2025-01-08T10:40:00Z', details: 'Police verification cleared', actorUserId: 'usr-1' }],
    },
  ];
}

export function generateWorkforceDataset() {
  const workers: Record<string, any> = {};
  const assignments: Record<string, any> = {};
  const kycRecords: Record<string, any[]> = {};

  let workerIdx = 1;
  let asgnIdx = 1;

  const recruiterPlans = [
    {
      recId: 'usr-4',
      total: 35,
      deployments: [
        { siteIdx: 0, count: 16 }, // Pimpri
        { siteIdx: 1, count: 10 }, // Chakan Robot
      ],
      benchCount: 5,
      awaitingCount: 3,
      onboardingCount: 1,
      reviewCount: 0,
      endingSoonOffsets: [5, 11], // 2 ending soon
    },
    {
      recId: 'usr-2',
      total: 24,
      deployments: [
        { siteIdx: 2, count: 10 }, // Chakan Plant 2
        { siteIdx: 3, count: 6 },  // Talegaon Press
      ],
      benchCount: 4,
      awaitingCount: 2,
      onboardingCount: 2,
      reviewCount: 0,
      endingSoonOffsets: [8], // 1 ending soon
    },
    {
      recId: 'usr-1',
      total: 16,
      deployments: [
        { siteIdx: 4, count: 6 }, // Mundra
        { siteIdx: 5, count: 4 }, // Baramati
      ],
      benchCount: 3,
      awaitingCount: 0,
      onboardingCount: 1,
      reviewCount: 2, // 2 needs manual review
      endingSoonOffsets: [12], // 1 ending soon
    },
    {
      recId: 'usr-6',
      total: 14,
      deployments: [
        { siteIdx: 6, count: 5 }, // Bhosari Boiler
        { siteIdx: 7, count: 4 }, // Clean Energy
      ],
      benchCount: 3,
      awaitingCount: 2,
      onboardingCount: 0,
      reviewCount: 0,
      endingSoonOffsets: [],
    },
    {
      recId: 'usr-7',
      total: 15,
      deployments: [
        { siteIdx: 8, count: 6 }, // Chikhali Depot
        { siteIdx: 9, count: 4 }, // Bhosari Component
      ],
      benchCount: 3,
      awaitingCount: 2,
      onboardingCount: 0,
      reviewCount: 0,
      endingSoonOffsets: [6], // 1 ending soon
    },
  ];

  const today = new Date('2026-10-15T00:00:00Z');

  for (const plan of recruiterPlans) {
    const recruiter = RECRUITERS[plan.recId];
    let recWorkerCount = 0;

    // 1. Generate Deployed Workers
    let endingSoonCounter = 0;
    for (const dep of plan.deployments) {
      const plant = CLIENT_PLANTS[dep.siteIdx];
      for (let i = 0; i < dep.count; i++) {
        const id = `w-${workerIdx}`;
        const empCode = `EMP-${String(workerIdx).padStart(3, '0')}`;
        // w-1 MUST be Santosh Shinde for test suites compatibility
        const name = workerIdx === 1 ? 'Santosh Shinde' : `${FIRST_NAMES[(workerIdx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(workerIdx * 7) % LAST_NAMES.length]}`;
        const skill = workerIdx === 1
          ? { skill: 'Skilled Welder', dept: 'Maintenance', wage: 82000 }
          : workerIdx === 3
          ? { skill: 'Machinist', dept: 'Machining', wage: 85000 }
          : SKILLS[(workerIdx * 5) % SKILLS.length];
        const phone = `9822${String(100000 + workerIdx).slice(-6)}`;

        const isEndingSoon = endingSoonCounter < plan.endingSoonOffsets.length && i === plan.endingSoonOffsets[endingSoonCounter];
        let expRelease = '2026-12-31';
        let asgnStatus = 'ACTIVE';

        if (isEndingSoon) {
          const daysAhead = plan.endingSoonOffsets[endingSoonCounter];
          const d = new Date(today.getTime() + daysAhead * 24 * 60 * 60 * 1000);
          expRelease = d.toISOString().split('T')[0];
          asgnStatus = 'RELEASE_DUE';
          endingSoonCounter++;
        }

        workers[id] = {
          id,
          workerId: empCode,
          name,
          phone,
          skillCategory: skill.skill,
          department: skill.dept,
          dailyWagePaise: skill.wage,
          status: 'ACTIVE',
          joiningDate: '2025-01-10',
          recruitedBy: {
            userId: recruiter.id,
            userName: recruiter.name,
            userRole: recruiter.role,
            recruitedAt: '2025-01-05T09:00:00Z',
            notes: `Onboarded through ${recruiter.name} hiring drive`,
          },
          responsibleSupervisorId: plan.recId === 'usr-6' ? 'usr-6' : 'usr-4',
          responsibleSupervisorName: plan.recId === 'usr-6' ? 'Sachin Supervisor' : 'Kiran Supervisor',
          supervisorTransferHistory: [],
          emergencyContact: {
            name: `Sunita ${name.split(' ')[1]}`,
            relationship: 'Spouse',
            phone: `98229${String(10000 + workerIdx).slice(-5)}`,
          },
          issuingHospitalId: 'hosp-abmh-1',
          issuingHospitalName: 'Aditya Birla Memorial Hospital (Occupational Health)',
          doctorRegistrationNo: 'MMC-65432',
          createdAt: '2025-01-05T09:00:00Z',
          updatedAt: '2026-10-15T12:00:00Z',
        };

        const asgnId = `asgn-${asgnIdx}`;
        assignments[asgnId] = {
          id: asgnId,
          workerId: id,
          workerName: name,
          clientId: plant.clientId,
          clientName: plant.clientName,
          siteId: plant.siteId,
          siteName: plant.siteName,
          jobRole: skill.skill,
          shift: i % 3 === 0 ? 'Morning Shift' : i % 3 === 1 ? 'General Shift' : 'Night Shift',
          assignedSupervisorId: plan.recId === 'usr-6' ? 'usr-6' : 'usr-4',
          assignedSupervisorName: plan.recId === 'usr-6' ? 'Sachin Supervisor' : 'Kiran Supervisor',
          startDate: '2025-06-01',
          expectedReleaseDate: expRelease,
          status: asgnStatus,
          agreedDailyWagePaise: skill.wage,
          notes: `Operational plant deployment at ${plant.siteName}`,
          createdAt: '2025-06-01T08:00:00Z',
          createdByUserId: recruiter.id,
          updatedAt: '2026-10-15T12:00:00Z',
        };

        // Seed full verified KYC records so worker is fully eligible and verified
        kycRecords[id] = buildFullKycRecords(id, name, workerIdx);

        workerIdx++;
        asgnIdx++;
        recWorkerCount++;
      }
    }

    // 2. Generate Bench (Available & Verified) Workers
    for (let i = 0; i < plan.benchCount; i++) {
      const id = `w-${workerIdx}`;
      const empCode = `EMP-${String(workerIdx).padStart(3, '0')}`;
      const name = `${FIRST_NAMES[(workerIdx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(workerIdx * 7) % LAST_NAMES.length]}`;
      const skill = SKILLS[(workerIdx * 5) % SKILLS.length];
      const phone = `9822${String(100000 + workerIdx).slice(-6)}`;

      workers[id] = {
        id,
        workerId: empCode,
        name,
        phone,
        skillCategory: skill.skill,
        department: skill.dept,
        dailyWagePaise: skill.wage,
        status: 'ACTIVE',
        joiningDate: '2025-03-01',
        recruitedBy: {
          userId: recruiter.id,
          userName: recruiter.name,
          userRole: recruiter.role,
          recruitedAt: '2025-03-01T09:00:00Z',
          notes: `Bench reserve recruited by ${recruiter.name}`,
        },
        responsibleSupervisorId: plan.recId === 'usr-6' ? 'usr-6' : 'usr-4',
        responsibleSupervisorName: plan.recId === 'usr-6' ? 'Sachin Supervisor' : 'Kiran Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: `Anandi ${name.split(' ')[1]}`,
          relationship: 'Mother',
          phone: `98229${String(10000 + workerIdx).slice(-5)}`,
        },
        issuingHospitalId: 'hosp-lok-1',
        issuingHospitalName: 'Lokmanya Hospital Industrial Healthcare Division',
        doctorRegistrationNo: 'MMC-43210',
        createdAt: '2025-03-01T09:00:00Z',
        updatedAt: '2026-10-15T12:00:00Z',
      };

      // Verified KYC for bench availability
      kycRecords[id] = buildFullKycRecords(id, name, workerIdx);

      workerIdx++;
      recWorkerCount++;
    }

    // 3. Generate Awaiting Verification Workers
    for (let i = 0; i < plan.awaitingCount; i++) {
      const id = `w-${workerIdx}`;
      const empCode = `EMP-${String(workerIdx).padStart(3, '0')}`;
      const name = `${FIRST_NAMES[(workerIdx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(workerIdx * 7) % LAST_NAMES.length]}`;
      const skill = SKILLS[(workerIdx * 5) % SKILLS.length];
      const phone = `9822${String(100000 + workerIdx).slice(-6)}`;

      workers[id] = {
        id,
        workerId: empCode,
        name,
        phone,
        skillCategory: skill.skill,
        department: skill.dept,
        dailyWagePaise: skill.wage,
        status: 'ACTIVE',
        joiningDate: '2026-02-15',
        recruitedBy: {
          userId: recruiter.id,
          userName: recruiter.name,
          userRole: recruiter.role,
          recruitedAt: '2026-02-15T09:00:00Z',
          notes: `Awaiting documentation inspection`,
        },
        responsibleSupervisorId: plan.recId === 'usr-6' ? 'usr-6' : 'usr-4',
        responsibleSupervisorName: plan.recId === 'usr-6' ? 'Sachin Supervisor' : 'Kiran Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: `Kamal ${name.split(' ')[1]}`,
          relationship: 'Spouse',
          phone: `98229${String(10000 + workerIdx).slice(-5)}`,
        },
        issuingHospitalId: 'hosp-abmh-1',
        issuingHospitalName: 'Aditya Birla Memorial Hospital',
        doctorRegistrationNo: 'MMC-65432',
        createdAt: '2026-02-15T09:00:00Z',
        updatedAt: '2026-10-15T12:00:00Z',
      };
      // No verified KYC records -> Awaiting verification
      kycRecords[id] = [];

      workerIdx++;
      recWorkerCount++;
    }

    // 4. Generate In-Onboarding Workers
    for (let i = 0; i < plan.onboardingCount; i++) {
      const id = `w-${workerIdx}`;
      const empCode = `EMP-${String(workerIdx).padStart(3, '0')}`;
      const name = `${FIRST_NAMES[(workerIdx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(workerIdx * 7) % LAST_NAMES.length]}`;
      const skill = SKILLS[(workerIdx * 5) % SKILLS.length];
      const phone = `9822${String(100000 + workerIdx).slice(-6)}`;

      workers[id] = {
        id,
        workerId: empCode,
        name,
        phone,
        skillCategory: skill.skill,
        department: skill.dept,
        dailyWagePaise: skill.wage,
        status: 'ONBOARDING',
        joiningDate: '2026-04-01',
        recruitedBy: {
          userId: recruiter.id,
          userName: recruiter.name,
          userRole: recruiter.role,
          recruitedAt: '2026-04-01T09:00:00Z',
          notes: `Candidate joined in onboarding batch`,
        },
        responsibleSupervisorId: plan.recId === 'usr-6' ? 'usr-6' : 'usr-4',
        responsibleSupervisorName: plan.recId === 'usr-6' ? 'Sachin Supervisor' : 'Kiran Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: `Meera ${name.split(' ')[1]}`,
          relationship: 'Spouse',
          phone: `98229${String(10000 + workerIdx).slice(-5)}`,
        },
        createdAt: '2026-04-01T09:00:00Z',
        updatedAt: '2026-10-15T12:00:00Z',
      };
      kycRecords[id] = [];

      workerIdx++;
      recWorkerCount++;
    }

    // 5. Generate Needs Review Workers
    for (let i = 0; i < plan.reviewCount; i++) {
      const id = `w-${workerIdx}`;
      const empCode = `EMP-${String(workerIdx).padStart(3, '0')}`;
      const name = `${FIRST_NAMES[(workerIdx * 3) % FIRST_NAMES.length]} ${LAST_NAMES[(workerIdx * 7) % LAST_NAMES.length]}`;
      const skill = SKILLS[(workerIdx * 5) % SKILLS.length];
      const phone = `9822${String(100000 + workerIdx).slice(-6)}`;

      workers[id] = {
        id,
        workerId: empCode,
        name,
        phone,
        skillCategory: skill.skill,
        department: skill.dept,
        dailyWagePaise: skill.wage,
        status: 'ACTIVE',
        joiningDate: '2026-01-20',
        recruitedBy: {
          userId: recruiter.id,
          userName: recruiter.name,
          userRole: recruiter.role,
          recruitedAt: '2026-01-20T09:00:00Z',
          notes: `Flagged for manual name discrepancy review`,
        },
        responsibleSupervisorId: 'usr-6',
        responsibleSupervisorName: 'Sachin Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: `Suman ${name.split(' ')[1]}`,
          relationship: 'Spouse',
          phone: `98229${String(10000 + workerIdx).slice(-5)}`,
        },
        createdAt: '2026-01-20T09:00:00Z',
        updatedAt: '2026-10-15T12:00:00Z',
      };

      kycRecords[id] = [
        {
          id: `kyc-${id}-aadhaar`,
          workerId: id,
          documentType: 'AADHAAR',
          status: 'MANUAL_REVIEW',
          provider: 'OFFICIAL_GOVERNMENT_PORTAL',
          verificationMethod: 'MANUAL_PORTAL_INSPECTION',
          maskedIdentifier: `XXXX-XXXX-${String(1000 + workerIdx).slice(-4)}`,
          verifiedFields: { name: `${name.split(' ')[0]} ${name.split(' ')[1]}rao`, state: 'Maharashtra' },
          verifiedAt: '2026-01-21T10:00:00Z',
          auditTrail: [{ action: 'MANUAL_INSPECTION', status: 'MANUAL_REVIEW', timestamp: '2026-01-21T10:00:00Z', details: 'Name discrepancy detected between Aadhaar and Bank record', actorUserId: 'usr-1' }],
        },
      ];

      workerIdx++;
      recWorkerCount++;
    }
  }

  return { workers, assignments, kycRecords };
}

// Execute and write files
const { workers, assignments, kycRecords } = generateWorkforceDataset();

const dataDir = path.resolve(__dirname, '../../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const workforceFile = path.join(dataDir, 'workforce_records.json');
const workforceBak = path.join(dataDir, 'workforce_records.json.bak');
const kycFile = path.join(dataDir, 'kyc_records.json');
const kycBak = path.join(dataDir, 'kyc_records.json.bak');

const workforceJson = JSON.stringify({ workers, assignments, transfers: [] }, null, 2);
fs.writeFileSync(workforceFile, workforceJson, 'utf-8');
fs.writeFileSync(workforceBak, workforceJson, 'utf-8');
console.log(`Successfully wrote ${Object.keys(workers).length} workers and ${Object.keys(assignments).length} assignments to ${workforceFile} and .bak`);

const kycJson = JSON.stringify(kycRecords, null, 2);
fs.writeFileSync(kycFile, kycJson, 'utf-8');
fs.writeFileSync(kycBak, kycJson, 'utf-8');
console.log(`Successfully wrote KYC records for ${Object.keys(kycRecords).length} workers to ${kycFile} and .bak`);
