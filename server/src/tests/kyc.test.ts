// ============================================================================
// WORKER KYC & VERIFICATION MODULE - AUTOMATED TEST SUITE
// Tests all verification adapters, matching engine, checklist rules, APIs,
// persistence across restarts, authentication, and RBAC security gates.
// ============================================================================

import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { AadhaarOfflineAdapter } from '../modules/kyc/adapters/aadhaarOffline';
import { PanVerificationAdapter } from '../modules/kyc/adapters/panVerification';
import { BankVerificationAdapter } from '../modules/kyc/adapters/bankVerification';
import { DrivingLicenceAdapter } from '../modules/kyc/adapters/drivingLicence';
import { UanPfAdapter } from '../modules/kyc/adapters/uanPf';
import { OcrExtractionAdapter } from '../modules/kyc/adapters/ocrExtraction';
import { KycChecklistEngine } from '../modules/kyc/checklistEngine';
import {
  calculateNameSimilarity,
  calculateDobMatch,
  calculateGenderMatch,
  compareWorkerWithDocumentData,
  checkDuplicateWorker,
} from '../modules/kyc/matchingEngine';
import { kycService } from '../modules/kyc/kycService';
import { KycRepository } from '../modules/kyc/kycRepository';
import { JWT_SECRET } from '../modules/authMiddleware';
import app from '../index';

