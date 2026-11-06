// ============================================================================
// WORKFORCE COMMAND CENTER & SUPERVISOR HIERARCHY SERVICE
// Business logic orchestrating supervisor attribution, worker lifecycle,
// assignment management, release confirmations, and hierarchy trees.
// ============================================================================

import {
  WorkforceWorker,
  WorkAssignment,
  SupervisorTransferRecord,
  CommandCenterMetrics,
  SupervisorHierarchyNode,
  WorkerAvailabilityStatus,
  RecruiterDashboardResponse,
  RecruiterDetailResponse,
  OwnerWorkforceSummary,
  RecruiterCardData,
  CompanyDeploymentGroup,
  PlantDeploymentGroup,
  DeploymentWorkerDetail,
} from './types';
import { workforceRepository } from './workforceRepository';
import { availabilityEngine } from './availabilityEngine';
import { hospitalRegistry } from './hospitalRegistry';
import { kycService } from '../kyc/kycService';

export class WorkforceService {
  /**
   * Registers a new worker with permanent server-derived recruiter attribution.
   * Client-sent recruiter ID is never trusted.
   */
  public async createWorker(
    data: {
      name: string;
      phone: string;
      skillCategory: string;
      department?: string;
      dailyWagePaise?: number;
      responsibleSupervisorId?: string;
      responsibleSupervisorName?: string;
      recruitmentNotes?: string;
      emergencyContact?: {
        name: string;
        relationship: string;
        phone: string;
      };
      issuingHospitalId?: string;
      doctorRegistrationNo?: string;
    },
    authenticatedUser: { id: string; name: string; role: string }
  ): Promise<WorkforceWorker> {
    const id = `w-${Date.now()}`;
    const allWorkers = workforceRepository.getAllWorkers();
    const workerSeq = allWorkers.length + 1;
    const workerId = `EMP-${String(workerSeq).padStart(3, '0')}`;

    // Supervisor Attribution
    let respSupId = data.responsibleSupervisorId;
    let respSupName = data.responsibleSupervisorName;

    if (!respSupId) {
      if (authenticatedUser.role === 'SUPERVISOR') {
        respSupId = authenticatedUser.id;
        respSupName = authenticatedUser.name;
      } else {
        respSupId = 'usr-4'; // Default to first active supervisor
        respSupName = 'Kiran Supervisor';
      }
    }

    // Medical hospital resolution if provided
    let issuingHospitalName: string | undefined;
    if (data.issuingHospitalId) {
      const hosp = hospitalRegistry.getHospitalById(data.issuingHospitalId);
      if (hosp) issuingHospitalName = hosp.name;
    }

    const newWorker: WorkforceWorker = {
      id,
      workerId,
      name: data.name.trim(),
      phone: data.phone.trim(),
      skillCategory: data.skillCategory || 'Unskilled Helper',
      department: data.department || 'General',
      dailyWagePaise: data.dailyWagePaise || 50000,
      status: 'ACTIVE',
      joiningDate: new Date().toISOString().split('T')[0],

      // Permanent, server-side verified recruiter attribution
      recruitedBy: {
        userId: authenticatedUser.id,
        userName: authenticatedUser.name,
        userRole: authenticatedUser.role,
        recruitedAt: new Date().toISOString(),
        notes: data.recruitmentNotes || 'Direct onboarding registration',
      },

      responsibleSupervisorId: respSupId,
      responsibleSupervisorName: respSupName || 'Kiran Supervisor',
      supervisorTransferHistory: [],

      emergencyContact: data.emergencyContact,
      issuingHospitalId: data.issuingHospitalId,
      issuingHospitalName,
      doctorRegistrationNo: data.doctorRegistrationNo,

      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    workforceRepository.saveWorker(newWorker);
    return newWorker;
  }

  /**
   * Transfers operational responsibility of a worker to another supervisor.
   * Recruitment attribution is strictly preserved.
   */
  public async transferSupervisor(
    workerId: string,
    toSupervisor: { id: string; name: string },
    reason: string,
    transferredByUser: { id: string; name: string }
  ): Promise<{ worker: WorkforceWorker; transfer: SupervisorTransferRecord }> {
    const worker = workforceRepository.getWorkerById(workerId);
    if (!worker) {
      throw new Error(`Worker ${workerId} not found`);
    }

    if (!reason || !reason.trim()) {
      throw new Error('Transfer justification reason is mandatory for compliance audit trail');
    }

    const transferRecord: SupervisorTransferRecord = {
      id: `xfer-${Date.now()}`,
      workerId: worker.id,
      fromSupervisorId: worker.responsibleSupervisorId,
      fromSupervisorName: worker.responsibleSupervisorName,
      toSupervisorId: toSupervisor.id,
      toSupervisorName: toSupervisor.name,
      transferredByUserId: transferredByUser.id,
      transferredAt: new Date().toISOString(),
      reason: reason.trim(),
    };

    // Update operational supervisor while keeping recruiter attribution untouched
    worker.responsibleSupervisorId = toSupervisor.id;
    worker.responsibleSupervisorName = toSupervisor.name;
    worker.supervisorTransferHistory.unshift(transferRecord);
    worker.updatedAt = new Date().toISOString();

    workforceRepository.saveSupervisorTransfer(transferRecord);
    workforceRepository.saveWorker(worker);

    return { worker, transfer: transferRecord };
  }

  /**
   * Creates a new work assignment with conflicting deployment prevention.
   */
  public async createAssignment(
    params: {
      workerId: string;
      clientId: string;
      clientName: string;
      siteId: string;
      siteName: string;
      jobRole: string;
      shift?: string;
      assignedSupervisorId: string;
      assignedSupervisorName: string;
      startDate: string;
      expectedReleaseDate: string;
      notes?: string;
      overrideConflictingAssignment?: boolean;
    },
    createdByUser: { id: string; name: string }
  ): Promise<WorkAssignment> {
    const worker = workforceRepository.getWorkerById(params.workerId);
    if (!worker) {
      throw new Error(`Worker ${params.workerId} not found in company records`);
    }

    // 1. Date Validation
    if (new Date(params.expectedReleaseDate) < new Date(params.startDate)) {
      throw new Error('Expected release date cannot be before assignment start date');
    }

    // 2. Check for Conflicting Active Assignments
    const activeAssignment = workforceRepository.getActiveWorkerAssignment(params.workerId);
    if (activeAssignment && !params.overrideConflictingAssignment) {
      throw new Error(
        `Worker is already actively deployed at ${activeAssignment.clientName} (${activeAssignment.siteName}) until ${activeAssignment.expectedReleaseDate}. Authorized override or release confirmation required.`
      );
    }

    // 3. Deployment Clearance Verification
    const kycSummary = kycService.getChecklist(worker);
    if (!kycSummary.isEligibleForDeployment && !params.overrideConflictingAssignment) {
      throw new Error(
        `Worker has incomplete deployment clearances: ${kycSummary.blockingReasons.join('; ')}`
      );
    }

    // Auto-update status: if expected release date is within 7 days, set RELEASE_DUE
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expRelease = new Date(params.expectedReleaseDate);
    expRelease.setHours(0, 0, 0, 0);
    const diffDays = Math.ceil((expRelease.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let status: WorkAssignment['status'] = 'ACTIVE';
    if (diffDays < 0) {
      status = 'CONFIRMATION_PENDING';
    } else if (diffDays <= 7) {
      status = 'RELEASE_DUE';
    }

    const assignment: WorkAssignment = {
      id: `asgn-${Date.now()}`,
      workerId: worker.id,
      workerName: worker.name,
      clientId: params.clientId,
      clientName: params.clientName,
      siteId: params.siteId,
      siteName: params.siteName,
      jobRole: params.jobRole || worker.skillCategory,
      shift: params.shift || 'General',
      assignedSupervisorId: params.assignedSupervisorId,
      assignedSupervisorName: params.assignedSupervisorName,
      startDate: params.startDate,
      expectedReleaseDate: params.expectedReleaseDate,
      status,
      notes: params.notes,
      createdAt: new Date().toISOString(),
      createdByUserId: createdByUser.id,
      updatedAt: new Date().toISOString(),
    };

    workforceRepository.saveAssignment(assignment);
    return assignment;
  }

  /**
   * Confirms a worker's release from an assignment with actual release date.
   * This authoritatively unlocks the worker for new assignments.
   */
  public async confirmRelease(
    assignmentId: string,
    actualReleaseDate: string,
    releaseReason: string,
    releasedByUser: { id: string; name: string }
  ): Promise<WorkAssignment> {
    const assignment = workforceRepository.getAssignmentById(assignmentId);
    if (!assignment) {
      throw new Error(`Assignment ${assignmentId} not found`);
    }

    assignment.status = 'COMPLETED';
    assignment.actualReleaseDate = actualReleaseDate || new Date().toISOString().split('T')[0];
    assignment.releaseReason = releaseReason || 'Completed contracted schedule';
    assignment.releasedByUserId = releasedByUser.id;
    assignment.updatedAt = new Date().toISOString();
    assignment.updatedByUserId = releasedByUser.id;

    workforceRepository.saveAssignment(assignment);
    return assignment;
  }

  /**
   * Aggregates real, server-persisted metrics for the Owner Workforce Command Center.
   */
  public getCommandCenterMetrics(): CommandCenterMetrics {
    const workers = workforceRepository.getAllWorkers();
    const assignments = workforceRepository.getAllAssignments();

    let currentlyDeployed = 0;
    let availableForDeployment = 0;
    let availableSoon = 0;
    let undergoingOnboarding = 0;
    let pendingDocumentVerification = 0;
    let assignmentsDueSoon = 0;
    let overdueReleaseConfirmations = 0;
    let incompleteMandatoryDocuments = 0;

    const recruitedByMap = new Map<string, { supervisorName: string; recruitedCount: number; activeCount: number }>();
    const managedByMap = new Map<string, { supervisorName: string; managedCount: number; deployedCount: number; availableCount: number }>();
    const clientDeploymentsMap = new Map<string, { clientName: string; count: number }>();

    for (const w of workers) {
      const activeAsgn = workforceRepository.getActiveWorkerAssignment(w.id);
      const kycSummary = kycService.getChecklist(w);
      const isKycCleared = kycSummary.isEligibleForDeployment;
      const avail = availabilityEngine.evaluateAvailability(w, activeAsgn, isKycCleared);

      if (!isKycCleared) {
        incompleteMandatoryDocuments++;
      }

      switch (avail.status) {
        case 'DEPLOYED':
          currentlyDeployed++;
          if (avail.releaseConfirmationOverdue) {
            overdueReleaseConfirmations++;
          }
          break;
        case 'AVAILABLE':
          availableForDeployment++;
          break;
        case 'AVAILABLE_SOON':
          currentlyDeployed++;
          availableSoon++;
          assignmentsDueSoon++;
          break;
        case 'ONBOARDING':
          undergoingOnboarding++;
          break;
        case 'VERIFICATION_PENDING':
          pendingDocumentVerification++;
          break;
        default:
          break;
      }

      // Group by Recruiter
      const recId = w.recruitedBy?.userId || 'unknown';
      const recName = w.recruitedBy?.userName || 'Direct Walk-in';
      const recGroup = recruitedByMap.get(recId) || { supervisorName: recName, recruitedCount: 0, activeCount: 0 };
      recGroup.recruitedCount++;
      if (w.status === 'ACTIVE') recGroup.activeCount++;
      recruitedByMap.set(recId, recGroup);

      // Group by Current Operational Supervisor
      const supId = w.responsibleSupervisorId || 'unassigned';
      const supName = w.responsibleSupervisorName || 'Unassigned';
      const supGroup = managedByMap.get(supId) || { supervisorName: supName, managedCount: 0, deployedCount: 0, availableCount: 0 };
      supGroup.managedCount++;
      if (avail.status === 'DEPLOYED' || avail.status === 'AVAILABLE_SOON') {
        supGroup.deployedCount++;
      } else if (avail.status === 'AVAILABLE') {
        supGroup.availableCount++;
      }
      managedByMap.set(supId, supGroup);

      // Deployments by client
      if (activeAsgn) {
        const clientGroup = clientDeploymentsMap.get(activeAsgn.clientId) || { clientName: activeAsgn.clientName, count: 0 };
        clientGroup.count++;
        clientDeploymentsMap.set(activeAsgn.clientId, clientGroup);
      }
    }

    const recruitedBreakdown = Array.from(recruitedByMap.entries()).map(([supervisorId, val]) => ({
      supervisorId,
      supervisorName: val.supervisorName,
      recruitedCount: val.recruitedCount,
      activeCount: val.activeCount,
    }));

    return {
      totalWorkersRecruited: workers.length,
      totalRecruited: workers.length,
      currentlyDeployed,
      totalDeployed: currentlyDeployed,
      availableForDeployment,
      totalAvailable: availableForDeployment,
      availableSoon,
      undergoingOnboarding,
      pendingDocumentVerification,
      verificationBacklogCount: pendingDocumentVerification,
      assignmentsDueSoon,
      releasesDueCount: assignmentsDueSoon,
      overdueReleaseConfirmations,
      overdueReleasesCount: overdueReleaseConfirmations,
      incompleteMandatoryDocuments,
      recruiterBreakdown: recruitedBreakdown,
      workersByRecruitingSupervisor: recruitedBreakdown,
      workersByCurrentSupervisor: Array.from(managedByMap.entries()).map(([supervisorId, val]) => ({
        supervisorId,
        supervisorName: val.supervisorName,
        managedCount: val.managedCount,
        deployedCount: val.deployedCount,
        availableCount: val.availableCount,
      })),
      deploymentsByClient: Array.from(clientDeploymentsMap.entries()).map(([clientId, val]) => ({
        clientId,
        clientName: val.clientName,
        count: val.count,
      })),
    };
  }

  /**
   * Builds the Supervisor Hierarchy View (Owner -> Supervisors -> Recruited/Managed Workers -> Assignments).
   */
  public getSupervisorHierarchy(userScope?: { role: string; userId: string; assignedSites?: string[] }): SupervisorHierarchyNode[] {
    const allWorkers = workforceRepository.getAllWorkers();
    const supervisorsMap = new Map<string, SupervisorHierarchyNode>();

    // Registered Supervisors in ERP
    const registeredSupervisors = [
      { id: 'usr-4', name: 'Kiran Supervisor', email: 'supervisor@sonali.com', assignedSites: ['site-tm-1', 'site-tm-2'] },
      { id: 'usr-6', name: 'Sachin Supervisor', email: 'supervisor2@sonali.com', assignedSites: ['site-bf-1'] },
      { id: 'usr-2', name: 'Rahul HR', email: 'hr@sonali.com', assignedSites: [] },
    ];

    for (const sup of registeredSupervisors) {
      supervisorsMap.set(sup.id, {
        supervisorId: sup.id,
        supervisorName: sup.name,
        supervisorEmail: sup.email,
        assignedSites: sup.assignedSites,
        recruitedWorkersCount: 0,
        currentlyManagedWorkersCount: 0,
        managedWorkersCount: 0,
        deployedCount: 0,
        availableCount: 0,
        workers: [],
      });
    }


    for (const w of allWorkers) {
      const activeAsgn = workforceRepository.getActiveWorkerAssignment(w.id);
      const kycSummary = kycService.getChecklist(w);
      const avail = availabilityEngine.evaluateAvailability(w, activeAsgn, kycSummary.isEligibleForDeployment);

      // Track recruiter counts
      const recruiterId = w.recruitedBy?.userId || 'usr-1';
      const recruiterName = w.recruitedBy?.userName || 'Direct Staff';
      if (!supervisorsMap.has(recruiterId)) {
        supervisorsMap.set(recruiterId, {
          supervisorId: recruiterId,
          supervisorName: recruiterName,
          supervisorEmail: 'staff@sonali.com',
          assignedSites: [],
          recruitedWorkersCount: 0,
          currentlyManagedWorkersCount: 0,
          managedWorkersCount: 0,
          deployedCount: 0,
          availableCount: 0,
          workers: [],
        });
      }
      supervisorsMap.get(recruiterId)!.recruitedWorkersCount++;

      // Group under responsible operational supervisor
      const supId = w.responsibleSupervisorId || 'usr-4';
      if (!supervisorsMap.has(supId)) {
        supervisorsMap.set(supId, {
          supervisorId: supId,
          supervisorName: w.responsibleSupervisorName || 'Supervisor',
          supervisorEmail: 'staff@sonali.com',
          assignedSites: [],
          recruitedWorkersCount: 0,
          currentlyManagedWorkersCount: 0,
          managedWorkersCount: 0,
          deployedCount: 0,
          availableCount: 0,
          workers: [],
        });
      }

      const node = supervisorsMap.get(supId)!;
      node.currentlyManagedWorkersCount++;
      node.managedWorkersCount = node.currentlyManagedWorkersCount;
      if (avail.status === 'DEPLOYED' || avail.status === 'AVAILABLE_SOON') {

        node.deployedCount++;
      } else if (avail.status === 'AVAILABLE') {
        node.availableCount++;
      }

      node.workers.push({
        id: w.id,
        workerId: w.workerId,
        name: w.name,
        workerName: w.name,
        phone: w.phone,
        workerPhone: w.phone,
        skillCategory: w.skillCategory,
        department: w.department,
        availabilityStatus: avail.status,
        recruitedBy: w.recruitedBy,
        responsibleSupervisorId: w.responsibleSupervisorId,
        responsibleSupervisorName: w.responsibleSupervisorName,
        currentAssignment: activeAsgn
          ? {
              id: activeAsgn.id,
              clientName: activeAsgn.clientName,
              siteName: activeAsgn.siteName,
              jobRole: activeAsgn.jobRole,
              startDate: activeAsgn.startDate,
              expectedReleaseDate: activeAsgn.expectedReleaseDate,
              status: activeAsgn.status,
            }
          : undefined,
      });
    }

    let nodes = Array.from(supervisorsMap.values());

    // Apply RBAC scope: if caller is a SUPERVISOR, they can only see their own hierarchy node
    if (userScope && userScope.role === 'SUPERVISOR') {
      nodes = nodes.filter(n => n.supervisorId === userScope.userId);
    }

    return nodes;
  }

  /**
   * Generates recruiter-centric dashboard summary and recruiter cards.
   */
  public getRecruiterDashboard(userScope?: { role: string; userId: string }): RecruiterDashboardResponse {
    const allWorkers = workforceRepository.getAllWorkers();

    // Known staff directory defaults
    const staffMeta: Record<string, { name: string; role: string; email: string; assignedSites: string[] }> = {
      'usr-1': { name: 'Sonali Patil', role: 'OWNER', email: 'owner@sonali.com', assignedSites: [] },
      'usr-2': { name: 'Rahul HR', role: 'HR', email: 'hr@sonali.com', assignedSites: [] },
      'usr-4': { name: 'Kiran Supervisor', role: 'SUPERVISOR', email: 'supervisor@sonali.com', assignedSites: ['site-tm-1', 'site-tm-2'] },
      'usr-6': { name: 'Sachin Supervisor', role: 'SUPERVISOR', email: 'supervisor2@sonali.com', assignedSites: ['site-bf-1'] },
      'usr-7': { name: 'Priya Sharma', role: 'HR', email: 'recruiter@sonali.com', assignedSites: ['site-tm-2', 'site-tm-3'] },
    };

    const recruitersMap = new Map<string, RecruiterCardData>();

    // Initialize known recruiters
    for (const [id, meta] of Object.entries(staffMeta)) {
      recruitersMap.set(id, {
        id,
        name: meta.name,
        role: meta.role,
        email: meta.email,
        assignedSites: meta.assignedSites,
        totalWorkersAdded: 0,
        inOnboarding: 0,
        awaitingVerification: 0,
        needsReview: 0,
        verified: 0,
        currentlyDeployed: 0,
        currentlyAvailable: 0,
        blocked: 0,
        clientDeployments: [],
        plantsCount: 0,
      });
    }

    const ownerSummary: OwnerWorkforceSummary = {
      totalActiveWorkers: 0,
      inOnboarding: 0,
      awaitingVerification: 0,
      needsReview: 0,
      verifiedAndAvailable: 0,
      currentlyDeployed: 0,
      assignmentsEndingSoon: 0,
      recruiterCount: 0,
      totalWorkersCount: allWorkers.length,
    };

    const companyDistributionMap = new Map<string, { clientId: string; clientName: string; count: number }>();
    const recruiterClientsMap = new Map<string, Map<string, number>>();
    const recruiterPlantsMap = new Map<string, Set<string>>();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const w of allWorkers) {
      let recId = w.recruitedBy?.userId || w.responsibleSupervisorId || 'usr-1';
      if (recId === 'usr-1-gmail') recId = 'usr-1';
      if (recId === 'usr-2-gmail') recId = 'usr-2';
      if (recId === 'usr-3-gmail') recId = 'usr-3';
      if (recId === 'usr-4-gmail') recId = 'usr-4';
      if (recId === 'usr-5-gmail') recId = 'usr-5';
      if (recId === 'usr-6-gmail') recId = 'usr-6';
      if (recId === 'usr-7-gmail') recId = 'usr-7';
      const recName = staffMeta[recId]?.name || w.recruitedBy?.userName || w.responsibleSupervisorName || 'Direct Staff';
      const recRole = staffMeta[recId]?.role || w.recruitedBy?.userRole || (recId === 'usr-1' ? 'OWNER' : recId === 'usr-2' ? 'HR' : 'SUPERVISOR');

      if (!recruitersMap.has(recId)) {
        recruitersMap.set(recId, {
          id: recId,
          name: recName,
          role: recRole,
          email: `${recName.toLowerCase().replace(/\s+/g, '')}@sonali.com`,
          assignedSites: [],
          totalWorkersAdded: 0,
          inOnboarding: 0,
          awaitingVerification: 0,
          needsReview: 0,
          verified: 0,
          currentlyDeployed: 0,
          currentlyAvailable: 0,
          blocked: 0,
          clientDeployments: [],
          plantsCount: 0,
        });
      }

      const rec = recruitersMap.get(recId)!;
      rec.totalWorkersAdded++;

      const activeAsgn = workforceRepository.getActiveWorkerAssignment(w.id);
      const kycSummary = kycService.getChecklist(w);
      const isVerified = kycSummary.isEligibleForDeployment;
      const isNeedsReview = !isVerified && ((kycSummary.discrepancies && kycSummary.discrepancies.length > 0) || (kycSummary.items && kycSummary.items.some(it => it.status === 'MANUAL_REVIEW' || it.status === 'MISMATCH')));
      const isAwaiting = !isVerified && !isNeedsReview && (kycSummary.overallStatus === 'PENDING' || kycSummary.overallStatus === 'IN_PROGRESS');
      const isBlocked = w.status === 'INACTIVE' || w.status === 'OFFBOARDED' || kycSummary.overallStatus === 'REJECTED' || (kycSummary.items && kycSummary.items.some(it => it.status === 'FAILED'));
      const isOnboarding = w.status === 'ONBOARDING';
      const isDeployed = activeAsgn != null && ['ACTIVE', 'RELEASE_DUE', 'CONFIRMATION_PENDING'].includes(activeAsgn.status);
      const isAvailable = w.status === 'ACTIVE' && isVerified && !isDeployed;

      // Update Owner Summary
      if (w.status === 'ACTIVE') ownerSummary.totalActiveWorkers++;
      if (isOnboarding) ownerSummary.inOnboarding++;
      if (isAwaiting && !isBlocked) ownerSummary.awaitingVerification++;
      if (isNeedsReview && !isBlocked) ownerSummary.needsReview++;
      if (isAvailable) ownerSummary.verifiedAndAvailable++;
      if (isDeployed) ownerSummary.currentlyDeployed++;

      // Check ending soon (within 14 days)
      if (activeAsgn) {
        const expRelease = new Date(activeAsgn.expectedReleaseDate);
        expRelease.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((expRelease.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays <= 14) {
          ownerSummary.assignmentsEndingSoon++;
        }

        // Track company distribution
        const cEntry = companyDistributionMap.get(activeAsgn.clientId) || { clientId: activeAsgn.clientId, clientName: activeAsgn.clientName, count: 0 };
        cEntry.count++;
        companyDistributionMap.set(activeAsgn.clientId, cEntry);

        // Track recruiter-specific company deployments
        if (!recruiterClientsMap.has(recId)) recruiterClientsMap.set(recId, new Map());
        const rClientMap = recruiterClientsMap.get(recId)!;
        rClientMap.set(activeAsgn.clientName, (rClientMap.get(activeAsgn.clientName) || 0) + 1);

        // Track recruiter-specific plants
        if (!recruiterPlantsMap.has(recId)) recruiterPlantsMap.set(recId, new Set());
        recruiterPlantsMap.get(recId)!.add(activeAsgn.siteName);
      }

      // Update Recruiter Card stats
      if (isOnboarding) rec.inOnboarding++;
      if (isAwaiting && !isBlocked) rec.awaitingVerification++;
      if (isNeedsReview && !isBlocked) rec.needsReview++;
      if (isVerified) rec.verified++;
      if (isDeployed) rec.currentlyDeployed++;
      if (isAvailable) rec.currentlyAvailable++;
      if (isBlocked) rec.blocked++;

      // Track last worker added
      const workerDate = w.recruitedBy?.recruitedAt || w.createdAt || w.joiningDate;
      if (!rec.lastWorkerAdded || (workerDate && new Date(workerDate) > new Date(rec.lastWorkerAdded.date))) {
        rec.lastWorkerAdded = {
          workerId: w.workerId || w.id,
          name: w.name,
          date: workerDate || new Date().toISOString(),
        };
      }
    }

    // Attach client deployments and plantsCount to each recruiter card
    for (const [recId, rec] of recruitersMap.entries()) {
      const cMap = recruiterClientsMap.get(recId);
      if (cMap) {
        rec.clientDeployments = Array.from(cMap.entries()).map(([clientName, count]) => ({ clientName, count }));
      }
      const pSet = recruiterPlantsMap.get(recId);
      rec.plantsCount = pSet ? pSet.size : 0;
    }

    let recruiters = Array.from(recruitersMap.values()).filter(r => r.totalWorkersAdded > 0 || ['usr-1', 'usr-2', 'usr-4', 'usr-6'].includes(r.id));
    recruiters.sort((a, b) => b.totalWorkersAdded - a.totalWorkersAdded);

    ownerSummary.recruiterCount = recruiters.length;

    // Apply RBAC if caller is SUPERVISOR
    if (userScope && userScope.role === 'SUPERVISOR') {
      recruiters = recruiters.filter(r => r.id === userScope.userId);
    }

    return {
      summary: ownerSummary,
      recruiters,
      companyDistribution: Array.from(companyDistributionMap.values()).sort((a, b) => b.count - a.count),
    };
  }

  /**
   * Returns complete worker records and company-centric deployment breakdown for a specific recruiter.
   */
  public getRecruiterDetail(recruiterId: string): RecruiterDetailResponse {
    const allWorkers = workforceRepository.getAllWorkers();
    const dashboard = this.getRecruiterDashboard();
    const recruiter = dashboard.recruiters.find(r => r.id === recruiterId) || {
      id: recruiterId,
      name: 'Staff Recruiter',
      role: 'Staff',
      email: 'staff@sonali.com',
      assignedSites: [],
      totalWorkersAdded: 0,
      inOnboarding: 0,
      awaitingVerification: 0,
      needsReview: 0,
      verified: 0,
      currentlyDeployed: 0,
      currentlyAvailable: 0,
      blocked: 0,
      clientDeployments: [],
      plantsCount: 0,
    };

    // Filter workers recruited by this staff member
    const recruiterWorkers = allWorkers.filter(w => {
      let recId = w.recruitedBy?.userId || w.responsibleSupervisorId || 'usr-1';
      if (recId === 'usr-1-gmail') recId = 'usr-1';
      if (recId === 'usr-2-gmail') recId = 'usr-2';
      if (recId === 'usr-3-gmail') recId = 'usr-3';
      if (recId === 'usr-4-gmail') recId = 'usr-4';
      if (recId === 'usr-5-gmail') recId = 'usr-5';
      if (recId === 'usr-6-gmail') recId = 'usr-6';
      if (recId === 'usr-7-gmail') recId = 'usr-7';
      return recId === recruiterId;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const enrichedWorkers: RecruiterDetailResponse['workers'] = [];
    const companyGroupsMap = new Map<string, {
      clientId: string;
      clientName: string;
      totalDeployed: number;
      activeAssignmentsCount: number;
      endingSoonCount: number;
      scheduledReleaseCount: number;
      plantsMap: Map<string, {
        siteId: string;
        siteName: string;
        workers: DeploymentWorkerDetail[];
      }>;
    }>();

    for (const w of recruiterWorkers) {
      const activeAsgn = workforceRepository.getActiveWorkerAssignment(w.id);
      const kycSummary = kycService.getChecklist(w);
      const isVerified = kycSummary.isEligibleForDeployment;
      const avail = availabilityEngine.evaluateAvailability(w, activeAsgn, isVerified);

      const dailyWage = Math.round((w.dailyWagePaise || 50000) / 100);

      enrichedWorkers.push({
        ...w,
        kycStatus: isVerified ? 'VERIFIED' : kycSummary.overallStatus || 'PENDING',
        availabilityStatus: avail.status,
        daysWorked: (w as any).daysWorked || 20,
        dailyWage,
        activeAssignment: activeAsgn,
      });

      // Build company deployment breakdown if worker has an active assignment
      if (activeAsgn && ['ACTIVE', 'RELEASE_DUE', 'CONFIRMATION_PENDING'].includes(activeAsgn.status)) {
        const cId = activeAsgn.clientId || 'client-gen';
        const cName = activeAsgn.clientName || 'General Client';

        if (!companyGroupsMap.has(cId)) {
          companyGroupsMap.set(cId, {
            clientId: cId,
            clientName: cName,
            totalDeployed: 0,
            activeAssignmentsCount: 0,
            endingSoonCount: 0,
            scheduledReleaseCount: 0,
            plantsMap: new Map(),
          });
        }

        const comp = companyGroupsMap.get(cId)!;
        comp.totalDeployed++;
        comp.activeAssignmentsCount++;

        // Ending soon check (< 15 days)
        const expRelease = new Date(activeAsgn.expectedReleaseDate);
        expRelease.setHours(0, 0, 0, 0);
        const diffDays = Math.ceil((expRelease.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays <= 14) {
          comp.endingSoonCount++;
        }

        if (activeAsgn.expectedReleaseDate) {
          comp.scheduledReleaseCount++;
        }

        // Group by plant / site
        const sId = activeAsgn.siteId || 'site-gen';
        const sName = activeAsgn.siteName || 'Plant Location';

        if (!comp.plantsMap.has(sId)) {
          comp.plantsMap.set(sId, {
            siteId: sId,
            siteName: sName,
            workers: [],
          });
        }

        const plant = comp.plantsMap.get(sId)!;

        // Calculate days deployed
        const startDateMs = new Date(activeAsgn.startDate).getTime();
        const daysDeployed = Math.max(0, Math.ceil((today.getTime() - startDateMs) / (1000 * 60 * 60 * 24)));

        const agreedDailyWagePaise = activeAsgn.agreedDailyWagePaise || w.dailyWagePaise || 50000;
        const agreedDailyWage = Math.round(agreedDailyWagePaise / 100);

        plant.workers.push({
          id: w.id,
          workerId: w.workerId || w.id,
          name: w.name,
          phone: w.phone,
          skillCategory: w.skillCategory,
          department: w.department,
          plant: sName,
          siteId: sId,
          clientId: cId,
          clientName: cName,
          deploymentStart: activeAsgn.startDate,
          daysDeployed,
          expectedRelease: activeAsgn.expectedReleaseDate || 'Not scheduled',
          availabilityStatus: avail.statusLabel || 'Working',
          dailyWagePaise: agreedDailyWagePaise,
          dailyWage: agreedDailyWage,
          assignmentStatus: activeAsgn.status,
          assignmentId: activeAsgn.id,
          recruitedAt: w.recruitedBy?.recruitedAt,
        });
      }
    }

    // Convert companyGroupsMap to CompanyDeploymentGroup[]
    const companyDeployments: CompanyDeploymentGroup[] = Array.from(companyGroupsMap.values()).map(c => {
      const plants: PlantDeploymentGroup[] = Array.from(c.plantsMap.values()).map(p => ({
        siteId: p.siteId,
        siteName: p.siteName,
        workerCount: p.workers.length,
        workers: p.workers,
      }));

      return {
        clientId: c.clientId,
        clientName: c.clientName,
        totalDeployed: c.totalDeployed,
        activeAssignmentsCount: c.activeAssignmentsCount,
        endingSoonCount: c.endingSoonCount,
        scheduledReleaseCount: c.scheduledReleaseCount,
        plantsCount: plants.length,
        plants,
      };
    });

    companyDeployments.sort((a, b) => b.totalDeployed - a.totalDeployed);

    return {
      recruiter,
      workers: enrichedWorkers,
      companyDeployments,
    };
  }
}

export const workforceService = new WorkforceService();
