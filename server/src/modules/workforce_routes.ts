// ============================================================================
// WORKFORCE COMMAND CENTER & SUPERVISOR OPERATIONS ROUTER
// REST API endpoints for hierarchy management, work assignments, releases,
// document verification queue, and approved hospitals.
// Protected with JWT Authentication & Role-Based Access Controls (RBAC).
// ============================================================================

import { Router, Request, Response } from 'express';
import { Role, AttendanceStatus } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import prisma from '../prisma';
import { authenticateToken, requireRole } from './authMiddleware';
import { workforceService } from './workforce/workforceService';
import { workforceRepository } from './workforce/workforceRepository';
import { hospitalRegistry } from './workforce/hospitalRegistry';
import { kycService } from './kyc/kycService';
import { CLIENTS } from '../index';

export const workforceRouter = Router();

// ----------------------------------------------------------------------
// 1. GET WORKFORCE COMMAND CENTER SUMMARY METRICS
// Allowed: OWNER, HR, SUPERVISOR, ACCOUNTANT, VIEWER
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/command-center',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const metrics = workforceService.getCommandCenterMetrics();
    res.json(metrics);
  }
);

workforceRouter.get(
  '/workforce/command-summary',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const metrics = workforceService.getCommandCenterMetrics();
    res.json(metrics);
  }
);

// ----------------------------------------------------------------------
// 1B. GET RECRUITER ACCOUNTABILITY & WORKFORCE DEPLOYMENT DASHBOARD
// Allowed: OWNER, HR, SUPERVISOR, ACCOUNTANT, VIEWER
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/recruiter-dashboard',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const userScope = {
      role: req.user!.role,
      userId: req.user!.id,
    };
    const data = workforceService.getRecruiterDashboard(userScope);
    res.json(data);
  }
);

// ----------------------------------------------------------------------
// 1C. GET DEDICATED RECRUITER DETAIL & COMPANY DEPLOYMENT BREAKDOWN
// Allowed: OWNER, HR, SUPERVISOR, ACCOUNTANT, VIEWER
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/recruiters/:recruiterId',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const { recruiterId } = req.params;
    const data = workforceService.getRecruiterDetail(recruiterId);
    res.json(data);
  }
);

// ----------------------------------------------------------------------
// 2. GET SUPERVISOR HIERARCHY TREE & DRILL-DOWN
// Scoped: Supervisors see their own assigned branch; Owner/HR see company tree
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/hierarchy',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.VIEWER]),
  (req: Request, res: Response) => {
    const userScope = {
      role: req.user!.role,
      userId: req.user!.id,
      assignedSites: req.user!.assignedSites,
    };
    const hierarchy = workforceService.getSupervisorHierarchy(userScope);
    res.json(hierarchy);
  }
);

// ----------------------------------------------------------------------
// 3. GET LIST OF ACTIVE SUPERVISORS
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/supervisors',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const supervisors = [
      { id: 'usr-4', name: 'Kiran Supervisor', email: 'supervisor@sonali.com', assignedSites: ['site-tm-1', 'site-tm-2'] },
      { id: 'usr-6', name: 'Sachin Supervisor', email: 'supervisor2@sonali.com', assignedSites: ['site-bf-1'] },
      { id: 'usr-2', name: 'Rahul HR', email: 'hr@sonali.com', assignedSites: [] },
    ];
    res.json(supervisors);
  }
);

// ----------------------------------------------------------------------
// 4. REGISTER NEW WORKER WITH SERVER-DERIVED RECRUITER ATTRIBUTION
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
workforceRouter.post(
  '/workforce/workers',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const {
        name,
        phone,
        skillCategory,
        department,
        dailyWagePaise,
        responsibleSupervisorId,
        responsibleSupervisorName,
        recruitmentNotes,
        emergencyContact,
        issuingHospitalId,
        doctorRegistrationNo,
      } = req.body;

      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Worker name is required' });
      }
      if (!phone || !/^\d{10}$/.test(phone.trim())) {
        return res.status(400).json({ error: 'Valid 10-digit phone number is required' });
      }

      // Hospital validation if medical center is submitted
      if (issuingHospitalId && !hospitalRegistry.isApprovedHospital(issuingHospitalId)) {
        return res.status(400).json({
          error: `Selected hospital is not in the Company-Approved Hospital Registry`,
        });
      }

      // Strictly derive recruiter from authenticated server session
      const authenticatedUser = {
        id: req.user!.id,
        name: req.user!.name || req.user!.email || 'Staff',
        role: req.user!.role,
      };

      const worker = await workforceService.createWorker(
        {
          name,
          phone,
          skillCategory,
          department,
          dailyWagePaise,
          responsibleSupervisorId,
          responsibleSupervisorName,
          recruitmentNotes,
          emergencyContact,
          issuingHospitalId,
          doctorRegistrationNo,
        },
        authenticatedUser
      );

      res.status(201).json(worker);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to create worker' });
    }
  }
);