describe('Worker KYC Verification Module', () => {
  beforeAll(() => {
    process.env.KYC_ENVIRONMENT = 'sandbox';
  });

  // --------------------------------------------------------------------------
  // 1. AADHAAR OFFLINE ADAPTER & MASKING TESTS
  // --------------------------------------------------------------------------
  describe('AadhaarOfflineAdapter', () => {
    const adapter = new AadhaarOfflineAdapter();

    it('should correctly mask 12-digit Aadhaar numbers and never expose raw digits', () => {
      expect(AadhaarOfflineAdapter.maskAadhaar('123456789012')).toBe('XXXX-XXXX-9012');
      expect(AadhaarOfflineAdapter.maskAadhaar('1234 5678 9012')).toBe('XXXX-XXXX-9012');
      expect(AadhaarOfflineAdapter.maskAadhaar('9012')).toBe('XXXX-XXXX-9012');
      expect(AadhaarOfflineAdapter.maskAadhaar('')).toBe('XXXX-XXXX-XXXX');
    });

    it('should require worker consent before verification', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { textInput: 'TEST_SYNTHETIC_V2:Santosh Shinde|1988-06-15|Male|4589|Maharashtra|411018|VALID' },
        consentRecord: { consentGiven: false, purpose: '', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('CONSENT_REQUIRED');
      expect(result.failureCode).toBe('CONSENT_NOT_PROVIDED');
    });

    it('should parse official Secure QR format and verify cryptographically', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde', dob: '1988-06-15', gender: 'Male' },
        inputData: { textInput: 'TEST_SYNTHETIC_V2:Santosh Shinde|1988-06-15|Male|4589|Maharashtra|411018|VALID' },
        consentRecord: { consentGiven: true, purpose: 'Onboarding', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('VERIFIED');
      expect(result.verifiedFields.maskedAadhaar).toBe('XXXX-XXXX-4589');
      expect(result.verifiedFields.signatureVerified).toBe(true);
      expect(result.approximateCostPaise).toBe(0); // Offline check has zero third-party fee
    });

    it('should flag mismatch if Secure QR identity fields differ from worker record', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Prakash Gaikwad', dob: '1995-01-01', gender: 'Male' },
        inputData: { textInput: 'TEST_SYNTHETIC_V2:Santosh Shinde|1988-06-15|Male|4589|Maharashtra|411018|VALID' },
        consentRecord: { consentGiven: true, purpose: 'Onboarding', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('MISMATCH');
      expect(result.mismatchDetails).toBeDefined();
      expect(result.mismatchDetails!.length).toBeGreaterThan(0);
      expect(result.mismatchDetails!.some(m => m.field === 'name')).toBe(true);
    });

    it('should fail closed on malformed or corrupted inputs and never return demo fallbacks', async () => {
      const corruptInputs = [
        'GARBAGE_RANDOM_TEXT_NOT_BASE64_NOT_QR',
        Buffer.from('corrupt non-zlib payload that is longer than 256 bytes').toString('base64'),
        'INVALID_FORMAT_DATA_STRING',
      ];

      for (const input of corruptInputs) {
        const result = await adapter.verify({
          workerId: 'w-test-1',
          workerProfile: { name: 'Prakash Gaikwad' },
          inputData: { textInput: input },
          consentRecord: { consentGiven: true, purpose: 'Onboarding', capturedByUserId: 'u-1' },
        });

        expect(result.status).toBe('FAILED');
        expect(result.failureCode).toBe('MALFORMED_OR_CORRUPT_INPUT');
        // Must never expose fallback person details
        expect(result.verifiedFields.name).toBeUndefined();
        expect(result.verifiedFields.maskedAadhaar).toBeUndefined();
      }
    });

    it('should reject tampered cryptographic digital signature and fail closed', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { textInput: 'TEST_SYNTHETIC_V2:Santosh Shinde|1988-06-15|Male|4589|Maharashtra|411018|INVALID' },
        consentRecord: { consentGiven: true, purpose: 'Onboarding', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('FAILED');
      expect(result.failureCode).toBe('INVALID_DIGITAL_SIGNATURE');
    });

    it('should parse offline Paperless XML and check DigestValue integrity', () => {
      const xmlValid = `<?xml version="1.0"?>
      <OfflinePaperlessKyc referenceId="123456784589">
        <UidData>
          <Poi dob="1988-06-15" gender="M" name="Santosh Shinde"/>
          <Poa state="Maharashtra" pc="411018"/>
        </UidData>
        <Signature xmlns="http://www.w3.org/2000/09/xmldsig#">
          <SignedInfo>
            <Reference URI="">
              <DigestValue>INVALID_DIGEST_HERE</DigestValue>
            </Reference>
          </SignedInfo>
          <SignatureValue>MEQCIAg...</SignatureValue>
        </Signature>
      </OfflinePaperlessKyc>`;

      const res = adapter.parsePaperlessXml(xmlValid);
      expect(res.success).toBe(true);
      expect(res.data?.name).toBe('Santosh Shinde');
      expect(res.data?.maskedId).toBe('XXXX-XXXX-4589');
      // Because digest is invalid, signatureVerified should strictly be false
      expect(res.data?.signatureVerified).toBe(false);
    });
  });

  // --------------------------------------------------------------------------
  // 2. PAN VERIFICATION ADAPTER TESTS
  // --------------------------------------------------------------------------
  describe('PanVerificationAdapter', () => {
    const adapter = new PanVerificationAdapter();

    it('should validate 5-letter 4-digit 1-letter format and Individual (P) 4th char', () => {
      expect(PanVerificationAdapter.validatePanFormat('ABCPS1234K').valid).toBe(true);
      expect(PanVerificationAdapter.validatePanFormat('ABCPK9999Z').valid).toBe(true);

      // Rejects Company 'C' or Firm 'F'
      const companyPan = PanVerificationAdapter.validatePanFormat('ABCCS1234K');
      expect(companyPan.valid).toBe(false);
      expect(companyPan.reason).toContain("Must be 'P' for individual");

      // Rejects invalid structure
      const invalidLength = PanVerificationAdapter.validatePanFormat('ABC1234K');
      expect(invalidLength.valid).toBe(false);
    });

    it('should verify PAN in sandbox environment and return masked/normalized fields', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { identifier: 'ABCPS1234K' },
        consentRecord: { consentGiven: true, purpose: 'Tax compliance', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('VERIFIED');
      expect(result.verifiedFields.panNumber).toBe('ABCPS1234K');
      expect(result.approximateCostPaise).toBe(150);
    });

    it('should fail when PAN is invalid or marked inactive', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { identifier: 'ABCPS12349X' }, // Ends in 9X which triggers invalid test flag
        consentRecord: { consentGiven: true, purpose: 'Tax compliance', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('FAILED');
    });
  });

  // --------------------------------------------------------------------------
  // 3. BANK ACCOUNT ADAPTER TESTS
  // --------------------------------------------------------------------------
  describe('BankVerificationAdapter', () => {
    const adapter = new BankVerificationAdapter();

    it('should validate IFSC structure strictly', () => {
      expect(BankVerificationAdapter.validateIfsc('SBIN0001234')).toBe(true);
      expect(BankVerificationAdapter.validateIfsc('HDFC0000456')).toBe(true);
      expect(BankVerificationAdapter.validateIfsc('INVALIDIFSC')).toBe(false);
      expect(BankVerificationAdapter.validateIfsc('SBIN1001234')).toBe(false); // 5th char must be 0
    });

    it('should validate account number length between 9 and 18 digits', () => {
      expect(BankVerificationAdapter.validateAccountNumber('123456789012')).toBe(true);
      expect(BankVerificationAdapter.validateAccountNumber('12345')).toBe(false); // Too short
    });

    it('should simulate penny drop and verify beneficiary name matching', async () => {
      const result = await adapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { accountNumber: '123456789012', ifsc: 'SBIN0001234' },
        consentRecord: { consentGiven: true, purpose: 'Salary credit', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('VERIFIED');
      expect(result.verifiedFields.beneficiaryName).toBe('Santosh Shinde');
      expect(result.verifiedFields.nameMatchScore).toBe(100);
      expect(result.verifiedFields.maskedAccount).toBe('XXXXXX9012');
      expect(result.approximateCostPaise).toBe(250);
    });
  });

  // --------------------------------------------------------------------------
  // 4. DRIVING LICENCE & UAN ADAPTER TESTS
  // --------------------------------------------------------------------------
  describe('DrivingLicenceAdapter and UanPfAdapter', () => {
    it('should validate state code and detect expired driving licenses', async () => {
      const dlAdapter = new DrivingLicenceAdapter();

      const expiredResult = await dlAdapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde', dob: '1990-01-01' },
        inputData: { identifier: 'MH12 201500EXPD' },
        consentRecord: { consentGiven: true, purpose: 'Driver check', capturedByUserId: 'u-1' },
      });

      expect(expiredResult.status).toBe('DOCUMENT_EXPIRED');
      expect(expiredResult.failureCode).toBe('DL_EXPIRED');
    });

    it('should validate 12-digit UAN strictly', async () => {
      expect(UanPfAdapter.validateUan('101234567890')).toBe(true);
      expect(UanPfAdapter.validateUan('1012345')).toBe(false);
      expect(UanPfAdapter.validateUan('10123456789A')).toBe(false);

      const uanAdapter = new UanPfAdapter();
      const result = await uanAdapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { identifier: '101234567890' },
        consentRecord: { consentGiven: true, purpose: 'EPFO verification', capturedByUserId: 'u-1' },
      });

      expect(result.status).toBe('VERIFIED');
      expect(result.verifiedFields.aadhaarSeeded).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // 5. OCR ENGINE CONSTRAINTS
  // --------------------------------------------------------------------------
  describe('OcrExtractionAdapter', () => {
    it('should NEVER treat OCR extraction as authoritative verification', async () => {
      const ocrAdapter = new OcrExtractionAdapter();
      const result = await ocrAdapter.verify({
        workerId: 'w-test-1',
        workerProfile: { name: 'Santosh Shinde' },
        inputData: { textInput: 'INCOME TAX DEPARTMENT PAN: ABCPS1234K DOB: 15/06/1988' },
        consentRecord: { consentGiven: true, purpose: 'OCR scan', capturedByUserId: 'u-1' },
      });

      // Status must be MANUAL_REVIEW, NEVER VERIFIED!
      expect(result.status).toBe('MANUAL_REVIEW');
      expect(result.verifiedFields.authoritativeCheckRequired).toBe(true);
      expect(result.verifiedFields.extractedFields.panNumber.value).toBe('ABCPS1234K');
    });
  });

  // --------------------------------------------------------------------------
  // 6. MATCHING ENGINE & DISCREPANCY DETECTION
  // --------------------------------------------------------------------------
  describe('Matching Engine', () => {
    it('should compute fuzzy name similarity ignoring titles and token order', () => {
      const sim1 = calculateNameSimilarity('Santosh Shankar Shinde', 'Shinde Santosh Shankar');
      expect(sim1).toBeGreaterThanOrEqual(0.95);

      const sim2 = calculateNameSimilarity('Mr. Santosh Shinde', 'Shri Santosh Shinde');
      expect(sim2).toBe(1.0);

      const sim3 = calculateNameSimilarity('Santosh Shinde', 'Prakash Gaikwad');
      expect(sim3).toBeLessThan(0.4);
    });

    it('should handle DOB matching with full dates and year-only certificates', () => {
      expect(calculateDobMatch('1988-06-15', '15/06/1988').match).toBe(true);
      expect(calculateDobMatch('1988-06-15', '1988').score).toBe(0.9); // Year-only match
      expect(calculateDobMatch('1988-06-15', '1995-01-01').match).toBe(false);
    });

    it('should generate structured discrepancies when fields conflict', () => {
      const worker = { name: 'Santosh Shinde', dob: '1988-06-15', gender: 'Male' };
      const docData = { name: 'Santosh Gaikwad', dob: '1995-01-01', gender: 'Female' };

      const mismatches = compareWorkerWithDocumentData(worker, docData, 'Test Document');
      expect(mismatches.length).toBe(3);
      expect(mismatches.some(m => m.field === 'gender' && m.severity === 'CRITICAL')).toBe(true);
    });

    it('should detect duplicate workers with identical Aadhaar or phone without blind merge', () => {
      const currentWorker = {
        id: 'w-new',
        name: 'Santosh Shinde',
        maskedAadhaar: 'XXXX-XXXX-4589',
        phone: '9822012345',
      };
      const existingWorkers = [
        {
          id: 'w-1',
          name: 'Santosh Shankar Shinde',
          maskedAadhaar: 'XXXX-XXXX-4589',
          phone: '9822012345',
        },
      ];

      const dupCheck = checkDuplicateWorker(currentWorker, existingWorkers);
      expect(dupCheck.hasDuplicate).toBe(true);
      expect(dupCheck.duplicateRecord?.id).toBe('w-1');
      expect(dupCheck.duplicateRecord?.confidence).toBeGreaterThan(0.9);
    });
  });

  // --------------------------------------------------------------------------
  // 7. KYC CHECKLIST & DEPLOYMENT GATING ENGINE
  // --------------------------------------------------------------------------
  describe('KycChecklistEngine', () => {
    const engine = new KycChecklistEngine();

    it('should require Driving Licence for Forklift Operator role', () => {
      const reqs = engine.determineRequiredDocuments({ skillCategory: 'Forklift Operator' });
      expect(reqs.mandatory).toContain('DRIVING_LICENCE');
    });

    it('should require Medical Clearance for Welder role', () => {
      const reqs = engine.determineRequiredDocuments({ skillCategory: 'Skilled Welder' });
      expect(reqs.mandatory).toContain('MEDICAL');
    });

    it('should block deployment when mandatory KYC documents are missing', () => {
      const worker = { id: 'w-unverified', name: 'Fresh Worker', skillCategory: 'Welder' };
      const summary = engine.evaluateWorkerChecklist(worker, []);

      expect(summary.isEligibleForDeployment).toBe(false);
      expect(summary.blockingReasons.length).toBeGreaterThan(0);
      expect(summary.overallStatus).toBe('PENDING');
    });
  });

  // --------------------------------------------------------------------------
  // 8. KYC SERVICE ORCHESTRATION & PERSISTENCE
  // --------------------------------------------------------------------------
  describe('KYC Service Orchestration & Audit', () => {
    it('should retrieve worker checklist and deployment eligibility accurately', () => {
      const worker = { id: 'w-1', name: 'Santosh Shinde', skillCategory: 'Skilled Welder' };
      const summary = kycService.getChecklist(worker, []);

      expect(summary.workerId).toBe('w-1');
      expect(summary.items).toBeInstanceOf(Array);
      expect(summary.mandatoryTotal).toBeGreaterThan(0);
      expect(summary.isEligibleForDeployment).toBe(true);
    });

    it('should execute automated PAN verification via kycService and update records', async () => {
      const worker = { id: 'w-new-test', name: 'Santosh Shinde' };
      const result = await kycService.executeVerification(
        worker,
        'PAN',
        { identifier: 'ABCPS1234K' },
        'u-hr-1'
      );

      expect(result.status).toBe('VERIFIED');
      expect(result.documentType).toBe('PAN');
      expect(result.verifiedFields.panNumber).toBe('ABCPS1234K');

      const records = kycService.getWorkerKycRecords('w-new-test');
      const panRecord = records.find(r => r.documentType === 'PAN');
      expect(panRecord).toBeDefined();
      expect(panRecord?.status).toBe('VERIFIED');
    });

    it('should record manual review decisions with audit notes and reviewer identity', () => {
      const record = kycService.recordManualReview(
        'w-new-test',
        'MEDICAL',
        'VERIFIED',
        'Fitness certificate issued by Apex Occupational Health Center inspected and verified.',
        'u-owner-1',
        'MED-FIT-2025-08'
      );

      expect(record.status).toBe('VERIFIED');
      expect(record.manualReviewNotes).toContain('Apex Occupational Health Center');
      expect(record.reviewedByUserId).toBe('u-owner-1');
      expect(record.auditTrail.length).toBeGreaterThan(0);
      expect(record.auditTrail[0].action).toBe('MANUAL_REVIEW_DECISION');
    });

    it('should track full audit trail history for compliance inspection', () => {
      const records = kycService.getWorkerKycRecords('w-1');
      expect(records.length).toBeGreaterThan(0);

      const allAuditLogs = records.flatMap(r => r.auditTrail);
      expect(allAuditLogs.length).toBeGreaterThan(0);
      expect(allAuditLogs.some(a => a.status === 'VERIFIED')).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // 9. RESTART SURVIVAL & CONCURRENCY LOCKING (STAGE 2)
  // --------------------------------------------------------------------------
  describe('Persistence, Restart Survival & Concurrency Locking', () => {
    it('should reload records from disk after simulated service/repo restart', () => {
      // 1. Save record via service
      kycService.recordManualReview(
        'w-persisted-test',
        'BANK_ACCOUNT',
        'VERIFIED',
        'Account holder verified offline',
        'u-hr-1',
        'XXXXXX4511'
      );

      // 2. Instantiate completely new KycRepository simulating backend server reboot
      const reloadedRepo = new KycRepository();
      const records = reloadedRepo.getWorkerRecords('w-persisted-test');

      expect(records).toBeDefined();
      expect(records.length).toBeGreaterThan(0);
      const bankRec = records.find(r => r.documentType === 'BANK_ACCOUNT');
      expect(bankRec).toBeDefined();
      expect(bankRec?.status).toBe('VERIFIED');
      expect(bankRec?.maskedIdentifier).toBe('XXXXXX4511');
      expect(bankRec?.reviewedByUserId).toBe('u-hr-1');
    });

    it('should enforce concurrency locks and prevent duplicate parallel verifications', async () => {
      const repo = new KycRepository();
      const lock1 = await repo.acquireLock('w-lock-1', 'PAN');
      expect(lock1).toBe(true);

      // Second acquire attempt on identical key must be rejected
      const lock2 = await repo.acquireLock('w-lock-1', 'PAN');
      expect(lock2).toBe(false);

      // Release lock and verify it can now be acquired
      repo.releaseLock('w-lock-1', 'PAN');
      const lock3 = await repo.acquireLock('w-lock-1', 'PAN');
      expect(lock3).toBe(true);
      repo.releaseLock('w-lock-1', 'PAN');
    });
  });

  // --------------------------------------------------------------------------
  // 10. AUTHENTICATION & RBAC SECURITY GATES (STAGE 1)
  // --------------------------------------------------------------------------
  describe('KYC Endpoints - Authentication & RBAC Hardening', () => {
    let server: any;
    let baseUrl: string;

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

    it('should reject unauthenticated requests with 401 Unauthorized', async () => {
      const res = await fetch(`${baseUrl}/kyc/config`);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error).toContain('Token required');
    });

    it('should reject invalid or forged JWT tokens with 403 Forbidden', async () => {
      const res = await fetch(`${baseUrl}/kyc/config`, {
        headers: { Authorization: 'Bearer forged-invalid-token' },
      });
      expect(res.status).toBe(403);
    });

    it('should permit authenticated staff to view KYC policies', async () => {
      const token = jwt.sign({ id: 'u-viewer-1', role: Role.VIEWER }, JWT_SECRET);
      const res = await fetch(`${baseUrl}/kyc/config`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data.baseMandatoryDocs)).toBe(true);
    });

    it('should deny unauthorized roles from performing manual review actions', async () => {
      // VIEWER role is NOT permitted to make manual review decisions
      const token = jwt.sign({ id: 'u-viewer-1', role: Role.VIEWER }, JWT_SECRET);
      const res = await fetch(`${baseUrl}/kyc/manual-review/w-1/AADHAAR`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'VERIFIED',
          notes: 'Unauthorized approval attempt',
        }),
      });

      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error).toContain('Insufficient permissions');
    });

    it('should allow authorized HR/Owner to perform manual review and capture authenticated user ID', async () => {
      const token = jwt.sign({ id: 'u-hr-real-99', role: Role.HR }, JWT_SECRET);
      const res = await fetch(`${baseUrl}/kyc/manual-review/w-1/PHOTOGRAPH`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'VERIFIED',
          notes: 'Profile photo verified against physical badge',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('VERIFIED');
      // Proves user identity was derived from JWT, NEVER a hardcoded fallback!
      expect(data.reviewedByUserId).toBe('u-hr-real-99');
    });

    it('should reject access to out-of-scope or non-existent workers with 404', async () => {
      const token = jwt.sign({ id: 'u-hr-1', role: Role.HR }, JWT_SECRET);
      const res = await fetch(`${baseUrl}/kyc/checklist/worker-from-other-company-unknown`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      expect(res.status).toBe(404);
      const data = await res.json();
      expect(data.error).toContain('Worker worker-from-other-company-unknown not found in company records');
    });
  });
});
