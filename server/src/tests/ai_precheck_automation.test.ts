// ============================================================================
// AI PRE-CHECK & OPERATIONS AUTOMATION - AUTOMATED TESTS
// Verifies:
// 1. Medical Form 33 & Police Clearance extraction with LocalRuleExtractor
// 2. Acknowledgement vs. Clearance gating (blocks tokens from being verified)
// 3. Approved Hospital Registry cross-checking (ABMH vs unapproved clinic)
// 4. Duplicate document SHA-256 and certificate number detection
// 5. Human Verification Gating: Pre-check does NOT auto-mark KYC as VERIFIED
// 6. Automation Engine: Cooldown-protected supervisor reminders, expiry scan,
//    release alerts, and human-in-the-loop draft review.
// ============================================================================

import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import { precheckService } from '../modules/ai_precheck/precheckService';
import { precheckRepository } from '../modules/ai_precheck/precheckRepository';
import { DocumentValidationEngine, validationEngine } from '../modules/ai_precheck/validationEngine';
import { localRuleExtractor } from '../modules/ai_precheck/extractors/localRuleExtractor';
import { ValidationFinding } from '../modules/ai_precheck/types';
import { automationEngine } from '../modules/automation/automationEngine';
import { automationRepository } from '../modules/automation/automationRepository';
import { kycRepository } from '../modules/kyc/kycRepository';
import { workforceRepository } from '../modules/workforce/workforceRepository';
import app from '../index';

