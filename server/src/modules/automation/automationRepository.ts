// ============================================================================
// AUTOMATION REPOSITORY & PERSISTENCE LAYER
// Implements safe atomic JSON persistence, restart survival, Windows lock
// handling, backup snapshots (.bak), and deep-cloning cache isolation.
// ============================================================================

import fs from 'fs';
import path from 'path';
import { assertLegacyPersistenceAllowed } from '../legacyPersistenceGuard';
import { AutomationRule, DraftMessage, AutomationRunLog } from './types';

export class AutomationRepository {
  private dataDir: string;
  private storageFilePath: string;
  private storageBakPath: string;

  private rulesCache: Map<string, AutomationRule> = new Map();
  private draftsCache: Map<string, DraftMessage> = new Map();
  private logsCache: AutomationRunLog[] = [];
  private cooldownTracker: Map<string, number> = new Map();

  constructor() {
    this.dataDir = path.resolve(__dirname, '../../../data');
    this.storageFilePath = path.join(this.dataDir, 'automation_records.json');
    this.storageBakPath = path.join(this.dataDir, 'automation_records.json.bak');

    this.ensureStorageInitialized();
    this.cleanupOrphanedTmpFiles();
    this.loadFromDisk();
  }

  private ensureStorageInitialized() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private cleanupOrphanedTmpFiles() {
    try {
      if (!fs.existsSync(this.dataDir)) return;
      const files = fs.readdirSync(this.dataDir);
      const now = Date.now();
      for (const file of files) {
        if (file.includes('automation_records.json.tmp.')) {
          const fullPath = path.join(this.dataDir, file);
          try {
            const stat = fs.statSync(fullPath);
            if (now - stat.mtimeMs > 60000) {
              fs.unlinkSync(fullPath);
            }
          } catch {
            // ignore unlink error
          }
        }
      }
    } catch (err) {
      console.warn('[AUTOMATION REPO] Warning cleaning up tmp files:', err);
    }
  }

  private loadFromDisk() {
    let loaded = false;
    if (fs.existsSync(this.storageFilePath)) {
      try {
        const raw = fs.readFileSync(this.storageFilePath, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw);
          if (parsed.rules && Array.isArray(parsed.rules)) {
            for (const r of parsed.rules) {
              this.rulesCache.set(r.id, r);
            }
          }
          if (parsed.drafts && Array.isArray(parsed.drafts)) {
            for (const d of parsed.drafts) {
              this.draftsCache.set(d.id, d);
            }
          }
          if (Array.isArray(parsed.logs)) {
            this.logsCache = parsed.logs;
          }
          if (parsed.cooldowns && typeof parsed.cooldowns === 'object') {
            for (const [key, val] of Object.entries(parsed.cooldowns)) {
              this.cooldownTracker.set(key, Number(val));
            }
          }
          loaded = true;
        }
      } catch (err) {
        console.error('[AUTOMATION REPO] Corrupted automation_records.json detected! Restoring from backup.', err);
        try {
          const corruptArchPath = path.join(this.dataDir, `automation_records.json.corrupt.${Date.now()}`);
          fs.renameSync(this.storageFilePath, corruptArchPath);
        } catch {
          // ignore
        }
      }
    }

    if (!loaded && fs.existsSync(this.storageBakPath)) {
      try {
        const bakRaw = fs.readFileSync(this.storageBakPath, 'utf-8');
        if (bakRaw.trim()) {
          const parsed = JSON.parse(bakRaw);
          if (parsed.rules && Array.isArray(parsed.rules)) {
            for (const r of parsed.rules) {
              this.rulesCache.set(r.id, r);
            }
          }
          if (parsed.drafts && Array.isArray(parsed.drafts)) {
            for (const d of parsed.drafts) {
              this.draftsCache.set(d.id, d);
            }
          }
          if (Array.isArray(parsed.logs)) {
            this.logsCache = parsed.logs;
          }
          if (parsed.cooldowns && typeof parsed.cooldowns === 'object') {
            for (const [key, val] of Object.entries(parsed.cooldowns)) {
              this.cooldownTracker.set(key, Number(val));
            }
          }
          console.log('[AUTOMATION REPO] Successfully recovered records from backup snapshot.');
          this.flushToDisk();
          loaded = true;
        }
      } catch (bakErr) {
        console.error('[AUTOMATION REPO] Backup recovery failed:', bakErr);
      }
    }