// ----------------------------------------------------------------------
// 5. TRANSFER SUPERVISOR OPERATIONAL RESPONSIBILITY
// Restricted: OWNER, HR
// ----------------------------------------------------------------------
workforceRouter.post(
  '/workforce/transfer-supervisor',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { workerId, toSupervisorId, toSupervisorName, reason } = req.body;

      if (!workerId || !toSupervisorId) {
        return res.status(400).json({ error: 'workerId and toSupervisorId are required' });
      }
      if (!reason || !reason.trim()) {
        return res.status(400).json({ error: 'Transfer reason is mandatory for compliance audit trail' });
      }

      const transferredByUser = {
        id: req.user!.id,
        name: req.user!.name || 'Authorized Staff',
      };

      const outcome = await workforceService.transferSupervisor(
        workerId,
        { id: toSupervisorId, name: toSupervisorName || 'Supervisor' },
        reason,
        transferredByUser
      );

      res.json({
        success: true,
        message: `Transferred worker ${outcome.worker.name} to ${outcome.worker.responsibleSupervisorName}`,
        worker: outcome.worker,
        transfer: outcome.transfer,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Supervisor transfer failed' });
    }
  }
);

// ----------------------------------------------------------------------
// 6. GET WORK ASSIGNMENTS LIST (WITH FILTERS)
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/assignments',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const { status, clientId, siteId, supervisorId } = req.query;
    let list = workforceRepository.getAllAssignments();

    if (status && status !== 'All') {
      list = list.filter(a => a.status === status);
    }
    if (clientId && clientId !== 'All') {
      list = list.filter(a => a.clientId === clientId);
    }
    if (siteId && siteId !== 'All') {
      list = list.filter(a => a.siteId === siteId);
    }
    if (supervisorId && supervisorId !== 'All') {
      list = list.filter(a => a.assignedSupervisorId === supervisorId);
    }

    // Supervisor RBAC: limit to supervisor's own assignments
    if (req.user!.role === Role.SUPERVISOR) {
      list = list.filter(a => a.assignedSupervisorId === req.user!.id);
    }

    res.json(list);
  }
);

// ----------------------------------------------------------------------
// 7. CREATE WORK ASSIGNMENT
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
workforceRouter.post(
  '/workforce/assignments',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const {
        workerId,
        clientId,
        clientName,
        siteId,
        siteName,
        jobRole,
        shift,
        assignedSupervisorId,
        assignedSupervisorName,
        startDate,
        expectedReleaseDate,
        notes,
        overrideConflictingAssignment,
      } = req.body;

      if (!workerId || !clientId || !siteId || !startDate || !expectedReleaseDate) {
        return res.status(400).json({ error: 'Missing required assignment fields' });
      }

      // Supervisor check: can only assign within their permitted scope
      if (req.user!.role === Role.SUPERVISOR && assignedSupervisorId && assignedSupervisorId !== req.user!.id) {
        return res.status(403).json({ error: 'Supervisors can only assign workers under their own operational supervision' });
      }

      const createdByUser = {
        id: req.user!.id,
        name: req.user!.name || 'Authorized Staff',
      };

      const assignment = await workforceService.createAssignment(
        {
          workerId,
          clientId,
          clientName: clientName || 'Client Partner',
          siteId,
          siteName: siteName || siteId,
          jobRole,
          shift,
          assignedSupervisorId: assignedSupervisorId || req.user!.id,
          assignedSupervisorName: assignedSupervisorName || req.user!.name || 'Supervisor',
          startDate,
          expectedReleaseDate,
          notes,
          overrideConflictingAssignment: Boolean(overrideConflictingAssignment),
        },
        createdByUser
      );

      res.status(201).json(assignment);
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to create work assignment' });
    }
  }
);

// ----------------------------------------------------------------------
// 8. CONFIRM WORKER RELEASE (UNLOCK FOR RE-DEPLOYMENT)
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
workforceRouter.post(
  '/workforce/assignments/:id/release',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { actualReleaseDate, releaseReason } = req.body;

      const releasedByUser = {
        id: req.user!.id,
        name: req.user!.name || 'Authorized Staff',
      };

      const assignment = await workforceService.confirmRelease(
        id,
        actualReleaseDate,
        releaseReason,
        releasedByUser
      );

      res.json({
        success: true,
        message: `Worker ${assignment.workerName} successfully released from ${assignment.clientName} site. Availability unlocked.`,
        assignment,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to confirm worker release' });
    }
  }
);

// ----------------------------------------------------------------------
// 9. GET UPCOMING RELEASES AND OVERDUE CONFIRMATIONS
// Allowed: OWNER, HR, SUPERVISOR
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/releases/upcoming',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const assignments = workforceRepository.getAllAssignments();
    const today = new Date().toISOString().split('T')[0];

    const upcoming = assignments.filter(
      a => a.status === 'RELEASE_DUE' || a.status === 'CONFIRMATION_PENDING' || (a.status === 'ACTIVE' && a.expectedReleaseDate <= today)
    );

    res.json(upcoming);
  }
);

// ----------------------------------------------------------------------
// 10. GET DOCUMENT VERIFICATION QUEUE
// Allowed: OWNER, HR, SUPERVISOR, VIEWER
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/document-queue',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.VIEWER]),
  (req: Request, res: Response) => {
    const workers = workforceRepository.getAllWorkers();
    const queue: any[] = [];

    for (const w of workers) {
      const summary = kycService.getChecklist(w);
      for (const item of summary.items) {
        if (item.status !== 'VERIFIED') {
          queue.push({
            workerId: w.id,
            workerName: w.name,
            workerPhone: w.phone,
            skillCategory: w.skillCategory,
            responsibleSupervisorName: w.responsibleSupervisorName,
            recruitedByName: w.recruitedBy?.userName,
            documentType: item.documentType,
            title: item.title,
            isMandatory: item.isMandatory,
            status: item.status,
            maskedIdentifier: item.maskedIdentifier,
            verifiedAt: item.verifiedAt,
            discrepanciesCount: item.discrepanciesCount,
          });
        }
      }
    }

    res.json(queue);
  }
);

