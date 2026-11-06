// ============================================================================
// KYC CENTRAL SERVICE
// Orchestrates adapters, checklist evaluation, audit trail, and persistent records.
// ============================================================================

import {
  DocumentType,
  VerificationStatus,
  WorkerKycRecord,
  KycConsentRecord,
  KycChecklistSummary,
  NormalizedVerificationResult,
} from './types';
import { AadhaarOfflineAdapter } from './adapters/aadhaarOffline';
import { PanVerificationAdapter } from './adapters/panVerification';
import { BankVerificationAdapter } from './adapters/bankVerification';
import { DrivingLicenceAdapter } from './adapters/drivingLicence';
import { UanPfAdapter } from './adapters/uanPf';
import { OcrExtractionAdapter } from './adapters/ocrExtraction';
import { DigiLockerAdapter } from './adapters/digiLocker';
import { KycChecklistEngine } from './checklistEngine';
import { VerificationAdapter } from './adapters/base';
import { kycRepository } from './kycRepository';
import {
  maskAadhaar,
  maskPan,
  maskBankAccount,
  maskUan,
  sanitizeAuditText,
} from './piiMasking';

export class KycService {
  private checklistEngine: KycChecklistEngine;
  private adapters: Map<DocumentType, VerificationAdapter>;
  private ocrAdapter: OcrExtractionAdapter;
  private digiLockerAdapter: DigiLockerAdapter;

  constructor() {
    this.checklistEngine = new KycChecklistEngine();
    this.ocrAdapter = new OcrExtractionAdapter();
    this.digiLockerAdapter = new DigiLockerAdapter();

    this.adapters = new Map();
    this.adapters.set('AADHAAR', new AadhaarOfflineAdapter());
    this.adapters.set('PAN', new PanVerificationAdapter());
    this.adapters.set('BANK_ACCOUNT', new BankVerificationAdapter());
    this.adapters.set('DRIVING_LICENCE', new DrivingLicenceAdapter());
    this.adapters.set('UAN_PF', new UanPfAdapter());

    this.initializeDefaultRecords();
  }

