// ============================================================================
// WORKFORCE COMMAND CENTER & SUPERVISOR HIERARCHY - TYPE DEFINITIONS
// ============================================================================

export type AssignmentStatus =
  | 'PLANNED'
  | 'ACTIVE'
  | 'RELEASE_DUE'
  | 'CONFIRMATION_PENDING'
  | 'COMPLETED'
  | 'CANCELLED';

export type WorkerAvailabilityStatus =
  | 'AVAILABLE'
  | 'AVAILABLE_SOON'
  | 'DEPLOYED'
  | 'ONBOARDING'
  | 'VERIFICATION_PENDING'
  | 'TEMPORARILY_UNAVAILABLE'
  | 'INACTIVE';

export interface RecruiterAttribution {
  userId: string;
  userName: string;
  userRole: string;
  recruitedAt: string; // ISO 8601
  notes?: string;
}

export interface SupervisorTransferRecord {
  id: string;
  workerId: string;
  fromSupervisorId: string;
  fromSupervisorName: string;
  toSupervisorId: string;
  toSupervisorName: string;
  transferredByUserId: string;
  transferredAt: string; // ISO 8601
  reason: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
  alternatePhone?: string;
  address?: string;
}

export interface ApprovedHospital {
  id: string;
  name: string;
  code: string;
  location: string;
  registrationNo: string;
  contactPhone: string;
  isActive: boolean;
}

export interface WorkAssignment {
  id: string;
  workerId: string;
  workerName: string;
  clientId: string;
  clientName: string;
  siteId: string;
  siteName: string;
  jobRole: string;
  shift?: string;
  assignedSupervisorId: string;
  assignedSupervisorName: string;
  startDate: string; // YYYY-MM-DD
  expectedReleaseDate: string; // YYYY-MM-DD
  actualReleaseDate?: string; // YYYY-MM-DD
  status: AssignmentStatus;
  agreedDailyWagePaise?: number; // Optional assignment-specific wage (paise)
  notes?: string;
  releaseReason?: string;
  releasedByUserId?: string;
  createdAt: string;
  createdByUserId: string;
  updatedAt: string;
  updatedByUserId?: string;
}

export interface DeploymentWorkerDetail {
  id: string;
  workerId: string;
  name: string;
  phone: string;
  skillCategory: string;
  department: string;
  plant: string;
  siteId: string;
  clientId: string;
  clientName: string;
  deploymentStart: string;
  daysDeployed: number;
  expectedRelease: string;
  availabilityStatus: string;
  dailyWagePaise: number;
  dailyWage: number;
  assignmentStatus: AssignmentStatus;
  assignmentId: string;
  recruitedAt?: string;
}

export interface PlantDeploymentGroup {
  siteId: string;
  siteName: string;
  workerCount: number;
  workers: DeploymentWorkerDetail[];
}

export interface CompanyDeploymentGroup {
  clientId: string;
  clientName: string;
  totalDeployed: number;
  activeAssignmentsCount: number;
  endingSoonCount: number;
  scheduledReleaseCount: number;
  plantsCount: number;
  plants: PlantDeploymentGroup[];
}

export interface RecruiterCardData {
  id: string;
  name: string;
  role: string;
  email: string;
  assignedSites: string[];
  totalWorkersAdded: number;
  inOnboarding: number;
  awaitingVerification: number;
  needsReview: number;
  verified: number;
  currentlyDeployed: number;
  currentlyAvailable: number;
  blocked: number;
  lastWorkerAdded?: {
    workerId: string;
    name: string;
    date: string;
  };
  clientDeployments: { clientName: string; count: number }[];
  plantsCount: number;
}

export interface OwnerWorkforceSummary {
  totalActiveWorkers: number;
  inOnboarding: number;
  awaitingVerification: number;
  needsReview: number;
  verifiedAndAvailable: number;
  currentlyDeployed: number;
  assignmentsEndingSoon: number;
  recruiterCount: number;
  totalWorkersCount: number;
}

export interface RecruiterDashboardResponse {
  summary: OwnerWorkforceSummary;
  recruiters: RecruiterCardData[];
  companyDistribution: { clientId: string; clientName: string; count: number }[];
}

export interface RecruiterDetailResponse {
  recruiter: RecruiterCardData;
  workers: (WorkforceWorker & {
    kycStatus: string;
    availabilityStatus: string;
    daysWorked?: number;
    dailyWage: number;
    activeAssignment?: WorkAssignment;
  })[];
  companyDeployments: CompanyDeploymentGroup[];
}

export interface WorkforceWorker {
  id: string;
  workerId: string; // EMP-001 or SE-001
  name: string;
  phone: string;
  skillCategory: string;
  department: string;
  dailyWagePaise: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ONBOARDING' | 'OFFBOARDED';
  joiningDate: string;

  // Attribution & Hierarchy
  recruitedBy: RecruiterAttribution;
  responsibleSupervisorId: string;
  responsibleSupervisorName: string;
  supervisorTransferHistory: SupervisorTransferRecord[];

  // Emergency Contact (Stored separately from personal contact)
  emergencyContact?: EmergencyContact;

  // Extended Documents & Medical
  issuingHospitalId?: string;
  issuingHospitalName?: string;
  doctorRegistrationNo?: string;

  // System metadata
  createdAt: string;
  updatedAt: string;
}

export interface CommandCenterMetrics {
  totalWorkersRecruited: number;
  totalRecruited: number;
  currentlyDeployed: number;
  totalDeployed: number;
  availableForDeployment: number;
  totalAvailable: number;
  availableSoon: number;
  undergoingOnboarding: number;
  pendingDocumentVerification: number;
  verificationBacklogCount: number;
  assignmentsDueSoon: number;
  releasesDueCount: number;
  overdueReleaseConfirmations: number;
  overdueReleasesCount: number;
  incompleteMandatoryDocuments: number;
  recruiterBreakdown?: {
    supervisorId: string;
    supervisorName: string;
    recruitedCount: number;
    activeCount: number;
  }[];
  workersByRecruitingSupervisor: {
    supervisorId: string;
    supervisorName: string;
    recruitedCount: number;
    activeCount: number;
  }[];
  workersByCurrentSupervisor: {
    supervisorId: string;
    supervisorName: string;
    managedCount: number;
    deployedCount: number;
    availableCount: number;
  }[];
  deploymentsByClient: {
    clientId: string;
    clientName: string;
    count: number;
  }[];
}

export interface SupervisorHierarchyNode {
  supervisorId: string;
  supervisorName: string;
  supervisorEmail: string;
  assignedSites: string[];
  recruitedWorkersCount: number;
  currentlyManagedWorkersCount: number;
  managedWorkersCount: number;
  deployedCount: number;
  availableCount: number;
  workers: {
    id: string;
    workerId: string;
    name: string;
    workerName?: string;
    phone: string;
    workerPhone?: string;
    skillCategory: string;
    department: string;
    availabilityStatus: WorkerAvailabilityStatus;
    recruitedBy: RecruiterAttribution;
    responsibleSupervisorId: string;
    responsibleSupervisorName: string;
    currentAssignment?: {
      id: string;
      clientName: string;
      siteName: string;
      jobRole: string;
      startDate: string;
      expectedReleaseDate: string;
      status: AssignmentStatus;
    };
  }[];
}
