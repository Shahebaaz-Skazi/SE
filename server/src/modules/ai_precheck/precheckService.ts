// ============================================================================
// DOCUMENT PRE-CHECK SERVICE
// Orchestrates secure document storage, text extraction, AI field extraction,
// deterministic compliance rules validation, and human review decisions.
// ============================================================================

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DocumentType } from '../kyc/types';
import {
  DocumentPrecheckRecord,
  PrecheckReviewDecision,
  ExtractedDocumentFields,
} from './types';
import { precheckRepository } from './precheckRepository';
import { ExtractorFactory } from './extractors/factory';
import { DocumentValidationEngine } from './validationEngine';
import { WORKERS } from '../../index';

export class PrecheckService {
  private uploadsDir: string;

  constructor(customUploadsDir?: string) {
    this.uploadsDir =
      customUploadsDir || path.resolve(__dirname, '../../../uploads/documents');
    if (!fs.existsSync(this.uploadsDir)) {
      try {
        fs.mkdirSync(this.uploadsDir, { recursive: true });
      } catch (err) {
        console.error('[PRECHECK SERVICE] Failed to create uploads dir:', err);
      }
    }
  }

  /**
   * Processes an uploaded document through OCR extraction and deterministic rules validation.
   */
  public async processUploadedDocument(params: {
    workerId: string;
    documentType: DocumentType;
    file?: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
      size: number;
    };
    textContent?: string;
    preferredProvider?: string;
  }): Promise<DocumentPrecheckRecord> {
    const { workerId, documentType, file, textContent, preferredProvider } = params;

    const worker = WORKERS.find(w => w.id === workerId || w.workerId === workerId) || {
      id: workerId,
      name: 'Candidate ' + workerId,
      phone: '9822000000',
      skillCategory: 'Worker',
    };

    const id = `prechk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const buffer = file?.buffer || Buffer.from(textContent || '', 'utf-8');
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    // Secure persistent storage of file buffer
    let storagePath = `/uploads/documents/${id}_${file?.originalname || 'document.txt'}`;
    if (file && file.buffer) {
      const diskPath = path.join(this.uploadsDir, `${id}_${file.originalname}`);
      try {
        fs.writeFileSync(diskPath, file.buffer);
        storagePath = diskPath;
      } catch (err) {
        console.warn('[PRECHECK SERVICE] Local disk write fallback:', err);
      }
    }

    // 1. Text Extraction
    let extractedRawText = textContent || '';
    if (!extractedRawText && file?.buffer) {
      extractedRawText = file.buffer.toString('utf-8');
    }

    // 2. Select AI / Heuristic Extraction Provider
    const extractor = ExtractorFactory.getProvider(preferredProvider);

    let extractedFields: ExtractedDocumentFields;
    try {
      if (documentType === 'POLICE_VERIFICATION') {
        const fields = await extractor.extractPoliceCertificate(extractedRawText, file?.buffer);
        extractedFields = { type: 'POLICE_VERIFICATION', fields };
      } else if (documentType === 'MEDICAL') {
        const fields = await extractor.extractMedicalCertificate(extractedRawText, file?.buffer);
        extractedFields = { type: 'MEDICAL', fields };
      } else {
        const fields = await extractor.extractGenericDocument(extractedRawText, documentType, file?.buffer);
        extractedFields = { type: 'GENERAL', fields };
      }
    } catch (err: any) {
      console.error('[PRECHECK SERVICE] Extraction failed:', err);
      extractedFields = { type: 'GENERAL', fields: {} };
    }

    // 3. Deterministic Compliance Rules Validation
    const allExisting = precheckRepository.getAllPrechecks();
    const validation = DocumentValidationEngine.validateDocument({
      documentType,
      extracted: extractedFields,
      worker,
      fileHash,
      existingPrechecks: allExisting,
    });

    const status = validation.needsHumanEscalation
      ? 'NEEDS_ATTENTION'
      : validation.missingRequiredFields.length > 0
      ? 'NEEDS_ATTENTION'
      : 'COMPLETED';

    const record: DocumentPrecheckRecord = {
      id,
      workerId,
      documentType,
      fileName: file?.originalname || 'document_text_input.txt',
      fileSizeBytes: file?.size || buffer.length,
      mimeType: file?.mimetype || 'text/plain',
      storagePath,
      fileHashSha256: fileHash,
      processingStatus: status,
      processingProvider: extractor.providerName,
      processedAt: new Date().toISOString(),
      ocrExtractedTextPreview: extractedRawText.slice(0, 500).replace(/[\r\n]+/g, ' '),
      extractedFields,
      overallConfidenceScore: validation.overallConfidenceScore,
      profileMatchScore: validation.profileMatchScore,
      nameMatchConfidence: validation.nameMatchConfidence,
      matchedFields: validation.matchedFields,
      mismatchedFields: validation.mismatchedFields,
      missingRequiredFields: validation.missingRequiredFields,
      findings: validation.findings,
      isHospitalApproved: validation.isHospitalApproved,
      isDuplicateUpload: validation.isDuplicateUpload,
      duplicateWorkerId: validation.duplicateWorkerId,
      needsHumanEscalation: validation.needsHumanEscalation,
      escalationReasons: validation.escalationReasons,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    precheckRepository.savePrecheck(record);
    return record;
  }

  /**
   * Records human reviewer action on an AI pre-check result.
   * Does NOT automatically verify the document.
   */
  public recordHumanReview(
    precheckId: string,
    review: {
      decision: PrecheckReviewDecision['decision'];
      reviewerUserId: string;
      reviewerName: string;
      notes?: string;
      correctedFields?: Record<string, any>;
    }
  ): DocumentPrecheckRecord {
    const record = precheckRepository.getPrecheckById(precheckId);
    if (!record) {
      throw new Error(`Pre-check record ${precheckId} not found`);
    }

    record.humanReviewDecision = {
      decision: review.decision,
      reviewerUserId: review.reviewerUserId,
      reviewerName: review.reviewerName,
      reviewedAt: new Date().toISOString(),
      notes: review.notes,
      correctedFields: review.correctedFields,
    };

    if (review.decision === 'ACCEPTED') {
      record.needsHumanEscalation = false;
    } else if (review.decision === 'ESCALATED') {
      record.needsHumanEscalation = true;
    }

    precheckRepository.savePrecheck(record);
    return record;
  }

  /**
   * Re-evaluates an existing pre-check with the preferred extraction provider.
   */
  public async reRunPrecheck(
    precheckId: string,
    preferredProvider?: string
  ): Promise<DocumentPrecheckRecord> {
    const existing = precheckRepository.getPrecheckById(precheckId);
    if (!existing) {
      throw new Error(`Pre-check record ${precheckId} not found`);
    }

    const worker = WORKERS.find(w => w.id === existing.workerId) || {
      id: existing.workerId,
      name: 'Worker ' + existing.workerId,
    };

    const extractor = ExtractorFactory.getProvider(preferredProvider);
    let extractedFields: ExtractedDocumentFields;

    if (existing.documentType === 'POLICE_VERIFICATION') {
      const fields = await extractor.extractPoliceCertificate(existing.ocrExtractedTextPreview);
      extractedFields = { type: 'POLICE_VERIFICATION', fields };
    } else if (existing.documentType === 'MEDICAL') {
      const fields = await extractor.extractMedicalCertificate(existing.ocrExtractedTextPreview);
      extractedFields = { type: 'MEDICAL', fields };
    } else {
      const fields = await extractor.extractGenericDocument(
        existing.ocrExtractedTextPreview,
        existing.documentType
      );
      extractedFields = { type: 'GENERAL', fields };
    }

    const allExisting = precheckRepository.getAllPrechecks();
    const validation = DocumentValidationEngine.validateDocument({
      documentType: existing.documentType,
      extracted: extractedFields,
      worker,
      fileHash: existing.fileHashSha256,
      existingPrechecks: allExisting,
    });

    existing.extractedFields = extractedFields;
    existing.processingProvider = extractor.providerName;
    existing.processedAt = new Date().toISOString();
    existing.overallConfidenceScore = validation.overallConfidenceScore;
    existing.profileMatchScore = validation.profileMatchScore;
    existing.nameMatchConfidence = validation.nameMatchConfidence;
    existing.matchedFields = validation.matchedFields;
    existing.mismatchedFields = validation.mismatchedFields;
    existing.missingRequiredFields = validation.missingRequiredFields;
    existing.findings = validation.findings;
    existing.isHospitalApproved = validation.isHospitalApproved;
    existing.isDuplicateUpload = validation.isDuplicateUpload;
    existing.needsHumanEscalation = validation.needsHumanEscalation;
    existing.escalationReasons = validation.escalationReasons;

    precheckRepository.savePrecheck(existing);
    return existing;
  }
}

export const precheckService = new PrecheckService();
