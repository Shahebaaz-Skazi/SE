// ============================================================================
// AUTOMATION MODULE TYPES
// Deterministic, low-risk automations for supervisor reminders, expiry scans,
// release notices, queue routing, and human-in-the-loop draft follow-ups.
// ============================================================================

export type AutomationRuleType =
  | 'MISSING_DOCS_REMINDER'
  | 'DOCUMENT_EXPIRY_SCAN'
  | 'WORKER_RELEASE_REMINDER'
  | 'QUEUE_PRIORITY_ROUTING'
  | 'ONBOARDING_SUMMARY_GEN';

export type AutomationPriority = 'HIGH' | 'NORMAL' | 'LOW';

export type DraftMessageChannel = 'WHATSAPP' | 'EMAIL' | 'SMS' | 'INTERNAL_NOTE';

export type DraftMessageStatus = 'DRAFT' | 'APPROVED' | 'DISCARDED' | 'SENT';

export interface DraftMessage {
  id: string;
  workerId: string;
  workerName: string;
  recipientRole: 'SUPERVISOR' | 'WORKER' | 'HR' | 'CLIENT';
  recipientId?: string;
  recipientName: string;
  recipientPhone?: string;
  recipientEmail?: string;
  channel: DraftMessageChannel;
  subject?: string;
  body: string;
  reason: string;
  status: DraftMessageStatus;
  createdAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  sentAt?: string;
  metadata?: Record<string, any>;
}

export interface AutomationRule {
  id: string;
  type: AutomationRuleType;
  name: string;
  description: string;
  enabled: boolean;
  cooldownHours: number; // minimum hours before re-triggering for the same worker & item
  lastRunAt?: string;
  config: Record<string, any>;
}

export interface AutomationRunLog {
  id: string;
  ruleId: string;
  ruleType: AutomationRuleType;
  runAt: string;
  triggeredBy: 'MANUAL' | 'SCHEDULED' | 'EVENT';
  recordsEvaluated: number;
  actionsGenerated: number;
  summary: string;
  details: any[];
}

export interface OnboardingSummaryItem {
  workerId: string;
  workerName: string;
  phone?: string;
  supervisorId?: string;
  supervisorName?: string;
  skillCategory?: string;
  status: string;
  completedDocs: string[];
  missingDocs: string[];
  blockingReasons: string[];
  priority: AutomationPriority;
  targetDeployment?: {
    clientName: string;
    siteName: string;
    startDate: string;
    isUrgentWithin48h: boolean;
  };
  hasPrecheckFindings: boolean;
  precheckFindingsCount: number;
  daysInOnboarding: number;
}

export interface ExpiryAlertItem {
  id: string;
  workerId: string;
  workerName: string;
  documentType: string;
  documentLabel: string;
  expiryDate: string;
  daysRemaining: number;
  urgency: 'EXPIRED' | 'CRITICAL_7_DAYS' | 'WARNING_30_DAYS';
  supervisorId?: string;
  supervisorName?: string;
  currentDeployment?: string;
}

export interface ReleaseReminderItem {
  id: string;
  assignmentId: string;
  workerId: string;
  workerName: string;
  clientName: string;
  siteName: string;
  expectedReleaseDate: string;
  daysRemaining: number;
  status: 'UPCOMING_7_DAYS' | 'OVERDUE' | 'SIGN_OFF_PENDING';
  assignedSupervisorId?: string;
  assignedSupervisorName?: string;
  handoverCompleted: boolean;
}

export interface QueuePriorityItem {
  workerId: string;
  workerName: string;
  skillCategory: string;
  priority: AutomationPriority;
  priorityScore: number;
  priorityReasons: string[];
  deploymentTarget?: string;
  supervisorName?: string;
  pendingChecks: string[];
  precheckAttentionNeeded: boolean;
  createdAt: string;
}
