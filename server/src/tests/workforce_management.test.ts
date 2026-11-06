// ============================================================================
// WORKFORCE COMMAND CENTER & SUPERVISOR OPERATIONS - AUTOMATED TESTS
// Tests permanent recruiter attribution, supervisor transfers, authoritative
// availability engine, assignment conflict prevention, release workflows,
// approved hospital registry, and metrics computation.
// ============================================================================

import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { JWT_SECRET } from '../modules/authMiddleware';
import { workforceService } from '../modules/workforce/workforceService';
import { workforceRepository } from '../modules/workforce/workforceRepository';
import { hospitalRegistry } from '../modules/workforce/hospitalRegistry';
import app from '../index';

describe('Workforce Management, Supervisor Hierarchy & Deployments', () => {
  let server: any;
  let baseUrl: string;

  const ownerToken = jwt.sign({ id: 'usr-1', name: 'Sanjay Owner', role: Role.OWNER }, JWT_SECRET);
  const hrToken = jwt.sign({ id: 'usr-2', name: 'Rahul HR', role: Role.HR }, JWT_SECRET);
  const supervisorToken = jwt.sign({ id: 'usr-4', name: 'Kiran Supervisor', role: Role.SUPERVISOR, assignedSites: ['site-tm-1'] }, JWT_SECRET);
  const supervisor2Token = jwt.sign({ id: 'usr-6', name: 'Sachin Supervisor', role: Role.SUPERVISOR, assignedSites: ['site-bf-1'] }, JWT_SECRET);
  const viewerToken = jwt.sign({ id: 'usr-5', name: 'Pooja Viewer', role: Role.VIEWER }, JWT_SECRET);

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

  // --------------------------------------------------------------------------
  // 1. RECRUITER ATTRIBUTION IMMUTABILITY & REGISTRATION
  // --------------------------------------------------------------------------
  describe('Permanent Recruiter Attribution', () => {
    it('should derive recruiter attribution strictly from authenticated user token and reject spoofing', async () => {
      const testPhone = `9822${Math.floor(100000 + Math.random() * 900000)}`;
      const res = await fetch(`${baseUrl}/workforce/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({
          name: 'Amol Shinde',
          phone: testPhone,
          skillCategory: 'Welding',
          department: 'Assembly',
          dailyWagePaise: 80000,
          // Attacker attempts to spoof recruiter ID
          recruitedBy: { userId: 'fake-recruiter-99', userName: 'Fake Recruiter' },
          responsibleSupervisorId: 'usr-4',
          responsibleSupervisorName: 'Kiran Supervisor',
        }),
      });

      expect(res.status).toBe(201);
      const worker = await res.json();
      expect(worker.id).toBeDefined();
      expect(worker.name).toBe('Amol Shinde');
      // Recruiter MUST be usr-4 (from token), NOT fake-recruiter-99
      expect(worker.recruitedBy.userId).toBe('usr-4');
      expect(worker.recruitedBy.userName).toBe('Kiran Supervisor');
      expect(worker.recruitedBy.userRole).toBe(Role.SUPERVISOR);
      expect(worker.recruitedBy.recruitedAt).toBeDefined();
    });

    it('should reject worker registration with invalid phone or missing name', async () => {
      const res = await fetch(`${baseUrl}/workforce/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: '',
          phone: '123',
        }),
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toBeDefined();
    });
  });

  // --------------------------------------------------------------------------
  // 2. SUPERVISOR TRANSFER & AUDIT TRAIL
  // --------------------------------------------------------------------------
  describe('Supervisor Operational Transfer', () => {
    let testWorkerId: string;

    beforeAll(async () => {
      const w = await workforceService.createWorker(
        {
          name: 'Prakash Ghadge',
          phone: '9822119944',
          skillCategory: 'Fitter',
          department: 'Fabrication',
          dailyWagePaise: 75000,
          responsibleSupervisorId: 'usr-4',
          responsibleSupervisorName: 'Kiran Supervisor',
        },
        { id: 'usr-4', name: 'Kiran Supervisor', role: Role.SUPERVISOR }
      );
      testWorkerId = w.id;
    });

    it('should transfer operational supervisor while preserving original recruiter attribution', async () => {
      const res = await fetch(`${baseUrl}/workforce/transfer-supervisor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          workerId: testWorkerId,
          toSupervisorId: 'usr-6',
          toSupervisorName: 'Sachin Supervisor',
          reason: 'Transferred to Bharat Forge Chakan forging shift team',
        }),
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.success).toBe(true);

      const updatedWorker = data.worker;
      // Responsible supervisor must be updated to usr-6
      expect(updatedWorker.responsibleSupervisorId).toBe('usr-6');
      expect(updatedWorker.responsibleSupervisorName).toBe('Sachin Supervisor');

      // Original recruiter MUST still be usr-4!
      expect(updatedWorker.recruitedBy.userId).toBe('usr-4');
      expect(updatedWorker.recruitedBy.userName).toBe('Kiran Supervisor');

      // Audit trail must record the transfer
      expect(updatedWorker.supervisorTransferHistory.length).toBeGreaterThanOrEqual(1);
      const transfer = updatedWorker.supervisorTransferHistory[updatedWorker.supervisorTransferHistory.length - 1];
      expect(transfer.fromSupervisorId).toBe('usr-4');
      expect(transfer.toSupervisorId).toBe('usr-6');
      expect(transfer.reason).toContain('Bharat Forge Chakan');
      expect(transfer.transferredByUserId).toBe('usr-1');
    });

    it('should reject supervisor transfer without mandatory reason', async () => {
      const res = await fetch(`${baseUrl}/workforce/transfer-supervisor`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: testWorkerId,
          toSupervisorId: 'usr-4',
          reason: '', // Missing
        }),
      });

      expect(res.status).toBe(400);
    });
  });

  // --------------------------------------------------------------------------
  // 3. WORK ASSIGNMENT CONFLICT PREVENTION & AVAILABILITY ENGINE
  // --------------------------------------------------------------------------
  describe('Work Assignments & Availability State Machine', () => {
    let testWorkerId: string;

    beforeAll(async () => {
      const w = await workforceService.createWorker(
        {
          name: 'Sunil Jagtap',
          phone: '9822334455',
          skillCategory: 'Welder',
          department: 'Assembly',
          dailyWagePaise: 85000,
          responsibleSupervisorId: 'usr-4',
          responsibleSupervisorName: 'Kiran Supervisor',
        },
        { id: 'usr-4', name: 'Kiran Supervisor', role: Role.SUPERVISOR }
      );
      testWorkerId = w.id;
    });

    it('should create an active work assignment', async () => {
      const res = await fetch(`${baseUrl}/workforce/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: testWorkerId,
          clientId: 'client-tm',
          clientName: 'Tata Motors CVBU',
          siteId: 'site-tm-1',
          siteName: 'Tata Motors - Pimpri Works',
          jobRole: 'MIG Welder',
          shift: 'General',
          assignedSupervisorId: 'usr-4',
          assignedSupervisorName: 'Kiran Supervisor',
          startDate: '2026-10-01',
          expectedReleaseDate: '2026-10-31',
          overrideConflictingAssignment: true,
        }),
      });

      expect(res.status).toBe(201);
      const assignment = await res.json();
      expect(assignment.id).toBeDefined();
      expect(assignment.status).toBe('ACTIVE');
    });

    it('should reject a second concurrent active assignment for the same worker without override flag', async () => {
      const res = await fetch(`${baseUrl}/workforce/assignments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          workerId: testWorkerId,
          clientId: 'client-bf',
          clientName: 'Bharat Forge Ltd',
          siteId: 'site-bf-1',
          siteName: 'Bharat Forge - Mundhwa Plant',
          jobRole: 'MIG Welder',
          shift: 'First',
          startDate: '2026-10-15',
          expectedReleaseDate: '2026-11-15',
          overrideConflictingAssignment: false,
        }),
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain('already actively deployed');
    });


    it('should require authorized manager release confirmation before marking worker available after expected release date', async () => {
      // Find assignment
      const all = workforceRepository.getAllAssignments();
      const assignment = all.find(a => a.workerId === testWorkerId && a.status === 'ACTIVE');
      expect(assignment).toBeDefined();

      // Confirm release
      const releaseRes = await fetch(`${baseUrl}/workforce/assignments/${assignment!.id}/release`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supervisorToken}`,
        },
        body: JSON.stringify({
          actualReleaseDate: '2026-10-14',
          releaseReason: 'Line maintenance shutdown; returned to bench pool',
        }),
      });

      expect(releaseRes.status).toBe(200);
      const releaseData = await releaseRes.json();
      expect(releaseData.success).toBe(true);
      expect(releaseData.assignment.status).toBe('COMPLETED');
      expect(releaseData.assignment.actualReleaseDate).toBe('2026-10-14');
      expect(releaseData.assignment.releaseReason).toContain('shutdown');
    });
  });

  // --------------------------------------------------------------------------
  // 4. APPROVED HOSPITAL REGISTRY
  // --------------------------------------------------------------------------
  describe('Approved Hospital Registry & Medical Gate', () => {
    it('should list pre-approved industrial medical centers', async () => {
      const res = await fetch(`${baseUrl}/workforce/hospitals`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const list = await res.json();
      expect(Array.isArray(list)).toBe(true);
      expect(list.some((h: any) => h.id === 'hosp-abmh-1')).toBe(true);
      expect(list.some((h: any) => h.id === 'hosp-esic-1')).toBe(true);
    });

    it('should reject worker creation with an unapproved hospital', async () => {
      const res = await fetch(`${baseUrl}/workforce/workers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${hrToken}`,
        },
        body: JSON.stringify({
          name: 'Ganesh More',
          phone: '9822998877',
          issuingHospitalId: 'unapproved-fake-clinic-99',
        }),
      });

      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error).toContain('Approved Hospital Registry');
    });

    it('should allow Owner/HR to add a new approved hospital', async () => {
      const res = await fetch(`${baseUrl}/workforce/hospitals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ownerToken}`,
        },
        body: JSON.stringify({
          name: 'Sahyadri Specialty Hospital, Hadapsar',
          location: 'Hadapsar, Pune',
          registrationNo: 'MMC/REG/SYH-8821',
          contactPhone: '020-67215000',
        }),
      });

      expect(res.status).toBe(201);
      const hospital = await res.json();
      expect(hospital.id).toBeDefined();
      expect(hospitalRegistry.isApprovedHospital(hospital.id)).toBe(true);
    });
  });

  // --------------------------------------------------------------------------
  // 5. COMMAND CENTER METRICS & HIERARCHY TREE
  // --------------------------------------------------------------------------
  describe('Command Center Metrics & Scoped Hierarchy', () => {
    it('should return real computed summary metrics', async () => {
      const res = await fetch(`${baseUrl}/workforce/command-center`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const metrics = await res.json();
      expect(typeof metrics.totalRecruited).toBe('number');
      expect(typeof metrics.totalDeployed).toBe('number');
      expect(typeof metrics.totalAvailable).toBe('number');
      expect(typeof metrics.verificationBacklogCount).toBe('number');
      expect(typeof metrics.releasesDueCount).toBe('number');
      expect(typeof metrics.overdueReleasesCount).toBe('number');
      expect(Array.isArray(metrics.recruiterBreakdown)).toBe(true);
    });

    it('should return supervisor hierarchy with recruiter vs manager attribution', async () => {
      const res = await fetch(`${baseUrl}/workforce/hierarchy`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const hierarchy = await res.json();
      expect(Array.isArray(hierarchy)).toBe(true);
      expect(hierarchy.length).toBeGreaterThan(0);

      const kiranNode = hierarchy.find((n: any) => n.supervisorId === 'usr-4');
      expect(kiranNode).toBeDefined();
      expect(typeof kiranNode.managedWorkersCount).toBe('number');
      expect(typeof kiranNode.recruitedWorkersCount).toBe('number');
    });

    it('should return document verification queue', async () => {
      const res = await fetch(`${baseUrl}/workforce/document-queue`, {
        headers: { Authorization: `Bearer ${hrToken}` },
      });

      expect(res.status).toBe(200);
      const queue = await res.json();
      expect(Array.isArray(queue)).toBe(true);
    });

    it('should return recruiter-centric workforce deployment dashboard with owner summary', async () => {
      const res = await fetch(`${baseUrl}/workforce/recruiter-dashboard`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();

      expect(data).toHaveProperty('summary');
      expect(data).toHaveProperty('recruiters');
      expect(data).toHaveProperty('companyDistribution');

      // Verify Owner-Level Summary
      const { summary } = data;
      expect(typeof summary.totalActiveWorkers).toBe('number');
      expect(typeof summary.inOnboarding).toBe('number');
      expect(typeof summary.awaitingVerification).toBe('number');
      expect(typeof summary.needsReview).toBe('number');
      expect(typeof summary.verifiedAndAvailable).toBe('number');
      expect(typeof summary.currentlyDeployed).toBe('number');
      expect(typeof summary.assignmentsEndingSoon).toBe('number');
      expect(typeof summary.recruiterCount).toBe('number');
      expect(summary.recruiterCount).toBe(data.recruiters.length);

      // Verify Recruiter Cards
      expect(Array.isArray(data.recruiters)).toBe(true);
      expect(data.recruiters.length).toBeGreaterThan(0);

      const kiran = data.recruiters.find((r: any) => r.id === 'usr-4');
      expect(kiran).toBeDefined();
      expect(kiran.name).toBe('Kiran Supervisor');
      expect(typeof kiran.totalWorkersAdded).toBe('number');
      expect(kiran.totalWorkersAdded).toBeGreaterThan(0);
      expect(typeof kiran.verified).toBe('number');
      expect(typeof kiran.currentlyDeployed).toBe('number');
      expect(typeof kiran.currentlyAvailable).toBe('number');
      expect(Array.isArray(kiran.clientDeployments)).toBe(true);
      expect(typeof kiran.plantsCount).toBe('number');

      // Verify Company Distribution
      expect(Array.isArray(data.companyDistribution)).toBe(true);
    });

    it('should return dedicated recruiter detail with company-centric deployment breakdown', async () => {
      const res = await fetch(`${baseUrl}/workforce/recruiters/usr-4`, {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });

      expect(res.status).toBe(200);
      const data = await res.json();

      expect(data).toHaveProperty('recruiter');
      expect(data.recruiter.id).toBe('usr-4');
      expect(data.recruiter.name).toBe('Kiran Supervisor');

      expect(Array.isArray(data.workers)).toBe(true);
      expect(data.workers.length).toBe(data.recruiter.totalWorkersAdded);

      // Verify company deployment grouping
      expect(Array.isArray(data.companyDeployments)).toBe(true);
      if (data.companyDeployments.length > 0) {
        const comp = data.companyDeployments[0];
        expect(comp).toHaveProperty('clientName');
        expect(typeof comp.totalDeployed).toBe('number');
        expect(Array.isArray(comp.plants)).toBe(true);

        if (comp.plants.length > 0) {
          const plant = comp.plants[0];
          expect(plant).toHaveProperty('siteName');
          expect(Array.isArray(plant.workers)).toBe(true);

          if (plant.workers.length > 0) {
            const worker = plant.workers[0];
            expect(worker).toHaveProperty('workerId');
            expect(worker).toHaveProperty('name');
            expect(typeof worker.daysDeployed).toBe('number');
            expect(worker).toHaveProperty('expectedRelease');
            expect(typeof worker.dailyWage).toBe('number');
            expect(worker).toHaveProperty('assignmentStatus');
          }
        }
      }
    });
  });
});
