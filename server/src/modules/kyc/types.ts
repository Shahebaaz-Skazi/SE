// ============================================================================
// WORKER KYC & VERIFICATION MODULE - TYPE DEFINITIONS
// ============================================================================

export type VerificationStatus =
  | 'NOT_STARTED'
  | 'CONSENT_REQUIRED'
  | 'IN_PROGRESS'
  | 'PENDING'
  | 'VERIFIED'
  | 'MISMATCH'
  | 'MANUAL_REVIEW'
  | 'DOCUMENT_EXPIRED'
  | 'UNABLE_TO_VERIFY'
  | 'PROVIDER_UNAVAILABLE'
  | 'FAILED';

export type DocumentType =
  | 'AADHAAR'
  | 'PAN'
  | 'DRIVING_LICENCE'
  | 'BANK_ACCOUNT'
  | 'UAN_PF'
  | 'PHOTOGRAPH'
  | 'MEDICAL'
  | 'POLICE_VERIFICATION'
  | 'LEAVING_CERTIFICATE'
  | 'NOC';

export interface FieldMismatch {
  field: string;
  expectedValue: string;
  actualValue: string;
  confidenceScore: number; // 0 to 1
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  reason: string;
}

export interface NormalizedVerificationResult {
  status: VerificationStatus;
  documentType: DocumentType;
  provider: string; // e.g., 'UIDAI_OFFLINE_QR', 'NSDL_PAN_WEBSERVICE', 'NPCI_PENNY_DROP'
  verificationMethod: string; // e.g., 'DIGITAL_SIGNATURE_XML', 'OFFLINE_QR_DECOMPRESS', 'API_SETU'
  verifiedFields: Record<string, any>; // Sensitive values masked (e.g. XXXX-XXXX-1234)
  verifiedAt: string; // ISO 8601
  externalRefId?: string;
  mismatchDetails?: FieldMismatch[];
  failureCode?: string;
  retryable: boolean;
  approximateCostPaise?: number; // Cost in paise (1 INR = 100 paise)
  rawResponseSummary?: string;
}

export interface KycConsentRecord {
  id: string;
  workerId: string;
  documentType: DocumentType;
  consentGiven: boolean;
  purpose: string;
  ipAddress?: string;
  timestamp: string;
  capturedByUserId: string;
}

export interface WorkerKycRecord {
  id: string;
  workerId: string;
  documentType: DocumentType;
  status: VerificationStatus;
  provider?: string;
  verificationMethod?: string;
  maskedIdentifier?: string;
  verifiedFields?: Record<string, any>;
  expiryDate?: string;
  fileUrl?: string;
  lastAttemptAt?: string;
  verifiedAt?: string;
  externalRefId?: string;
  mismatchDetails?: FieldMismatch[];
  manualReviewNotes?: string;
  reviewedByUserId?: string;
  reviewedAt?: string;
  auditTrail: {
    action: string;
    status: VerificationStatus;
    timestamp: string;
    details: string;
    actorUserId?: string;
  }[];
}

export interface KycChecklistItem {
  documentType: DocumentType;
  title: string;
  description: string;
  isMandatory: boolean;
  status: VerificationStatus;
  maskedIdentifier?: string;
  verifiedAt?: string;
  discrepanciesCount: number;
  lastError?: string;
}

export interface KycChecklistSummary {
  workerId: string;
  overallStatus: 'VERIFIED' | 'IN_PROGRESS' | 'PENDING' | 'REJECTED';
  isEligibleForDeployment: boolean;
  blockingReasons: string[];
  mandatoryTotal: number;
  mandatoryCompleted: number;
  items: KycChecklistItem[];
  discrepancies: FieldMismatch[];
  duplicateWarning?: {
    matchWorkerId: string;
    matchedField: string;
    matchScore: number;
  };
}

export interface KycPolicyRule {
  roleOrSkill?: string;
  siteId?: string;
  mandatoryDocs: DocumentType[];
  optionalDocs: DocumentType[];
}
