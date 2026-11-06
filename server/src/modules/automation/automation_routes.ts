// ============================================================================
// AUTOMATION MODULE API ROUTES
// Protected endpoints for rule management, runs, draft approvals, and digests.
// ============================================================================

import { Router, Request, Response } from 'express';
import { authenticateToken, requireRole } from '../authMiddleware';
import { automationRepository } from './automationRepository';
import { automationEngine } from './automationEngine';

export const automationRouter = Router();

/**
 * GET /api/automation/rules
 * Lists all automation rules with their configuration and last run timestamp.
 */
automationRouter.get(
  '/automation/rules',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const rules = automationRepository.getAllRules();
      return res.json({ success: true, count: rules.length, rules });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error fetching rules:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve automation rules.' });
    }
  }
);

/**
 * POST /api/automation/rules/:id/toggle
 * Enables or disables an automation rule.
 */
automationRouter.post(
  '/automation/rules/:id/toggle',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const rule = automationRepository.getRuleById(id);
      if (!rule) {
        return res.status(404).json({ success: false, error: `Rule '${id}' not found.` });
      }

      rule.enabled = !rule.enabled;
      automationRepository.saveRule(rule);

      return res.json({
        success: true,
        message: `Rule '${rule.name}' is now ${rule.enabled ? 'ENABLED' : 'DISABLED'}.`,
        rule,
      });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error toggling rule:', err);
      return res.status(500).json({ success: false, error: 'Failed to update rule status.' });
    }
  }
);

/**
 * POST /api/automation/run
 * Executes an automation rule manually on-demand.
 */
automationRouter.post(
  '/automation/run',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const { ruleId } = req.body;
      if (!ruleId) {
        // Run all standard routine checks
        const missingRes = automationEngine.evaluateMissingDocs('MANUAL');
        const expiryRes = automationEngine.scanExpiringDocuments('MANUAL');
        const releaseRes = automationEngine.scanWorkerReleases('MANUAL');

        return res.json({
          success: true,
          message: 'All routine automation checks executed successfully.',
          results: {
            missingDocs: missingRes,
            expiryScan: expiryRes,
            workerReleases: releaseRes,
          },
        });
      }

      const result = automationEngine.executeRule(ruleId, 'MANUAL');
      return res.json({
        success: true,
        message: `Automation rule '${ruleId}' executed successfully.`,
        result,
      });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error executing automation rule:', err);
      return res.status(500).json({ success: false, error: err.message || 'Execution failed.' });
    }
  }
);

/**
 * GET /api/automation/logs
 * Retrieves execution history logs.
 */
automationRouter.get(
  '/automation/logs',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const logs = automationRepository.getRecentLogs(limit);
      return res.json({ success: true, count: logs.length, logs });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error fetching logs:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve logs.' });
    }
  }
);

/**
 * GET /api/automation/drafts
 * Lists drafted follow-up messages awaiting human review.
 */
automationRouter.get(
  '/automation/drafts',
  authenticateToken,
  requireRole(['OWNER', 'HR', 'SUPERVISOR']),
  async (req: Request, res: Response) => {
    try {
      const status = req.query.status as string;
      let drafts = automationRepository.getAllDrafts(status);

      // If supervisor, only show drafts addressed to or relevant to them
      const user = (req as any).user;
      if (user && user.role === 'SUPERVISOR') {
        drafts = drafts.filter(d => d.recipientId === user.userId || d.recipientName === user.name);
      }

      return res.json({ success: true, count: drafts.length, drafts });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error fetching drafts:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve drafts.' });
    }
  }
);

/**
 * POST /api/automation/drafts/:id/review
 * Approves, sends, edits, or discards a draft message with explicit human operator confirmation.
 */
automationRouter.post(
  '/automation/drafts/:id/review',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { action, updatedBody } = req.body;
      const user = (req as any).user;

      if (!['APPROVE', 'SEND', 'DISCARD', 'EDIT'].includes(action)) {
        return res.status(400).json({
          success: false,
          error: "Invalid action. Must be one of: 'APPROVE', 'SEND', 'DISCARD', 'EDIT'.",
        });
      }

      const updatedDraft = automationEngine.reviewDraftMessage(
        id,
        action,
        user.id || user.userId || user.name || 'hr-operator',
        updatedBody
      );

      return res.json({
        success: true,
        message: `Draft message '${id}' action '${action}' applied successfully.`,
        draft: updatedDraft,
      });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error reviewing draft:', err);
      return res.status(400).json({ success: false, error: err.message || 'Failed to review draft.' });
    }
  }
);

/**
 * GET /api/automation/onboarding-summaries
 * Produces structured summaries of onboarding health across workers.
 */
automationRouter.get(
  '/automation/onboarding-summaries',
  authenticateToken,
  requireRole(['OWNER', 'HR', 'SUPERVISOR']),
  async (req: Request, res: Response) => {
    try {
      const summaries = automationEngine.getOnboardingSummaries();
      return res.json({ success: true, count: summaries.length, summaries });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error generating onboarding summaries:', err);
      return res.status(500).json({ success: false, error: 'Failed to generate onboarding summaries.' });
    }
  }
);

/**
 * GET /api/automation/expiry-alerts
 * Scans and returns document expiry alerts (30-day, 7-day, expired).
 */
automationRouter.get(
  '/automation/expiry-alerts',
  authenticateToken,
  requireRole(['OWNER', 'HR', 'SUPERVISOR']),
  async (req: Request, res: Response) => {
    try {
      const { alerts } = automationEngine.scanExpiringDocuments('EVENT');
      return res.json({ success: true, count: alerts.length, alerts });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error scanning expiry alerts:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve expiry alerts.' });
    }
  }
);

/**
 * GET /api/automation/release-reminders
 * Returns worker release reminders and overdue sign-offs.
 */
automationRouter.get(
  '/automation/release-reminders',
  authenticateToken,
  requireRole(['OWNER', 'HR', 'SUPERVISOR']),
  async (req: Request, res: Response) => {
    try {
      const { reminders } = automationEngine.scanWorkerReleases('EVENT');
      return res.json({ success: true, count: reminders.length, reminders });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error scanning release reminders:', err);
      return res.status(500).json({ success: false, error: 'Failed to retrieve release reminders.' });
    }
  }
);

/**
 * GET /api/automation/queue-priorities
 * Returns verification queue items tagged and sorted by business urgency.
 */
automationRouter.get(
  '/automation/queue-priorities',
  authenticateToken,
  requireRole(['OWNER', 'HR']),
  async (req: Request, res: Response) => {
    try {
      const queue = automationEngine.getVerificationQueuePriorities();
      return res.json({ success: true, count: queue.length, queue });
    } catch (err: any) {
      console.error('[AUTOMATION API] Error fetching queue priorities:', err);
      return res.status(500).json({ success: false, error: 'Failed to calculate queue priorities.' });
    }
  }
);
