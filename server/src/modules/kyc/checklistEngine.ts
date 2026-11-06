// ============================================================================
// CONFIGURABLE KYC CHECKLIST & GATING ENGINE
// ============================================================================

import {
  DocumentType,
  VerificationStatus,
  WorkerKycRecord,
  KycChecklistItem,
  KycChecklistSummary,
  KycPolicyRule,
  FieldMismatch,
} from './types';
import { checkDuplicateWorker } from './matchingEngine';

export class KycChecklistEngine {
  private defaultPolicy: KycPolicyRule = {
    mandatoryDocs: ['AADHAAR', 'BANK_ACCOUNT', 'PHOTOGRAPH'],
    optionalDocs: ['PAN', 'UAN_PF', 'MEDICAL', 'POLICE_VERIFICATION', 'LEAVING_CERTIFICATE', 'NOC'],
  };

  /**
   * Evaluates required documents based on worker role, department, and site.
   */
  public determineRequiredDocuments(worker: {
    skillCategory?: string;
    department?: string;
    siteId?: string;
    isPfEligible?: boolean;
  }): { mandatory: DocumentType[]; optional: DocumentType[] } {
    const mandatory = new Set<DocumentType>(this.defaultPolicy.mandatoryDocs);
    const optional = new Set<DocumentType>(this.defaultPolicy.optionalDocs);

    const skillLower = (worker.skillCategory || '').toLowerCase();

    // Roles requiring Driving Licence
    if (skillLower.includes('forklift') || skillLower.includes('driver') || skillLower.includes('crane')) {
      mandatory.add('DRIVING_LICENCE');
      optional.delete('DRIVING_LICENCE');
    }

    // Industrial / Fabrication / Hazardous roles requiring medical and police checks
    if (
      skillLower.includes('weld') ||
      skillLower.includes('fitter') ||
      skillLower.includes('machin') ||
      skillLower.includes('electric')
    ) {
      mandatory.add('MEDICAL');
      optional.delete('MEDICAL');
    }

    // High security or statutory compliance
    if (worker.isPfEligible || skillLower.includes('welder') || skillLower.includes('fitter')) {
      mandatory.add('PAN');
      mandatory.add('UAN_PF');
      optional.delete('PAN');
      optional.delete('UAN_PF');
    }

    return {
      mandatory: Array.from(mandatory),
      optional: Array.from(optional),
    };
  }

