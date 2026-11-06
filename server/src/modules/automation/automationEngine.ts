// ============================================================================
// AUTOMATION ENGINE
// Deterministic, low-risk business automations:
// 1. Missing-document reminders to supervisors (cooldown-protected, idempotent)
// 2. Document expiry monitoring (30-day warning, 7-day critical, expired)
// 3. Worker release notifications (7-day advance, overdue sign-offs)
// 4. Intelligent verification queue prioritization (48h deployment urgency)
// 5. Onboarding compliance summaries from real database records
// 6. Human-reviewed follow-up message drafts (explicit user confirmation required)
// ============================================================================

import { automationRepository } from './automationRepository';
import { workforceRepository } from '../workforce/workforceRepository';
import { kycRepository } from '../kyc/kycRepository';
import { precheckRepository } from '../ai_precheck/precheckRepository';
import { DocumentPrecheckRecord, ValidationFinding } from '../ai_precheck/types';
import { WorkerKycRecord, DocumentType } from '../kyc/types';
import {
  AutomationRule,
  AutomationRuleType,
  DraftMessage,
  AutomationRunLog,
  OnboardingSummaryItem,
  ExpiryAlertItem,
  ReleaseReminderItem,
  QueuePriorityItem,
  AutomationPriority,
} from './types';

export class AutomationEngine {
  /**
   * Evaluates missing mandatory documents across workers and creates draft reminders
   * for responsible supervisors with strict cooldown protection.
   */
  public evaluateMissingDocs(triggeredBy: 'MANUAL' | 'SCHEDULED' | 'EVENT' = 'MANUAL'): {
    evaluatedCount: number;
    actionsGenerated: number;
    drafts: DraftMessage[];
  } {
    const rule = automationRepository.getRuleById('rule-missing-docs');
    if (rule && !rule.enabled && triggeredBy !== 'MANUAL') {
      return { evaluatedCount: 0, actionsGenerated: 0, drafts: [] };
    }

    const cooldownHours = rule?.cooldownHours || 24;
    const workers = workforceRepository.getAllWorkers();
    const createdDrafts: DraftMessage[] = [];
    let evaluatedCount = 0;

    for (const worker of workers) {
      // Check active or onboarding workers
      if (worker.status !== 'ACTIVE' && worker.status !== 'ONBOARDING') continue;
      evaluatedCount++;

      const kycRecords: WorkerKycRecord[] = kycRepository.getWorkerRecords(worker.id);
      const prechecks: DocumentPrecheckRecord[] = precheckRepository.getPrechecksForWorker(worker.id);

      // Verify presence of required documents
      const hasAadhaar = kycRecords.some(r => r.documentType === 'AADHAAR' && (r.status === 'VERIFIED' || r.status === 'PENDING' || r.status === 'MANUAL_REVIEW'));
      const hasPan = kycRecords.some(r => r.documentType === 'PAN' && (r.status === 'VERIFIED' || r.status === 'PENDING' || r.status === 'MANUAL_REVIEW'));
      const hasMedical = prechecks.some(p => p.documentType === 'MEDICAL' && p.processingStatus === 'COMPLETED') ||
        kycRecords.some(r => r.documentType === 'MEDICAL' && r.status === 'VERIFIED');
      const hasPolice = prechecks.some(p => p.documentType === 'POLICE_VERIFICATION' && p.processingStatus === 'COMPLETED') ||
        kycRecords.some(r => r.documentType === 'POLICE_VERIFICATION' && r.status === 'VERIFIED');

      const missingList: string[] = [];
      if (!hasAadhaar) missingList.push('Aadhaar Card');
      if (!hasPan) missingList.push('PAN Card');
      if (!hasMedical) missingList.push('Occupational Medical Fitness Certificate (Form 33 under Factories Act, 1948)');
      if (!hasPolice) missingList.push('Police Clearance Certificate / Verification');

      if (missingList.length === 0) continue;

      // Check cooldown key
      const cooldownKey = `MISSING_DOCS:${worker.id}:${missingList.sort().join('|')}`;
      if (automationRepository.isCoolingDown(cooldownKey, cooldownHours)) {
        continue;
      }

      const supervisorName = worker.responsibleSupervisorName || 'Assigned Supervisor';
      const supervisorId = worker.responsibleSupervisorId;
      const activeAssignment = workforceRepository.getActiveWorkerAssignment(worker.id);
      const siteContext = activeAssignment ? ` for deployment at ${activeAssignment.clientName} (${activeAssignment.siteName})` : '';

      const draft: DraftMessage = {
        id: `draft-missing-${worker.id}-${Date.now().toString(36)}`,
        workerId: worker.id,
        workerName: worker.name,
        recipientRole: 'SUPERVISOR',
        recipientId: supervisorId,
        recipientName: supervisorName,
        recipientPhone: worker.recruitedBy?.userRole === 'SUPERVISOR' ? '9822000000' : undefined,
        channel: 'WHATSAPP',
        body: `Hello ${supervisorName}, worker ${worker.name} (${worker.workerId})${siteContext} has pending mandatory compliance documentation:\n${missingList.map(m => `• ${m}`).join('\n')}\n\nPlease arrange for document collection/hospital examination and submit via Sonali ERP.\n— Sonali Enterprises HR Operations`,
        reason: `Missing ${missingList.length} mandatory document(s)${siteContext}`,
        status: 'DRAFT',
        createdAt: new Date().toISOString(),
        metadata: {
          ruleId: 'rule-missing-docs',
          missingList,
          clientName: activeAssignment?.clientName,
          siteName: activeAssignment?.siteName,
        },
      };

      automationRepository.saveDraft(draft);
      automationRepository.recordCooldown(cooldownKey);
      createdDrafts.push(draft);
    }

    if (rule) {
      rule.lastRunAt = new Date().toISOString();
      automationRepository.saveRule(rule);
    }

    automationRepository.addLog({
      id: `log-${Date.now().toString(36)}`,
      ruleId: 'rule-missing-docs',
      ruleType: 'MISSING_DOCS_REMINDER',
      runAt: new Date().toISOString(),
      triggeredBy,
      recordsEvaluated: evaluatedCount,
      actionsGenerated: createdDrafts.length,
      summary: `Evaluated ${evaluatedCount} workers. Generated ${createdDrafts.length} supervisor draft reminder(s).`,
      details: createdDrafts.map(d => ({ draftId: d.id, workerId: d.workerId, recipient: d.recipientName })),
    });

    return {
      evaluatedCount,
      actionsGenerated: createdDrafts.length,
      drafts: createdDrafts,
    };
  }

