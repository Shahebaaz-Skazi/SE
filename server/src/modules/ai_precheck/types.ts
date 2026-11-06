// ============================================================================
// AI-ASSISTED DOCUMENT PRE-CHECK & OPERATIONS - TYPE DEFINITIONS
// ============================================================================

import { DocumentType, VerificationStatus } from '../kyc/types';

export type PrecheckProcessingStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'NEEDS_ATTENTION'
  | 'FAILED';

export type FindingSeverity = 'INFO' | 'WARNING' | 'CRITICAL';

export interface ExtractedFieldItem<T = string> {
  value: T;
  confidence: number; // 0.0 to 1.0 (Machine-learning or heuristic confidence score)
  evidenceSnippet?: string; // Text excerpt from document where value was located
  page?: number;
  isNormalized?: boolean;
}

// Extracted fields for Police Clearance Certificates
export interface PoliceCertificateExtractedFields {
  workerName?: ExtractedFieldItem<string>;
  certificateNumber?: ExtractedFieldItem<string>;
  applicationTokenNumber?: ExtractedFieldItem<string>;
  issuingAuthority?: ExtractedFieldItem<string>; // e.g. "Pune Police Commissionerate"
  policeStation?: ExtractedFieldItem<string>;
  issueDate?: ExtractedFieldItem<string>; // YYYY-MM-DD
  validityDate?: ExtractedFieldItem<string>; // YYYY-MM-DD (if explicitly stated)
  isClearanceReport?: ExtractedFieldItem<boolean>; // True = Official clearance; False = Only application token/acknowledgement
  characterRemark?: ExtractedFieldItem<string>; // e.g. "NO ADVERSE RECORD FOUND"
  maskedIdentityRef?: ExtractedFieldItem<string>; // Masked Aadhaar/PAN mentioned in report
}

// Extracted fields for Occupational Medical Certificates (Form 33 Factories Act)
export interface MedicalCertificateExtractedFields {
  workerName?: ExtractedFieldItem<string>;
  issuingHospitalName?: ExtractedFieldItem<string>;
  hospitalLocation?: ExtractedFieldItem<string>;
  doctorName?: ExtractedFieldItem<string>;
  doctorRegistrationNo?: ExtractedFieldItem<string>; // MMC/MCI registration
  examinationDate?: ExtractedFieldItem<string>; // YYYY-MM-DD
  issueDate?: ExtractedFieldItem<string>; // YYYY-MM-DD
  expiryDate?: ExtractedFieldItem<string>; // Next examination due (YYYY-MM-DD)
  certificateType?: ExtractedFieldItem<string>; // e.g. "Form 33 - Certificate of Fitness"
  hasAuthorizedSealOrStamp?: ExtractedFieldItem<boolean>;
  hasDoctorSignature?: ExtractedFieldItem<boolean>;
  heightCm?: ExtractedFieldItem<number>;
  weightKg?: ExtractedFieldItem<number>;
  visionTestPassed?: ExtractedFieldItem<boolean>;
  audiometryTestPassed?: ExtractedFieldItem<boolean>;
}

export type ExtractedDocumentFields =
  | { type: 'POLICE_VERIFICATION'; fields: PoliceCertificateExtractedFields }
  | { type: 'MEDICAL'; fields: MedicalCertificateExtractedFields }
  | { type: 'GENERAL'; fields: Record<string, ExtractedFieldItem<any>> };

export interface ValidationFinding {
  id: string;
  code: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  field?: string;
  sourceEvidence?: string;
}

export interface PrecheckReviewDecision {
  decision: 'ACCEPTED' | 'CORRECTED' | 'REPLACEMENT_REQUESTED' | 'ESCALATED' | 'REJECTED';
  reviewerUserId: string;
  reviewerName: string;
  reviewedAt: string; // ISO 8601
  notes?: string;
  correctedFields?: Record<string, any>;
}

export interface DocumentPrecheckRecord {
  id: string;
  workerId: string;
  documentType: DocumentType;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  storagePath: string;
  fileHashSha256: string; // Used for duplicate upload detection
  processingStatus: PrecheckProcessingStatus;
  processingProvider: string; // e.g. "LOCAL_HEURISTIC_PARSER" or "GEMINI_2_FLASH"
  processedAt: string;
  ocrExtractedTextPreview: string; // First 500 chars, sanitized
  extractedFields: ExtractedDocumentFields;
  overallConfidenceScore: number; // 0.0 to 1.0 (Purely advisory)
  profileMatchScore: number; // 0.0 to 1.0 (Worker name/phone matching)
  nameMatchConfidence: number;
  matchedFields: string[];
  mismatchedFields: string[];
  missingRequiredFields: string[];
  findings: ValidationFinding[];
  isHospitalApproved?: boolean;
  isDuplicateUpload?: boolean;
  duplicateWorkerId?: string;
  needsHumanEscalation: boolean;
  escalationReasons: string[];

  // Review status
  humanReviewDecision?: PrecheckReviewDecision;
  createdAt: string;
  updatedAt: string;
}