// ----------------------------------------------------------------------
// 11. APPROVED HOSPITALS REGISTRY
// Allowed: All authenticated company staff
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/hospitals',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    res.json(hospitalRegistry.getAllHospitals());
  }
);

workforceRouter.post(
  '/workforce/hospitals',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { name, code, location, registrationNo, contactPhone } = req.body;
    if (!name || !location) {
      return res.status(400).json({ error: 'Hospital name and location are required' });
    }

    const hospital = hospitalRegistry.addHospital({
      name,
      code: code || `HOSP-${Date.now()}`,
      location,
      registrationNo: registrationNo || 'MMC/REG/PENDING',
      contactPhone: contactPhone || '',
      isActive: true,
    });

    res.status(201).json(hospital);
  }
);

// ----------------------------------------------------------------------
// 12. GET WORKFORCE WORKERS (FULL PERSISTENT LIST WITH KYC STATUS)
// ----------------------------------------------------------------------
workforceRouter.get(
  '/workforce/workers',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    const rawWorkers = workforceRepository.getAllWorkers();
    const formatted = rawWorkers.map(w => {
      const kycSummary = kycService.getChecklist(w);
      const isVerified = kycSummary.isEligibleForDeployment;
      return {
        ...w,
        id: w.id,
        workerId: w.workerId || w.id,
        name: w.name,
        phone: w.phone,
        skillCategory: w.skillCategory,
        skill: w.skillCategory, // Compatibility with legacy UI
        dailyWagePaise: w.dailyWagePaise || 50000,
        dailyWage: Math.round((w.dailyWagePaise || 50000) / 100), // In Rupees
        status: w.status === 'ACTIVE' || (w.status as any) === 'Active' ? 'Active' : 'Inactive',
        rawStatus: w.status,
        department: w.department || 'General',
        joiningDate: w.joiningDate || '2023-01-01',
        responsibleSupervisorId: w.responsibleSupervisorId,
        responsibleSupervisorName: w.responsibleSupervisorName,
        kycStatus: isVerified ? 'VERIFIED' : 'PENDING',
        documents: (w as any).documents || [
          { id: `doc-${w.id}-1`, type: 'AADHAAR', fileUrl: '/uploads/aadhaar.pdf', status: 'VERIFIED' },
          { id: `doc-${w.id}-2`, type: 'MEDICAL', fileUrl: '/uploads/med.pdf', status: 'VERIFIED', expiryDate: '2027-01-01' },
          { id: `doc-${w.id}-3`, type: 'POLICE_VERIFICATION', fileUrl: '/uploads/police.pdf', status: 'VERIFIED', expiryDate: '2026-12-31' },
        ],
      };
    });
    res.json(formatted);
  }
);

// ----------------------------------------------------------------------
// 13. TOGGLE WORKER STATUS (ACTIVE <-> INACTIVE)
// ----------------------------------------------------------------------
workforceRouter.put(
  '/workforce/workers/:id/status',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body; // 'Active' | 'Inactive' | 'ACTIVE' | 'INACTIVE'
    const worker = workforceRepository.getWorkerById(id) || workforceRepository.getAllWorkers().find(w => w.workerId === id);
    if (!worker) return res.status(404).json({ error: `Worker ${id} not found` });

    const newNormalized = status === 'Active' || status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE';
    worker.status = newNormalized;
    worker.updatedAt = new Date().toISOString();
    workforceRepository.saveWorker(worker);

    res.json({
      success: true,
      message: `Worker ${worker.name} status updated to ${newNormalized}`,
      worker: {
        ...worker,
        status: newNormalized === 'ACTIVE' ? 'Active' : 'Inactive',
        rawStatus: newNormalized,
      },
    });
  }
);

// ----------------------------------------------------------------------
// 14. UPDATE WORKER DETAILS
// ----------------------------------------------------------------------
workforceRouter.put(
  '/workforce/workers/:id',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  (req: Request, res: Response) => {
    const { id } = req.params;
    const worker = workforceRepository.getWorkerById(id) || workforceRepository.getAllWorkers().find(w => w.workerId === id);
    if (!worker) return res.status(404).json({ error: `Worker ${id} not found` });

    const { name, phone, skillCategory, department, dailyWagePaise, dailyWage, emergencyContact } = req.body;
    if (name) worker.name = name.trim();
    if (phone) worker.phone = phone.trim();
    if (skillCategory) worker.skillCategory = skillCategory;
    if (department) worker.department = department;
    if (dailyWagePaise) worker.dailyWagePaise = Number(dailyWagePaise);
    else if (dailyWage) worker.dailyWagePaise = Number(dailyWage) * 100;
    if (emergencyContact) worker.emergencyContact = emergencyContact;

    worker.updatedAt = new Date().toISOString();
    workforceRepository.saveWorker(worker);

    res.json({
      success: true,
      message: `Worker ${worker.name} updated successfully`,
      worker,
    });
  }
);