  /**
   * Evaluates the complete KYC state for a worker.
   */
  public evaluateWorkerChecklist(
    worker: {
      id: string;
      name: string;
      phone?: string;
      skillCategory?: string;
      department?: string;
      siteId?: string;
    },
    kycRecords: WorkerKycRecord[],
    allWorkers: Array<{ id: string; name: string; phone?: string; maskedAadhaar?: string }> = []
  ): KycChecklistSummary {
    const reqs = this.determineRequiredDocuments(worker);
    const blockingReasons: string[] = [];
    const allDiscrepancies: FieldMismatch[] = [];

    const recordMap = new Map<DocumentType, WorkerKycRecord>();
    kycRecords.forEach(r => recordMap.set(r.documentType, r));

    const allDocTypes: DocumentType[] = [
      'AADHAAR',
      'PAN',
      'BANK_ACCOUNT',
      'DRIVING_LICENCE',
      'UAN_PF',
      'PHOTOGRAPH',
      'MEDICAL',
      'POLICE_VERIFICATION',
      'LEAVING_CERTIFICATE',
      'NOC',
    ];

    let mandatoryCompleted = 0;
    const items: KycChecklistItem[] = [];

    let maskedAadhaarForDupCheck: string | undefined;

    for (const docType of allDocTypes) {
      const isMandatory = reqs.mandatory.includes(docType);
      const record = recordMap.get(docType);
      const status: VerificationStatus = record ? record.status : 'NOT_STARTED';

      if (docType === 'AADHAAR' && record?.maskedIdentifier) {
        maskedAadhaarForDupCheck = record.maskedIdentifier;
      }

      if (record?.mismatchDetails && record.mismatchDetails.length > 0) {
        allDiscrepancies.push(...record.mismatchDetails);
      }

      if (isMandatory) {
        if (status === 'VERIFIED') {
          mandatoryCompleted++;
        } else if (status === 'NOT_STARTED') {
          blockingReasons.push(`Mandatory document ${docType} has not been submitted or verified.`);
        } else if (status === 'CONSENT_REQUIRED') {
          blockingReasons.push(`Worker consent required to verify ${docType}.`);
        } else if (status === 'MISMATCH') {
          blockingReasons.push(`Identity mismatch detected on ${docType} verification.`);
        } else if (status === 'DOCUMENT_EXPIRED') {
          blockingReasons.push(`${docType} document is expired.`);
        } else if (status === 'MANUAL_REVIEW') {
          blockingReasons.push(`${docType} is currently awaiting mandatory human review approval.`);
        } else if (status === 'FAILED') {
          blockingReasons.push(`Verification failed for ${docType}.`);
        } else if (status === 'PROVIDER_UNAVAILABLE') {
          blockingReasons.push(`Verification provider for ${docType} is unavailable; requires manual clearance.`);
        } else {
          blockingReasons.push(`${docType} verification is currently ${status}.`);
        }
      }

      items.push({
        documentType: docType,
        title: this.getDocTitle(docType),
        description: this.getDocDescription(docType),
        isMandatory,
        status,
        maskedIdentifier: record?.maskedIdentifier,
        verifiedAt: record?.verifiedAt,
        discrepanciesCount: record?.mismatchDetails?.length || 0,
      });
    }

    // Duplicate worker identity check
    const dupCheck = checkDuplicateWorker(
      {
        id: worker.id,
        name: worker.name,
        phone: worker.phone,
        maskedAadhaar: maskedAadhaarForDupCheck,
      },
      allWorkers
    );

    let duplicateWarning: KycChecklistSummary['duplicateWarning'] = undefined;
    if (dupCheck.hasDuplicate && dupCheck.duplicateRecord) {
      duplicateWarning = {
        matchWorkerId: dupCheck.duplicateRecord.id,
        matchedField: dupCheck.duplicateRecord.reason,
        matchScore: dupCheck.duplicateRecord.confidence,
      };
      blockingReasons.push(`Potential duplicate profile alert: ${dupCheck.duplicateRecord.reason}`);
    }

    const isEligibleForDeployment = blockingReasons.length === 0;

    let overallStatus: KycChecklistSummary['overallStatus'] = 'PENDING';
    if (isEligibleForDeployment) {
      overallStatus = 'VERIFIED';
    } else if (mandatoryCompleted > 0) {
      overallStatus = 'IN_PROGRESS';
    } else if (blockingReasons.some(r => r.includes('failed') || r.includes('duplicate'))) {
      overallStatus = 'REJECTED';
    }

    return {
      workerId: worker.id,
      overallStatus,
      isEligibleForDeployment,
      blockingReasons,
      mandatoryTotal: reqs.mandatory.length,
      mandatoryCompleted,
      items,
      discrepancies: allDiscrepancies,
      duplicateWarning,
    };
  }

  private getDocTitle(type: DocumentType): string {
    const titles: Record<DocumentType, string> = {
      AADHAAR: 'Aadhaar Card (Offline e-KYC)',
      PAN: 'Permanent Account Number (PAN)',
      BANK_ACCOUNT: 'Bank Account & Penny Drop',
      DRIVING_LICENCE: 'Driving Licence',
      UAN_PF: 'EPFO UAN / Provident Fund',
      PHOTOGRAPH: 'Worker Passport Photo',
      MEDICAL: 'Occupational Medical Fitness',
      POLICE_VERIFICATION: 'Police Verification Record',
      LEAVING_CERTIFICATE: 'School / Previous Employer Leaving Certificate',
      NOC: 'No Objection Certificate (NOC)',
    };
    return titles[type] || type;
  }

  private getDocDescription(type: DocumentType): string {
    const desc: Record<DocumentType, string> = {
      AADHAAR: 'Cryptographically verified via UIDAI Secure QR / signed e-KYC XML (Masked format).',
      PAN: 'Verified with official Income Tax database for individual (P) status.',
      BANK_ACCOUNT: 'Verified via IMPS Penny-drop to confirm account holder name & IFSC.',
      DRIVING_LICENCE: 'Validated via MoRTH Sarathi registry for required vehicle classes.',
      UAN_PF: 'Verified with EPFO database for Aadhaar-seeded member record.',
      PHOTOGRAPH: 'Recent frontal face photograph for ERP badge and facial match.',
      MEDICAL: 'Annual medical fitness test certificate from recognized occupational clinic.',
      POLICE_VERIFICATION: 'Local police station character certificate or digital verification ref.',
      LEAVING_CERTIFICATE: 'Previous employer release letter or educational school leaving certificate for DOB verification.',
      NOC: 'Clearance declaration from previous establishment or local gram panchayat.',
    };
    return desc[type] || '';
  }
}