  /**
   * Pre-populates verified records for standard initial workers.
   */
  private initializeDefaultRecords() {
    const defaultWorkers: { workerId: string; records: WorkerKycRecord[] }[] = [
      {
        workerId: 'w-1',
        records: [
          {
            id: 'kyc-w1-aadhaar',
            workerId: 'w-1',
            documentType: 'AADHAAR' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            provider: 'UIDAI_OFFLINE_SECURE_QR',
            verificationMethod: 'UIDAI_SECURE_QR_SIGNED',
            maskedIdentifier: 'XXXX-XXXX-4589',
            verifiedFields: {
              name: 'Santosh Shinde',
              dob: '1988-06-15',
              gender: 'Male',
              maskedAadhaar: 'XXXX-XXXX-4589',
              state: 'Maharashtra',
              signatureVerified: true,
            },
            verifiedAt: '2025-01-10T10:30:00Z',
            auditTrail: [
              {
                action: 'VERIFY_OFFLINE_QR',
                status: 'VERIFIED',
                timestamp: '2025-01-10T10:30:00Z',
                details: 'Digital signature cryptographically validated via UIDAI offline certificate.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-bank',
            workerId: 'w-1',
            documentType: 'BANK_ACCOUNT' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            provider: 'NPCI_PENNY_DROP_IMPS',
            verificationMethod: 'PENNY_DROP_IMPS',
            maskedIdentifier: 'XXXXXX4812',
            verifiedFields: {
              maskedAccount: 'XXXXXX4812',
              ifsc: 'SBIN0001234',
              bankName: 'State Bank of India',
              beneficiaryName: 'Santosh Shinde',
              nameMatchScore: 100,
            },
            verifiedAt: '2025-01-10T10:35:00Z',
            auditTrail: [
              {
                action: 'PENNY_DROP',
                status: 'VERIFIED',
                timestamp: '2025-01-10T10:35:00Z',
                details: 'Penny-drop transfer completed. Account active and name matched 100%.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-pan',
            workerId: 'w-1',
            documentType: 'PAN' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            provider: 'NSDL_AUTHORIZED_WEBSERVICE',
            verificationMethod: 'AUTHORIZED_WEBSERVICE',
            maskedIdentifier: 'ABCPS1234K',
            verifiedFields: {
              panNumber: 'ABCPS1234K',
              registeredName: 'Santosh Shinde',
              status: 'OPERATIVE_ACTIVE',
            },
            verifiedAt: '2025-01-10T10:40:00Z',
            auditTrail: [
              {
                action: 'PAN_LOOKUP',
                status: 'VERIFIED',
                timestamp: '2025-01-10T10:40:00Z',
                details: 'PAN verified with Income Tax database.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-photo',
            workerId: 'w-1',
            documentType: 'PHOTOGRAPH' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            verifiedAt: '2025-01-10T10:45:00Z',
            auditTrail: [
              {
                action: 'PHOTO_UPLOAD',
                status: 'VERIFIED',
                timestamp: '2025-01-10T10:45:00Z',
                details: 'Worker photograph approved.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-med',
            workerId: 'w-1',
            documentType: 'MEDICAL' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            expiryDate: '2027-01-01',
            verifiedAt: '2025-01-10T11:00:00Z',
            auditTrail: [
              {
                action: 'MEDICAL_APPROVAL',
                status: 'VERIFIED',
                timestamp: '2025-01-10T11:00:00Z',
                details: 'Occupational health clearance approved.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-pol',
            workerId: 'w-1',
            documentType: 'POLICE_VERIFICATION' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            expiryDate: '2026-12-31',
            verifiedAt: '2025-01-10T11:05:00Z',
            auditTrail: [
              {
                action: 'POLICE_VERIFICATION',
                status: 'VERIFIED',
                timestamp: '2025-01-10T11:05:00Z',
                details: 'Police verification ref PUN-POL-2025-1102 verified.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
          {
            id: 'kyc-w1-uan',
            workerId: 'w-1',
            documentType: 'UAN_PF' as DocumentType,
            status: 'VERIFIED' as VerificationStatus,
            provider: 'EPFO_UAN_GATEWAY',
            verificationMethod: 'EPFO_UAN_LOOKUP',
            maskedIdentifier: '101234567890',
            verifiedFields: {
              uan: '101234567890',
              memberName: 'Santosh Shinde',
              aadhaarSeeded: true,
            },
            verifiedAt: '2025-01-10T11:10:00Z',
            auditTrail: [
              {
                action: 'EPFO_VERIFY',
                status: 'VERIFIED',
                timestamp: '2025-01-10T11:10:00Z',
                details: 'UAN seeded and verified with EPFO portal.',
                actorUserId: 'u-owner-1',
              },
            ],
          },
        ],
      },
    ];

    kycRepository.initializeDefaultIfEmpty(defaultWorkers);
  }

  /**
   * Retrieves all KYC records for a worker.
   */
  public getWorkerKycRecords(workerId: string): WorkerKycRecord[] {
    return kycRepository.getWorkerRecords(workerId);
  }

  /**
   * Records formal worker consent.
   */
  public recordConsent(
    workerId: string,
    documentType: DocumentType,
    consentGiven: boolean,
    purpose: string,
    capturedByUserId: string,
    ipAddress?: string
  ): KycConsentRecord {
    const consent: KycConsentRecord = {
      id: `cst-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      workerId,
      documentType,
      consentGiven,
      purpose,
      ipAddress,
      timestamp: new Date().toISOString(),
      capturedByUserId,
    };
    kycRepository.saveConsent(workerId, consent);
    return consent;
  }

  /**
   * Evaluates worker checklist and deployment gating.
   */
  public getChecklist(
    worker: {
      id: string;
      name: string;
      phone?: string;
      skillCategory?: string;
      department?: string;
      siteId?: string;
    },
    allWorkers: Array<{ id: string; name: string; phone?: string; maskedAadhaar?: string }> = []
  ): KycChecklistSummary {
    const records = this.getWorkerKycRecords(worker.id);
    return this.checklistEngine.evaluateWorkerChecklist(worker, records, allWorkers);
  }

  /**
   * Executes verification using appropriate adapter.
   */
  public async executeVerification(
    worker: {
      id: string;
      name: string;
      phone?: string;
      dob?: string;
      gender?: string;
    },
    documentType: DocumentType,
    inputData: Record<string, any>,
    actorUserId: string
  ): Promise<NormalizedVerificationResult> {
    const lockAcquired = await kycRepository.acquireLock(worker.id, documentType);
    if (!lockAcquired) {
      throw new Error(`A verification for ${documentType} on worker ${worker.id} is already in progress.`);
    }

    try {
      // 1. Check or create consent record
      const consents = kycRepository.getConsents(worker.id);
      let activeConsent = consents.find(c => c.documentType === documentType && c.consentGiven);

      if (!activeConsent) {
        activeConsent = this.recordConsent(
          worker.id,
          documentType,
          true,
          `Verification of ${documentType} for Sonali Enterprises employment on-boarding`,
          actorUserId
        );
      }

      // 2. Select adapter
      const adapter = this.adapters.get(documentType);
      if (!adapter) {
        // For PHOTO, MEDICAL, POLICE or manual doc uploads without automated adapter
        return this.handleDirectDocumentRecord(worker.id, documentType, inputData, actorUserId);
      }

      // 3. Run verification
      const result = await adapter.verify({
        workerId: worker.id,
        workerProfile: worker,
        inputData,
        consentRecord: activeConsent,
      });

      // 4. Update worker record
      this.saveVerificationResult(worker.id, result, actorUserId, inputData.fileUrl);

      return result;
    } finally {
      kycRepository.releaseLock(worker.id, documentType);
    }
  }

  /**
   * Records a manual review action by authorized supervisor/HR.
   */
  public recordManualReview(
    workerId: string,
    documentType: DocumentType,
    status: 'VERIFIED' | 'FAILED' | 'MANUAL_REVIEW',
    notes: string,
    reviewerUserId: string,
    maskedIdentifier?: string
  ): WorkerKycRecord {
    const records = this.getWorkerKycRecords(workerId);
    let record = records.find(r => r.documentType === documentType);

    if (!record) {
      record = {
        id: `kyc-${workerId}-${documentType.toLowerCase()}`,
        workerId,
        documentType,
        status,
        maskedIdentifier,
        auditTrail: [],
      };
    }

    record.status = status;
    record.manualReviewNotes = notes;
    record.reviewedByUserId = reviewerUserId;
    record.reviewedAt = new Date().toISOString();
    if (status === 'VERIFIED') {
      record.verifiedAt = new Date().toISOString();
    }
    if (maskedIdentifier) {
      record.maskedIdentifier = maskedIdentifier;
    }

    record.auditTrail.unshift({
      action: 'MANUAL_REVIEW_DECISION',
      status,
      timestamp: new Date().toISOString(),
      details: `Manual review status set to ${status}: ${notes}`,
      actorUserId: reviewerUserId,
    });

    kycRepository.saveWorkerRecord(workerId, record);
    return record;
  }

  /**
   * Fast Result-Entry for Quick Verification Workspace.
   * Records outcomes, context-specific reasons, external portal usage, notes, and drafts.
   */
  public async recordQuickManualVerification(params: {
    workerId: string;
    documentType: DocumentType;
    status: VerificationStatus;
    reason?: string;
    notes?: string;
    reviewerUserId: string;
    portalUsed?: string;
    maskedIdentifier?: string;
    evidenceRef?: string;
    expiryDate?: string;
    isDraft?: boolean;
  }): Promise<WorkerKycRecord> {
    const {
      workerId,
      documentType,
      status,
      reason,
      notes,
      reviewerUserId,
      portalUsed,
      maskedIdentifier,
      evidenceRef,
      expiryDate,
      isDraft,
    } = params;

    const lockAcquired = await kycRepository.acquireLock(workerId, documentType);
    if (!lockAcquired) {
      throw new Error(`A concurrent verification operation is already in progress for ${documentType}`);
    }

    try {
      const records = this.getWorkerKycRecords(workerId);
      let record = records.find(r => r.documentType === documentType);

      if (!record) {
        record = {
          id: `kyc-${workerId}-${documentType.toLowerCase()}`,
          workerId,
          documentType,
          status: isDraft ? 'IN_PROGRESS' : status,
          auditTrail: [],
        };
      }

      if (!isDraft) {
        record.status = status;
        if (status === 'VERIFIED') {
          record.verifiedAt = new Date().toISOString();
        }
      } else {
        record.status = 'IN_PROGRESS';
      }

      // Sanitize inputs for PII protection
      const sanitizedReason = reason ? sanitizeAuditText(reason) : '';
      const sanitizedNotes = notes ? sanitizeAuditText(notes) : '';
      const sanitizedEvidenceRef = evidenceRef ? sanitizeAuditText(evidenceRef) : undefined;

      // Mask identifier according to document type
      let normalizedMaskedId = maskedIdentifier ? maskedIdentifier.trim() : record.maskedIdentifier;
      if (normalizedMaskedId) {
        if (documentType === 'AADHAAR') {
          normalizedMaskedId = maskAadhaar(normalizedMaskedId);
        } else if (documentType === 'PAN') {
          normalizedMaskedId = maskPan(normalizedMaskedId);
        } else if (documentType === 'BANK_ACCOUNT') {
          normalizedMaskedId = maskBankAccount(normalizedMaskedId);
        } else if (documentType === 'UAN_PF') {
          normalizedMaskedId = maskUan(normalizedMaskedId);
        }
        record.maskedIdentifier = normalizedMaskedId;
      }

      record.provider = portalUsed || 'OFFICIAL_GOVERNMENT_PORTAL';
      record.verificationMethod = 'MANUAL_PORTAL_INSPECTION';
      record.manualReviewNotes = sanitizedNotes || (sanitizedReason ? `Outcome: ${status} - Reason: ${sanitizedReason}` : '');
      record.reviewedByUserId = reviewerUserId;
      record.reviewedAt = new Date().toISOString();
      record.lastAttemptAt = new Date().toISOString();
      if (sanitizedEvidenceRef) {
        record.externalRefId = sanitizedEvidenceRef;
      }
      if (expiryDate) {
        record.expiryDate = expiryDate;
      }

      const actionName = isDraft ? 'MANUAL_DRAFT_SAVED' : 'MANUAL_PORTAL_INSPECTION';
      const detailMsg = isDraft
        ? `Draft saved for ${documentType}: ${sanitizedNotes || sanitizedReason || 'In progress'}`
        : `Manual inspection recorded via ${portalUsed || 'Official Portal'}: Status=${status}, Reason=${sanitizedReason || 'None'}, Notes=${sanitizedNotes || 'None'}, Ref=${sanitizedEvidenceRef || 'None'}`;

      record.auditTrail.unshift({
        action: actionName,
        status: record.status,
        timestamp: new Date().toISOString(),
        details: detailMsg,
        actorUserId: reviewerUserId,
      });

      kycRepository.saveWorkerRecord(workerId, record);
      return record;
    } finally {
      kycRepository.releaseLock(workerId, documentType);
    }
  }

  /**
   * Completes the entire verification session for a worker after checking gating rules.
   */
  public completeVerificationSession(
    worker: {
      id: string;
      name: string;
      skillCategory?: string;
      department?: string;
    },
    reviewerUserId: string
  ): { success: boolean; summary: KycChecklistSummary; error?: string } {
    const summary = this.getChecklist(worker);
    if (!summary.isEligibleForDeployment) {
      return {
        success: false,
        summary,
        error: `Cannot complete verification session: ${summary.blockingReasons.join('; ')}`,
      };
    }

    const records = this.getWorkerKycRecords(worker.id);
    if (records.length > 0) {
      records[0].auditTrail.unshift({
        action: 'VERIFICATION_SESSION_COMPLETED',
        status: 'VERIFIED',
        timestamp: new Date().toISOString(),
        details: 'All mandatory worker KYC documents verified and deployment unlocked.',
        actorUserId: reviewerUserId,
      });
      kycRepository.saveWorkerRecord(worker.id, records[0]);
    }

    return {
      success: true,
      summary,
    };
  }

  /**
   * Calculates overall verification summary statistics for dashboard and worker filters.
   */
  public getSummaryMetrics(allWorkers: Array<{ id: string; name: string; skillCategory?: string }>) {
    let awaitingVerification = 0;
    let inProgress = 0;
    let verifiedComplete = 0;
    let issuesCount = 0;
    let expiringCount = 0;

    const now = new Date();
    const sixtyDaysLater = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);

    for (const w of allWorkers) {
      const records = this.getWorkerKycRecords(w.id);
      const summary = this.checklistEngine.evaluateWorkerChecklist(w, records, allWorkers);

      if (summary.isEligibleForDeployment) {
        verifiedComplete++;
      } else if (records.length === 0 || records.every(r => r.status === 'NOT_STARTED')) {
        awaitingVerification++;
      } else {
        inProgress++;
      }

      if (
        summary.discrepancies.length > 0 ||
        records.some(r => ['FAILED', 'MISMATCH', 'DOCUMENT_EXPIRED'].includes(r.status))
      ) {
        issuesCount++;
      }

      for (const r of records) {
        if (r.expiryDate) {
          const exp = new Date(r.expiryDate);
          if (exp > now && exp <= sixtyDaysLater) {
            expiringCount++;
            break;
          }
        }
      }
    }

    return {
      totalWorkers: allWorkers.length,
      awaitingVerification,
      inProgress,
      verifiedComplete,
      issuesCount,
      expiringCount,
    };
  }

  /**
   * Helper to handle manual or direct documents like Medical and Police verification.
   */
  private handleDirectDocumentRecord(
    workerId: string,
    documentType: DocumentType,
    inputData: Record<string, any>,
    actorUserId: string
  ): NormalizedVerificationResult {
    const isVerified = inputData.status === 'VERIFIED';
    const status: VerificationStatus = isVerified ? 'VERIFIED' : 'MANUAL_REVIEW';

    const normalizedResult: NormalizedVerificationResult = {
      status,
      documentType,
      provider: 'DIRECT_AUTHORITY_CERTIFICATE',
      verificationMethod: 'DOCUMENT_INSPECTION',
      verifiedFields: {
        certificateRef: inputData.refNo || inputData.identifier,
        expiryDate: inputData.expiryDate,
        issuingAuthority: inputData.authority || 'Local Competent Authority',
      },
      verifiedAt: new Date().toISOString(),
      retryable: false,
      rawResponseSummary: `${documentType} certificate recorded and inspected.`,
    };

    this.saveVerificationResult(workerId, normalizedResult, actorUserId, inputData.fileUrl, inputData.expiryDate);

    return normalizedResult;
  }

  /**
   * Saves normalized result into the worker's record store with audit log.
   */
  private saveVerificationResult(
    workerId: string,
    result: NormalizedVerificationResult,
    actorUserId: string,
    fileUrl?: string,
    expiryDate?: string
  ): WorkerKycRecord {
    const records = this.getWorkerKycRecords(workerId);
    let record = records.find(r => r.documentType === result.documentType);

    if (!record) {
      record = {
        id: `kyc-${workerId}-${result.documentType.toLowerCase()}`,
        workerId,
        documentType: result.documentType,
        status: result.status,
        auditTrail: [],
      };
      records.push(record);
    }

    record.status = result.status;
    record.provider = result.provider;
    record.verificationMethod = result.verificationMethod;
    record.lastAttemptAt = result.verifiedAt;
    record.externalRefId = result.externalRefId;
    record.mismatchDetails = result.mismatchDetails;
    if (result.status === 'VERIFIED') {
      record.verifiedAt = result.verifiedAt;
    }
    if (fileUrl) record.fileUrl = fileUrl;
    if (expiryDate) record.expiryDate = expiryDate;

    // Masked identifier extraction
    if (result.verifiedFields.maskedAadhaar) {
      record.maskedIdentifier = result.verifiedFields.maskedAadhaar;
    } else if (result.verifiedFields.panNumber) {
      record.maskedIdentifier = result.verifiedFields.panNumber;
    } else if (result.verifiedFields.maskedAccount) {
      record.maskedIdentifier = result.verifiedFields.maskedAccount;
    } else if (result.verifiedFields.dlNumber) {
      record.maskedIdentifier = result.verifiedFields.dlNumber;
    } else if (result.verifiedFields.uan) {
      record.maskedIdentifier = result.verifiedFields.uan;
    }

    record.verifiedFields = result.verifiedFields;

    record.auditTrail.unshift({
      action: `VERIFICATION_${result.verificationMethod}`,
      status: result.status,
      timestamp: new Date().toISOString(),
      details: result.rawResponseSummary || `Verification attempt finished with status: ${result.status}`,
      actorUserId,
    });

    kycRepository.saveWorkerRecord(workerId, record);
    return record;
  }
}

// Export singleton instance
export const kycService = new KycService();
