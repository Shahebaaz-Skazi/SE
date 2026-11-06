// ============================================================================
// AI PRE-CHECK ROUTER
// REST API endpoints for document pre-check upload, rule validation results,
// human review decisions, and queue routing.
// ============================================================================

import { Router, Request, Response } from 'express';
import multer from 'multer';
import { Role } from '@prisma/client';
import { authenticateToken, requireRole } from '../authMiddleware';
import { precheckService } from './precheckService';
import { precheckRepository } from './precheckRepository';
import { DocumentType } from '../kyc/types';

export const precheckRouter = Router();

// Configure memory storage for safe file handling (limits to 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/webp',
      'text/plain',
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file format (${file.mimetype}). Only PDF and images are accepted.`));
    }
  },
});

// ----------------------------------------------------------------------------
// 1. UPLOAD DOCUMENT FOR AI PRE-CHECK & COMPLIANCE EXTRACTION
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------------
precheckRouter.post(
  '/ai/precheck/upload/:workerId/:docType',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  upload.single('file'),
  async (req: Request, res: Response) => {
    try {
      const { workerId, docType } = req.params;
      const { textInput, preferredProvider } = req.body;
      const upperDocType = docType.toUpperCase() as DocumentType;

      if (!req.file && !textInput) {
        return res.status(400).json({ error: 'Either a document file or textInput is required' });
      }

      const fileData = req.file
        ? {
            buffer: req.file.buffer,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size,
          }
        : undefined;

      const record = await precheckService.processUploadedDocument({
        workerId,
        documentType: upperDocType,
        file: fileData,
        textContent: textInput,
        preferredProvider,
      });

      res.status(201).json(record);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to process document pre-check' });
    }
  }
);

// ----------------------------------------------------------------------------
// 2. GET LATEST PRE-CHECK RESULT FOR WORKER & DOCUMENT TYPE
// Allowed: All authenticated staff
// ----------------------------------------------------------------------------
precheckRouter.get(
  '/ai/precheck/:workerId/:docType',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const { workerId, docType } = req.params;
    const upperDocType = docType.toUpperCase() as DocumentType;
    const record = precheckRepository.getLatestPrecheck(workerId, upperDocType);

    if (!record) {
      return res.status(404).json({ error: `No pre-check record found for ${workerId} (${docType})` });
    }
    res.json(record);
  }
);

// ----------------------------------------------------------------------------
// 3. GET ALL PRE-CHECKS FOR WORKER
// Allowed: All authenticated staff
// ----------------------------------------------------------------------------
precheckRouter.get(
  '/ai/precheck/worker/:workerId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const { workerId } = req.params;
    const list = precheckRepository.getPrechecksForWorker(workerId);
    res.json(list);
  }
);

// ----------------------------------------------------------------------------
// 4. RECORD HUMAN REVIEW DECISION ON PRE-CHECK
// Restricted: OWNER, HR
// ----------------------------------------------------------------------------
precheckRouter.post(
  '/ai/precheck/:id/review',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { decision, notes, correctedFields } = req.body;

      if (!decision) {
        return res.status(400).json({ error: 'Review decision is required' });
      }

      const updated = precheckService.recordHumanReview(id, {
        decision,
        reviewerUserId: req.user!.id,
        reviewerName: req.user!.name || 'HR Reviewer',
        notes,
        correctedFields,
      });

      res.json({
        success: true,
        message: `Saved pre-check human review decision: ${decision}. Note: Document must still receive official verification under KYC policy.`,
        record: updated,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to record review decision' });
    }
  }
);

// ----------------------------------------------------------------------------
// 5. RE-RUN EXTRACTION / VALIDATION PIPELINE
// Restricted: OWNER, HR
// ----------------------------------------------------------------------------
precheckRouter.post(
  '/ai/precheck/:id/re-run',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { preferredProvider } = req.body;
      const updated = await precheckService.reRunPrecheck(id, preferredProvider);
      res.json(updated);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to re-run pre-check' });
    }
  }
);

// ----------------------------------------------------------------------------
// 6. GET PRE-CHECK ATTENTION & ESCALATION QUEUE
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------------
precheckRouter.get(
  '/ai/precheck-queue',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const all = precheckRepository.getAllPrechecks();
    const queue = all.filter(
      p =>
        p.needsHumanEscalation ||
        p.processingStatus === 'NEEDS_ATTENTION' ||
        !p.humanReviewDecision
    );
    res.json(queue);
  }
);
