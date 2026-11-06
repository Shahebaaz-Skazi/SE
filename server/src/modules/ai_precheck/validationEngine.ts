// ============================================================================
// DETERMINISTIC BUSINESS RULES VALIDATION ENGINE
// Strictly separates AI/OCR extraction from deterministic business validation.
// Evaluates required fields, name match, dates, approved hospitals, and duplicates.
// ============================================================================

import { DocumentType } from '../kyc/types';
import {
  ExtractedDocumentFields,
  ValidationFinding,
  PoliceCertificateExtractedFields,
  MedicalCertificateExtractedFields,
  DocumentPrecheckRecord,
} from './types';
import { hospitalRegistry } from '../workforce/hospitalRegistry';

export class DocumentValidationEngine {
  /**
   * Evaluates worker name matching using token-overlap and character similarity.
   */
  public static compareNames(nameA?: string, nameB?: string): { score: number; isMatch: boolean } {
    if (!nameA || !nameB) return { score: 0, isMatch: false };

    const cleanA = nameA.toLowerCase().replace(/[^a-z\s]/g, '').trim();
    const cleanB = nameB.toLowerCase().replace(/[^a-z\s]/g, '').trim();

    if (cleanA === cleanB) return { score: 1.0, isMatch: true };

    const tokensA = cleanA.split(/\s+/).filter(Boolean);
    const tokensB = cleanB.split(/\s+/).filter(Boolean);

    // Count overlapping tokens (handles "Ramesh Patil" vs "Patil Ramesh")
    let matchingTokens = 0;
    for (const t of tokensA) {
      if (tokensB.includes(t)) {
        matchingTokens++;
      } else if (tokensB.some(tb => tb.startsWith(t) || t.startsWith(tb))) {
        matchingTokens += 0.5; // Initial match
      }
    }

    const maxTokens = Math.max(tokensA.length, tokensB.length);
    const score = maxTokens > 0 ? Math.min(1.0, matchingTokens / maxTokens) : 0;
    return { score: Math.round(score * 100) / 100, isMatch: score >= 0.7 };
  }