  /**
   * Scans compliance documents across workers for 30-day warnings, 7-day criticals, and expired docs.
   */
  public scanExpiringDocuments(triggeredBy: 'MANUAL' | 'SCHEDULED' | 'EVENT' = 'MANUAL'): {
    alerts: ExpiryAlertItem[];
    draftsCreated: number;
  } {
    const rule = automationRepository.getRuleById('rule-expiry-scan');
    const cooldownHours = rule?.cooldownHours || 12;
    const workers = workforceRepository.getAllWorkers();
    const alerts: ExpiryAlertItem[] = [];
    const now = Date.now();
    let draftsCreated = 0;

    for (const worker of workers) {
      const activeAssignment = workforceRepository.getActiveWorkerAssignment(worker.id);
      const deploymentInfo = activeAssignment ? `${activeAssignment.clientName} (${activeAssignment.siteName})` : undefined;

      const kycRecords: WorkerKycRecord[] = kycRepository.getWorkerRecords(worker.id);

      for (const doc of kycRecords) {
        if (!doc.expiryDate) continue;
        const expiryTime = new Date(doc.expiryDate).getTime();
        if (isNaN(expiryTime)) continue;

        const daysRemaining = Math.ceil((expiryTime - now) / 86400000);
        let urgency: 'EXPIRED' | 'CRITICAL_7_DAYS' | 'WARNING_30_DAYS' | null = null;

        if (daysRemaining < 0) {
          urgency = 'EXPIRED';
        } else if (daysRemaining <= 7) {
          urgency = 'CRITICAL_7_DAYS';
        } else if (daysRemaining <= 30) {
          urgency = 'WARNING_30_DAYS';
        }

        if (urgency) {
          const docLabel = doc.documentType === 'MEDICAL' ? 'Medical Fitness Certificate' :
            doc.documentType === 'POLICE_VERIFICATION' ? 'Police Clearance Certificate' :
            doc.documentType === 'AADHAAR' ? 'Aadhaar Card' :
            doc.documentType === 'PAN' ? 'PAN Card' : doc.documentType;

          const alertItem: ExpiryAlertItem = {
            id: `exp-${worker.id}-${doc.id || doc.documentType}-${daysRemaining}`,
            workerId: worker.id,
            workerName: worker.name,
            documentType: doc.documentType,
            documentLabel: docLabel,
            expiryDate: doc.expiryDate,
            daysRemaining,
            urgency,
            supervisorId: worker.responsibleSupervisorId,
            supervisorName: worker.responsibleSupervisorName,
            currentDeployment: deploymentInfo,
          };
          alerts.push(alertItem);

          // If critical or expired, draft supervisor reminder
          if (urgency === 'EXPIRED' || urgency === 'CRITICAL_7_DAYS') {
            const cooldownKey = `EXPIRY_ALERT:${worker.id}:${doc.documentType}:${urgency}`;
            if (!automationRepository.isCoolingDown(cooldownKey, cooldownHours)) {
              const supervisorName = worker.responsibleSupervisorName || 'Responsible Supervisor';
              const draft: DraftMessage = {
                id: `draft-exp-${worker.id}-${Date.now().toString(36)}`,
                workerId: worker.id,
                workerName: worker.name,
                recipientRole: 'SUPERVISOR',
                recipientId: worker.responsibleSupervisorId,
                recipientName: supervisorName,
                channel: 'WHATSAPP',
                body: `Attention ${supervisorName}: The ${docLabel} for worker ${worker.name} (${worker.workerId}) ${urgency === 'EXPIRED' ? `has EXPIRED on ${doc.expiryDate}` : `will EXPIRE in ${daysRemaining} day(s) on ${doc.expiryDate}`}.${deploymentInfo ? ` Worker is active at ${deploymentInfo}.` : ''} Please initiate renewal documentation immediately.\n— Sonali Enterprises HR Operations`,
                reason: `${docLabel} ${urgency === 'EXPIRED' ? 'Expired' : `Expires in ${daysRemaining} days`}`,
                status: 'DRAFT',
                createdAt: new Date().toISOString(),
                metadata: {
                  ruleId: 'rule-expiry-scan',
                  documentType: doc.documentType,
                  daysRemaining,
                  expiryDate: doc.expiryDate,
                },
              };
              automationRepository.saveDraft(draft);
              automationRepository.recordCooldown(cooldownKey);
              draftsCreated++;
            }
          }
        }
      }
    }

    if (rule) {
      rule.lastRunAt = new Date().toISOString();
      automationRepository.saveRule(rule);
    }

    automationRepository.addLog({
      id: `log-${Date.now().toString(36)}`,
      ruleId: 'rule-expiry-scan',
      ruleType: 'DOCUMENT_EXPIRY_SCAN',
      runAt: new Date().toISOString(),
      triggeredBy,
      recordsEvaluated: workers.length,
      actionsGenerated: draftsCreated,
      summary: `Scanned ${workers.length} workers. Found ${alerts.length} expiry alert(s) (${draftsCreated} drafts created).`,
      details: alerts.slice(0, 20),
    });

    return { alerts, draftsCreated };
  }

