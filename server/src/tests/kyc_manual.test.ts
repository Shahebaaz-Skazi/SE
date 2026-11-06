// ============================================================================
// QUICK MANUAL VERIFICATION SYSTEM - AUTOMATED INTEGRATION TESTS
// Tests official portal launcher, fast result entry, session drafts & completion,
// summary metrics, and RBAC security gates.
// ============================================================================

import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import { kycService } from '../modules/kyc/kycService';
import { OFFICIAL_PORTALS } from '../modules/kyc/portalConfig';
import app from '../index';

describe('Quick Manual Worker Verification System', () => {
  let server: any;
  let baseUrl: string;

  const hrToken = jwt.sign({ id: 'u-hr-portal-1', role: Role.HR }, JWT_SECRET);
  const ownerToken = jwt.sign({ id: 'u-owner-portal-1', role: Role.OWNER }, JWT_SECRET);
  const viewerToken = jwt.sign({ id: 'u-viewer-portal-1', role: Role.VIEWER }, JWT_SECRET);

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
  // 1. OFFICIAL PORTAL CONFIGURATION
  // --------------------------------------------------------------------------
  describe('Official Portal Launcher Configuration', () => {
    it('should return official portals configuration for all supported document types', async () => {
      const res = await fetch(`${baseUrl}/kyc/portals`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.AADHAAR).toBeDefined();
      expect(data.AADHAAR.officialUrl).toBe('https://myaadhaar.uidai.gov.in/check-aadhaar-validity');
      expect(data.AADHAAR.workflowType).toBe('REGISTRY_LOOKUP');
      expect(data.AADHAAR.instructions.length).toBeGreaterThan(0);

      expect(data.PAN).toBeDefined();
      expect(data.PAN.officialUrl).toContain('incometax.gov.in');
      expect(data.PAN.workflowType).toBe('REGISTRY_LOOKUP');

      expect(data.DRIVING_LICENCE).toBeDefined();
      expect(data.DRIVING_LICENCE.officialUrl).toContain('parivahan.gov.in');
      expect(data.DRIVING_LICENCE.workflowType).toBe('REGISTRY_LOOKUP');

      expect(data.BANK_ACCOUNT).toBeDefined();
      expect(data.BANK_ACCOUNT.isExternalPortal).toBe(false);
      expect(data.BANK_ACCOUNT.workflowType).toBe('PHYSICAL_INSPECTION');

      expect(data.UAN_PF).toBeDefined();
      expect(data.UAN_PF.workflowType).toBe('AUTHENTICATED_PORTAL');

      expect(data.POLICE_VERIFICATION).toBeDefined();
      expect(data.POLICE_VERIFICATION.workflowType).toBe('APPLICATION_TOKEN_TRACK');

      expect(data.MEDICAL).toBeDefined();
      expect(data.MEDICAL.isExternalPortal).toBe(false);
      expect(data.MEDICAL.workflowType).toBe('PHYSICAL_INSPECTION');

      expect(data.PHOTOGRAPH).toBeDefined();
      expect(data.PHOTOGRAPH.isExternalPortal).toBe(false);
      expect(data.PHOTOGRAPH.workflowType).toBe('INTERNAL_INSPECTION');
    });

    it('should reject unauthenticated portal configuration requests with 401', async () => {
      const res = await fetch(`${baseUrl}/kyc/portals`);
      expect(res.status).toBe(401);
    });
  });

  // --------------------------------------------------------------------------
  // 2. FAST RESULT-ENTRY & REASON MAPPING
  // --------------------------------------------------------------------------
  describe('Fast Result-Entry Endpoint', () => {
    it('should record verified outcome with portal details, notes, and reviewer id', async () => {
      const res = await fetch(`${baseUrl}/kyc/quick-verify/w-2/PAN`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hrToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'VERIFIED',
          reason: 'PAN active and operative, exact name match',
          notes: 'Checked on Income Tax e-Filing portal. Operative category P.',
          portalUsed: 'Income Tax Department (Verify Your PAN)',
          maskedIdentifier: 'ABCPS9876P',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('VERIFIED');
      expect(data.verificationMethod).toBe('MANUAL_PORTAL_INSPECTION');
      expect(data.reviewedByUserId).toBe('u-hr-portal-1');
      expect(data.maskedIdentifier).toBe('XXXXX9876P');
      expect(data.auditTrail[0].action).toBe('MANUAL_PORTAL_INSPECTION');
      expect(data.auditTrail[0].details).toContain('Income Tax Department');
    });

    it('should record failed outcome with specific discrepancy reason', async () => {
      const res = await fetch(`${baseUrl}/kyc/quick-verify/w-2/DRIVING_LICENCE`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hrToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'FAILED',
          reason: 'Driving licence has expired',
          notes: 'Expired on 2024-01-15 as per Sarathi Parivahan record.',
          portalUsed: 'MoRTH Parivahan Sarathi',
          maskedIdentifier: 'MH12 20120098765',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('FAILED');
      expect(data.manualReviewNotes).toContain('Expired on 2024-01-15');
    });

    it('should support saving draft progress mid-session', async () => {
      const res = await fetch(`${baseUrl}/kyc/quick-verify/w-2/BANK_ACCOUNT`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hrToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'IN_PROGRESS',
          reason: 'Awaiting penny drop bank settlement confirmation',
          notes: 'Initiated penny drop check',
          isDraft: true,
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.status).toBe('IN_PROGRESS');
      expect(data.auditTrail[0].action).toBe('MANUAL_DRAFT_SAVED');
    });

    it('should deny read-only VIEWER role from recording manual verification outcomes', async () => {
      const res = await fetch(`${baseUrl}/kyc/quick-verify/w-2/AADHAAR`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${viewerToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'VERIFIED',
          reason: 'Unauthorized check',
        }),
      });

      expect(res.status).toBe(403);
    });
  });

  // --------------------------------------------------------------------------
  // 3. COMPLETE VERIFICATION SESSION & DEPLOYMENT GATING
  // --------------------------------------------------------------------------
  describe('Session Completion & Gating', () => {
    it('should block session completion if mandatory documents are incomplete or failed', async () => {
      // w-3 has an expired medical document
      const res = await fetch(`${baseUrl}/kyc/session/complete/w-3`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hrToken}`,
        },
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBeDefined();
      expect(data.blockingReasons.length).toBeGreaterThan(0);
    });

    it('should successfully complete session and unlock deployment when all mandatory checks are satisfied', async () => {
      // w-1 has pre-seeded verified records for all mandatory docs
      const res = await fetch(`${baseUrl}/kyc/session/complete/w-1`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${ownerToken}`,
        },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);
      expect(data.summary.isEligibleForDeployment).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // 4. SUMMARY METRICS & NEXT WORKER QUEUE
  // --------------------------------------------------------------------------
  describe('Summary Metrics & Rapid Queue Navigation', () => {
    it('should return aggregate summary statistics for the HR dashboard', async () => {
      const res = await fetch(`${baseUrl}/kyc/summary-stats`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const stats = await res.json();
      expect(stats.totalWorkers).toBeGreaterThan(0);
      expect(typeof stats.awaitingVerification).toBe('number');
      expect(typeof stats.inProgress).toBe('number');
      expect(typeof stats.verifiedComplete).toBe('number');
      expect(typeof stats.issuesCount).toBe('number');
    });

    it('should return next worker in queue needing verification for seamless navigation', async () => {
      const res = await fetch(`${baseUrl}/kyc/next-worker/w-1`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      // Returns either a candidate worker id or null if none pending
      expect('nextWorkerId' in data).toBe(true);
    });
  });
});
