// ============================================================================
// WORKER KYC & VERIFICATION ROUTER
// REST API endpoints for worker verification, checklist evaluation, and audit logs.
// Protected with JWT Authentication & Role-Based Access Controls (RBAC).
// ============================================================================

import { Router, Request, Response } from 'express';
import { Role } from '@prisma/client';
import { kycService } from './kyc/kycService';
import { DocumentType, VerificationStatus } from './kyc/types';
import { authenticateToken, requireRole } from './authMiddleware';
import { OFFICIAL_PORTALS } from './kyc/portalConfig';
import { WORKERS } from '../index';
import { workforceRepository } from './workforce/workforceRepository';

export const kycRouter = Router();

const ONBOARDING_CANDIDATES = [
  { id: 'ONB-001', name: 'Ramesh Pawar (Candidate)', phone: '9822100001', skillCategory: 'Welder' },
  { id: 'ONB-002', name: 'Sanjay Shinde (Candidate)', phone: '9822100002', skillCategory: 'Fitter' },
  { id: 'ONB-003', name: 'Vijay Kamble (Candidate)', phone: '9822100003', skillCategory: 'Electrician' },
  { id: 'ONB-004', name: 'Mahesh Jadhav (Candidate)', phone: '9822100004', skillCategory: 'Helper' },
];

const COMPANY_WORKERS = [
  { id: 'SE-001', workerId: 'SE-001', name: 'Rajesh Kumar Sharma', phone: '9823401122', skillCategory: 'Welder' },
  { id: 'SE-002', workerId: 'SE-002', name: 'Suresh Pandurang Jadhav', phone: '9765432100', skillCategory: 'Fitter' },
  { id: 'SE-003', workerId: 'SE-003', name: 'Mahesh Vitthal Kale', phone: '9812345678', skillCategory: 'Electrician' },
  { id: 'SE-004', workerId: 'SE-004', name: 'Vinod Ramesh Patil', phone: '9900112233', skillCategory: 'Helper' },
  { id: 'SE-005', workerId: 'SE-005', name: 'Santosh Dnyandev More', phone: '9876123456', skillCategory: 'Painter' },
  { id: 'SE-006', workerId: 'SE-006', name: 'Anil Baburao Gaikwad', phone: '9654321789', skillCategory: 'CNC Operator' },
  { id: 'SE-007', workerId: 'SE-007', name: 'Prakash Shankar Bhosale', phone: '9988776655', skillCategory: 'Welder' },
  { id: 'SE-008', workerId: 'SE-008', name: 'Dinesh Narayan Shinde', phone: '9123456780', skillCategory: 'Turner' },
  { id: 'SE-009', workerId: 'SE-009', name: 'Amol Ramchandra Deshmukh', phone: '9765001122', skillCategory: 'Forklift Operator' },
  { id: 'SE-010', workerId: 'SE-010', name: 'Ganesh Maruti Waghmare', phone: '9800234567', skillCategory: 'Quality Inspector' },
];

// Helper to resolve worker record in company scope; rejects unknown IDs with undefined
const findWorkerInScope = (workerId: string) => {
  const repoWorker = workforceRepository.getWorkerById(workerId) || workforceRepository.getAllWorkers().find(w => w.workerId === workerId);
  if (repoWorker) return repoWorker;
  const direct = WORKERS.find(w => w.id === workerId || w.workerId === workerId);
  if (direct) return direct;
  const company = COMPANY_WORKERS.find(w => w.id === workerId || w.workerId === workerId);
  if (company) return company;
  const onb = ONBOARDING_CANDIDATES.find(c => c.id === workerId);
  if (onb) return onb;
  return undefined;
};

// ----------------------------------------------------------------------
// 1. GET KYC POLICY CONFIGURATION
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/config',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    res.json({
      baseMandatoryDocs: ['AADHAAR', 'BANK_ACCOUNT', 'PHOTOGRAPH'],
      conditionalDocs: {
        heavyMachineryRoles: { docs: ['DRIVING_LICENCE'], roles: ['Forklift Operator', 'Driver', 'Crane Operator'] },
        hazardousRoles: { docs: ['MEDICAL'], roles: ['Welder', 'Fitter', 'Electrician', 'Machinist'] },
        pfStatutoryRoles: { docs: ['PAN', 'UAN_PF'], roles: ['All PF-eligible employees'] },
      },
      supportedVerificationMethods: {
        AADHAAR: 'UIDAI Offline Secure QR / Signed Paperless e-KYC (Masked)',
        PAN: 'Authorized Income Tax Webservice (Category P)',
        BANK_ACCOUNT: 'NPCI IMPS Penny Drop & Account Holder Match',
        DRIVING_LICENCE: 'MoRTH Sarathi Registry via API Setu',
        UAN_PF: 'EPFO UAN Gateway',
        OCR: 'Document Text Extraction (Manual Review Required)',
        DIGILOCKER: 'DigiLocker OAuth 2.0 Requester Flow',
      },
    });
  }
);

