// ============================================================================
// KYC PRODUCTION AUDIT REGRESSION TESTS
// Validates official portal destinations, workflow classifications, PII masking,
// concurrency control, persistence recovery, worker scope checks, and gating logic.
// ============================================================================

import fs from 'fs';
import path from 'path';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import { kycRepository, KycRepository } from '../modules/kyc/kycRepository';
import { kycService } from '../modules/kyc/kycService';
import { OFFICIAL_PORTALS } from '../modules/kyc/portalConfig';
import { maskAadhaar, maskPan, maskBankAccount, sanitizeAuditText } from '../modules/kyc/piiMasking';
import app from '../index';

describe('KYC Production Audit & Hardening Validation', () => {
  let server: any;
  let baseUrl: string;

  const hrToken = jwt.sign({ id: 'u-audit-hr-1', role: Role.HR }, JWT_SECRET);
  const ownerToken = jwt.sign({ id: 'u-audit-owner-1', role: Role.OWNER }, JWT_SECRET);
  const supervisorToken = jwt.sign({ id: 'u-audit-sup-1', role: Role.SUPERVISOR }, JWT_SECRET);
  const viewerToken = jwt.sign({ id: 'u-audit-viewer-1', role: Role.VIEWER }, JWT_SECRET);

  beforeAll((done) => {
    process.env.KYC_ENVIRONMENT = 'sandbox';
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
  // CHECK 1, 2, 3, 4: PORTAL URLS & WORKFLOW CLASSIFICATIONS
  // --------------------------------------------------------------------------
  describe('Official Portal Destinations & Capability Classification', () => {
    it('Aadhaar workflow should point to check-aadhaar-validity and state limitations', () => {
      const aadhaar = OFFICIAL_PORTALS.AADHAAR;
      expect(aadhaar.officialUrl).toBe('https://myaadhaar.uidai.gov.in/check-aadhaar-validity');
      expect(aadhaar.workflowType).toBe('REGISTRY_LOOKUP');
      expect(aadhaar.whatIsSupported).toContain('existence/active status');
      expect(aadhaar.limitations).toContain('Does NOT return full demographic name');
      expect(aadhaar.supportedFields).toContain('aadhaarNumber');
      expect(aadhaar.supportedFields).toContain('captcha');
    });

    it('PAN workflow should point to official ITD pre-login verifyYourPAN', () => {
      const pan = OFFICIAL_PORTALS.PAN;
      expect(pan.officialUrl).toBe('https://eportal.incometax.gov.in/iec/foservices/#/pre-login/verifyYourPAN');
      expect(pan.workflowType).toBe('REGISTRY_LOOKUP');
      expect(pan.isExternalPortal).toBe(true);
    });

    it('Driving Licence workflow should point to official Parivahan Sarathi service', () => {
      const dl = OFFICIAL_PORTALS.DRIVING_LICENCE;
      expect(dl.officialUrl).toContain('parivahan.gov.in/rcdlstatus');
      expect(dl.workflowType).toBe('REGISTRY_LOOKUP');
      expect(dl.isExternalPortal).toBe(true);
    });

    it('Bank Account, Medical, and Photograph must NOT have fictional/external URLs', () => {
      expect(OFFICIAL_PORTALS.BANK_ACCOUNT.isExternalPortal).toBe(false);
      expect(OFFICIAL_PORTALS.BANK_ACCOUNT.workflowType).toBe('PHYSICAL_INSPECTION');
      expect(OFFICIAL_PORTALS.BANK_ACCOUNT.officialUrl).toBeUndefined();

      expect(OFFICIAL_PORTALS.MEDICAL.isExternalPortal).toBe(false);
      expect(OFFICIAL_PORTALS.MEDICAL.workflowType).toBe('PHYSICAL_INSPECTION');
      expect(OFFICIAL_PORTALS.MEDICAL.officialUrl).toBeUndefined();

      expect(OFFICIAL_PORTALS.PHOTOGRAPH.isExternalPortal).toBe(false);
      expect(OFFICIAL_PORTALS.PHOTOGRAPH.workflowType).toBe('INTERNAL_INSPECTION');
      expect(OFFICIAL_PORTALS.PHOTOGRAPH.officialUrl).toBeUndefined();
    });

    it('UAN and Police verification must be distinguished as Authenticated and Token-Track workflows', () => {
      expect(OFFICIAL_PORTALS.UAN_PF.workflowType).toBe('AUTHENTICATED_PORTAL');
      expect(OFFICIAL_PORTALS.POLICE_VERIFICATION.workflowType).toBe('APPLICATION_TOKEN_TRACK');
    });
  });

  // --------------------------------------------------------------------------
  // CHECK 6: PERSISTENCE, CONCURRENCY & RECOVERY
  // --------------------------------------------------------------------------
  describe('Persistence, Concurrency Locking & Auto-Recovery', () => {
    it('should acquire and release lock properly', async () => {
      const workerId = 'w-1';
      const docType = 'AADHAAR';

      const lock1 = await kycRepository.acquireLock(workerId, docType);
      expect(lock1).toBe(true);

      // Concurrent request for same worker and doc should be rejected
      const lock2 = await kycRepository.acquireLock(workerId, docType);
      expect(lock2).toBe(false);

      // Release lock
      kycRepository.releaseLock(workerId, docType);
      const lock3 = await kycRepository.acquireLock(workerId, docType);
      expect(lock3).toBe(true);
      kycRepository.releaseLock(workerId, docType);
    });

    it('should return deep-cloned records so in-memory cache cannot be mutated out-of-band', () => {
      const records1 = kycRepository.getWorkerRecords('w-1');
      if (records1.length > 0) {
        records1[0].status = 'FAILED';
        // Re-fetching should still have the persistent value, not the mutated one
        const records2 = kycRepository.getWorkerRecords('w-1');
        expect(records2[0].status).toBe('VERIFIED');
      }
    });

    it('should survive corrupted JSON file by recovering from backup snapshot', () => {
      const dataDir = path.resolve(__dirname, '../../data');
      const recordsFile = path.join(dataDir, 'kyc_records.json');
      const bakFile = path.join(dataDir, 'kyc_records.json.bak');

      // Ensure valid record is written first so backup exists
      kycRepository.saveWorkerRecord('test-worker-backup', {
        id: 'test-w-bk',
        workerId: 'test-worker-backup',
        documentType: 'AADHAAR',
        status: 'VERIFIED',
        auditTrail: [],
      });

      expect(fs.existsSync(recordsFile)).toBe(true);
      expect(fs.existsSync(bakFile)).toBe(true);

      // Corrupt the primary file with invalid JSON
      fs.writeFileSync(recordsFile, '{ corrupted_json_syntax: [broken', 'utf-8');

      // Create a fresh repository instance simulating backend restart
      const freshRepo = new KycRepository();
      const recoveredRecords = freshRepo.getWorkerRecords('test-worker-backup');
      expect(recoveredRecords.length).toBeGreaterThan(0);
      expect(recoveredRecords[0].status).toBe('VERIFIED');
    });
  });

  // --------------------------------------------------------------------------
  // CHECK 7: RBAC & WORKER SCOPE VALIDATION
  // --------------------------------------------------------------------------
  describe('RBAC & Scope Enforcement', () => {
    it('should reject non-existent worker IDs with 404 instead of synthesizing fake records', async () => {
      const res = await fetch(`${baseUrl}/kyc/checklist/w-non-existent-99999`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      expect(res.status).toBe(404);
      const data = await res.json();
      expect(data.error).toContain('not found');
    });

    it('should allow legitimate company workers (e.g. SE-001) with real profiles', async () => {
      const res = await fetch(`${baseUrl}/kyc/checklist/SE-001`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.workerId).toBe('SE-001');
    });

    it('should deny SUPERVISOR and VIEWER from completing verification sessions', async () => {
      const supRes = await fetch(`${baseUrl}/kyc/session/complete/w-1`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${supervisorToken}` },
      });
      expect(supRes.status).toBe(403);

      const viewRes = await fetch(`${baseUrl}/kyc/session/complete/w-1`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${viewerToken}` },
      });
      expect(viewRes.status).toBe(403);
    });
  });

  // --------------------------------------------------------------------------
  // CHECK 8: GATING LOGIC & IRRELEVANT CHECKS
  // --------------------------------------------------------------------------
  describe('Gating Rules & Irrelevant Checks Evaluation', () => {
    it('should NOT block deployment for optional documents (e.g. Driving Licence for Unskilled Helper)', async () => {
      // w-5 is an Unskilled Helper. Base mandatory: AADHAAR, BANK_ACCOUNT, PHOTOGRAPH.
      // Driving Licence is optional for Helper.
      const summary = kycService.getChecklist({
        id: 'w-5',
        name: 'Vijay Kamble',
        skillCategory: 'Unskilled Helper',
      });

      const dlItem = summary.items.find(i => i.documentType === 'DRIVING_LICENCE');
      expect(dlItem?.isMandatory).toBe(false);

      // Verify that DL not being verified does NOT appear in blocking reasons
      const dlBlocking = summary.blockingReasons.some(r => r.includes('DRIVING_LICENCE'));
      expect(dlBlocking).toBe(false);
    });

    it('should strictly block deployment when mandatory document check fails', async () => {
      // Save a failed check on mandatory Aadhaar for worker w-2
      await kycService.recordQuickManualVerification({
        workerId: 'w-2',
        documentType: 'AADHAAR',
        status: 'FAILED',
        reason: 'Age band mismatch',
        reviewerUserId: 'u-audit-hr-1',
      });

      const res = await fetch(`${baseUrl}/kyc/session/complete/w-2`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain('Cannot complete verification session');
      expect(data.blockingReasons.some((r: string) => r.includes('AADHAAR'))).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // CHECK 9: PII MASKING & LOG SANITIZATION
  // --------------------------------------------------------------------------
  describe('PII Masking & Audit Trail Sanitization', () => {
    it('should mask 12-digit Aadhaar properly', () => {
      expect(maskAadhaar('123456789012')).toBe('XXXX-XXXX-9012');
      expect(maskAadhaar('1234 5678 9012')).toBe('XXXX-XXXX-9012');
      expect(maskAadhaar('XXXX-XXXX-9012')).toBe('XXXX-XXXX-9012');
    });

    it('should mask 10-char PAN properly', () => {
      expect(maskPan('ABCPS1234K')).toBe('XXXXX1234K');
    });

    it('should mask bank account properly', () => {
      expect(maskBankAccount('123456789012')).toBe('XXXXXX9012');
    });

    it('should scrub raw Aadhaar numbers from free-text audit notes automatically', async () => {
      const res = await fetch(`${baseUrl}/kyc/quick-verify/w-1/AADHAAR`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hrToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'VERIFIED',
          reason: 'Aadhaar 987654321098 verified via UIDAI portal',
          notes: 'Worker raw Aadhaar number is 9876-5432-1098 and verified active.',
          maskedIdentifier: '987654321098',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.maskedIdentifier).toBe('XXXX-XXXX-1098');
      expect(data.auditTrail[0].details).not.toContain('987654321098');
      expect(data.auditTrail[0].details).toContain('XXXX-XXXX-1098');
    });
  });
});