  /**
   * Scans upcoming worker releases and handover sign-offs.
   */
  public scanWorkerReleases(triggeredBy: 'MANUAL' | 'SCHEDULED' | 'EVENT' = 'MANUAL'): {
    reminders: ReleaseReminderItem[];
    draftsCreated: number;
  } {
    const rule = automationRepository.getRuleById('rule-worker-release');
    const cooldownHours = rule?.cooldownHours || 24;
    const assignments = workforceRepository.getAllAssignments();
    const reminders: ReleaseReminderItem[] = [];
    const now = Date.now();
    let draftsCreated = 0;

    for (const a of assignments) {
      if (a.status !== 'ACTIVE' && a.status !== 'RELEASE_DUE' && a.status !== 'CONFIRMATION_PENDING') {
        continue;
      }

      if (!a.expectedReleaseDate) continue;
      const releaseTime = new Date(a.expectedReleaseDate).getTime();
      if (isNaN(releaseTime)) continue;

      const daysRemaining = Math.ceil((releaseTime - now) / 86400000);
      let status: 'UPCOMING_7_DAYS' | 'OVERDUE' | 'SIGN_OFF_PENDING' | null = null;

      if (a.status === 'CONFIRMATION_PENDING') {
        status = 'SIGN_OFF_PENDING';
      } else if (daysRemaining < 0) {
        status = 'OVERDUE';
      } else if (daysRemaining <= 7) {
        status = 'UPCOMING_7_DAYS';
      }

      if (status) {
        const item: ReleaseReminderItem = {
          id: `rel-${a.id}`,
          assignmentId: a.id,
          workerId: a.workerId,
          workerName: a.workerName,
          clientName: a.clientName,
          siteName: a.siteName,
          expectedReleaseDate: a.expectedReleaseDate,
          daysRemaining,
          status,
          assignedSupervisorId: a.assignedSupervisorId,
          assignedSupervisorName: a.assignedSupervisorName,
          handoverCompleted: false,
        };
        reminders.push(item);

        const cooldownKey = `RELEASE_REMINDER:${a.id}:${status}`;
        if (!automationRepository.isCoolingDown(cooldownKey, cooldownHours)) {
          const supervisorName = a.assignedSupervisorName || 'Site Supervisor';
          const draft: DraftMessage = {
            id: `draft-rel-${a.id}-${Date.now().toString(36)}`,
            workerId: a.workerId,
            workerName: a.workerName,
            recipientRole: 'SUPERVISOR',
            recipientId: a.assignedSupervisorId,
            recipientName: supervisorName,
            channel: 'WHATSAPP',
            body: `Namaste ${supervisorName}, worker ${a.workerName} deployed at ${a.clientName} (${a.siteName}) ${status === 'OVERDUE' ? `was scheduled for release on ${a.expectedReleaseDate} (OVERDUE by ${Math.abs(daysRemaining)} days)` : status === 'UPCOMING_7_DAYS' ? `has release scheduled in ${daysRemaining} day(s) on ${a.expectedReleaseDate}` : 'is pending site release sign-off and attendance clearance'}.\nPlease complete the release checklist and submit handover form in Sonali ERP.\n— Sonali Enterprises HR Operations`,
            reason: `Deployment Release ${status.replace(/_/g, ' ')} (${a.clientName})`,
            status: 'DRAFT',
            createdAt: new Date().toISOString(),
            metadata: {
              ruleId: 'rule-worker-release',
              assignmentId: a.id,
              daysRemaining,
              expectedReleaseDate: a.expectedReleaseDate,
            },
          };
          automationRepository.saveDraft(draft);
          automationRepository.recordCooldown(cooldownKey);
          draftsCreated++;
        }
      }
    }

    if (rule) {
      rule.lastRunAt = new Date().toISOString();
      automationRepository.saveRule(rule);
    }

    automationRepository.addLog({
      id: `log-${Date.now().toString(36)}`,
      ruleId: 'rule-worker-release',
      ruleType: 'WORKER_RELEASE_REMINDER',
      runAt: new Date().toISOString(),
      triggeredBy,
      recordsEvaluated: assignments.length,
      actionsGenerated: draftsCreated,
      summary: `Evaluated ${assignments.length} assignments. Found ${reminders.length} release reminder(s) (${draftsCreated} drafts generated).`,
      details: reminders.slice(0, 20),
    });

    return { reminders, draftsCreated };
  }

