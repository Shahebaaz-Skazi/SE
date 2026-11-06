// ============================================================================
// OFFICIAL GOVERNMENT & AUTHORIZED PORTALS CONFIGURATION (CLIENT-SIDE)
// ============================================================================

export const OFFICIAL_PORTALS = {
  AADHAAR: {
    documentType: 'AADHAAR',
    portalName: 'UIDAI myAadhaar — Check Aadhaar Validity',
    portalAuthority: 'Unique Identification Authority of India (Govt. of India)',
    officialUrl: 'https://myaadhaar.uidai.gov.in/check-aadhaar-validity',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'UIDAI Official Registry',
    badgeColor: 'blue',
    whatIsSupported: 'Confirms Aadhaar existence/active status, age band (e.g. 20-30), gender, state of issuance, and last 3 digits of registered mobile number.',
    limitations: 'Does NOT return full demographic name, address, or photograph for privacy protection under Aadhaar Act Sec 29. Full name match requires offline QR/XML or PAN cross-comparison.',
    instructions: [
      'Enter the worker\'s 12-digit Aadhaar number and the Captcha code.',
      'Verify status confirms "Aadhaar Number exists and is active".',
      'Check that the returned Age Band (e.g. 30-40 years) matches the worker\'s age.',
      'Verify that Gender and State (Maharashtra) match the worker\'s profile.',
      'Confirm that the registered Mobile Number has last 3 digits linked to worker.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Aadhaar active; age band, gender, and state match profile',
        'UIDAI offline secure QR code signature verified',
        'Offline XML paperless KYC verified with worker OTP',
      ],
      FAILED: [
        'Aadhaar number invalid or cancelled by UIDAI',
        'Age band or gender mismatch with worker record',
        'State of issuance does not match residential history',
      ],
      MANUAL_REVIEW: [
        'Mobile number not linked or recently updated',
        'Aadhaar address pending update slip verification',
        'Minor age band boundary verification needed',
      ],
      UNABLE_TO_VERIFY: [
        'UIDAI resident portal down or timed out',
        'CAPTCHA failed repeatedly on external portal',
        'Network error connecting to UIDAI service',
      ],
    },
  },
  PAN: {
    documentType: 'PAN',
    portalName: 'Income Tax Department (Verify Your PAN)',
    portalAuthority: 'Income Tax Department, Ministry of Finance (Govt. of India)',
    officialUrl: 'https://eportal.incometax.gov.in/iec/foservices/#/pre-login/verifyYourPAN',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'Income Tax e-Filing Registry',
    badgeColor: 'emerald',
    whatIsSupported: 'Validates PAN operational status (Active/Inoperative), individual category (4th char P), and exact name & date of birth match against CBDT database.',
    limitations: 'Requires entering worker\'s registered mobile to receive a 6-digit OTP for pre-login verification.',
    instructions: [
      'Enter the 10-character PAN number (4th character must be "P" for Individual).',
      'Enter Full Name as per PAN record and Date of Birth.',
      'Enter Mobile Number and submit the OTP if worker is present.',
      'Verify status shows "PAN is Active and details are as per PAN".',
    ],
    outcomeReasons: {
      VERIFIED: [
        'PAN is active, operative, and name matches exactly',
        'PAN is operative and linked to Aadhaar',
        'Individual category (P) confirmed with IT database',
      ],
      FAILED: [
        'PAN marked Inactive or Deleted in Income Tax database',
        'Name mismatch with Income Tax record',
        'Category is Non-Individual (Company/Firm PAN)',
      ],
      MANUAL_REVIEW: [
        'PAN active but inoperative due to Aadhaar linkage pending',
        'Father\'s name variance between PAN and Aadhaar',
        'Middle name omitted on PAN card',
      ],
      UNABLE_TO_VERIFY: [
        'Income Tax portal down for scheduled maintenance',
        'OTP not received on worker\'s registered phone',
        'Session expired on IT e-Filing portal',
      ],
    },
  },
  BANK_ACCOUNT: {
    documentType: 'BANK_ACCOUNT',
    portalName: 'Physical Passbook / Cheque Inspection & Corporate Netbanking',
    portalAuthority: 'Commercial / Cooperative Bank & RBI-Regulated Gateway',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'Document / Passbook Inspection',
    badgeColor: 'cyan',
    whatIsSupported: 'Validation of active bank account and account holder name via physical stamped passbook, personalized cancelled cheque, or authorized corporate netbanking penny-drop.',
    limitations: 'No public unauthenticated online portal exists on NPCI or RBI website for searching account holder names. Third-party marketing pages must not be used as verification portals.',
    instructions: [
      'Inspect physical bank passbook with authorized branch round stamp or original cancelled cheque with printed worker name.',
      'Confirm IFSC code matches an active commercial/cooperative bank branch in India.',
      'Verify account number length is 9 to 18 digits.',
      'Verify account holder beneficiary name matches worker\'s full name on Aadhaar/PAN.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Bank passbook inspected with authorized bank branch stamp',
        'Cancelled cheque matches worker name and IFSC',
        'Penny drop completed, beneficiary name matches 100%',
      ],
      FAILED: [
        'Account closed, blocked, or invalid account number',
        'Beneficiary name belongs to another person (third party)',
        'Invalid IFSC code / inactive bank branch',
      ],
      MANUAL_REVIEW: [
        'Joint account with spouse / parent',
        'IFSC branch merged, bank name changed',
        'Initials in bank record vs full name in ERP',
      ],
      UNABLE_TO_VERIFY: [
        'Physical passbook/cheque not submitted by worker',
        'IMPS penny-drop gateway unavailable',
        'Beneficiary bank server timed out',
      ],
    },
  },
  DRIVING_LICENCE: {
    documentType: 'DRIVING_LICENCE',
    portalName: 'MoRTH Parivahan Sarathi (Check DL Status)',
    portalAuthority: 'Ministry of Road Transport and Highways (Govt. of India)',
    officialUrl: 'https://parivahan.gov.in/rcdlstatus/?pur_cd=102',
    isExternalPortal: true,
    workflowType: 'REGISTRY_LOOKUP',
    badgeText: 'MoRTH Parivahan Sarathi',
    badgeColor: 'amber',
    whatIsSupported: 'Validates driving licence status (Active/Suspended), validity period (Non-Transport and Transport expiry), vehicle classes (LMV, TRANS, HMV), and holder name.',
    limitations: 'Requires DL number and exact Date of Birth as recorded in the issuing RTO register.',
    instructions: [
      'Enter the Driving Licence Number and worker\'s Date of Birth.',
      'Solve the verification Captcha and click Check Status.',
      'Verify validity period is current (not expired).',
      'Confirm class of vehicle includes required endorsement (e.g., LMV, TRANS, FORKLIFT).',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Active DL on Parivahan, validity current, endorsed for role',
        'Transport licence verified for commercial site vehicle',
        'Valid LMV/Forklift endorsement confirmed',
      ],
      FAILED: [
        'Driving licence has expired',
        'DL suspended, revoked, or blacklisted in Sarathi',
        'Licence not valid for forklift / heavy machinery operation',
      ],
      MANUAL_REVIEW: [
        'Licence expires within the next 30 days',
        'Name spelling variance with identity documents',
        'Out-of-state licence, inter-state permit check needed',
      ],
      UNABLE_TO_VERIFY: [
        'Parivahan Sarathi server maintenance',
        'State transport database sync pending',
      ],
    },
  },
  UAN_PF: {
    documentType: 'UAN_PF',
    portalName: 'EPFO Unified Employer / Member Portal',
    portalAuthority: 'Employees\' Provident Fund Organisation',
    officialUrl: 'https://unifiedportal-emp.epfindia.gov.in/epfo/',
    isExternalPortal: true,
    workflowType: 'AUTHENTICATED_PORTAL',
    badgeText: 'EPFO Authenticated Portal',
    badgeColor: 'purple',
    whatIsSupported: 'Verification of active 12-digit UAN, Aadhaar seeding status, bank account linking, and past member service record for Provident Fund compliance.',
    limitations: 'Requires authorized establishment login (Sonali Enterprises HR EPFO credentials) or worker login credentials. This is an authenticated portal, not an open public search registry.',
    instructions: [
      'Log into the EPFO Unified Employer Portal with Sonali Enterprises credentials (or Member Interface with worker).',
      'Search the 12-digit Universal Account Number (UAN).',
      'Confirm worker\'s Aadhaar is KYC-seeded and verified on the EPFO portal.',
      'Verify member name and father\'s name match previous service records.',
      'Ensure PF transfer/linking can proceed without compliance rejection.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'UAN active and seeded with Aadhaar and bank details',
        'Member details verified on EPFO employer portal',
        'Previous service history successfully linked',
      ],
      FAILED: [
        'UAN does not exist in EPFO database',
        'Member name does not match worker records',
        'Multiple active conflicting UAN accounts detected',
      ],
      MANUAL_REVIEW: [
        'Aadhaar not seeded in UAN, joint declaration required',
        'Date of exit missing from previous employer',
      ],
      UNABLE_TO_VERIFY: [
        'EPFO employer portal service temporarily unreachable',
        'Employer unified gateway timed out',
      ],
    },
  },
  POLICE_VERIFICATION: {
    documentType: 'POLICE_VERIFICATION',
    portalName: 'Maharashtra Police Character Verification (PCS)',
    portalAuthority: 'Maharashtra Police Citizen Portal (Govt. of Maharashtra)',
    officialUrl: 'https://pcs.mahaonline.gov.in/',
    isExternalPortal: true,
    workflowType: 'APPLICATION_TOKEN_TRACK',
    badgeText: 'MahaPolice PCS Token Tracking',
    badgeColor: 'red',
    whatIsSupported: 'Verification of character clearance status and digital certificate authenticity using the police application token number.',
    limitations: 'Requires the worker\'s Application Token Number / Reference ID from their local police clearance application.',
    instructions: [
      'Locate the verification application token / report reference number on the worker\'s clearance receipt.',
      'Check status on the MahaOnline Police Clearance Services portal.',
      'Verify police clearance certificate issue date is within valid policy window (last 12 months).',
      'Confirm "NO ADVERSE ENTRY / RECORD FOUND" clearance endorsement.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Clean police clearance certificate verified with token ref',
        'No adverse record found on Maharashtra Police PCS portal',
        'Certificate valid for client factory site access',
      ],
      FAILED: [
        'Adverse criminal or civil remark noted in police report',
        'Police verification rejected by local commissionerate',
        'Forged or tampered clearance certificate detected',
      ],
      MANUAL_REVIEW: [
        'Application submitted, awaiting police inquiry report',
        'Address verification pending at native district station',
      ],
      UNABLE_TO_VERIFY: [
        'PCS token search returned no active record',
        'District SP office portal server unreachable',
      ],
    },
  },
  MEDICAL: {
    documentType: 'MEDICAL',
    portalName: 'Occupational Health Fitness Certificate (Form 33)',
    portalAuthority: 'Certified Industrial Medical Officer / Factory Certifying Surgeon',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'Form 33 Physical Inspection',
    badgeColor: 'emerald',
    whatIsSupported: 'Verification of physical medical examination certificate (Form 33 under the Factories Act, 1948) signed and stamped by an authorized Certifying Surgeon / Industrial Medical Officer.',
    limitations: 'ESIC and state health departments do not operate an online public search registry for occupational fitness. Verification requires inspecting the physical certificate, doctor\'s MMC/MCI registration number, hospital seal, and audiometry/vision reports.',
    instructions: [
      'Inspect physical fitness certificate (Form 33) issued by an authorized Industrial Medical Officer.',
      'Check doctor\'s MMC/MCI registration number, official clinic seal, and signature.',
      'Confirm vision test (6/6 or corrected) and audiometry for noise-zone / welding workers.',
      'Verify certificate expiration date (valid for 12 months from date of examination).',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Form 33 fitness certificate verified from authorized surgeon',
        'All statutory health benchmarks met under Factories Act',
        'Audiometry and vision tests cleared for industrial duty',
      ],
      FAILED: [
        'Declared medically unfit for heavy engineering / welding work',
        'Severe uncorrected vision or hearing impairment detected',
        'Medical certificate expired without renewal',
      ],
      MANUAL_REVIEW: [
        'Conditional fitness: re-examination recommended in 30 days',
        'Special PPE required (corrective lenses, respiratory gear)',
      ],
      UNABLE_TO_VERIFY: [
        'Physical certificate not submitted by worker',
        'Doctor registration seal smudged / unreadable',
      ],
    },
  },
  PHOTOGRAPH: {
    documentType: 'PHOTOGRAPH',
    portalName: 'Sonali Enterprises In-Person Visual Photo Match',
    portalAuthority: 'Sonali Enterprises HR & Security Management',
    isExternalPortal: false,
    workflowType: 'INTERNAL_INSPECTION',
    badgeText: 'In-Person Visual Match',
    badgeColor: 'slate',
    whatIsSupported: 'In-person visual biometric comparison between the physical worker present during onboarding and their uploaded frontal passport portrait photo.',
    limitations: 'Internal visual inspection procedure. No external portal or third-party web service is involved or required.',
    instructions: [
      'Verify front-facing passport photograph with clear visibility of facial features.',
      'Ensure plain light background without sunglasses, caps, or face coverings.',
      'Confirm photo matches the physical worker standing in front of HR during onboarding.',
      'Approve for RFID gate pass and client site entry badge generation.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Clear front portrait, white background, matches physical worker',
        'Approved for factory gate pass RFID printing',
      ],
      FAILED: [
        'Blurry, corrupted, or unidentifiable photograph',
        'Photo of photo / group photo / face covered',
        'Photo does not match worker present during interview',
      ],
      MANUAL_REVIEW: [
        'Old photograph, significant appearance change',
        'Low resolution image, physical retake recommended',
      ],
      UNABLE_TO_VERIFY: [
        'No photograph provided or file cannot be rendered',
      ],
    },
  },
  LEAVING_CERTIFICATE: {
    documentType: 'LEAVING_CERTIFICATE',
    portalName: 'School / College Leaving Certificate Inspection',
    portalAuthority: 'Educational Institution / State Board of Education',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'LC Physical Inspection',
    badgeColor: 'amber',
    whatIsSupported: 'Validates worker official date of birth, mother tongue, place of birth, nationality, and school completion record.',
    limitations: 'State education boards do not offer open public APIs for older physical leaving certificates. Verification requires examining original stamped and signed transfer certificate.',
    instructions: [
      'Inspect original School / College Leaving Certificate or Transfer Certificate (TC).',
      'Verify institution registration number, serial number, headmaster/principal signature and seal.',
      'Confirm Date of Birth and Name match Aadhaar and educational record.',
      'Check reason for leaving and conduct remark (e.g. Good/Satisfactory).',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Original leaving certificate verified with school seal and registration',
        'Date of birth and full name match official identity records',
        'Satisfactory/Good conduct record verified',
      ],
      FAILED: [
        'Certificate found to be forged, photocopied without stamp, or altered',
        'Date of birth contradicts Aadhaar/PAN record',
      ],
      MANUAL_REVIEW: [
        'Old or torn certificate, school contact needed for confirmation',
        'Name spelling variation between leaving certificate and Aadhaar',
      ],
      UNABLE_TO_VERIFY: [
        'Leaving certificate not submitted by worker',
        'School seal smudged or unreadable',
      ],
    },
  },
  NOC: {
    documentType: 'NOC',
    portalName: 'Previous Employer No Objection Certificate (NOC)',
    portalAuthority: 'Previous Authorized Employer / Factory Management',
    isExternalPortal: false,
    workflowType: 'PHYSICAL_INSPECTION',
    badgeText: 'NOC Verification',
    badgeColor: 'purple',
    whatIsSupported: 'Validates clean release from previous employer, no pending financial or disciplinary liabilities, and clearance for employment.',
    limitations: 'Requires inspecting authorized company letterhead, HR round stamp, authorized signatory name and designation, or direct email/telephone confirmation.',
    instructions: [
      'Inspect original No Objection Certificate issued on previous employer\'s official letterhead.',
      'Verify previous designation, relieving date, and clear statement of no pending dues.',
      'Check authorized signatory name, contact phone/email, and official seal.',
      'Verify worker identity matches relieving record.',
    ],
    outcomeReasons: {
      VERIFIED: [
        'Valid NOC verified with employer letterhead, authorized seal and signature',
        'Relieving date confirmed with no pending liabilities',
        'Direct HR verification completed with previous employer',
      ],
      FAILED: [
        'Worker was terminated for disciplinary misconduct or theft',
        'Active non-compete breach or unserved notice period liabilities',
        'Counterfeit or unverified letterhead',
      ],
      MANUAL_REVIEW: [
        'Employer contact unreachable for verbal confirmation',
        'Settlement dues in progress, provisional NOC submitted',
      ],
      UNABLE_TO_VERIFY: [
        'NOC document not provided by worker',
        'Previous employer closed operations or unreachable',
      ],
    },
  },
};