  /**
   * Validates extracted fields against deterministic company compliance rules.
   */
  public static validateDocument(params: {
    documentType: DocumentType;
    extracted: ExtractedDocumentFields;
    worker: { id: string; name: string; phone?: string; skillCategory?: string };
    fileHash: string;
    existingPrechecks: DocumentPrecheckRecord[];
  }): {
    overallConfidenceScore: number;
    profileMatchScore: number;
    nameMatchConfidence: number;
    matchedFields: string[];
    mismatchedFields: string[];
    missingRequiredFields: string[];
    findings: ValidationFinding[];
    isHospitalApproved?: boolean;
    isDuplicateUpload: boolean;
    duplicateWorkerId?: string;
    needsHumanEscalation: boolean;
    escalationReasons: string[];
  } {
    const { documentType, extracted, worker, fileHash, existingPrechecks } = params;
    const findings: ValidationFinding[] = [];
    const matchedFields: string[] = [];
    const mismatchedFields: string[] = [];
    const missingRequiredFields: string[] = [];
    const escalationReasons: string[] = [];

    const todayStr = new Date().toISOString().split('T')[0];

    // ------------------------------------------------------------------------
    // 1. DUPLICATE DOCUMENT DETECTION (Content Hash & Certificate Number)
    // ------------------------------------------------------------------------
    let isDuplicateUpload = false;
    let duplicateWorkerId: string | undefined;

    const duplicateByHash = existingPrechecks.find(
      p => p.fileHashSha256 === fileHash && p.workerId !== worker.id
    );
    if (duplicateByHash) {
      isDuplicateUpload = true;
      duplicateWorkerId = duplicateByHash.workerId;
      findings.push({
        id: `fnd-dup-${Date.now()}`,
        code: 'DUPLICATE_FILE_DETECTED',
        severity: 'CRITICAL',
        title: 'Duplicate Document Upload Detected',
        description: `This exact file was already uploaded for another worker (${duplicateByHash.workerId}). Potential document recycling detected.`,
      });
      escalationReasons.push(`File hash matches document previously submitted for worker ${duplicateByHash.workerId}`);
    }

    // ------------------------------------------------------------------------
    // 2. DOCUMENT SPECIFIC VALIDATION
    // ------------------------------------------------------------------------
    let totalConfidence = 0;
    let fieldCount = 0;
    let isHospitalApproved: boolean | undefined;
    let nameMatchConfidence = 0;

    if (extracted.type === 'POLICE_VERIFICATION') {
      const f = extracted.fields as PoliceCertificateExtractedFields;

      // Required fields
      if (!f.workerName?.value) missingRequiredFields.push('workerName');
      if (!f.certificateNumber?.value && !f.applicationTokenNumber?.value) {
        missingRequiredFields.push('certificateNumber');
      }
      if (!f.issueDate?.value) missingRequiredFields.push('issueDate');

      // Confidence computation
      if (f.workerName) { totalConfidence += f.workerName.confidence; fieldCount++; }
      if (f.certificateNumber) { totalConfidence += f.certificateNumber.confidence; fieldCount++; }
      if (f.issueDate) { totalConfidence += f.issueDate.confidence; fieldCount++; }
      if (f.issuingAuthority) { totalConfidence += f.issuingAuthority.confidence; fieldCount++; }

      // Check for certificate number duplicates across other workers
      if (f.certificateNumber?.value) {
        const dupCert = existingPrechecks.find(
          p =>
            p.workerId !== worker.id &&
            p.extractedFields.type === 'POLICE_VERIFICATION' &&
            (p.extractedFields.fields as PoliceCertificateExtractedFields).certificateNumber?.value ===
              f.certificateNumber!.value
        );
        if (dupCert) {
          isDuplicateUpload = true;
          duplicateWorkerId = dupCert.workerId;
          findings.push({
            id: `fnd-dup-cert-${Date.now()}`,
            code: 'DUPLICATE_CERTIFICATE_NUMBER',
            severity: 'CRITICAL',
            title: 'Certificate Number Already Registered',
            description: `Police certificate reference "${f.certificateNumber.value}" was previously registered for worker ${dupCert.workerId}.`,
            field: 'certificateNumber',
          });
          escalationReasons.push(`Certificate number duplicate with worker ${dupCert.workerId}`);
        }
      }

      // Worker Name matching
      if (f.workerName?.value) {
        const match = this.compareNames(f.workerName.value, worker.name);
        nameMatchConfidence = match.score;
        if (match.isMatch) {
          matchedFields.push('workerName');
        } else {
          mismatchedFields.push('workerName');
          findings.push({
            id: `fnd-name-${Date.now()}`,
            code: 'NAME_MISMATCH',
            severity: 'CRITICAL',
            title: 'Worker Name Variance Detected',
            description: `Extracted name "${f.workerName.value}" does not match profile name "${worker.name}".`,
            field: 'workerName',
            sourceEvidence: f.workerName.evidenceSnippet,
          });
          escalationReasons.push(`Name discrepancy: "${f.workerName.value}" vs "${worker.name}"`);
        }
      }

      // Clearance vs Acknowledgement Gating
      if (f.isClearanceReport?.value === false) {
        findings.push({
          id: `fnd-pcc-ack-${Date.now()}`,
          code: 'ACKNOWLEDGEMENT_NOT_CLEARANCE',
          severity: 'CRITICAL',
          title: 'Application Receipt / Acknowledgement Only',
          description:
            'Uploaded document is an application token / submission receipt, not an authorized police character clearance certificate.',
          field: 'isClearanceReport',
          sourceEvidence: f.isClearanceReport.evidenceSnippet,
        });
        escalationReasons.push('Document is an application receipt, not an approved police clearance certificate');
      }

      // Adverse Record Check
      if (f.characterRemark?.value && f.characterRemark.value.includes('ADVERSE')) {
        findings.push({
          id: `fnd-pcc-adv-${Date.now()}`,
          code: 'ADVERSE_POLICE_REMARK',
          severity: 'CRITICAL',
          title: 'Adverse Record Noted in Police Report',
          description: 'Document contains an adverse entry or criminal record remark.',
          field: 'characterRemark',
        });
        escalationReasons.push('Police report contains adverse character entry');
      }

      // Date Consistency & Expiry Checks (PCC valid for 12 months)
      if (f.issueDate?.value) {
        if (f.issueDate.value > todayStr) {
          findings.push({
            id: `fnd-future-date-${Date.now()}`,
            code: 'FUTURE_ISSUE_DATE',
            severity: 'CRITICAL',
            title: 'Invalid Future Issue Date',
            description: `Certificate issue date (${f.issueDate.value}) is in the future.`,
            field: 'issueDate',
          });
          escalationReasons.push('Issue date in the future');
        } else {
          // Check 12 month age
          const issueDate = new Date(f.issueDate.value);
          const ageDays = (Date.now() - issueDate.getTime()) / (1000 * 60 * 60 * 24);
          if (ageDays > 365) {
            findings.push({
              id: `fnd-expired-pcc-${Date.now()}`,
              code: 'POLICE_CERTIFICATE_EXPIRED',
              severity: 'WARNING',
              title: 'Police Clearance Certificate Expired',
              description: `Certificate was issued on ${f.issueDate.value} (>12 months ago). Client factory policy requires verification within 12 months.`,
              field: 'issueDate',
            });
            escalationReasons.push('Police clearance older than 12 months');
          }
        }
      }
    } else if (extracted.type === 'MEDICAL') {
      const f = extracted.fields as MedicalCertificateExtractedFields;

      // Required fields for Form 33
      if (!f.workerName?.value) missingRequiredFields.push('workerName');
      if (!f.issuingHospitalName?.value) missingRequiredFields.push('issuingHospitalName');
      if (!f.examinationDate?.value && !f.issueDate?.value) missingRequiredFields.push('examinationDate');

      if (f.workerName) { totalConfidence += f.workerName.confidence; fieldCount++; }
      if (f.issuingHospitalName) { totalConfidence += f.issuingHospitalName.confidence; fieldCount++; }
      if (f.doctorRegistrationNo) { totalConfidence += f.doctorRegistrationNo.confidence; fieldCount++; }
      if (f.examinationDate) { totalConfidence += f.examinationDate.confidence; fieldCount++; }

      // Worker Name matching
      if (f.workerName?.value) {
        const match = this.compareNames(f.workerName.value, worker.name);
        nameMatchConfidence = match.score;
        if (match.isMatch) {
          matchedFields.push('workerName');
        } else {
          mismatchedFields.push('workerName');
          findings.push({
            id: `fnd-name-${Date.now()}`,
            code: 'NAME_MISMATCH',
            severity: 'CRITICAL',
            title: 'Worker Name Variance Detected',
            description: `Extracted name "${f.workerName.value}" does not match profile name "${worker.name}".`,
            field: 'workerName',
            sourceEvidence: f.workerName.evidenceSnippet,
          });
          escalationReasons.push(`Medical certificate examinee name "${f.workerName.value}" does not match worker "${worker.name}"`);
        }
      }

      // Approved Hospital Registry Validation
      if (f.issuingHospitalName?.value) {
        const allHospitals = hospitalRegistry.getAllHospitals();
        const matchedHospital = allHospitals.find(
          h =>
            h.name.toLowerCase().includes(f.issuingHospitalName!.value.toLowerCase()) ||
            f.issuingHospitalName!.value.toLowerCase().includes(h.name.toLowerCase()) ||
            (f.doctorRegistrationNo?.value && h.registrationNo === f.doctorRegistrationNo.value)
        );

        if (matchedHospital && matchedHospital.isActive) {
          isHospitalApproved = true;
          matchedFields.push('issuingHospitalName');
          findings.push({
            id: `fnd-hosp-ok-${Date.now()}`,
            code: 'APPROVED_HOSPITAL_VERIFIED',
            severity: 'INFO',
            title: 'Accredited Industrial Medical Center',
            description: `Hospital "${matchedHospital.name}" (${matchedHospital.location}) is verified in the Company-Approved Hospital Registry.`,
            field: 'issuingHospitalName',
          });
        } else {
          isHospitalApproved = false;
          findings.push({
            id: `fnd-hosp-unapproved-${Date.now()}`,
            code: 'UNAPPROVED_HOSPITAL_FACILITY',
            severity: 'WARNING',
            title: 'Hospital Not In Approved Registry',
            description: `"${f.issuingHospitalName.value}" is not listed in the Company-Approved Hospital Registry. Factories Act Form 33 must be issued by an authorized center.`,
            field: 'issuingHospitalName',
          });
          escalationReasons.push(`Issuing hospital "${f.issuingHospitalName.value}" is not in approved registry`);
        }
      }

      // Date Consistency & Medical Validity (12 Months under Factories Act)
      const examDateStr = f.examinationDate?.value || f.issueDate?.value;
      if (examDateStr) {
        if (examDateStr > todayStr) {
          findings.push({
            id: `fnd-future-exam-${Date.now()}`,
            code: 'FUTURE_EXAMINATION_DATE',
            severity: 'CRITICAL',
            title: 'Invalid Future Examination Date',
            description: `Examination date (${examDateStr}) is in the future.`,
            field: 'examinationDate',
          });
          escalationReasons.push('Medical examination date is in the future');
        } else {
          const examDate = new Date(examDateStr);
          const ageDays = (Date.now() - examDate.getTime()) / (1000 * 60 * 60 * 24);
          if (ageDays > 365) {
            findings.push({
              id: `fnd-expired-med-${Date.now()}`,
              code: 'MEDICAL_FITNESS_EXPIRED',
              severity: 'WARNING',
              title: 'Medical Fitness Certificate Expired',
              description: `Examination was conducted on ${examDateStr} (>12 months ago). Annual renewal required under the Factories Act.`,
              field: 'examinationDate',
            });
            escalationReasons.push('Form 33 medical fitness is expired (>12 months)');
          }
        }
      }

      // Doctor signature & seal warnings
      if (f.hasDoctorSignature && !f.hasDoctorSignature.value) {
        findings.push({
          id: `fnd-no-sig-${Date.now()}`,
          code: 'DOCTOR_SIGNATURE_MISSING',
          severity: 'WARNING',
          title: 'Doctor Signature Missing',
          description: 'No certifying surgeon signature detected on document.',
          field: 'hasDoctorSignature',
        });
      }
    }

    // Missing mandatory fields finding
    if (missingRequiredFields.length > 0) {
      findings.push({
        id: `fnd-missing-${Date.now()}`,
        code: 'MISSING_REQUIRED_FIELDS',
        severity: 'WARNING',
        title: 'Missing Required Fields',
        description: `The following required fields could not be clearly read from the document: ${missingRequiredFields.join(', ')}.`,
      });
      escalationReasons.push(`Missing readable fields: ${missingRequiredFields.join(', ')}`);
    }

    const overallConfidenceScore =
      fieldCount > 0 ? Math.round((totalConfidence / fieldCount) * 100) / 100 : 0.85;

    const hasCritical = findings.some(f => f.severity === 'CRITICAL');
    const warningCount = findings.filter(f => f.severity === 'WARNING').length;
    const needsHumanEscalation = hasCritical || warningCount >= 2 || nameMatchConfidence < 0.7;

    return {
      overallConfidenceScore,
      profileMatchScore: nameMatchConfidence,
      nameMatchConfidence,
      matchedFields,
      mismatchedFields,
      missingRequiredFields,
      findings,
      isHospitalApproved,
      isDuplicateUpload,
      duplicateWorkerId,
      needsHumanEscalation,
      escalationReasons,
    };
  }
}

export const validationEngine = new DocumentValidationEngine();