// ----------------------------------------------------------------------
// 2. GET WORKER KYC CHECKLIST & DEPLOYMENT GATING
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/checklist/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const worker = findWorkerInScope(workerId);

    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const workerData = worker
      ? {
          id: worker.id,
          name: worker.name,
          phone: worker.phone,
          skillCategory: worker.skillCategory,
        }
      : {
          id: workerId,
          name: 'Candidate ' + workerId,
          phone: '9822000000',
          skillCategory: 'Welder',
        };

    const allWorkersList = WORKERS.map(w => ({
      id: w.id,
      name: w.name,
      phone: w.phone,
    }));

    const summary = kycService.getChecklist(workerData, allWorkersList);
    res.json(summary);
  }
);

// ----------------------------------------------------------------------
// 3. EXECUTE AUTOMATED / ADAPTER VERIFICATION
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
kycRouter.post(
  '/kyc/verify/:workerId/:docType',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    const { workerId, docType } = req.params;
    const inputData = req.body || {};
    const userId = req.user!.id; // Authenticated user ID (no fallback)

    const upperDocType = docType.toUpperCase() as DocumentType;
    const validDocTypes: DocumentType[] = [
      'AADHAAR',
      'PAN',
      'BANK_ACCOUNT',
      'DRIVING_LICENCE',
      'UAN_PF',
      'PHOTOGRAPH',
      'MEDICAL',
      'POLICE_VERIFICATION',
    ];

    if (!validDocTypes.includes(upperDocType)) {
      return res.status(400).json({ error: `Unsupported document type: ${docType}` });
    }

    const worker = findWorkerInScope(workerId);
    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const workerProfile = {
      id: workerId,
      name: inputData.workerName || worker?.name || 'Worker ' + workerId,
      phone: inputData.workerPhone || worker?.phone || '9822000000',
      dob: inputData.workerDob || '1990-01-01',
      gender: inputData.workerGender || 'Male',
    };

    try {
      const result = await kycService.executeVerification(
        workerProfile,
        upperDocType,
        inputData,
        userId
      );
      res.json(result);
    } catch (err: any) {
      res.status(500).json({ error: `Verification execution failed: ${err.message}` });
    }
  }
);

// ----------------------------------------------------------------------
// 4. RECORD WORKER CONSENT
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
kycRouter.post(
  '/kyc/consent/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const { documentType, consentGiven, purpose } = req.body;
    const userId = req.user!.id; // Authenticated user ID

    if (!documentType) {
      return res.status(400).json({ error: 'documentType is required' });
    }

    const worker = findWorkerInScope(workerId);
    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const consent = kycService.recordConsent(
      workerId,
      documentType.toUpperCase() as DocumentType,
      consentGiven !== false,
      purpose || `Verification of ${documentType} for Sonali Enterprises employment record`,
      userId,
      req.ip
    );

    res.json(consent);
  }
);

// ----------------------------------------------------------------------
// 5. RECORD MANUAL REVIEW APPROVAL / REJECTION
// Strictly Restricted: OWNER, HR (Supervisors and Viewers denied 403)
// ----------------------------------------------------------------------
kycRouter.post(
  '/kyc/manual-review/:workerId/:docType',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { workerId, docType } = req.params;
    const { status, notes, maskedIdentifier } = req.body;
    const userId = req.user!.id; // Authenticated reviewer user ID

    if (!status || !['VERIFIED', 'FAILED', 'MANUAL_REVIEW'].includes(status)) {
      return res.status(400).json({ error: 'Valid status (VERIFIED, FAILED, MANUAL_REVIEW) is required' });
    }

    if (!notes || !notes.trim()) {
      return res.status(400).json({ error: 'Supervisor audit notes are mandatory for compliance audit' });
    }

    const worker = findWorkerInScope(workerId);
    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const upperDocType = docType.toUpperCase() as DocumentType;
    const record = kycService.recordManualReview(
      workerId,
      upperDocType,
      status,
      notes,
      userId,
      maskedIdentifier
    );

    res.json(record);
  }
);

