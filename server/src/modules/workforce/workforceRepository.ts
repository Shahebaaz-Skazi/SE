// ============================================================================
// WORKFORCE PERSISTENCE REPOSITORY
// Implements safe atomic JSON persistence, restart survival, Windows file lock
// recovery, backup snapshots (.bak), and deep-cloning cache isolation.
// ============================================================================

import fs from 'fs';
import path from 'path';
import prisma from '../../prisma';
import { assertLegacyPersistenceAllowed } from '../legacyPersistenceGuard';
import { WorkforceWorker, WorkAssignment, SupervisorTransferRecord } from './types';

export class WorkforceRepository {
  private dataDir: string;
  private storageFilePath: string;
  private storageBakPath: string;

  private workersCache: Map<string, WorkforceWorker> = new Map();
  private assignmentsCache: Map<string, WorkAssignment> = new Map();
  private transfersCache: SupervisorTransferRecord[] = [];

  private activeLocks: Map<string, number> = new Map();
  private readonly LOCK_TTL_MS = 30000;

  constructor() {
    this.dataDir = path.resolve(__dirname, '../../../data');
    this.storageFilePath = path.join(this.dataDir, 'workforce_records.json');
    this.storageBakPath = path.join(this.dataDir, 'workforce_records.json.bak');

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
        if (file.includes('workforce_records.json.tmp.')) {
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
      console.warn('[WORKFORCE REPO] Warning cleaning up tmp files:', err);
    }
  }

  private loadFromDisk() {
    let loaded = false;
    if (fs.existsSync(this.storageFilePath)) {
      try {
        const raw = fs.readFileSync(this.storageFilePath, 'utf-8');
        if (raw.trim()) {
          const parsed = JSON.parse(raw);
          if (parsed.workers) {
            for (const [id, w] of Object.entries(parsed.workers)) {
              this.workersCache.set(id, w as WorkforceWorker);
            }
          }
          if (parsed.assignments) {
            for (const [id, a] of Object.entries(parsed.assignments)) {
              this.assignmentsCache.set(id, a as WorkAssignment);
            }
          }
          if (Array.isArray(parsed.transfers)) {
            this.transfersCache = parsed.transfers;
          }
          loaded = true;
        }
      } catch (err) {
        console.error('[WORKFORCE REPO] Corrupted workforce_records.json detected! Archiving and restoring from backup.', err);
        try {
          const corruptArchPath = path.join(this.dataDir, `workforce_records.json.corrupt.${Date.now()}`);
          fs.renameSync(this.storageFilePath, corruptArchPath);
        } catch {
          // ignore
        }
      }
    }

    // Try backup if primary failed
    if (!loaded && fs.existsSync(this.storageBakPath)) {
      try {
        const bakRaw = fs.readFileSync(this.storageBakPath, 'utf-8');
        if (bakRaw.trim()) {
          const parsed = JSON.parse(bakRaw);
          if (parsed.workers) {
            for (const [id, w] of Object.entries(parsed.workers)) {
              this.workersCache.set(id, w as WorkforceWorker);
            }
          }
          if (parsed.assignments) {
            for (const [id, a] of Object.entries(parsed.assignments)) {
              this.assignmentsCache.set(id, a as WorkAssignment);
            }
          }
          if (Array.isArray(parsed.transfers)) {
            this.transfersCache = parsed.transfers;
          }
          console.log('[WORKFORCE REPO] Successfully recovered workforce records from backup snapshot.');
          this.flushToDisk();
          loaded = true;
        }
      } catch (bakErr) {
        console.error('[WORKFORCE REPO] Backup recovery failed:', bakErr);
      }
    }

    if (!loaded || this.workersCache.size === 0) {
      this.initializeDefaultSeed();
    }
  }

