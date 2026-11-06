// ============================================================================
// DOCUMENT PRE-CHECK REPOSITORY
// Atomic JSON file persistence with automatic snapshot backups, Windows locking
// resilience, and forensic recovery for AI extraction and pre-check audit logs.
// ============================================================================

import fs from 'fs';
import path from 'path';
import { DocumentPrecheckRecord } from './types';
import { DocumentType } from '../kyc/types';
import { assertLegacyPersistenceAllowed } from '../legacyPersistenceGuard';

export class PrecheckRepository {
  private records: Map<string, DocumentPrecheckRecord> = new Map();
  private filePath: string;
  private backupPath: string;
  private dataDir: string;
  private isWriting = false;

  constructor(customDir?: string) {
    this.dataDir = customDir || path.resolve(__dirname, '../../../data');
    this.filePath = path.join(this.dataDir, 'document_prechecks.json');
    this.backupPath = path.join(this.dataDir, 'document_prechecks.json.bak');
    this.initializeStorage();
  }

  private initializeStorage(): void {
    if (!fs.existsSync(this.dataDir)) {
      try {
        fs.mkdirSync(this.dataDir, { recursive: true });
      } catch (err) {
        console.error('[PRECHECK REPO] Failed to create data dir:', err);
      }
    }
    this.loadFromDisk();
    if (this.records.size === 0) {
      this.seedInitialPrechecks();
    }
  }