// ----------------------------------------------------------------------
// 6. GET AUDIT TRAIL / VERIFICATION HISTORY
// Restricted: OWNER, HR, SUPERVISOR (Auditors/Managers only)
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/history/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const worker = findWorkerInScope(workerId);
    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const records = kycService.getWorkerKycRecords(workerId);
    const allAuditLogs = records.flatMap(r =>
      r.auditTrail.map(a => ({
        ...a,
        documentType: r.documentType,
        provider: r.provider,
        verificationMethod: r.verificationMethod,
      }))
    ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    res.json({
      workerId,
      records,
      auditTrail: allAuditLogs,
    });
  }
);

// ----------------------------------------------------------------------
// 7. GET CROSS-DOCUMENT DISCREPANCIES
// Restricted: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/discrepancies/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const worker = findWorkerInScope(workerId);
    if (!worker && !workerId.startsWith('ONB-')) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const records = kycService.getWorkerKycRecords(workerId);
    const discrepancies = records.flatMap(r => r.mismatchDetails || []);
    res.json({ workerId, discrepancies });
  }
);

// ----------------------------------------------------------------------
// 8. GET OFFICIAL PORTAL CONFIGURATION
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/portals',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    res.json(OFFICIAL_PORTALS);
  }
);

// ----------------------------------------------------------------------
// 9. RECORD QUICK MANUAL VERIFICATION RESULT
// Restricted: OWNER, HR
// ----------------------------------------------------------------------
kycRouter.post(
  '/kyc/quick-verify/:workerId/:docType',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    const { workerId, docType } = req.params;
    const { status, reason, notes, portalUsed, maskedIdentifier, evidenceRef, expiryDate, isDraft } = req.body;
    const userId = req.user!.id;

    const validStatuses: VerificationStatus[] = [
      'VERIFIED',
      'FAILED',
      'MANUAL_REVIEW',
      'UNABLE_TO_VERIFY',
      'PENDING',
      'IN_PROGRESS',
      'DOCUMENT_EXPIRED',
      'MISMATCH',
    ];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ error: `Valid status (${validStatuses.join(', ')}) is required` });
    }

    const worker = findWorkerInScope(workerId);
    if (!worker) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const upperDocType = docType.toUpperCase() as DocumentType;
    try {
      const record = await kycService.recordQuickManualVerification({
        workerId,
        documentType: upperDocType,
        status,
        reason,
        notes,
        reviewerUserId: userId,
        portalUsed,
        maskedIdentifier,
        evidenceRef,
        expiryDate,
        isDraft: Boolean(isDraft),
      });

      res.json(record);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to record verification outcome' });
    }
  }
);

// ----------------------------------------------------------------------
// 10. COMPLETE OVERALL WORKER VERIFICATION SESSION
// Restricted: OWNER, HR
// ----------------------------------------------------------------------
kycRouter.post(
  '/kyc/session/complete/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const worker = findWorkerInScope(workerId);
    if (!worker) {
      return res.status(404).json({ error: `Worker ${workerId} not found in company records` });
    }

    const workerProfile = {
      id: worker.id,
      name: worker.name,
      skillCategory: worker.skillCategory,
    };

    const outcome = kycService.completeVerificationSession(workerProfile, req.user!.id);
    if (!outcome.success) {
      return res.status(400).json({
        error: outcome.error,
        blockingReasons: outcome.summary.blockingReasons,
        summary: outcome.summary,
      });
    }

    res.json({
      success: true,
      message: `Worker ${worker.name} successfully verified and unlocked for site deployment.`,
      summary: outcome.summary,
    });
  }
);

// ----------------------------------------------------------------------
// 11. GET SUMMARY METRICS & STATS FOR DASHBOARD / FILTERS
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/summary-stats',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const stats = kycService.getSummaryMetrics(WORKERS);
    res.json(stats);
  }
);

// ----------------------------------------------------------------------
// 12. GET NEXT WORKER IN QUEUE FOR RAPID VERIFICATION SESSIONS
// Allowed: OWNER, HR
// ----------------------------------------------------------------------
kycRouter.get(
  '/kyc/next-worker/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const currentIndex = WORKERS.findIndex(w => w.id === workerId || w.workerId === workerId);

    // Find next worker in list whose verification is not yet completed
    let nextWorker: any = null;
    const total = WORKERS.length;

    for (let i = 1; i < total; i++) {
      const idx = (currentIndex + i) % total;
      const candidate = WORKERS[idx];
      const summary = kycService.getChecklist(candidate);
      if (!summary.isEligibleForDeployment) {
        nextWorker = candidate;
        break;
      }
    }

    res.json({
      nextWorkerId: nextWorker ? nextWorker.id : null,
      nextWorkerName: nextWorker ? nextWorker.name : null,
    });
  }
);
