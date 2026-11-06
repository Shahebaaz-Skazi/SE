// ============================================================================
// KYC REPOSITORY & PERSISTENCE LAYER
// Implements safe persistence, restart survival, atomic writes, Windows lock
// handling, auto-recovery from backup snapshots, and concurrency control.
// ============================================================================

import fs from 'fs';
import path from 'path';
import { assertLegacyPersistenceAllowed } from '../legacyPersistenceGuard';
import { WorkerKycRecord, KycConsentRecord } from './types';

export class KycRepository {
  private dataDir: string;
  private recordsFilePath: string;
  private recordsBakPath: string;
  private consentFilePath: string;
  private consentBakPath: string;

  // In-memory cache for fast lookups, backed by persistent atomic disk writes
  private recordsCache: Map<string, WorkerKycRecord[]> = new Map();
  private consentCache: Map<string, KycConsentRecord[]> = new Map();

  // In-flight concurrency locks with timestamps to prevent race conditions and deadlocks
  private activeLocks: Map<string, number> = new Map();
  private readonly LOCK_TTL_MS = 30000; // 30 second auto-expiry

  constructor() {
    this.dataDir = path.resolve(__dirname, '../../../data');
    this.recordsFilePath = path.join(this.dataDir, 'kyc_records.json');
    this.recordsBakPath = path.join(this.dataDir, 'kyc_records.json.bak');
    this.consentFilePath = path.join(this.dataDir, 'kyc_consent.json');
    this.consentBakPath = path.join(this.dataDir, 'kyc_consent.json.bak');

    this.ensureStorageInitialized();
    this.cleanupOrphanedTmpFiles();
    this.loadFromDisk();
  }

  /**
   * Initializes data directory if absent.
   */
  private ensureStorageInitialized() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  /**
   * Cleans up any leftover temporary files from previous unclean process terminations.
   */
  private cleanupOrphanedTmpFiles() {
    try {
      if (!fs.existsSync(this.dataDir)) return;
      const files = fs.readdirSync(this.dataDir);
      const now = Date.now();
      for (const file of files) {
        if (file.includes('.tmp.')) {
          const fullPath = path.join(this.dataDir, file);
          try {
            const stat = fs.statSync(fullPath);
            // Only clean up temporary files older than 60 seconds from dead processes
            if (now - stat.mtimeMs > 60000) {
              fs.unlinkSync(fullPath);
            }
          } catch {
            // Ignore unlink errors during startup cleanup
          }
        }
      }
    } catch (err) {
      console.warn('[KYC REPO] Warning cleaning up tmp files:', err);
    }
  }

  /**
   * Loads records from persistent disk into memory cache with automatic backup recovery.
   */
  private loadFromDisk() {
    // 1. Load KYC Records
    let loadedRecords = false;
    if (fs.existsSync(this.recordsFilePath)) {
      try {
        const raw = fs.readFileSync(this.recordsFilePath, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw);
          for (const [workerId, records] of Object.entries(parsed)) {
            this.recordsCache.set(workerId, records as WorkerKycRecord[]);
          }
          loadedRecords = true;
        }
      } catch (err) {
        console.error('[KYC REPO] Corrupted kyc_records.json detected! Archiving and attempting backup recovery.', err);
        // Archive corrupted file for forensic audit
        try {
          const corruptArchPath = path.join(this.dataDir, `kyc_records.json.corrupt.${Date.now()}`);
          fs.renameSync(this.recordsFilePath, corruptArchPath);
        } catch {
          // ignore rename error
        }
      }
    }

    // Attempt backup recovery if primary file missing or corrupted
    if (!loadedRecords && fs.existsSync(this.recordsBakPath)) {
      try {
        const bakRaw = fs.readFileSync(this.recordsBakPath, 'utf-8');
        if (bakRaw.trim()) {
          const parsed = JSON.parse(bakRaw);
          for (const [workerId, records] of Object.entries(parsed)) {
            this.recordsCache.set(workerId, records as WorkerKycRecord[]);
          }
          console.log('[KYC REPO] Successfully recovered KYC records from backup snapshot.');
          this.flushRecordsToDisk();
        }
      } catch (bakErr) {
        console.error('[KYC REPO] Backup recovery also failed:', bakErr);
      }
    }