  private loadFromDisk(): void {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        if (raw.trim()) {
          const list: DocumentPrecheckRecord[] = JSON.parse(raw);
          this.records.clear();
          for (const item of list) {
            this.records.set(item.id, item);
          }
          return;
        }
      } catch (err) {
        console.error('[PRECHECK REPO] Corrupted document_prechecks.json detected. Attempting backup recovery.', err);
        if (fs.existsSync(this.backupPath)) {
          try {
            const bakRaw = fs.readFileSync(this.backupPath, 'utf-8');
            const list: DocumentPrecheckRecord[] = JSON.parse(bakRaw);
            this.records.clear();
            for (const item of list) {
              this.records.set(item.id, item);
            }
            return;
          } catch (bakErr) {
            console.error('[PRECHECK REPO] Backup also unreadable.', bakErr);
          }
        }
      }
    }
  }

  private persistToDisk(): void {
    if (this.isWriting) return;
    this.isWriting = true;
    try {
      const list = Array.from(this.records.values());
      const serialized = JSON.stringify(list, null, 2);
      const tmpPath = `${this.filePath}.tmp.${Date.now()}`;

      fs.writeFileSync(tmpPath, serialized, 'utf-8');
      if (fs.existsSync(this.filePath)) {
        try {
          fs.copyFileSync(this.filePath, this.backupPath);
        } catch {}
      }

      try {
        fs.renameSync(tmpPath, this.filePath);
      } catch (renameErr: any) {
        if (renameErr.code === 'EPERM' || renameErr.code === 'EBUSY') {
          fs.copyFileSync(tmpPath, this.filePath);
          try { fs.unlinkSync(tmpPath); } catch {}
        } else {
          throw renameErr;
        }
      }
    } catch (err) {
      console.error('[PRECHECK REPO] Atomic persist failed:', err);
    } finally {
      this.isWriting = false;
    }
  }

  public savePrecheck(record: DocumentPrecheckRecord): DocumentPrecheckRecord {
    assertLegacyPersistenceAllowed('Legacy AI document pre-check changes');
    record.updatedAt = new Date().toISOString();
    this.records.set(record.id, record);
    this.persistToDisk();
    return record;
  }

  public getPrecheckById(id: string): DocumentPrecheckRecord | undefined {
    return this.records.get(id);
  }

  public getPrechecksForWorker(workerId: string): DocumentPrecheckRecord[] {
    return Array.from(this.records.values()).filter(p => p.workerId === workerId);
  }

  public getLatestPrecheck(workerId: string, docType: DocumentType): DocumentPrecheckRecord | undefined {
    const list = Array.from(this.records.values())
      .filter(p => p.workerId === workerId && p.documentType === docType)
      .sort((a, b) => new Date(b.processedAt).getTime() - new Date(a.processedAt).getTime());
    return list[0];
  }

  public getAllPrechecks(): DocumentPrecheckRecord[] {
    return Array.from(this.records.values());
  }

  private seedInitialPrechecks(): void {
    const sampleMedical: DocumentPrecheckRecord = {
      id: 'prechk-med-se1',
      workerId: 'SE-001',
      documentType: 'MEDICAL',
      fileName: 'Form33_RajeshSharma_ABMH.pdf',
      fileSizeBytes: 245100,
      mimeType: 'application/pdf',
      storagePath: '/uploads/documents/Form33_RajeshSharma_ABMH.pdf',
      fileHashSha256: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
      processingStatus: 'COMPLETED',
      processingProvider: 'Sonali Industrial Rule Parser & OCR Field Extractor',
      processedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      ocrExtractedTextPreview:
        'FORM 33 - CERTIFICATE OF FITNESS. ADITYA BIRLA MEMORIAL HOSPITAL, CHINCHWAD, PUNE. Name: Rajesh Kumar Sharma. Exam Date: 15/01/2026. Reg No: MMC/REG/ABMH-9941. Fit for Workshop Floor Duty.',
      extractedFields: {
        type: 'MEDICAL',
        fields: {
          workerName: { value: 'Rajesh Kumar Sharma', confidence: 0.96, evidenceSnippet: 'Name: Rajesh Kumar Sharma' },
          issuingHospitalName: { value: 'Aditya Birla Memorial Hospital', confidence: 0.98, evidenceSnippet: 'Aditya Birla Memorial Hospital, Chinchwad' },
          hospitalLocation: { value: 'Chinchwad, Pune', confidence: 0.94 },
          doctorName: { value: 'Dr. Vivek Kulkarni (Certifying Surgeon)', confidence: 0.92 },
          doctorRegistrationNo: { value: 'MMC/REG/ABMH-9941', confidence: 0.96 },
          examinationDate: { value: '2026-01-15', confidence: 0.95 },
          issueDate: { value: '2026-01-15', confidence: 0.95 },
          expiryDate: { value: '2027-01-14', confidence: 0.92 },
          certificateType: { value: 'Form 33 - Certificate of Fitness (Factories Act, 1948)', confidence: 0.97 },
          hasAuthorizedSealOrStamp: { value: true, confidence: 0.9 },
          hasDoctorSignature: { value: true, confidence: 0.9 },
          visionTestPassed: { value: true, confidence: 0.95 },
          audiometryTestPassed: { value: true, confidence: 0.92 },
        },
      },
      overallConfidenceScore: 0.94,
      profileMatchScore: 1.0,
      nameMatchConfidence: 1.0,
      matchedFields: ['workerName', 'issuingHospitalName', 'doctorRegistrationNo', 'examinationDate'],
      mismatchedFields: [],
      missingRequiredFields: [],
      findings: [
        {
          id: 'fnd-1',
          code: 'APPROVED_HOSPITAL_VERIFIED',
          severity: 'INFO',
          title: 'Accredited Industrial Medical Center',
          description: 'Hospital "Aditya Birla Memorial Hospital" is verified in the Company-Approved Hospital Registry.',
        },
      ],
      isHospitalApproved: true,
      isDuplicateUpload: false,
      needsHumanEscalation: false,
      escalationReasons: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const samplePolice: DocumentPrecheckRecord = {
      id: 'prechk-pol-se2',
      workerId: 'SE-002',
      documentType: 'POLICE_VERIFICATION',
      fileName: 'PCC_SureshJadhav_MahaPolice.pdf',
      fileSizeBytes: 184200,
      mimeType: 'application/pdf',
      storagePath: '/uploads/documents/PCC_SureshJadhav_MahaPolice.pdf',
      fileHashSha256: 'b2c3d4e5f6a17890123456789abcdef0123456789abcdef0123456789abcdef1',
      processingStatus: 'COMPLETED',
      processingProvider: 'Sonali Industrial Rule Parser & OCR Field Extractor',
      processedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
      ocrExtractedTextPreview:
        'MAHARASHTRA POLICE CITIZEN SERVICES. POLICE CHARACTER VERIFICATION REPORT. Certificate No: PCC/PUN/2026/9821. Name of Applicant: Suresh Pandurang Jadhav. Police Station: Bhosari MIDC. Date: 10/02/2026. Remark: NO ADVERSE RECORD FOUND.',
      extractedFields: {
        type: 'POLICE_VERIFICATION',
        fields: {
          workerName: { value: 'Suresh Pandurang Jadhav', confidence: 0.95, evidenceSnippet: 'Name of Applicant: Suresh Pandurang Jadhav' },
          certificateNumber: { value: 'PCC/PUN/2026/9821', confidence: 0.98, evidenceSnippet: 'Certificate No: PCC/PUN/2026/9821' },
          applicationTokenNumber: { value: 'PCS-TOK-8841', confidence: 0.92 },
          issuingAuthority: { value: 'Pimpri Chinchwad Police Commissionerate', confidence: 0.91 },
          policeStation: { value: 'Bhosari MIDC', confidence: 0.92 },
          issueDate: { value: '2026-02-10', confidence: 0.96 },
          isClearanceReport: { value: true, confidence: 0.98, evidenceSnippet: 'NO ADVERSE RECORD FOUND' },
          characterRemark: { value: 'NO ADVERSE RECORD FOUND', confidence: 0.98 },
        },
      },
      overallConfidenceScore: 0.95,
      profileMatchScore: 1.0,
      nameMatchConfidence: 1.0,
      matchedFields: ['workerName', 'certificateNumber', 'issueDate'],
      mismatchedFields: [],
      missingRequiredFields: [],
      findings: [],
      isDuplicateUpload: false,
      needsHumanEscalation: false,
      escalationReasons: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.savePrecheck(sampleMedical);
    this.savePrecheck(samplePolice);
  }
}

export const precheckRepository = new PrecheckRepository();