  /**
   * Calculates intelligent verification queue priorities.
   * - HIGH: Worker assigned to active client deployment within 48h, or precheck critical blocking findings.
   * - NORMAL: Routine onboarding without urgent deployment.
   * - LOW: Renewal or non-immediate record update.
   */
  public getVerificationQueuePriorities(): QueuePriorityItem[] {
    const workers = workforceRepository.getAllWorkers();
    const queueItems: QueuePriorityItem[] = [];
    const now = Date.now();
    const fortyEightHoursMs = 48 * 60 * 60 * 1000;

    for (const worker of workers) {
      const kycRecords: WorkerKycRecord[] = kycRepository.getWorkerRecords(worker.id);
      const prechecks: DocumentPrecheckRecord[] = precheckRepository.getPrechecksForWorker(worker.id);
      const activeAssignment = workforceRepository.getActiveWorkerAssignment(worker.id);

      // Determine pending checks
      const pendingChecks: string[] = [];
      const requiredDocs: DocumentType[] = ['AADHAAR', 'PAN', 'MEDICAL', 'POLICE_VERIFICATION'];
      for (const doc of requiredDocs) {
        const rec = kycRecords.find(r => r.documentType === doc);
        if (!rec || rec.status !== 'VERIFIED') {
          pendingChecks.push(doc);
        }
      }

      // Check if any pre-check needs attention
      const precheckAttentionNeeded = prechecks.some(
        (p: DocumentPrecheckRecord) =>
          p.humanReviewDecision?.decision === 'REPLACEMENT_REQUESTED' ||
          p.humanReviewDecision?.decision === 'ESCALATED' ||
          (!p.humanReviewDecision &&
            p.findings.some((f: ValidationFinding) => f.severity === 'CRITICAL' || f.severity === 'WARNING'))
      );

      // Only queue if worker is in onboarding or has pending verification checks
      if (worker.status !== 'ONBOARDING' && pendingChecks.length === 0 && !precheckAttentionNeeded) {
        continue;
      }

      let priority: AutomationPriority = 'NORMAL';
      let priorityScore = 50;
      const priorityReasons: string[] = [];

      // Check urgent deployment within 48h
      if (activeAssignment && activeAssignment.startDate) {
        const startTime = new Date(activeAssignment.startDate).getTime();
        if (startTime - now <= fortyEightHoursMs && startTime >= now - 86400000 * 2) {
          priority = 'HIGH';
          priorityScore += 40;
          priorityReasons.push(`Target deployment at ${activeAssignment.clientName} within 48h`);
        }
      }

      // Critical findings boost priority
      const criticalFindings = prechecks.flatMap((p: DocumentPrecheckRecord) =>
        p.findings.filter((f: ValidationFinding) => f.severity === 'CRITICAL')
      );
      if (criticalFindings.length > 0) {
        priority = 'HIGH';
        priorityScore += 30;
        priorityReasons.push(`Contains ${criticalFindings.length} critical pre-check finding(s): ${criticalFindings[0].description}`);
      }

      // If worker is active without verified police/medical
      if (worker.status === 'ACTIVE' && pendingChecks.length > 0) {
        priorityScore += 15;
        priorityReasons.push(`Active deployed worker with ${pendingChecks.length} unverified document(s)`);
      }

      // Normal onboarding
      if (worker.status === 'ONBOARDING' && priority === 'NORMAL') {
        priorityReasons.push('Standard worker onboarding queue');
      }

      // If no urgent deployment and all critical docs present, might be low
      if (!activeAssignment && pendingChecks.length <= 1 && !precheckAttentionNeeded && worker.status === 'ACTIVE') {
        priority = 'LOW';
        priorityScore = 20;
        priorityReasons.push('Routine compliance maintenance');
      }

      queueItems.push({
        workerId: worker.id,
        workerName: worker.name,
        skillCategory: worker.skillCategory,
        priority,
        priorityScore,
        priorityReasons,
        deploymentTarget: activeAssignment ? `${activeAssignment.clientName} (${activeAssignment.siteName})` : undefined,
        supervisorName: worker.responsibleSupervisorName,
        pendingChecks,
        precheckAttentionNeeded,
        createdAt: worker.joiningDate || new Date().toISOString(),
      });
    }

    // Sort by priorityScore descending
    return queueItems.sort((a, b) => b.priorityScore - a.priorityScore);
  }