describe('AI Pre-Check & Operations Automation Suite', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign({ id: 'usr-1', name: 'Sanjay Owner', role: Role.OWNER }, JWT_SECRET);
  const hrToken = jwt.sign({ id: 'usr-2', name: 'Rahul HR', role: Role.HR }, JWT_SECRET);
  const supervisorToken = jwt.sign({ id: 'usr-4', name: 'Kiran Supervisor', role: Role.SUPERVISOR }, JWT_SECRET);

  beforeAll((done) => {
    server = app.listen(0, () => {
      const port = (server.address() as any).port;
      baseUrl = `http://127.0.0.1:${port}/api`;
      done();
    });
  });

  afterAll((done) => {
    server.close(done);
  });

  // --------------------------------------------------------------------------
  // 1. LOCAL RULE EXTRACTOR - POLICE & MEDICAL SAMPLES
  // --------------------------------------------------------------------------
  describe('Local Rule Extractor - Industrial Documents', () => {
    it('should extract Form 33 Medical Fitness Certificate with approved hospital and doctor details', async () => {
      const sampleText = `
        MAHARASHTRA FACTORIES RULES, 1963
        FORM 33 - CERTIFICATE OF FITNESS
        (See Rule 68-T and Rule 102)
        
        Serial No: MED-F33-2026-908
        Hospital: Aditya Birla Memorial Hospital, Chinchwad, Pune
        Certifying Surgeon: Dr. Vivek Kulkarni, MBBS, DPH
        Doctor MMC Reg No: MMC-65432
        
        I hereby certify that I have personally examined:
        Name: Santosh Shinde
        Age: 32 Years
        Father's Name: Tukaram Shinde
        Residing at: Bhosari Gaonthan, Pune 411026
        
        Employment: Skilled Welder / Fabrication
        Date of Examination: 10/01/2026
        
        Physical Examination:
        Vision: 6/6 (Normal)
        Audiometry: Normal threshold, no occupational hearing loss
        Lungs & Spirometry: Normal FEV1/FVC
        
        Remarks: I certify him fit for employment in hazardous process / engineering workshop.
        Valid until: 09/01/2027
        Signature of Certifying Surgeon with Official Seal
      `;

      const fields = await localRuleExtractor.extractMedicalCertificate(sampleText);
      expect(fields.workerName?.value).toContain('Santosh Shinde');
      expect(fields.issuingHospitalName?.value).toContain('Aditya Birla Memorial Hospital');
      expect(fields.doctorRegistrationNo?.value).toBe('MMC-65432');
      expect(fields.certificateType?.value).toContain('Form 33');
      expect(fields.visionTestPassed?.value).toBe(true);
      expect(fields.audiometryTestPassed?.value).toBe(true);
    });

    it('should extract Police Clearance Certificate and distinguish from token slip', async () => {
      const clearanceText = `
        GOVERNMENT OF MAHARASHTRA
        OFFICE OF THE COMMISSIONER OF POLICE, PUNE CITY
        SPECIAL BRANCH - VERIFICATION CELL
        
        POLICE CLEARANCE CERTIFICATE / CHARACTER VERIFICATION REPORT
        Certificate No: PCC/PUNE/2026/88412
        Date of Issue: 12/01/2026
        
        This is to certify that character and antecedents of:
        Applicant: Prakash Gaikwad
        Police Station: Pimpri Police Station, Pune
        
        Verification Report:
        As per the records of this Commissionerate and concerned police station,
        THERE IS NO ADVERSE RECORD FOUND against the applicant.
        His character and antecedents are verified to be satisfactory for contractual employment.
        
        Sd/-
        Assistant Commissioner of Police, Special Branch, Pune
      `;

      const fields = await localRuleExtractor.extractPoliceCertificate(clearanceText);
      expect(fields.workerName?.value).toContain('Prakash Gaikwad');
      expect(fields.certificateNumber?.value).toBe('PCC/PUNE/2026/88412');
      expect(fields.isClearanceReport?.value).toBe(true);
      expect(fields.characterRemark?.value).toContain('NO ADVERSE RECORD FOUND');
    });

    it('should detect an Application Token / Acknowledgement Slip and mark isClearanceReport as FALSE', async () => {
      const tokenSlipText = `
        MAHARASHTRA POLICE CITIZEN PORTAL
        CHARACTER CERTIFICATE APPLICATION ACKNOWLEDGEMENT SLIP
        
        Application Token Number: MH-POL-PCC-2026-991204
        Date of Application: 05/02/2026
        Applicant Name: Santosh Shinde
        Application Status: Application Received. Verification in Progress.
        Note: This is merely an application receipt and does NOT confer police clearance or character verification.
      `;

      const fields = await localRuleExtractor.extractPoliceCertificate(tokenSlipText);
      expect(fields.isClearanceReport?.value).toBe(false);
      expect(fields.applicationTokenNumber?.value).toBe('MH-POL-PCC-2026-991204');
    });
  });

  // --------------------------------------------------------------------------
  // 2. DETERMINISTIC VALIDATION ENGINE
  // --------------------------------------------------------------------------
  describe('Deterministic Validation Engine Rules', () => {
    it('should flag ACKNOWLEDGEMENT_NOT_CLEARANCE with CRITICAL severity when token slip is analyzed', () => {
      const worker = workforceRepository.getWorkerById('w-1')!;
      const fields = {
        type: 'POLICE_VERIFICATION' as const,
        fields: {
          workerName: { value: 'Santosh Shinde', confidence: 0.95 },
          applicationTokenNumber: { value: 'MH-POL-9912', confidence: 0.9 },
          isClearanceReport: { value: false, confidence: 1.0 },
        },
      };

      const valResult = DocumentValidationEngine.validateDocument({
        worker,
        documentType: 'POLICE_VERIFICATION',
        extracted: fields,
        fileHash: 'dummy-hash-123',
        existingPrechecks: precheckRepository.getAllPrechecks(),
      });

      expect(valResult.needsHumanEscalation).toBe(true);
      const ackFinding = valResult.findings.find((f: ValidationFinding) => f.code === 'ACKNOWLEDGEMENT_NOT_CLEARANCE');
      expect(ackFinding).toBeDefined();
      expect(ackFinding?.severity).toBe('CRITICAL');
    });

    it('should flag UNAPPROVED_HOSPITAL_FACILITY when medical certificate is from unlisted clinic', () => {
      const worker = workforceRepository.getWorkerById('w-1')!;
      const fields = {
        type: 'MEDICAL' as const,
        fields: {
          workerName: { value: 'Santosh Shinde', confidence: 0.95 },
          issuingHospitalName: { value: 'Random Local Homeo Clinic, Akurdi', confidence: 0.9 },
          doctorRegistrationNo: { value: 'MMC-99999', confidence: 0.8 },
          examinationDate: { value: '2026-01-10', confidence: 0.95 },
          certificateType: { value: 'Form 33', confidence: 0.9 },
        },
      };

      const valResult = DocumentValidationEngine.validateDocument({
        worker,
        documentType: 'MEDICAL',
        extracted: fields,
        fileHash: 'dummy-hash-456',
        existingPrechecks: precheckRepository.getAllPrechecks(),
      });

      expect(valResult.isHospitalApproved).toBe(false);
      const hospFinding = valResult.findings.find((f: ValidationFinding) => f.code === 'UNAPPROVED_HOSPITAL_FACILITY');
      expect(hospFinding).toBeDefined();
      expect(hospFinding?.severity).toBe('WARNING');
    });

    it('should detect duplicate document SHA-256 and flag DUPLICATE_FILE_DETECTED', () => {
      const existingPrecheck = precheckRepository.getAllPrechecks()[0];
      expect(existingPrecheck).toBeDefined();

      const worker = workforceRepository.getWorkerById('w-2')!; // Different worker uploading same file
      const fields = {
        type: 'MEDICAL' as const,
        fields: {
          workerName: { value: 'Prakash Gaikwad', confidence: 0.95 },
          issuingHospitalName: { value: 'Aditya Birla Memorial Hospital', confidence: 0.9 },
          examinationDate: { value: '2026-01-15', confidence: 0.95 },
        },
      };

      const valResult = DocumentValidationEngine.validateDocument({
        worker,
        documentType: 'MEDICAL',
        extracted: fields,
        fileHash: existingPrecheck.fileHashSha256, // Exact duplicate hash
        existingPrechecks: precheckRepository.getAllPrechecks(),
      });

      expect(valResult.isDuplicateUpload).toBe(true);
      const dupFinding = valResult.findings.find((f: ValidationFinding) => f.code === 'DUPLICATE_FILE_DETECTED');
      expect(dupFinding).toBeDefined();
      expect(dupFinding?.severity).toBe('CRITICAL');
    });
  });

  // --------------------------------------------------------------------------
  // 3. HUMAN VERIFICATION GATING (SECURITY INTEGRITY)
  // --------------------------------------------------------------------------
  describe('Human Verification Gating (Security Assurance)', () => {
    it('accepting AI pre-check data does NOT alter official KYC VERIFIED status without human audit', async () => {
      // 1. Worker w-2 has unverified medical
      const kycBefore = kycRepository.getWorkerRecords('w-2');
      const medicalBefore = kycBefore.find(r => r.documentType === 'MEDICAL');
      const wasVerified = medicalBefore ? medicalBefore.status === 'VERIFIED' : false;
      expect(wasVerified).toBe(false);

      // 2. Perform AI precheck creation
      const precheck = await precheckService.processUploadedDocument({
        workerId: 'w-2',
        documentType: 'MEDICAL',
        file: {
          originalname: 'sample_form33.pdf',
          mimetype: 'application/pdf',
          size: 1024,
          buffer: Buffer.from('FORM 33 CERTIFICATE OF FITNESS ADITYA BIRLA MEMORIAL HOSPITAL Name: Prakash Gaikwad MMC-65432 Date: 2026-01-10 Fit for duty'),
        },
      });
      expect(['COMPLETED', 'NEEDS_ATTENTION']).toContain(precheck.processingStatus);

      // 3. Human accepts pre-check extraction
      const reviewRes = await fetch(`${baseUrl}/ai/precheck/${precheck.id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          decision: 'ACCEPTED',
          notes: 'Pre-check data accepted for manual verification workspace.',
        }),
      });

      const reviewData = await reviewRes.json();
      expect(reviewRes.status).toBe(200);
      expect((reviewData.record || reviewData.precheck).humanReviewDecision.decision).toBe('ACCEPTED');

      // 4. Verify that KYC record is STILL NOT automatically marked as VERIFIED!
      const kycAfter = kycRepository.getWorkerRecords('w-2');
      const medicalAfter = kycAfter.find(r => r.documentType === 'MEDICAL');
      expect(medicalAfter?.status).not.toBe('VERIFIED');
    });
  });

  // --------------------------------------------------------------------------
  // 4. AUTOMATION ENGINE: REMINDERS, EXPIRY, RELEASES, DRAFTS
  // --------------------------------------------------------------------------
  describe('Deterministic Automation Engine', () => {
    it('should generate supervisor draft reminder for missing mandatory documents', () => {
      const result = automationEngine.evaluateMissingDocs('MANUAL');
      expect(result.evaluatedCount).toBeGreaterThan(0);
      expect(Array.isArray(result.drafts)).toBe(true);

      // Cooldown test: immediately calling again should not generate duplicates
      const secondRun = automationEngine.evaluateMissingDocs('MANUAL');
      expect(secondRun.actionsGenerated).toBe(0); // Cooldown blocked duplicate drafts
    });

    it('should scan for expiring documents and produce categorized warnings', () => {
      const { alerts } = automationEngine.scanExpiringDocuments('MANUAL');
      expect(Array.isArray(alerts)).toBe(true);
      for (const alert of alerts) {
        expect(['EXPIRED', 'CRITICAL_7_DAYS', 'WARNING_30_DAYS']).toContain(alert.urgency);
      }
    });

    it('should scan worker releases and flag upcoming 7-day deadlines or overdue sign-offs', () => {
      const { reminders } = automationEngine.scanWorkerReleases('MANUAL');
      expect(Array.isArray(reminders)).toBe(true);
      for (const rem of reminders) {
        expect(['UPCOMING_7_DAYS', 'OVERDUE', 'SIGN_OFF_PENDING']).toContain(rem.status);
      }
    });

    it('should prioritize verification queue based on 48h active client deployments', () => {
      const queue = automationEngine.getVerificationQueuePriorities();
      expect(queue.length).toBeGreaterThan(0);
      // High priority items must appear first
      const firstItem = queue[0];
      expect(firstItem.priorityScore).toBeGreaterThanOrEqual(queue[queue.length - 1].priorityScore);
    });

    it('should support human review and confirmation of draft messages', async () => {
      // Fetch drafts via API
      const listRes = await fetch(`${baseUrl}/automation/drafts?status=DRAFT`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      const listData = await listRes.json();
      expect(listRes.status).toBe(200);
      expect(listData.drafts.length).toBeGreaterThan(0);

      const targetDraft = listData.drafts[0];

      // Human operator reviews and approves draft
      const reviewRes = await fetch(`${baseUrl}/automation/drafts/${targetDraft.id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          action: 'APPROVE',
        }),
      });

      const reviewData = await reviewRes.json();
      expect(reviewRes.status).toBe(200);
      expect(reviewData.draft.status).toBe('APPROVED');
      expect(reviewData.draft.reviewedBy).toBe('usr-2');

      // Human operator sends approved draft
      const sendRes = await fetch(`${baseUrl}/automation/drafts/${targetDraft.id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          action: 'SEND',
        }),
      });

      const sendData = await sendRes.json();
      expect(sendRes.status).toBe(200);
      expect(sendData.draft.status).toBe('SENT');
      expect(sendData.draft.sentAt).toBeDefined();
    });
  });
});