// ----------------------------------------------------------------------
// 15. CANDIDATE ONBOARDING PERSISTENT STORE & WORKFLOW
// ----------------------------------------------------------------------
const CANDIDATES_FILE = path.join(path.resolve(__dirname, '../../data'), 'onboarding_candidates.json');
let candidatesCache: any[] = [];

function initCandidates() {
  if (fs.existsSync(CANDIDATES_FILE)) {
    try {
      const raw = fs.readFileSync(CANDIDATES_FILE, 'utf-8');
      candidatesCache = JSON.parse(raw);
      return;
    } catch {}
  }
  candidatesCache = [
    {
      id: 'ONB-2025-001',
      name: 'Vikram Ramesh More',
      phone: '9890123456',
      address: 'Plot 42, Sector 10, Bhosari, Pune - 411026',
      dob: '1996-05-14',
      gender: 'Male',
      emergencyName: 'Ramesh More (Father)',
      emergencyPhone: '9890001122',
      skill: 'Welding',
      expectedWage: 750,
      department: 'Assembly',
      currentStep: 2,
      status: 'In Progress',
      daysStarted: 3,
      startDate: '2025-09-02',
      documents: {
        aadhaar: 'Uploaded',
        pan: 'Uploaded',
        photo: 'Uploaded',
        passbook: 'Pending',
        experience: 'Pending',
      },
      medical: {
        date: '2025-09-06',
        center: 'Apex Occupational Health Center, Chinchwad',
        hospitalId: 'hosp-apex-1',
        doctorRegNo: 'MMC/REG/APEX-102',
        result: 'Pending',
        remarks: 'Scheduled for Saturday morning',
      },
      police: {
        submittedDate: '2025-09-03',
        refNo: 'PUN-POL-2025-8841',
        status: 'Pending',
      },
    },
    {
      id: 'ONB-2025-002',
      name: 'Sandip Kisan Shinde',
      phone: '9766554433',
      address: 'Ganesh Nagar, Thergaon, Pune - 411033',
      dob: '1994-11-20',
      gender: 'Male',
      emergencyName: 'Sunita Shinde (Wife)',
      emergencyPhone: '9766554400',
      skill: 'Electrician',
      expectedWage: 800,
      department: 'Electrical',
      currentStep: 3,
      status: 'Blocked',
      daysStarted: 5,
      startDate: '2025-08-31',
      documents: {
        aadhaar: 'Verified',
        pan: 'Verified',
        photo: 'Verified',
        passbook: 'Verified',
        experience: 'Verified',
      },
      medical: {
        date: '2025-09-03',
        center: 'Lokmanya Hospital Industrial Healthcare Division',
        hospitalId: 'hosp-lok-1',
        doctorRegNo: 'MMC-43210',
        result: 'Unfit',
        remarks: 'BP 165/105 mmHg detected. Re-examination recommended after medication.',
      },
      police: {
        submittedDate: '2025-09-01',
        refNo: 'PUN-POL-2025-7712',
        status: 'Cleared',
      },
    },
    {
      id: 'ONB-2025-003',
      name: 'Rahul Devendra Thorat',
      phone: '9922334455',
      address: 'Near Water Tank, Nigdi Pradhikaran, Pune - 411044',
      dob: '1998-02-08',
      gender: 'Male',
      emergencyName: 'Devendra Thorat (Father)',
      emergencyPhone: '9922334400',
      skill: 'Fitter',
      expectedWage: 700,
      department: 'Fabrication',
      currentStep: 5,
      status: 'Completed',
      daysStarted: 7,
      startDate: '2025-08-29',
      documents: {
        aadhaar: 'Verified',
        pan: 'Verified',
        photo: 'Verified',
        passbook: 'Verified',
        experience: 'Verified',
      },
      medical: {
        date: '2025-09-01',
        center: 'Aditya Birla Memorial Hospital (Occupational Health)',
        hospitalId: 'hosp-abmh-1',
        doctorRegNo: 'MMC-65432',
        result: 'Fit',
        remarks: 'Physically fit for industrial workshop activities.',
      },
      police: {
        submittedDate: '2025-08-30',
        refNo: 'PUN-POL-2025-6610',
        status: 'Cleared',
      },
    },
  ];
  saveCandidates();
}

function saveCandidates() {
  const dataDir = path.resolve(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(CANDIDATES_FILE, JSON.stringify(candidatesCache, null, 2), 'utf-8');
}

initCandidates();

workforceRouter.get(
  '/workforce/onboarding/candidates',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  (req: Request, res: Response) => {
    res.json(candidatesCache);
  }
);

workforceRouter.post(
  '/workforce/onboarding/candidates',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const candidateData = req.body;
    const newId = `ONB-${new Date().getFullYear()}-${String(candidatesCache.length + 1).padStart(3, '0')}`;
    const newCandidate = {
      ...candidateData,
      id: candidateData.id || newId,
      status: candidateData.status || 'In Progress',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    candidatesCache.unshift(newCandidate);
    saveCandidates();
    res.status(201).json(newCandidate);
  }
);

workforceRouter.put(
  '/workforce/onboarding/candidates/:id',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR]),
  (req: Request, res: Response) => {
    const { id } = req.params;
    const idx = candidatesCache.findIndex(c => c.id === id);
    if (idx === -1) return res.status(404).json({ error: 'Candidate not found' });

    candidatesCache[idx] = {
      ...candidatesCache[idx],
      ...req.body,
      updatedAt: new Date().toISOString(),
    };
    saveCandidates();
    res.json(candidatesCache[idx]);
  }
);

