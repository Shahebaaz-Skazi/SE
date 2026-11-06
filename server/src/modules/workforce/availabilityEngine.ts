// ============================================================================
// AUTHORITATIVE WORKER AVAILABILITY ENGINE
// Single source of truth for calculating worker availability from active assignments,
// expected release windows, and statutory deployment clearance.
// ============================================================================

import { WorkforceWorker, WorkAssignment, WorkerAvailabilityStatus } from './types';

export interface WorkerAvailabilityDetail {
  status: WorkerAvailabilityStatus;
  statusLabel: string;
  isEligibleForNewAssignment: boolean;
  activeAssignment?: WorkAssignment;
  releaseDueSoon: boolean;
  releaseConfirmationOverdue: boolean;
  daysUntilExpectedRelease?: number;
  reason: string;
}

export class WorkerAvailabilityEngine {
  private readonly RELEASE_WARNING_DAYS = 7;

  /**
   * Authoritatively computes a worker's availability status.
   */
  public evaluateAvailability(
    worker: WorkforceWorker,
    activeAssignment?: WorkAssignment,
    isKycCleared: boolean = true
  ): WorkerAvailabilityDetail {
    // 1. Inactive or Offboarded
    if (worker.status === 'INACTIVE' || worker.status === 'OFFBOARDED') {
      return {
        status: 'INACTIVE',
        statusLabel: 'Inactive Worker',
        isEligibleForNewAssignment: false,
        releaseDueSoon: false,
        releaseConfirmationOverdue: false,
        reason: 'Worker is currently deactivated or offboarded in ERP records.',
      };
    }

    // 2. Onboarding Status
    if (worker.status === 'ONBOARDING') {
      return {
        status: 'ONBOARDING',
        statusLabel: 'Onboarding in Progress',
        isEligibleForNewAssignment: false,
        releaseDueSoon: false,
        releaseConfirmationOverdue: false,
        reason: 'Candidate is undergoing initial onboarding and document collection.',
      };
    }

    // 3. Active Assignment Evaluation
    if (activeAssignment && ['ACTIVE', 'RELEASE_DUE', 'CONFIRMATION_PENDING'].includes(activeAssignment.status)) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const expRelease = new Date(activeAssignment.expectedReleaseDate);
      expRelease.setHours(0, 0, 0, 0);

      const diffTime = expRelease.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      // Reached or passed expected release date:
      // MANDATORY RULE: Reaching release date does NOT automatically free the worker.
      // Must require authorized release confirmation.
      if (diffDays < 0) {
        return {
          status: 'DEPLOYED',
          statusLabel: 'Deployed (Release Overdue)',
          isEligibleForNewAssignment: false,
          activeAssignment,
          releaseDueSoon: false,
          releaseConfirmationOverdue: true,
          daysUntilExpectedRelease: diffDays,
          reason: `Assignment past expected release date (${activeAssignment.expectedReleaseDate}). Awaiting supervisor release confirmation.`,
        };
      }

      // Expected release is approaching within warning threshold (e.g. 7 days)
      if (diffDays <= this.RELEASE_WARNING_DAYS) {
        return {
          status: 'AVAILABLE_SOON',
          statusLabel: 'Available Soon',
          isEligibleForNewAssignment: false, // Cannot double-book until confirmed released
          activeAssignment,
          releaseDueSoon: true,
          releaseConfirmationOverdue: false,
          daysUntilExpectedRelease: diffDays,
          reason: `Assignment due to end in ${diffDays} day(s) at ${activeAssignment.clientName} (${activeAssignment.siteName}).`,
        };
      }

      // Standard active deployment
      return {
        status: 'DEPLOYED',
        statusLabel: 'Currently Deployed',
        isEligibleForNewAssignment: false,
        activeAssignment,
        releaseDueSoon: false,
        releaseConfirmationOverdue: false,
        daysUntilExpectedRelease: diffDays,
        reason: `Actively deployed at ${activeAssignment.clientName} - ${activeAssignment.siteName} until ${activeAssignment.expectedReleaseDate}.`,
      };
    }

    // 4. No Active Assignment: Check KYC and Medical Clearance
    if (!isKycCleared) {
      return {
        status: 'VERIFICATION_PENDING',
        statusLabel: 'Verification Pending',
        isEligibleForNewAssignment: false,
        releaseDueSoon: false,
        releaseConfirmationOverdue: false,
        reason: 'Worker has pending or failed statutory KYC / medical verification checks.',
      };
    }

    // 5. Cleared and unassigned: Genuinely Available for Deployment
    return {
      status: 'AVAILABLE',
      statusLabel: 'Available for Deployment',
      isEligibleForNewAssignment: true,
      releaseDueSoon: false,
      releaseConfirmationOverdue: false,
      reason: 'Worker is fully verified, active, and available on the deployable bench.',
    };
  }
}

export const availabilityEngine = new WorkerAvailabilityEngine();
