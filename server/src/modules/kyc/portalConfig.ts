// ============================================================================
// OFFICIAL GOVERNMENT & AUTHORIZED SERVICE PORTAL CONFIGURATION
// Centralized mapping of official verification destinations, workflow types, and instructions.
// ============================================================================

import { DocumentType } from './types';

export type PortalWorkflowType =
  | 'REGISTRY_LOOKUP'           // Official public government search (Aadhaar, PAN, DL)
  | 'AUTHENTICATED_PORTAL'      // Requires employer or user login (EPFO)
  | 'APPLICATION_TOKEN_TRACK'   // Requires application reference/token (MahaPolice PCS)
  | 'PHYSICAL_INSPECTION'       // Direct inspection of signed/stamped physical certificate (Bank Passbook, Medical Form 33)
  | 'INTERNAL_INSPECTION';      // ERP internal visual check (Worker Photograph)

export interface OfficialPortalConfig {
  documentType: DocumentType;
  portalName: string;
  portalAuthority: string;
  officialUrl?: string;
  isExternalPortal: boolean;
  workflowType: PortalWorkflowType;
  badgeText: string;
  whatIsSupported: string;
  limitations: string;
  instructions: string[];
  supportedFields: string[];
  disclaimer: string;
}

export const OFFICIAL_PORTALS: Record<DocumentType, OfficialPortalConfig> = {
  AADHAAR: {
    documentType: 'AADHAAR',
    portalName: 'UIDAI myAadhaar — Check Aadhaar Validity',
    portalAuthority: 'Unique Identification Authority of India (Govt. of India)',
    officialUrl: 'https://myaadhaar.uidai.gov.in/check-aadhaar-validity',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'UIDAI Official Registry',
    whatIsSupported: 'Confirms Aadhaar existence/active status, age band (e.g. 20-30), gender, state of issuance, and last 3 digits of registered mobile number.',
    limitations: 'Does NOT return full demographic name, address, or photograph for privacy protection under Aadhaar Act Sec 29. Full name match requires offline QR/XML or PAN cross-comparison.',
    instructions: [
      'Enter the worker\'s 12-digit Aadhaar number and the Captcha code.',
      'Verify status shows "Aadhaar Number exists and is active".',
      'Check that the returned Age Band (e.g. 30-40 years) matches the worker\'s age.',
      'Verify that Gender and State (Maharashtra) match the worker\'s profile.',
      'Confirm that the registered Mobile Number has last 3 digits linked to worker.',
    ],
    supportedFields: ['aadhaarNumber', 'captcha'],
    disclaimer: 'Official UIDAI service for validating Aadhaar authenticity. Never enter OTPs or passwords on unauthorized third-party sites.',
  },
  PAN: {
    documentType: 'PAN',
    portalName: 'Income Tax Department e-Filing (Verify Your PAN)',
    portalAuthority: 'Income Tax Department, Ministry of Finance (Govt. of India)',
    officialUrl: 'https://eportal.incometax.gov.in/iec/foservices/#/pre-login/verifyYourPAN',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'Income Tax e-Filing Registry',
    whatIsSupported: 'Validates PAN operational status (Active/Inoperative), individual category (4th char P), and exact name & date of birth match against CBDT database.',
    limitations: 'Requires entering worker\'s registered mobile to receive a 6-digit OTP for pre-login verification.',
    instructions: [
      'Enter the 10-character PAN number (4th character must be "P" for Individual).',
      'Enter Full Name exactly as per PAN record and Date of Birth.',
      'Enter Mobile Number and submit the OTP if worker is present during onboarding.',
      'Verify status confirms "PAN is Active and details are as per PAN".',
    ],
    supportedFields: ['panNumber', 'fullName', 'dob', 'mobileNumber'],
    disclaimer: 'Validates PAN operational status and exact name matching directly against Central Board of Direct Taxes database.',
  },
  BANK_ACCOUNT: {
    documentType: 'BANK_ACCOUNT',
    portalName: 'Physical Passbook / Cheque Inspection & Corporate Netbanking',
    portalAuthority: 'Commercial / Cooperative Bank & RBI-Regulated Gateway',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'Document / Passbook Inspection',
    whatIsSupported: 'Validation of active bank account and account holder name via physical stamped passbook, personalized cancelled cheque, or authorized corporate netbanking penny-drop.',
    limitations: 'No public unauthenticated online portal exists on NPCI or RBI website for searching account holder names. Third-party marketing pages must not be used as verification portals.',
    instructions: [
      'Inspect physical bank passbook with authorized branch round stamp or original cancelled cheque with printed worker name.',
      'Confirm IFSC code matches an active commercial/cooperative bank branch in India.',
      'Verify account number length is 9 to 18 digits.',
      'Verify account holder beneficiary name matches worker\'s full name on Aadhaar/PAN.',
    ],
    supportedFields: ['accountNumber', 'ifsc', 'beneficiaryName', 'branchStampRef'],
    disclaimer: 'Ensures direct statutory wage credit into worker\'s personal bank account in compliance with the Payment of Wages Act.',
  },
  DRIVING_LICENCE: {
    documentType: 'DRIVING_LICENCE',
    portalName: 'MoRTH Parivahan Sarathi (Check DL Status)',
    portalAuthority: 'Ministry of Road Transport and Highways (Govt. of India)',
    officialUrl: 'https://parivahan.gov.in/rcdlstatus/?pur_cd=102',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'MoRTH Parivahan Sarathi',
    whatIsSupported: 'Validates driving licence status (Active/Suspended), validity period (Non-Transport and Transport expiry), vehicle classes (LMV, TRANS, HMV), and holder name.',
    limitations: 'Requires DL number and exact Date of Birth as recorded in the issuing RTO register.',
    instructions: [
      'Enter the Driving Licence Number and worker\'s Date of Birth.',
      'Solve the verification Captcha and click Check Status.',
      'Verify validity period is current (not expired).',
      'Confirm class of vehicle includes required endorsement (e.g., LMV, TRANS, FORKLIFT).',
    ],
    supportedFields: ['dlNumber', 'dob'],
    disclaimer: 'Mandatory statutory check for Forklift Operators, Crane Drivers, and Heavy Vehicle Operators before site deployment.',
  },
  UAN_PF: {
    documentType: 'UAN_PF',
    portalName: 'EPFO Unified Employer / Member Portal',
    portalAuthority: 'Employees\' Provident Fund Organisation (Ministry of Labour & Employment)',
    officialUrl: 'https://unifiedportal-emp.epfindia.gov.in/epfo/',
    isExternalPortal: true,
    workflowType: 'AUTHENTICATED_PORTAL',
    badgeText: 'EPFO Authenticated Portal',
    whatIsSupported: 'Verification of active 12-digit UAN, Aadhaar seeding status, bank account linking, and past member service record for Provident Fund compliance.',
    limitations: 'Requires authorized establishment login (Sonali Enterprises HR EPFO credentials) or worker login credentials. This is an authenticated portal, not an open public search registry.',
    instructions: [
      'Log into the EPFO Unified Employer Portal with Sonali Enterprises credentials (or Member Interface with worker).',
      'Search the 12-digit Universal Account Number (UAN).',
      'Confirm worker\'s Aadhaar is KYC-seeded and verified on the EPFO portal.',
      'Verify member name and father\'s name match previous service records.',
      'Ensure PF transfer/linking can proceed without compliance rejection.',
    ],
    supportedFields: ['uan', 'memberName'],
    disclaimer: 'Statutory compliance check for Provident Fund eligibility and ESIC seeding.',
  },
  POLICE_VERIFICATION: {
    documentType: 'POLICE_VERIFICATION',
    portalName: 'Maharashtra Police Character Verification (PCS)',
    portalAuthority: 'Maharashtra Police Citizen Portal (Govt. of Maharashtra)',
    officialUrl: 'https://pcs.mahaonline.gov.in/',
    isExternalPortal: true,
    workflowType: 'APPLICATION_TOKEN_TRACK',
    badgeText: 'MahaPolice PCS Token Tracking',
    whatIsSupported: 'Verification of character clearance status and digital certificate authenticity using the police application token number.',
    limitations: 'Requires the worker\'s Application Token Number / Reference ID from their local police clearance application.',
    instructions: [
      'Locate the verification application token / report reference number on the worker\'s clearance receipt.',
      'Check status on the MahaOnline Police Clearance Services portal.',
      'Verify police clearance certificate issue date is within valid policy window (last 12 months).',
      'Confirm "NO ADVERSE ENTRY / RECORD FOUND" clearance endorsement.',
    ],
    supportedFields: ['tokenNumber', 'policeStation', 'applicantName'],
    disclaimer: 'Mandatory security screening for workers accessing client factory premises (e.g. Tata Motors, Bharat Forge).',
  },
  MEDICAL: {
    documentType: 'MEDICAL',
    portalName: 'Occupational Health Fitness Certificate (Form 33)',
    portalAuthority: 'Certified Industrial Medical Officer / Factory Certifying Surgeon',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'Form 33 Physical Inspection',
    whatIsSupported: 'Verification of physical medical examination certificate (Form 33 under the Factories Act, 1948) signed and stamped by an authorized Certifying Surgeon / Industrial Medical Officer.',
    limitations: 'ESIC and state health departments do not operate an online public search registry for occupational fitness. Verification requires inspecting the physical certificate, doctor\'s MMC/MCI registration number, hospital seal, and audiometry/vision reports.',
    instructions: [
      'Inspect physical fitness certificate (Form 33) issued by an authorized Industrial Medical Officer.',
      'Check doctor\'s MMC/MCI registration number, official clinic seal, and signature.',
      'Confirm vision test (6/6 or corrected) and audiometry for noise-zone / welding workers.',
      'Verify certificate expiration date (valid for 12 months from date of examination).',
    ],
    supportedFields: ['certificateRef', 'doctorRegNo', 'fitnessDate'],
    disclaimer: 'Occupational health clearance required under the Factories Act, 1948 before workshop floor deployment.',
  },
  PHOTOGRAPH: {
    documentType: 'PHOTOGRAPH',
    portalName: 'Sonali Enterprises In-Person Visual Photo Match',
    portalAuthority: 'Sonali Enterprises HR & Security Management',
    isExternalPortal: false,
    workflowType: 'INTERNAL_INSPECTION',
    badgeText: 'In-Person Visual Match',
    whatIsSupported: 'In-person visual biometric comparison between the physical worker present during onboarding and their uploaded frontal passport portrait photo.',
    limitations: 'Internal visual inspection procedure. No external portal or third-party web service is involved or required.',
    instructions: [
      'Verify front-facing passport photograph with clear visibility of facial features.',
      'Ensure plain light background without sunglasses, caps, or face coverings.',
      'Confirm photo matches the physical worker standing in front of HR during onboarding.',
      'Approve for RFID gate pass and client site entry badge generation.',
    ],
    supportedFields: ['photoUrl'],
    disclaimer: 'Used for Sonali Enterprises worker identity card and client factory gate access pass generation.',
  },
  LEAVING_CERTIFICATE: {
    documentType: 'LEAVING_CERTIFICATE',
    portalName: 'School / College Leaving Certificate Inspection',
    portalAuthority: 'Educational Institution / State Board of Education',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'LC Physical Inspection',
    whatIsSupported: 'Validates worker official date of birth, mother tongue, place of birth, nationality, and school completion record.',
    limitations: 'State education boards do not offer open public APIs for older physical leaving certificates. Verification requires examining original stamped and signed transfer certificate.',
    instructions: [
      'Inspect original School / College Leaving Certificate or Transfer Certificate (TC).',
      'Verify institution registration number, serial number, headmaster/principal signature and seal.',
      'Confirm Date of Birth and Name match Aadhaar and educational record.',
      'Check reason for leaving and conduct remark (e.g. Good/Satisfactory).',
    ],
    supportedFields: ['certificateNumber', 'institutionName', 'dob', 'conductRemark'],
    disclaimer: 'Authenticates age, legal identity and educational history for factory compliance.',
  },
  NOC: {
    documentType: 'NOC',
    portalName: 'Previous Employer No Objection Certificate (NOC)',
    portalAuthority: 'Previous Authorized Employer / Factory Management',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'NOC Verification',
    whatIsSupported: 'Validates clean release from previous employer, no pending financial or disciplinary liabilities, and clearance for employment.',
    limitations: 'Requires inspecting authorized company letterhead, HR round stamp, authorized signatory name and designation, or direct email/telephone confirmation.',
    instructions: [
      'Inspect original No Objection Certificate issued on previous employer\'s official letterhead.',
      'Verify previous designation, relieving date, and clear statement of no pending dues.',
      'Check authorized signatory name, contact phone/email, and official seal.',
      'Verify worker identity matches relieving record.',
    ],
    supportedFields: ['employerName', 'relievingDate', 'signatoryDesignation', 'contactRef'],
    disclaimer: 'Ensures worker has no dual employment conflict or pending liabilities with previous employers.',
  },
};