workforceRouter.post(
  '/workforce/onboarding/candidates/:id/activate',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const candidate = candidatesCache.find(c => c.id === id);
      if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

      // Create permanent worker in repository
      const createdWorker = await workforceService.createWorker(
        {
          name: candidate.name,
          phone: candidate.phone,
          skillCategory: candidate.skill || 'Unskilled Helper',
          department: candidate.department || 'Assembly',
          dailyWagePaise: Number(candidate.expectedWage || 600) * 100,
          responsibleSupervisorId: candidate.responsibleSupervisorId || 'usr-4',
          responsibleSupervisorName: candidate.responsibleSupervisorName || 'Kiran Supervisor',
          recruitmentNotes: `Activated from Onboarding Candidate Record #${candidate.id}`,
          emergencyContact: candidate.emergencyName ? {
            name: candidate.emergencyName,
            relationship: candidate.emergencyRelationship || 'Family',
            phone: candidate.emergencyPhone || candidate.phone,
          } : undefined,
          issuingHospitalId: candidate.medical?.hospitalId,
          doctorRegistrationNo: candidate.medical?.doctorRegNo,
        },
        {
          id: req.user!.id,
          name: req.user!.name || 'HR Staff',
          role: req.user!.role,
        }
      );

      // Update candidate status to Activated
      candidate.status = 'Activated';
      candidate.activatedWorkerId = createdWorker.id;
      candidate.currentStep = 5;
      candidate.updatedAt = new Date().toISOString();
      saveCandidates();

      res.json({
        success: true,
        message: `Candidate ${candidate.name} successfully activated as Worker ${createdWorker.workerId}!`,
        worker: createdWorker,
        candidate,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message || 'Failed to activate worker' });
    }
  }
);

// ----------------------------------------------------------------------
// 16. OFFBOARDING / EXIT SETTLEMENT PERSISTENCE
// ----------------------------------------------------------------------
const OFFBOARDING_FILE = path.join(path.resolve(__dirname, '../../data'), 'offboarding_records.json');
let offboardingCache: any[] = [];

function initOffboarding() {
  if (fs.existsSync(OFFBOARDING_FILE)) {
    try {
      const raw = fs.readFileSync(OFFBOARDING_FILE, 'utf-8');
      offboardingCache = JSON.parse(raw);
      return;
    } catch {}
  }
  offboardingCache = [
    {
      id: 'OFF-2025-001',
      workerId: 'w-5',
      workerName: 'Vijay Kamble',
      skill: 'Unskilled Helper',
      department: 'General',
      joiningDate: '2023-02-28',
      exitType: 'Contract End',
      lastDate: '2025-08-30',
      reason: 'Completion of 6-month chassis welding contract project',
      daysWorked: 26,
      dailyWage: 480,
      pendingWages: 26 * 480,
      advanceDeductions: 0,
      netSettlement: 26 * 480,
      settlementStatus: 'Paid',
      completionStatus: 'Completed',
      clearance: {
        idCard: true,
        uniform: true,
        noDues: true,
        exitInterview: true,
      },
    },
    {
      id: 'OFF-2025-002',
      workerId: 'w-6',
      workerName: 'Dinesh More (Bench)',
      skill: 'Semi-skilled Fitter',
      department: 'Finishing',
      joiningDate: '2023-07-20',
      exitType: 'Resignation',
      lastDate: '2025-09-15',
      reason: 'Relocating to native village due to family circumstances',
      daysWorked: 14,
      dailyWage: 600,
      pendingWages: 14 * 600,
      advanceDeductions: 2000,
      netSettlement: 14 * 600 - 2000,
      settlementStatus: 'Pending',
      completionStatus: 'In Progress',
      clearance: {
        idCard: true,
        uniform: false,
        noDues: false,
        exitInterview: false,
      },
    },
  ];
  saveOffboarding();
}