  /**
   * Generates comprehensive onboarding summaries from actual records.
   */
  public getOnboardingSummaries(): OnboardingSummaryItem[] {
    const workers = workforceRepository.getAllWorkers();
    const queuePriorities = this.getVerificationQueuePriorities();
    const priorityMap = new Map(queuePriorities.map(q => [q.workerId, q.priority]));
    const summaries: OnboardingSummaryItem[] = [];
    const now = Date.now();
    const fortyEightHoursMs = 48 * 60 * 60 * 1000;

    for (const worker of workers) {
      if (worker.status !== 'ONBOARDING' && worker.status !== 'ACTIVE') continue;

      const kycRecords: WorkerKycRecord[] = kycRepository.getWorkerRecords(worker.id);
      const prechecks: DocumentPrecheckRecord[] = precheckRepository.getPrechecksForWorker(worker.id);
      const activeAssignment = workforceRepository.getActiveWorkerAssignment(worker.id);

      const completedDocs: string[] = [];
      const missingDocs: string[] = [];
      const blockingReasons: string[] = [];

      // Check Aadhaar
      const aadhaar = kycRecords.find(r => r.documentType === 'AADHAAR');
      if (aadhaar && aadhaar.status === 'VERIFIED') completedDocs.push('Aadhaar Card');
      else missingDocs.push('Aadhaar Card');

      // Check PAN
      const pan = kycRecords.find(r => r.documentType === 'PAN');
      if (pan && pan.status === 'VERIFIED') completedDocs.push('PAN Card');
      else missingDocs.push('PAN Card');

      // Check Medical Form 33
      const medicalPrecheck = prechecks.find((p: DocumentPrecheckRecord) => p.documentType === 'MEDICAL');
      const medicalKyc = kycRecords.find(r => r.documentType === 'MEDICAL');
      if (medicalKyc && medicalKyc.status === 'VERIFIED') {
        completedDocs.push('Form 33 Medical Certificate (Verified)');
      } else if (medicalPrecheck) {
        if (medicalPrecheck.humanReviewDecision?.decision === 'ACCEPTED') {
          completedDocs.push('Form 33 Medical Certificate (Pre-check Accepted, Human Review Pending)');
        } else if (medicalPrecheck.humanReviewDecision?.decision === 'REPLACEMENT_REQUESTED') {
          blockingReasons.push('Medical Certificate rejected: requires replacement from approved hospital');
        } else {
          blockingReasons.push('Medical Certificate uploaded but unverified by HR');
        }
      } else {
        missingDocs.push('Form 33 Medical Certificate');
      }

      // Check Police Verification
      const policePrecheck = prechecks.find((p: DocumentPrecheckRecord) => p.documentType === 'POLICE_VERIFICATION');
      const policeKyc = kycRecords.find(r => r.documentType === 'POLICE_VERIFICATION');
      if (policeKyc && policeKyc.status === 'VERIFIED') {
        completedDocs.push('Police Clearance Certificate (Verified)');
      } else if (policePrecheck) {
        if (policePrecheck.humanReviewDecision?.decision === 'ACCEPTED') {
          completedDocs.push('Police Certificate (Pre-check Accepted, Human Review Pending)');
        } else if (policePrecheck.findings.some((f: ValidationFinding) => f.code === 'ACKNOWLEDGEMENT_NOT_CLEARANCE')) {
          blockingReasons.push('Police token receipt uploaded instead of Final Clearance Certificate');
        } else {
          blockingReasons.push('Police Certificate uploaded but pending HR verification');
        }
      } else {
        missingDocs.push('Police Clearance Certificate');
      }

      // Days in onboarding
      const joinDate = worker.joiningDate ? new Date(worker.joiningDate).getTime() : now;
      const daysInOnboarding = Math.max(0, Math.floor((now - joinDate) / 86400000));

      let isUrgentWithin48h = false;
      if (activeAssignment?.startDate) {
        const startTime = new Date(activeAssignment.startDate).getTime();
        if (startTime - now <= fortyEightHoursMs) {
          isUrgentWithin48h = true;
        }
      }

      const allFindings = prechecks.flatMap((p: DocumentPrecheckRecord) => p.findings);

      summaries.push({
        workerId: worker.id,
        workerName: worker.name,
        phone: worker.phone,
        supervisorId: worker.responsibleSupervisorId,
        supervisorName: worker.responsibleSupervisorName,
        skillCategory: worker.skillCategory,
        status: worker.status,
        completedDocs,
        missingDocs,
        blockingReasons,
        priority: priorityMap.get(worker.id) || 'NORMAL',
        targetDeployment: activeAssignment ? {
          clientName: activeAssignment.clientName,
          siteName: activeAssignment.siteName,
          startDate: activeAssignment.startDate,
          isUrgentWithin48h,
        } : undefined,
        hasPrecheckFindings: allFindings.length > 0,
        precheckFindingsCount: allFindings.length,
        daysInOnboarding,
      });
    }

    return summaries.sort((a, b) => {
      if (a.priority === 'HIGH' && b.priority !== 'HIGH') return -1;
      if (b.priority === 'HIGH' && a.priority !== 'HIGH') return 1;
      return b.missingDocs.length - a.missingDocs.length;
    });
  }