    // 2. Load Consents
    let loadedConsent = false;
    if (fs.existsSync(this.consentFilePath)) {
      try {
        const raw = fs.readFileSync(this.consentFilePath, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw);
          for (const [workerId, consents] of Object.entries(parsed)) {
            this.consentCache.set(workerId, consents as KycConsentRecord[]);
          }
          loadedConsent = true;
        }
      } catch (err) {
        console.error('[KYC REPO] Corrupted kyc_consent.json detected! Attempting backup recovery.', err);
        try {
          const corruptArchPath = path.join(this.dataDir, `kyc_consent.json.corrupt.${Date.now()}`);
          fs.renameSync(this.consentFilePath, corruptArchPath);
        } catch {
          // ignore
        }
      }
    }

    if (!loadedConsent && fs.existsSync(this.consentBakPath)) {
      try {
        const bakRaw = fs.readFileSync(this.consentBakPath, 'utf-8');
        if (bakRaw.trim()) {
          const parsed = JSON.parse(bakRaw);
          for (const [workerId, consents] of Object.entries(parsed)) {
            this.consentCache.set(workerId, consents as KycConsentRecord[]);
          }
          console.log('[KYC REPO] Successfully recovered consent records from backup snapshot.');
          this.flushConsentToDisk();
        }
      } catch (bakErr) {
        console.error('[KYC REPO] Consent backup recovery failed:', bakErr);
      }
    }
  }

  /**
   * Safely writes data to file using unique temporary path, atomic rename with Windows fallback,
   * and preserves backup copy (.bak) for crash resilience.
   */
  private safeAtomicWrite(targetPath: string, backupPath: string, content: string) {
    const tmpPath = `${targetPath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).substring(2)}`;
    try {
      // Write to temp file first
      fs.writeFileSync(tmpPath, content, 'utf-8');

      // Create/update backup copy only from valid, parseable existing target before replacing
      if (fs.existsSync(targetPath)) {
        try {
          const existing = fs.readFileSync(targetPath, 'utf-8');
          if (existing.trim()) {
            JSON.parse(existing);
            fs.copyFileSync(targetPath, backupPath);
          }
        } catch {
          // Do not overwrite backup if existing targetPath is corrupted or unparseable
        }
      }

      // Try atomic rename
      try {
        fs.renameSync(tmpPath, targetPath);
      } catch (renameErr: any) {
        // Windows EPERM / EBUSY fallback: copy and unlink
        if (renameErr.code === 'EPERM' || renameErr.code === 'EBUSY' || renameErr.code === 'EXDEV') {
          fs.copyFileSync(tmpPath, targetPath);
          try {
            fs.unlinkSync(tmpPath);
          } catch {
            // ignore unlink error
          }
        } else {
          throw renameErr;
        }
      }

      // Ensure backup snapshot is kept up to date with latest valid write
      try {
        fs.copyFileSync(targetPath, backupPath);
      } catch {
        // ignore backup copy failure
      }
    } catch (err) {
      console.error(`[KYC REPO] Error during atomic write to ${targetPath}:`, err);
      // Clean up temp file if still exists
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
      }
    }
  }

  /**
   * Flushes records cache to disk.
   */
  private flushRecordsToDisk() {
    const obj: Record<string, WorkerKycRecord[]> = {};
    for (const [workerId, records] of this.recordsCache.entries()) {
      obj[workerId] = records;
    }
    this.safeAtomicWrite(this.recordsFilePath, this.recordsBakPath, JSON.stringify(obj, null, 2));
  }

  /**
   * Flushes consent cache to disk.
   */
  private flushConsentToDisk() {
    const obj: Record<string, KycConsentRecord[]> = {};
    for (const [workerId, consents] of this.consentCache.entries()) {
      obj[workerId] = consents;
    }
    this.safeAtomicWrite(this.consentFilePath, this.consentBakPath, JSON.stringify(obj, null, 2));
  }

  /**
   * Acquire concurrency lock for a worker verification check.
   * Auto-releases expired locks after LOCK_TTL_MS to prevent permanent deadlocks.
   */
  public async acquireLock(workerId: string, docType: string): Promise<boolean> {
    const key = `${workerId}:${docType}`;
    const now = Date.now();
    const existingLockTime = this.activeLocks.get(key);

    if (existingLockTime && now - existingLockTime < this.LOCK_TTL_MS) {
      return false; // Still locked by an in-flight operation
    }

    this.activeLocks.set(key, now);
    return true;
  }

  /**
   * Release concurrency lock.
   */
  public releaseLock(workerId: string, docType: string): void {
    const key = `${workerId}:${docType}`;
    this.activeLocks.delete(key);
  }

  /**
   * Retrieves all KYC records for a worker, returning deep-cloned copies to protect
   * internal memory state from out-of-band mutation.
   */
  public getWorkerRecords(workerId: string): WorkerKycRecord[] {
    const records = this.recordsCache.get(workerId) || [];
    return records.map(r => JSON.parse(JSON.stringify(r)));
  }

  /**
   * Upserts a worker's KYC record with idempotency and immediate persistent flush.
   */
  public saveWorkerRecord(workerId: string, record: WorkerKycRecord): void {
    assertLegacyPersistenceAllowed('Legacy KYC record changes');
    const list = this.recordsCache.get(workerId) || [];
    const clonedRecord = JSON.parse(JSON.stringify(record));
    const existingIdx = list.findIndex(r => r.documentType === record.documentType);

    if (existingIdx >= 0) {
      list[existingIdx] = clonedRecord;
    } else {
      list.push(clonedRecord);
    }

    this.recordsCache.set(workerId, list);
    this.flushRecordsToDisk();
  }

  /**
   * Saves a consent record and flushes to disk.
   */
  public saveConsent(workerId: string, consent: KycConsentRecord): void {
    assertLegacyPersistenceAllowed('Legacy KYC consent changes');
    const list = this.consentCache.get(workerId) || [];
    const clonedConsent = JSON.parse(JSON.stringify(consent));
    list.unshift(clonedConsent);
    this.consentCache.set(workerId, list);
    this.flushConsentToDisk();
  }

  /**
   * Retrieves all consent records for a worker (deep-cloned).
   */
  public getConsents(workerId: string): KycConsentRecord[] {
    const consents = this.consentCache.get(workerId) || [];
    return consents.map(c => JSON.parse(JSON.stringify(c)));
  }

  /**
   * Pre-populates default demo records if store is empty.
   */
  public initializeDefaultIfEmpty(defaultWorkers: { workerId: string; records: WorkerKycRecord[] }[]) {
    if (this.recordsCache.size === 0) {
      for (const w of defaultWorkers) {
        this.recordsCache.set(w.workerId, JSON.parse(JSON.stringify(w.records)));
      }
      this.flushRecordsToDisk();
    }
  }
}

export const kycRepository = new KycRepository();