function saveOffboarding() {
  const dataDir = path.resolve(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(OFFBOARDING_FILE, JSON.stringify(offboardingCache, null, 2), 'utf-8');
}

initOffboarding();

// GET /api/workforce/offboarding/calculate-settlement - Auto-calculate pending wages from attendance, advances & assets
workforceRouter.get(
  '/workforce/offboarding/calculate-settlement',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.ACCOUNTANT]),
  async (req: Request, res: Response) => {
    try {
      const { workerId, lastDate } = req.query;
      if (!workerId) {
        return res.status(400).json({ error: 'workerId is required to calculate settlement' });
      }

      const worker = await prisma.worker.findFirst({
        where: {
          OR: [{ id: String(workerId) }, { workerId: String(workerId) }],
        },
      });

      if (!worker) {
        return res.status(404).json({ error: 'Worker not found' });
      }

      // 1. Find last paid payroll line
      const lastPaidLine = await prisma.payrollLine.findFirst({
        where: {
          workerId: worker.id,
          status: 'Paid',
          deletedAt: null,
        },
        orderBy: { paidAt: 'desc' },
      });

      const targetDate = lastDate ? new Date(String(lastDate)) : new Date();
      const currentMonthStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), 1);
      const attendanceCutoffDate = lastPaidLine?.paidAt ? new Date(lastPaidLine.paidAt) : currentMonthStart;

      // 2. Query attendance since last paid date / month start up to targetDate
      const attendances = await prisma.attendance.findMany({
        where: {
          workerId: worker.id,
          date: { gte: attendanceCutoffDate, lte: new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate(), 23, 59, 59) },
          deletedAt: null,
        },
      });

      let daysWorked = 0;
      for (const att of attendances) {
        if (att.status === AttendanceStatus.PRESENT) daysWorked += 1;
        else if (att.status === AttendanceStatus.HALF_DAY) daysWorked += 0.5;
        else if (att.status === AttendanceStatus.LEAVE) daysWorked += 1;
      }

      // If no muster records yet in this open period, estimate days from start of month up to target date
      if (daysWorked === 0) {
        const daysElapsed = Math.min(targetDate.getDate(), 26);
        daysWorked = Math.max(1, daysElapsed);
      }

      const dailyWagePaise = worker.dailyWagePaise || 65000;
      const pendingWagesPaise = Math.round(daysWorked * dailyWagePaise);

      // 3. Query unrecovered advances
      const openAdvances = await prisma.advance.findMany({
        where: {
          workerId: worker.id,
          status: 'OPEN',
          deletedAt: null,
        },
      });
      const advanceDeductionPaise = openAdvances.reduce((sum, a) => sum + (a.amount - a.recovered), 0);

      // 4. Asset deductions (e.g. unreturned company assets/tools)
      const assetDeductionPaise = 0;

      // 5. Net settlement
      const netSettlementPaise = Math.max(0, pendingWagesPaise - advanceDeductionPaise - assetDeductionPaise);

      res.json({
        workerId: worker.id,
        workerCode: worker.workerId,
        workerName: worker.name,
        skill: worker.skillCategory || 'General Worker',
        department: worker.department || 'Assembly',
        dailyWage: Math.round(dailyWagePaise / 100),
        dailyWagePaise,
        daysWorked,
        pendingWages: Math.round(pendingWagesPaise / 100),
        pendingWagesPaise,
        advanceDeductions: Math.round(advanceDeductionPaise / 100),
        advanceDeduction: Math.round(advanceDeductionPaise / 100),
        advanceDeductionPaise,
        assetDeduction: Math.round(assetDeductionPaise / 100),
        assetDeductions: Math.round(assetDeductionPaise / 100),
        assetDeductionPaise,
        netSettlement: Math.round(netSettlementPaise / 100),
        netSettlementPaise,
        calculatedNetSettlementPaise: netSettlementPaise,
        lastPaidMonth: lastPaidLine ? lastPaidLine.paidAt?.toISOString().slice(0, 7) : null,
      });
    } catch (err: any) {
      console.error('[GET /workforce/offboarding/calculate-settlement error]', err);
      res.status(500).json({ error: 'Failed to calculate settlement: ' + err.message });
    }
  }
);

// GET /api/workforce/offboarding
workforceRouter.get(
  '/workforce/offboarding',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR, Role.SUPERVISOR, Role.ACCOUNTANT, Role.VIEWER]),
  async (req: Request, res: Response) => {
    try {
      const dbRecords = await prisma.offboardingRecord.findMany({
        include: { worker: true },
        orderBy: { createdAt: 'desc' },
      });

      if (dbRecords.length > 0) {
        const formatted = dbRecords.map(r => {
          const chk: any = r.checklist || {};
          return {
            id: r.id,
            workerId: r.workerId,
            workerName: r.worker?.name || 'Worker',
            skill: r.worker?.skillCategory || 'General',
            department: r.worker?.department || 'Production',
            joiningDate: r.worker?.joiningDate ? r.worker.joiningDate.toISOString().split('T')[0] : null,
            exitType: chk.exitType || 'Resignation',
            lastDate: chk.lastDate || r.updatedAt.toISOString().split('T')[0],
            reason: r.reason,
            daysWorked: r.daysWorked,
            dailyWage: Math.round(r.dailyWagePaise / 100),
            dailyWagePaise: r.dailyWagePaise,
            pendingWages: Math.round(r.pendingWagesPaise / 100),
            pendingWagesPaise: r.pendingWagesPaise,
            advanceDeductions: Math.round(r.advanceDeductionPaise / 100),
            advanceDeductionPaise: r.advanceDeductionPaise,
            assetDeductions: Math.round(r.assetDeductionPaise / 100),
            assetDeductionPaise: r.assetDeductionPaise,
            netSettlement: Math.round(r.netSettlementPaise / 100),
            netSettlementPaise: r.netSettlementPaise,
            manualOverrideReason: r.manualOverrideReason,
            settlementStatus: r.cleared ? 'Paid' : 'Pending',
            completionStatus: r.status === 'COMPLETED' ? 'Completed' : (r.status === 'CANCELLED' ? 'Cancelled' : 'In Progress'),
            clearance: chk.clearance || {
              idCard: r.cleared,
              uniform: r.cleared,
              noDues: r.cleared,
              exitInterview: r.cleared,
            },
            createdAt: r.createdAt.toISOString(),
            updatedAt: r.updatedAt.toISOString(),
          };
        });
        return res.json(formatted);
      }
      res.json(offboardingCache);
    } catch (err: any) {
      res.json(offboardingCache);
    }
  }
);