  private safeAtomicWrite(targetPath: string, backupPath: string, content: string) {
    const tmpPath = `${targetPath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(36).substring(2)}`;
    try {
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
      console.error(`[WORKFORCE REPO] Error during atomic write to ${targetPath}:`, err);
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
      }
    }
  }

  private flushToDisk() {
    const workersObj: Record<string, WorkforceWorker> = {};
    for (const [id, w] of this.workersCache.entries()) {
      workersObj[id] = w;
    }

    const assignmentsObj: Record<string, WorkAssignment> = {};
    for (const [id, a] of this.assignmentsCache.entries()) {
      assignmentsObj[id] = a;
    }

    const data = {
      workers: workersObj,
      assignments: assignmentsObj,
      transfers: this.transfersCache,
      updatedAt: new Date().toISOString(),
    };

    this.safeAtomicWrite(this.storageFilePath, this.storageBakPath, JSON.stringify(data, null, 2));
  }

  public async acquireLock(key: string): Promise<boolean> {
    const now = Date.now();
    const existing = this.activeLocks.get(key);
    if (existing && now - existing < this.LOCK_TTL_MS) {
      return false;
    }
    this.activeLocks.set(key, now);
    return true;
  }

  public releaseLock(key: string): void {
    this.activeLocks.delete(key);
  }

  // --------------------------------------------------------------------------
  // WORKER DATA ACCESS
  // --------------------------------------------------------------------------
  public getAllWorkers(): WorkforceWorker[] {
    return Array.from(this.workersCache.values()).map(w => JSON.parse(JSON.stringify(w)));
  }

  public getWorkerById(id: string): WorkforceWorker | undefined {
    const w = this.workersCache.get(id);
    return w ? JSON.parse(JSON.stringify(w)) : undefined;
  }

  public saveWorker(worker: WorkforceWorker): void {
    assertLegacyPersistenceAllowed('Legacy workforce workspace changes');
    const cloned = JSON.parse(JSON.stringify(worker));
    this.workersCache.set(worker.id, cloned);
    this.flushToDisk();
  }

  // --------------------------------------------------------------------------
  // ASSIGNMENT DATA ACCESS
  // --------------------------------------------------------------------------
  public getAllAssignments(): WorkAssignment[] {
    return Array.from(this.assignmentsCache.values()).map(a => JSON.parse(JSON.stringify(a)));
  }

  public getAssignmentById(id: string): WorkAssignment | undefined {
    const a = this.assignmentsCache.get(id);
    return a ? JSON.parse(JSON.stringify(a)) : undefined;
  }

  public getWorkerAssignments(workerId: string): WorkAssignment[] {
    return Array.from(this.assignmentsCache.values())
      .filter(a => a.workerId === workerId)
      .map(a => JSON.parse(JSON.stringify(a)))
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  }

  public getActiveWorkerAssignment(workerId: string): WorkAssignment | undefined {
    const active = Array.from(this.assignmentsCache.values()).find(
      a => a.workerId === workerId && (a.status === 'ACTIVE' || a.status === 'RELEASE_DUE' || a.status === 'CONFIRMATION_PENDING')
    );
    return active ? JSON.parse(JSON.stringify(active)) : undefined;
  }

  public saveAssignment(assignment: WorkAssignment): void {
    assertLegacyPersistenceAllowed('Legacy workforce assignment changes');
    const cloned = JSON.parse(JSON.stringify(assignment));
    this.assignmentsCache.set(assignment.id, cloned);
    this.flushToDisk();
  }

  // --------------------------------------------------------------------------
  // SUPERVISOR TRANSFERS
  // --------------------------------------------------------------------------
  public getSupervisorTransfers(workerId?: string): SupervisorTransferRecord[] {
    let list = this.transfersCache;
    if (workerId) {
      list = list.filter(t => t.workerId === workerId);
    }
    return JSON.parse(JSON.stringify(list));
  }

  public saveSupervisorTransfer(record: SupervisorTransferRecord): void {
    assertLegacyPersistenceAllowed('Legacy workforce transfer changes');
    this.transfersCache.unshift(JSON.parse(JSON.stringify(record)));
    this.flushToDisk();
  }

  /**
   * Keeps the legacy workforce workspaces aligned with the authoritative
   * PostgreSQL records used by the rest of the ERP.
   */
  public async hydrateFromDatabase(): Promise<void> {
    const [users, workers, deployments] = await Promise.all([
      prisma.user.findMany({ select: { id: true, name: true, role: true } }),
      prisma.worker.findMany({
        where: { deletedAt: null },
        include: { documents: { where: { deletedAt: null } } },
      }),
      prisma.deployment.findMany({
        where: { deletedAt: null, status: { in: ['ACTIVE', 'RELEASE_DUE'] } },
        include: { worker: true, site: { include: { client: true } } },
      }),
    ]);

    const usersById = new Map(users.map(user => [user.id, user]));
    const resolveStaff = (userId?: string | null) => usersById.get(userId || '') || null;

    this.workersCache.clear();
    this.assignmentsCache.clear();

    for (const worker of workers) {
      const recruiter = resolveStaff(worker.recruitedByUserId);
      const supervisor = resolveStaff(worker.responsibleSupervisorId) || recruiter;
      const workforceWorker: WorkforceWorker = {
        id: worker.id,
        workerId: worker.workerId,
        name: worker.name,
        phone: worker.phone,
        skillCategory: worker.skillCategory,
        department: worker.department,
        dailyWagePaise: worker.dailyWagePaise,
        status: worker.status,
        joiningDate: worker.joiningDate.toISOString().slice(0, 10),
        recruitedBy: {
          userId: recruiter?.id || 'usr-1-gmail',
          userName: recruiter?.name || 'Sonali Patil',
          userRole: recruiter?.role || 'OWNER',
          recruitedAt: worker.createdAt.toISOString(),
        },
        responsibleSupervisorId: supervisor?.id || recruiter?.id || 'usr-1-gmail',
        responsibleSupervisorName: supervisor?.name || recruiter?.name || 'Sonali Patil',
        supervisorTransferHistory: [],
        createdAt: worker.createdAt.toISOString(),
        updatedAt: worker.updatedAt.toISOString(),
      };
      this.workersCache.set(workforceWorker.id, workforceWorker);
    }

    for (const deployment of deployments) {
      const expectedReleaseDate = deployment.expectedReleaseDate || deployment.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      const expectedDate = new Date(expectedReleaseDate);
      const status: WorkAssignment['status'] = expectedDate < new Date() ? 'CONFIRMATION_PENDING' : deployment.status === 'RELEASE_DUE' ? 'RELEASE_DUE' : 'ACTIVE';
      const supervisor = resolveStaff(deployment.worker.responsibleSupervisorId) || resolveStaff(deployment.worker.recruitedByUserId);
      const assignment: WorkAssignment = {
        id: deployment.id,
        workerId: deployment.workerId,
        workerName: deployment.worker.name,
        clientId: deployment.site.clientId,
        clientName: deployment.site.client.name,
        siteId: deployment.siteId,
        siteName: deployment.site.name,
        jobRole: deployment.worker.skillCategory,
        shift: deployment.shift,
        assignedSupervisorId: supervisor?.id || 'usr-1-gmail',
        assignedSupervisorName: supervisor?.name || 'Sonali Patil',
        startDate: deployment.startDate.toISOString().slice(0, 10),
        expectedReleaseDate: expectedDate.toISOString().slice(0, 10),
        status,
        agreedDailyWagePaise: deployment.agreedDailyWagePaise,
        createdAt: deployment.createdAt.toISOString(),
        createdByUserId: deployment.worker.recruitedByUserId || 'usr-1-gmail',
        updatedAt: deployment.updatedAt.toISOString(),
      };
      this.assignmentsCache.set(assignment.id, assignment);
    }

    this.flushToDisk();
    console.log(`[WORKFORCE REPO] Hydrated ${workers.length} workers and ${deployments.length} active deployments from PostgreSQL.`);
  }

  // --------------------------------------------------------------------------
  // SEED DEFAULT INITIAL WORKERS & ASSIGNMENTS
  // --------------------------------------------------------------------------
  private initializeDefaultSeed() {
    const seedWorkers: WorkforceWorker[] = [
      {
        id: 'w-1',
        workerId: 'EMP-001',
        name: 'Santosh Shinde',
        phone: '9822012345',
        skillCategory: 'Skilled Welder',
        department: 'Fabrication',
        dailyWagePaise: 75000,
        status: 'ACTIVE',
        joiningDate: '2023-01-10',
        recruitedBy: {
          userId: 'usr-4',
          userName: 'Kiran Supervisor',
          userRole: 'SUPERVISOR',
          recruitedAt: '2023-01-05T09:00:00Z',
          notes: 'Direct recruitment from Bhosari ITI job fair',
        },
        responsibleSupervisorId: 'usr-4',
        responsibleSupervisorName: 'Kiran Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: 'Sunita Santosh Shinde',
          relationship: 'Spouse',
          phone: '9822099991',
        },
        issuingHospitalId: 'hosp-abmh-1',
        issuingHospitalName: 'Aditya Birla Memorial Hospital (Occupational Health)',
        doctorRegistrationNo: 'MMC-65432',
        createdAt: '2023-01-05T09:00:00Z',
        updatedAt: '2025-01-10T10:30:00Z',
      },
      {
        id: 'w-2',
        workerId: 'EMP-002',
        name: 'Prakash Gaikwad',
        phone: '9822023456',
        skillCategory: 'Semi-skilled Fitter',
        department: 'Assembly',
        dailyWagePaise: 60000,
        status: 'ACTIVE',
        joiningDate: '2023-02-15',
        recruitedBy: {
          userId: 'usr-4',
          userName: 'Kiran Supervisor',
          userRole: 'SUPERVISOR',
          recruitedAt: '2023-02-10T11:00:00Z',
          notes: 'Referral candidate for chassis line',
        },
        responsibleSupervisorId: 'usr-6',
        responsibleSupervisorName: 'Sachin Supervisor',
        supervisorTransferHistory: [
          {
            id: 'xfer-init-1',
            workerId: 'w-2',
            fromSupervisorId: 'usr-4',
            fromSupervisorName: 'Kiran Supervisor',
            toSupervisorId: 'usr-6',
            toSupervisorName: 'Sachin Supervisor',
            transferredByUserId: 'usr-1',
            transferredAt: '2024-06-01T10:00:00Z',
            reason: 'Reassigned operational management to Bharat Forge Mundra site supervisor',
          },
        ],
        emergencyContact: {
          name: 'Pandurang Gaikwad',
          relationship: 'Father',
          phone: '9822099992',
        },
        issuingHospitalId: 'hosp-lok-1',
        issuingHospitalName: 'Lokmanya Hospital Industrial Healthcare Division',
        doctorRegistrationNo: 'MMC-43210',
        createdAt: '2023-02-10T11:00:00Z',
        updatedAt: '2024-06-01T10:00:00Z',
      },
      {
        id: 'w-3',
        workerId: 'EMP-003',
        name: 'Anil Jadhav',
        phone: '9822034567',
        skillCategory: 'Unskilled Helper',
        department: 'Logistics',
        dailyWagePaise: 48000,
        status: 'ACTIVE',
        joiningDate: '2023-04-01',
        recruitedBy: {
          userId: 'usr-2',
          userName: 'Rahul HR',
          userRole: 'HR',
          recruitedAt: '2023-03-25T14:30:00Z',
          notes: 'Walk-in recruitment at Chinchwad central office',
        },
        responsibleSupervisorId: 'usr-4',
        responsibleSupervisorName: 'Kiran Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: 'Meena Jadhav',
          relationship: 'Mother',
          phone: '9822099993',
        },
        createdAt: '2023-03-25T14:30:00Z',
        updatedAt: '2023-04-01T08:00:00Z',
      },
      {
        id: 'w-4',
        workerId: 'EMP-004',
        name: 'Ramesh Pawar',
        phone: '9822045678',
        skillCategory: 'Skilled Welder',
        department: 'Fabrication',
        dailyWagePaise: 75000,
        status: 'ACTIVE',
        joiningDate: '2023-05-10',
        recruitedBy: {
          userId: 'usr-6',
          userName: 'Sachin Supervisor',
          userRole: 'SUPERVISOR',
          recruitedAt: '2023-05-02T10:15:00Z',
        },
        responsibleSupervisorId: 'usr-6',
        responsibleSupervisorName: 'Sachin Supervisor',
        supervisorTransferHistory: [],
        emergencyContact: {
          name: 'Kavita Pawar',
          relationship: 'Spouse',
          phone: '9822099994',
        },
        createdAt: '2023-05-02T10:15:00Z',
        updatedAt: '2023-05-10T09:00:00Z',
      },
      {
        id: 'w-5',
        workerId: 'EMP-005',
        name: 'Vijay Kamble',
        phone: '9822056789',
        skillCategory: 'Unskilled Helper',
        department: 'General',
        dailyWagePaise: 48000,
        status: 'ACTIVE',
        joiningDate: '2023-06-01',
        recruitedBy: {
          userId: 'usr-4',
          userName: 'Kiran Supervisor',
          userRole: 'SUPERVISOR',
          recruitedAt: '2023-05-20T16:00:00Z',
        },
        responsibleSupervisorId: 'usr-4',
        responsibleSupervisorName: 'Kiran Supervisor',
        supervisorTransferHistory: [],
        createdAt: '2023-05-20T16:00:00Z',
        updatedAt: '2023-06-01T08:00:00Z',
      },
    ];

    for (const w of seedWorkers) {
      this.workersCache.set(w.id, w);
    }

    // Seed Initial Assignments
    const today = new Date().toISOString().split('T')[0];
    const pastDate = '2025-01-01';
    const soonDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // in 5 days
    const overdueDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]; // 3 days ago

    const seedAssignments: WorkAssignment[] = [
      {
        id: 'asgn-1',
        workerId: 'w-1',
        workerName: 'Santosh Shinde',
        clientId: 'client-1',
        clientName: 'Tata Motors',
        siteId: 'site-tm-1',
        siteName: 'Pimpri Car Plant - Line 1',
        jobRole: 'Skilled Welder',
        shift: 'Shift A (Morning)',
        assignedSupervisorId: 'usr-4',
        assignedSupervisorName: 'Kiran Supervisor',
        startDate: pastDate,
        expectedReleaseDate: soonDate, // Release due soon
        status: 'RELEASE_DUE',
        notes: 'Chassis assembly line main welding shift',
        createdAt: '2025-01-01T08:00:00Z',
        createdByUserId: 'usr-1',
        updatedAt: '2025-01-01T08:00:00Z',
      },
      {
        id: 'asgn-2',
        workerId: 'w-2',
        workerName: 'Prakash Gaikwad',
        clientId: 'client-2',
        clientName: 'Bharat Forge Ltd',
        siteId: 'site-bf-1',
        siteName: 'Forging Shop Mundra',
        jobRole: 'Semi-skilled Fitter',
        shift: 'General',
        assignedSupervisorId: 'usr-6',
        assignedSupervisorName: 'Sachin Supervisor',
        startDate: pastDate,
        expectedReleaseDate: overdueDate, // Past release date, confirmation pending!
        status: 'CONFIRMATION_PENDING',
        notes: 'Tool room maintenance assignment',
        createdAt: '2025-01-01T08:00:00Z',
        createdByUserId: 'usr-1',
        updatedAt: '2025-01-01T08:00:00Z',
      },
    ];

    for (const a of seedAssignments) {
      this.assignmentsCache.set(a.id, a);
    }

    this.flushToDisk();
  }
}

export const workforceRepository = new WorkforceRepository();