    if (!loaded || this.rulesCache.size === 0) {
      this.initializeDefaultRules();
    }
  }

  private safeAtomicWrite(targetPath: string, backupPath: string, content: string) {
    const tmpPath = `${targetPath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).substring(2)}`;
    try {
      fs.writeFileSync(tmpPath, content, 'utf-8');
      if (fs.existsSync(targetPath)) {
        try {
          fs.copyFileSync(targetPath, backupPath);
        } catch {
          // ignore
        }
      }

      try {
        fs.renameSync(tmpPath, targetPath);
      } catch (renameErr: any) {
        if (renameErr.code === 'EPERM' || renameErr.code === 'EBUSY' || renameErr.code === 'EXDEV') {
          fs.copyFileSync(tmpPath, targetPath);
          try {
            fs.unlinkSync(tmpPath);
          } catch {
            // ignore
          }
        } else {
          throw renameErr;
        }
      }
    } catch (err) {
      console.error(`[AUTOMATION REPO] Error during atomic write to ${targetPath}:`, err);
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
      }
    }
  }

  public flushToDisk() {
    const payload = {
      rules: Array.from(this.rulesCache.values()),
      drafts: Array.from(this.draftsCache.values()),
      logs: this.logsCache.slice(0, 500), // retain latest 500 logs
      cooldowns: Object.fromEntries(this.cooldownTracker.entries()),
      savedAt: new Date().toISOString(),
    };
    this.safeAtomicWrite(this.storageFilePath, this.storageBakPath, JSON.stringify(payload, null, 2));
  }

  // --------------------------------------------------------------------------
  // RULES ACCESS
  // --------------------------------------------------------------------------
  public getAllRules(): AutomationRule[] {
    return Array.from(this.rulesCache.values()).map(r => JSON.parse(JSON.stringify(r)));
  }

  public getRuleById(id: string): AutomationRule | undefined {
    const r = this.rulesCache.get(id);
    return r ? JSON.parse(JSON.stringify(r)) : undefined;
  }

  public saveRule(rule: AutomationRule): void {
    assertLegacyPersistenceAllowed('Legacy automation rule changes');
    this.rulesCache.set(rule.id, JSON.parse(JSON.stringify(rule)));
    this.flushToDisk();
  }

  // --------------------------------------------------------------------------
  // DRAFTS ACCESS
  // --------------------------------------------------------------------------
  public getAllDrafts(filterStatus?: string): DraftMessage[] {
    let list = Array.from(this.draftsCache.values());
    if (filterStatus) {
      list = list.filter(d => d.status === filterStatus);
    }
    return list
      .map(d => JSON.parse(JSON.stringify(d)))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public getDraftById(id: string): DraftMessage | undefined {
    const d = this.draftsCache.get(id);
    return d ? JSON.parse(JSON.stringify(d)) : undefined;
  }

  public saveDraft(draft: DraftMessage): void {
    assertLegacyPersistenceAllowed('Legacy automation draft changes');
    this.draftsCache.set(draft.id, JSON.parse(JSON.stringify(draft)));
    this.flushToDisk();
  }

  public deleteDraft(id: string): boolean {
    assertLegacyPersistenceAllowed('Legacy automation draft changes');
    const exists = this.draftsCache.delete(id);
    if (exists) {
      this.flushToDisk();
    }
    return exists;
  }

  // --------------------------------------------------------------------------
  // LOGS ACCESS
  // --------------------------------------------------------------------------
  public addLog(log: AutomationRunLog): void {
    assertLegacyPersistenceAllowed('Legacy automation run logging');
    this.logsCache.unshift(JSON.parse(JSON.stringify(log)));
    if (this.logsCache.length > 500) {
      this.logsCache = this.logsCache.slice(0, 500);
    }
    this.flushToDisk();
  }

  public getRecentLogs(limit = 50): AutomationRunLog[] {
    return this.logsCache.slice(0, limit).map(l => JSON.parse(JSON.stringify(l)));
  }

  // --------------------------------------------------------------------------
  // COOLDOWN TRACKER (Idempotency control)
  // --------------------------------------------------------------------------
  public isCoolingDown(key: string, cooldownHours: number): boolean {
    const lastTime = this.cooldownTracker.get(key);
    if (!lastTime) return false;
    const cooldownMs = cooldownHours * 60 * 60 * 1000;
    return Date.now() - lastTime < cooldownMs;
  }

  public recordCooldown(key: string): void {
    this.cooldownTracker.set(key, Date.now());
    this.flushToDisk();
  }

  public resetCooldown(key: string): void {
    this.cooldownTracker.delete(key);
    this.flushToDisk();
  }

  // --------------------------------------------------------------------------
  // DEFAULT RULES INITIALIZATION
  // --------------------------------------------------------------------------
  private initializeDefaultRules() {
    const defaultRules: AutomationRule[] = [
      {
        id: 'rule-missing-docs',
        type: 'MISSING_DOCS_REMINDER',
        name: 'Supervisor Missing Documents Reminder',
        description: 'Identifies onboarded workers with missing mandatory documents (Form 33 Medical, Police Verification, Aadhaar, PAN) and drafts supervisor follow-up requests with cooldown protection.',
        enabled: true,
        cooldownHours: 24,
        config: {
          includeMedical: true,
          includePolice: true,
          includeAadhaar: true,
          includePan: true,
          defaultChannel: 'WHATSAPP',
        },
      },
      {
        id: 'rule-expiry-scan',
        type: 'DOCUMENT_EXPIRY_SCAN',
        name: 'Document Expiry Early Warning Scan',
        description: 'Scans compliance documents across active workforce for 30-day warnings, 7-day critical alerts, and expired items requiring immediate supervisor renewal.',
        enabled: true,
        cooldownHours: 12,
        config: {
          warningDays: 30,
          criticalDays: 7,
          autoDraftReminders: true,
        },
      },
      {
        id: 'rule-worker-release',
        type: 'WORKER_RELEASE_REMINDER',
        name: 'Client Site Release & Handover Notice',
        description: 'Monitors client assignments for upcoming expected release dates (7 days) and overdue sign-offs to ensure timely clearance and wage settlement handover.',
        enabled: true,
        cooldownHours: 24,
        config: {
          advanceNoticeDays: 7,
          flagOverdue: true,
        },
      },
      {
        id: 'rule-queue-routing',
        type: 'QUEUE_PRIORITY_ROUTING',
        name: 'Intelligent Verification Queue Prioritization',
        description: 'Dynamically routes workers in verification queues prioritizing high-urgency deployments within 48h and blocked critical certificates.',
        enabled: true,
        cooldownHours: 1,
        config: {
          urgentDeploymentWindowHours: 48,
          boostUnapprovedHospitalChecks: true,
        },
      },
      {
        id: 'rule-onboarding-summary',
        type: 'ONBOARDING_SUMMARY_GEN',
        name: 'Onboarding Health & Compliance Digest',
        description: 'Generates consolidated summaries of pending workers, missing compliance certificates, and responsible supervisors.',
        enabled: true,
        cooldownHours: 6,
        config: {
          groupBySupervisor: true,
        },
      },
    ];

    for (const r of defaultRules) {
      this.rulesCache.set(r.id, r);
    }

    // Seed realistic sample draft messages for demonstration
    const sampleDrafts: DraftMessage[] = [
      {
        id: 'draft-sample-1',
        workerId: 'w-2',
        workerName: 'Prakash Gaikwad',
        recipientRole: 'SUPERVISOR',
        recipientId: 'usr-6',
        recipientName: 'Sachin Supervisor',
        recipientPhone: '9822067890',
        channel: 'WHATSAPP',
        body: 'Hello Sachin Sir, worker Prakash Gaikwad (EMP-002) is missing an approved Medical Fitness Certificate (Form 33 under Factories Act). Client deployment at Bharat Forge Ltd requires verified medical clearance. Please get this completed at an approved panel hospital (ABMH or Lokmanya) and upload the certificate.\n— Sonali Enterprises HR Operations',
        reason: 'Missing Form 33 Medical Certificate for Bharat Forge deployment',
        status: 'DRAFT',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        metadata: {
          ruleId: 'rule-missing-docs',
          missingDoc: 'MEDICAL_FORM_33',
          clientName: 'Bharat Forge Ltd',
        },
      },
      {
        id: 'draft-sample-2',
        workerId: 'w-1',
        workerName: 'Santosh Shinde',
        recipientRole: 'SUPERVISOR',
        recipientId: 'usr-4',
        recipientName: 'Kiran Supervisor',
        recipientPhone: '9822045678',
        channel: 'WHATSAPP',
        body: 'Namaste Kiran ji, Police Verification Certificate for Santosh Shinde (EMP-001) at Tata Motors Chassis Line is due to expire in 18 days. Please submit renewal application on the Maharashtra Police Citizen portal to avoid site entry pass suspension.\n— Sonali Enterprises HR Operations',
        reason: 'Police Certificate expiring in 18 days (Warning window)',
        status: 'DRAFT',
        createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
        metadata: {
          ruleId: 'rule-expiry-scan',
          documentType: 'POLICE_VERIFICATION',
          expiryDate: '2025-11-01',
        },
      },
    ];

    for (const d of sampleDrafts) {
      this.draftsCache.set(d.id, d);
    }

    this.flushToDisk();
  }
}

export const automationRepository = new AutomationRepository();