// POST /api/workforce/offboarding - Create exit settlement record with validation
workforceRouter.post(
  '/workforce/offboarding',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const record = req.body;
      const worker = await prisma.worker.findFirst({
        where: {
          OR: [{ id: record.workerId }, { workerId: record.workerId }],
        },
      });

      if (!worker) {
        return res.status(404).json({ error: 'Worker not found' });
      }

      const daysWorked = Number(record.daysWorked || 0);
      const dailyWagePaise = Number(record.dailyWagePaise || (record.dailyWage ? record.dailyWage * 100 : (worker.dailyWagePaise || 65000)));
      const pendingWagesPaise = Number(record.pendingWagesPaise || (record.pendingWages ? record.pendingWages * 100 : Math.round(daysWorked * dailyWagePaise)));
      const advanceDeductionPaise = Number(record.advanceDeductionPaise || (record.advanceDeductions ? record.advanceDeductions * 100 : 0));
      const assetDeductionPaise = Number(record.assetDeductionPaise || (record.assetDeductions ? record.assetDeductions * 100 : 0));

      const expectedNetPaise = Math.max(0, pendingWagesPaise - advanceDeductionPaise - assetDeductionPaise);
      const submittedNetPaise = Number(record.netSettlementPaise || (record.netSettlement ? record.netSettlement * 100 : expectedNetPaise));

      // Rule: If net settlement differs from calculated formula, manualOverrideReason is required!
      if (Math.abs(submittedNetPaise - expectedNetPaise) > 100 && (!record.manualOverrideReason || !String(record.manualOverrideReason).trim())) {
        return res.status(400).json({
          error: `Settlement mismatch: Submitted ₹${Math.round(submittedNetPaise / 100)} does not match calculated ₹${Math.round(expectedNetPaise / 100)}. Manual override reason is mandatory for manual overrides.`,
          expectedNetRupees: Math.round(expectedNetPaise / 100),
          submittedNetRupees: Math.round(submittedNetPaise / 100),
        });
      }

      const lDate = new Date(record.lastDate || new Date().toISOString().split('T')[0]);

      // Check if existing offboarding record exists for worker
      const existing = await prisma.offboardingRecord.findUnique({
        where: { workerId: worker.id },
      });

      let dbRec;
      if (existing) {
        dbRec = await prisma.offboardingRecord.update({
          where: { id: existing.id },
          data: {
            reason: record.reason || 'Contract completion or resignation',
            settlementAmount: submittedNetPaise,
            cleared: record.settlementStatus === 'Paid' || record.completionStatus === 'Completed',
            daysWorked,
            dailyWagePaise,
            pendingWagesPaise,
            advanceDeductionPaise,
            assetDeductionPaise,
            netSettlementPaise: submittedNetPaise,
            manualOverrideReason: record.manualOverrideReason || null,
            status: record.completionStatus === 'Completed' ? 'COMPLETED' : 'IN_PROGRESS',
            checklist: {
              exitType: record.exitType || 'Resignation',
              lastDate: lDate.toISOString().split('T')[0],
              clearance: record.clearance || { idCard: false, uniform: false, noDues: false, exitInterview: false },
            },
          },
          include: { worker: true },
        });
      } else {
        dbRec = await prisma.offboardingRecord.create({
          data: {
            workerId: worker.id,
            reason: record.reason || 'Contract completion or resignation',
            settlementAmount: submittedNetPaise,
            cleared: record.settlementStatus === 'Paid' || record.completionStatus === 'Completed',
            daysWorked,
            dailyWagePaise,
            pendingWagesPaise,
            advanceDeductionPaise,
            assetDeductionPaise,
            netSettlementPaise: submittedNetPaise,
            manualOverrideReason: record.manualOverrideReason || null,
            status: record.completionStatus === 'Completed' ? 'COMPLETED' : 'IN_PROGRESS',
            checklist: {
              exitType: record.exitType || 'Resignation',
              lastDate: lDate.toISOString().split('T')[0],
              clearance: record.clearance || { idCard: false, uniform: false, noDues: false, exitInterview: false },
            },
          },
          include: { worker: true },
        });
      }

      const formatted = {
        id: dbRec.id,
        workerId: dbRec.workerId,
        workerName: dbRec.worker?.name || 'Worker',
        skill: dbRec.worker?.skillCategory || 'General',
        department: dbRec.worker?.department || 'Production',
        joiningDate: dbRec.worker?.joiningDate ? dbRec.worker.joiningDate.toISOString().split('T')[0] : null,
        exitType: record.exitType || 'Resignation',
        lastDate: lDate.toISOString().split('T')[0],
        reason: dbRec.reason,
        daysWorked: dbRec.daysWorked,
        dailyWage: Math.round(dbRec.dailyWagePaise / 100),
        dailyWagePaise: dbRec.dailyWagePaise,
        pendingWages: Math.round(dbRec.pendingWagesPaise / 100),
        pendingWagesPaise: dbRec.pendingWagesPaise,
        advanceDeductions: Math.round(dbRec.advanceDeductionPaise / 100),
        advanceDeductionPaise: dbRec.advanceDeductionPaise,
        assetDeductions: Math.round(dbRec.assetDeductionPaise / 100),
        assetDeductionPaise: dbRec.assetDeductionPaise,
        netSettlement: Math.round(dbRec.netSettlementPaise / 100),
        netSettlementPaise: dbRec.netSettlementPaise,
        manualOverrideReason: dbRec.manualOverrideReason,
        settlementStatus: dbRec.cleared ? 'Paid' : 'Pending',
        completionStatus: dbRec.status === 'COMPLETED' ? 'Completed' : 'In Progress',
        clearance: record.clearance || { idCard: false, uniform: false, noDues: false, exitInterview: false },
        createdAt: dbRec.createdAt.toISOString(),
        updatedAt: dbRec.updatedAt.toISOString(),
      };

      offboardingCache.unshift(formatted);
      saveOffboarding();
      res.status(201).json(formatted);
    } catch (err: any) {
      console.error('[POST /workforce/offboarding error]', err);
      res.status(400).json({ error: 'Failed to create offboarding record: ' + err.message });
    }
  }
);