  /**
   * Executes an automation rule manually or on schedule.
   */
  public executeRule(ruleId: string, triggeredBy: 'MANUAL' | 'SCHEDULED' = 'MANUAL') {
    switch (ruleId) {
      case 'rule-missing-docs':
        return this.evaluateMissingDocs(triggeredBy);
      case 'rule-expiry-scan':
        return this.scanExpiringDocuments(triggeredBy);
      case 'rule-worker-release':
        return this.scanWorkerReleases(triggeredBy);
      case 'rule-queue-routing':
        return { queue: this.getVerificationQueuePriorities() };
      case 'rule-onboarding-summary':
        return { summaries: this.getOnboardingSummaries() };
      default:
        throw new Error(`Unknown automation rule ID: ${ruleId}`);
    }
  }

  /**
   * Human-in-the-loop review of draft follow-up messages.
   * Ensures no unsolicited automated messages are sent without explicit operator action.
   */
  public reviewDraftMessage(
    draftId: string,
    action: 'APPROVE' | 'SEND' | 'DISCARD' | 'EDIT',
    reviewerUserId: string,
    updatedBody?: string
  ): DraftMessage {
    const draft = automationRepository.getDraftById(draftId);
    if (!draft) {
      throw new Error(`Draft message with ID '${draftId}' not found.`);
    }

    const now = new Date().toISOString();

    switch (action) {
      case 'APPROVE':
        draft.status = 'APPROVED';
        draft.reviewedBy = reviewerUserId;
        draft.reviewedAt = now;
        break;

      case 'SEND':
        // Mark as sent after human verification
        draft.status = 'SENT';
        draft.sentAt = now;
        draft.reviewedBy = reviewerUserId;
        draft.reviewedAt = now;
        break;

      case 'DISCARD':
        draft.status = 'DISCARDED';
        draft.reviewedBy = reviewerUserId;
        draft.reviewedAt = now;
        break;

      case 'EDIT':
        if (updatedBody) {
          draft.body = updatedBody;
        }
        draft.status = 'DRAFT';
        break;

      default:
        throw new Error(`Invalid draft review action: ${action}`);
    }

    automationRepository.saveDraft(draft);
    return draft;
  }
}

export const automationEngine = new AutomationEngine();