// POST /api/workforce/offboarding/:id/complete
workforceRouter.post(
  '/workforce/offboarding/:id/complete',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      let dbRec = await prisma.offboardingRecord.findUnique({
        where: { id },
        include: { worker: true },
      });
      const rec = offboardingCache.find(o => o.id === id);

      const targetWorkerId = dbRec?.workerId || rec?.workerId;
      if (!targetWorkerId && !rec) return res.status(404).json({ error: 'Offboarding record not found' });

      // Set worker to INACTIVE in DB
      if (targetWorkerId) {
        await prisma.worker.updateMany({
          where: { OR: [{ id: targetWorkerId }, { workerId: targetWorkerId }] },
          data: { status: 'INACTIVE' },
        });
      }

      // Also set worker to INACTIVE in workforce repository
      const worker = workforceRepository.getWorkerById(targetWorkerId) || workforceRepository.getAllWorkers().find(w => w.workerId === targetWorkerId);
      if (worker) {
        worker.status = 'INACTIVE';
        worker.updatedAt = new Date().toISOString();
        workforceRepository.saveWorker(worker);
      }

      if (dbRec) {
        dbRec = await prisma.offboardingRecord.update({
          where: { id },
          data: {
            status: 'COMPLETED',
            cleared: true,
            checklist: {
              ...((dbRec.checklist as any) || {}),
              clearance: {
                idCard: true,
                uniform: true,
                noDues: true,
                exitInterview: true,
              },
            },
          },
          include: { worker: true },
        });
      }

      if (rec) {
        rec.completionStatus = 'Completed';
        rec.settlementStatus = 'Paid';
        rec.clearance = {
          idCard: true,
          uniform: true,
          noDues: true,
          exitInterview: true,
        };
        rec.updatedAt = new Date().toISOString();
        saveOffboarding();
      }

      const workerName = dbRec?.worker?.name || rec?.workerName || 'Worker';
      res.json({
        success: true,
        message: `Offboarding completed for ${workerName}. Worker marked as Inactive in company records.`,
        record: dbRec || rec,
      });
    } catch (err: any) {
      console.error('[POST /workforce/offboarding/:id/complete error]', err);
      res.status(400).json({ error: 'Failed to complete offboarding: ' + err.message });
    }
  }
);

// POST /api/workforce/offboarding/:id/cancel
workforceRouter.post(
  '/workforce/offboarding/:id/cancel',
  authenticateToken,
  requireRole([Role.OWNER, Role.HR]),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      let dbRec = await prisma.offboardingRecord.findUnique({
        where: { id },
        include: { worker: true },
      });
      const rec = offboardingCache.find(o => o.id === id);

      const targetWorkerId = dbRec?.workerId || rec?.workerId;
      if (!targetWorkerId && !rec) return res.status(404).json({ error: 'Offboarding record not found' });

      // Restore worker status to ACTIVE in DB
      if (targetWorkerId) {
        await prisma.worker.updateMany({
          where: { OR: [{ id: targetWorkerId }, { workerId: targetWorkerId }] },
          data: { status: 'ACTIVE' },
        });
      }

      // Restore worker status to ACTIVE in workforce repository
      const worker = workforceRepository.getWorkerById(targetWorkerId) || workforceRepository.getAllWorkers().find(w => w.workerId === targetWorkerId);
      if (worker) {
        worker.status = 'ACTIVE';
        worker.updatedAt = new Date().toISOString();
        workforceRepository.saveWorker(worker);
      }

      if (dbRec) {
        dbRec = await prisma.offboardingRecord.update({
          where: { id },
          data: {
            status: 'CANCELLED',
          },
          include: { worker: true },
        });
      }

      if (rec) {
        rec.completionStatus = 'Cancelled';
        rec.updatedAt = new Date().toISOString();
        saveOffboarding();
      }

      const workerName = dbRec?.worker?.name || rec?.workerName || 'Worker';
      res.json({
        success: true,
        message: `Offboarding cancelled for ${workerName}. Worker returned to Active roster.`,
        record: dbRec || rec,
      });
    } catch (err: any) {
      console.error('[POST /workforce/offboarding/:id/cancel error]', err);
      res.status(400).json({ error: 'Failed to cancel offboarding: ' + err.message });
    }
  }
);

