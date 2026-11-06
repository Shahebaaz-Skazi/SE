import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Bot,
  Zap,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Send,
  MessageSquare,
  RefreshCw,
  Play,
  Check,
  X,
  Edit2,
  Calendar,
  Building,
  User,
  Filter,
  ArrowRight,
  ChevronRight,
  ExternalLink,
  ShieldAlert,
  Flame,
  FileText
} from 'lucide-react';

export default function AutomationOperationsCenter({ onOpenVerificationWorkspace }) {
  const [activeSubTab, setActiveSubTab] = useState('queue'); // 'queue' | 'summaries' | 'expiry' | 'releases' | 'drafts' | 'rules'
  const [loading, setLoading] = useState(false);
  const [runningAll, setRunningAll] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  // Data states
  const [queue, setQueue] = useState([]);
  const [summaries, setSummaries] = useState([]);
  const [expiryAlerts, setExpiryAlerts] = useState([]);
  const [releaseReminders, setReleaseReminders] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [rules, setRules] = useState([]);

  // Draft editing state
  const [editingDraftId, setEditingDraftId] = useState(null);
  const [editingDraftText, setEditingDraftText] = useState('');
  const [draftActionLoading, setDraftActionLoading] = useState(false);

  // Fetch all automation data
  const loadAutomationData = async () => {
    try {
      setLoading(true);
      const [queueRes, summariesRes, expiryRes, releaseRes, draftsRes, rulesRes] =
        await Promise.all([
          api.get('/automation/queue-priorities').catch(() => ({ data: { queue: [] } })),
          api.get('/automation/onboarding-summaries').catch(() => ({ data: { summaries: [] } })),
          api.get('/automation/expiry-alerts').catch(() => ({ data: { alerts: [] } })),
          api.get('/automation/release-reminders').catch(() => ({ data: { reminders: [] } })),
          api.get('/automation/drafts').catch(() => ({ data: { drafts: [] } })),
          api.get('/automation/rules').catch(() => ({ data: { rules: [] } })),
        ]);

      setQueue(queueRes.data?.queue || []);
      setSummaries(summariesRes.data?.summaries || []);
      setExpiryAlerts(expiryRes.data?.alerts || []);
      setReleaseReminders(releaseRes.data?.reminders || []);
      setDrafts(draftsRes.data?.drafts || []);
      setRules(rulesRes.data?.rules || []);
    } catch (err) {
      console.warn('Automation data fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAutomationData();
  }, []);

  // Run all routine automation rules
  const handleRunAll = async () => {
    try {
      setRunningAll(true);
      setMessage({ type: '', text: '' });
      const res = await api.post('/automation/run', {});
      setMessage({
        type: 'success',
        text: res.data?.message || 'Routine automation scan executed successfully.',
      });
      await loadAutomationData();
      setTimeout(() => setMessage({ type: '', text: '' }), 5000);
    } catch (err) {
      console.error('Automation run error:', err);
      setMessage({ type: 'error', text: 'Failed to run automation checks.' });
    } finally {
      setRunningAll(false);
    }
  };

  // Review draft message (human confirmation)
  const handleReviewDraft = async (draftId, action, updatedBody) => {
    try {
      setDraftActionLoading(true);
      const res = await api.post(`/automation/drafts/${draftId}/review`, {
        action,
        updatedBody,
      });

      setMessage({
        type: 'success',
        text: `Draft message updated: Action ${action} applied.`,
      });
      setEditingDraftId(null);
      await loadAutomationData();
      setTimeout(() => setMessage({ type: '', text: '' }), 4000);
    } catch (err) {
      console.error('Draft review error:', err);
      setMessage({ type: 'error', text: err.response?.data?.error || 'Action failed.' });
    } finally {
      setDraftActionLoading(false);
    }
  };

  // Toggle automation rule enabled/disabled
  const handleToggleRule = async (ruleId) => {
    try {
      const res = await api.post(`/automation/rules/${ruleId}/toggle`);
      setMessage({ type: 'success', text: res.data?.message || 'Rule status updated.' });
      await loadAutomationData();
      setTimeout(() => setMessage({ type: '', text: '' }), 3000);
    } catch (err) {
      console.error('Toggle rule error:', err);
      setMessage({ type: 'error', text: 'Failed to update rule status.' });
    }
  };

  const highPriorityQueueCount = queue.filter(q => q.priority === 'HIGH').length;
  const criticalExpiryCount = expiryAlerts.filter(e => e.urgency === 'EXPIRED' || e.urgency === 'CRITICAL_7_DAYS').length;
  const pendingDraftsCount = drafts.filter(d => d.status === 'DRAFT').length;

  return (
    <div className="space-y-4">
      {/* HEADER BANNER & ACTION BAR */}
      <div className="p-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-300">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-extrabold tracking-tight">
                Operations Automation & Verification Routing
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Active Engine
              </span>
            </div>
            <p className="text-xs text-indigo-200/80 mt-0.5">
              Deterministic, low-risk automations • Cooldown-protected reminders • Human-in-the-loop review
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadAutomationData}
            disabled={loading}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleRunAll}
            disabled={runningAll}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-all"
          >
            <Play className={`w-3.5 h-3.5 ${runningAll ? 'animate-spin' : ''}`} />
            <span>{runningAll ? 'Running Checks...' : 'Run All Routine Checks'}</span>
          </button>
        </div>
      </div>

      {/* FEEDBACK ALERT */}
      {message.text && (
        <div
          className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 border animate-slide-down ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* SUB-TABS NAVIGATION */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl overflow-x-auto">
        {[
          { id: 'queue', label: 'Verification Queue', count: queue.length, highlight: highPriorityQueueCount },
          { id: 'summaries', label: 'Onboarding Health', count: summaries.length },
          { id: 'expiry', label: 'Expiry Early Warnings', count: expiryAlerts.length, highlight: criticalExpiryCount },
          { id: 'releases', label: 'Worker Releases', count: releaseReminders.length },
          { id: 'drafts', label: 'Follow-Up Drafts', count: pendingDraftsCount, badgeClass: 'bg-indigo-600 text-white' },
          { id: 'rules', label: 'Automation Rules', count: rules.length },
        ].map((tab) => {
          const isSelected = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                    tab.highlight
                      ? 'bg-rose-500 text-white'
                      : tab.badgeClass || (isSelected ? 'bg-slate-200 text-slate-800' : 'bg-slate-200/60 text-slate-600')
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: VERIFICATION QUEUE ROUTING */}
      {activeSubTab === 'queue' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
            <span>
              Workers prioritized dynamically based on 48h client deployments & blocked credentials.
            </span>
            <span className="text-slate-400">{queue.length} workers in queue</span>
          </div>

          {queue.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
              No workers currently awaiting verification routing.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {queue.map((item) => {
                const isHigh = item.priority === 'HIGH';
                const isNormal = item.priority === 'NORMAL';

                return (
                  <div
                    key={item.workerId}
                    className={`p-3.5 bg-white rounded-xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs ${
                      isHigh
                        ? 'border-rose-200 hover:border-rose-300'
                        : isNormal
                        ? 'border-slate-200 hover:border-slate-300'
                        : 'border-slate-100 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                          isHigh
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : isNormal
                            ? 'bg-sky-50 text-sky-700 border border-sky-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isHigh ? <Flame className="w-4 h-4 text-rose-600" /> : <Clock className="w-4 h-4" />}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900">{item.workerName}</span>
                          <span
                            className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                              isHigh
                                ? 'bg-rose-600 text-white'
                                : isNormal
                                ? 'bg-sky-100 text-sky-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {item.priority} Priority
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            Score: {item.priorityScore}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                          <span>{item.skillCategory}</span>
                          {item.deploymentTarget && (
                            <span className="font-semibold text-indigo-700">
                              • Deployment: {item.deploymentTarget}
                            </span>
                          )}
                          {item.supervisorName && (
                            <span className="text-slate-400">
                              • Supervisor: {item.supervisorName}
                            </span>
                          )}
                        </div>

                        {/* Priority Reasons */}
                        {item.priorityReasons?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            {item.priorityReasons.map((r, i) => (
                              <span
                                key={i}
                                className="text-[10px] font-medium px-2 py-0.2 rounded-md bg-amber-50 text-amber-800 border border-amber-200/60"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenVerificationWorkspace &&
                          onOpenVerificationWorkspace({ id: item.workerId, name: item.workerName, skillCategory: item.skillCategory })
                        }
                        className="px-3 py-1.5 bg-[#012737] hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Verify Worker</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ONBOARDING SUMMARIES */}
      {activeSubTab === 'summaries' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Onboarding compliance overview aggregated from live database records.</span>
            <span>{summaries.length} workers registered</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3">Worker</th>
                  <th className="p-3">Supervisor</th>
                  <th className="p-3">Days in Onboarding</th>
                  <th className="p-3">Verified Documents</th>
                  <th className="p-3">Missing Items</th>
                  <th className="p-3">Blocking Reasons</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaries.map((s) => (
                  <tr key={s.workerId} className="hover:bg-slate-50/60">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{s.workerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{s.phone}</div>
                    </td>
                    <td className="p-3 font-medium text-slate-700">
                      {s.supervisorName || '—'}
                    </td>
                    <td className="p-3 font-mono font-bold text-slate-800">
                      {s.daysInOnboarding}d
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {s.completedDocs.map((d, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                          >
                            ✓ {d}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {s.missingDocs.map((d, i) => (
                          <span
                            key={i}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200"
                          >
                            ✕ {d}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3 text-[11px] text-amber-800 font-medium">
                      {s.blockingReasons.length > 0 ? (
                        <ul className="list-disc list-inside space-y-0.5">
                          {s.blockingReasons.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-emerald-600 font-semibold">Clear</span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenVerificationWorkspace &&
                          onOpenVerificationWorkspace({ id: s.workerId, name: s.workerName })
                        }
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: EXPIRY EARLY WARNINGS */}
      {activeSubTab === 'expiry' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
            <span>
              Early warning scanning: 30-day notice, 7-day critical warning, and expired certificates.
            </span>
            <span className="text-slate-400">{expiryAlerts.length} items flagged</span>
          </div>

          {expiryAlerts.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-emerald-600 font-semibold">
              ✓ All compliance certificates are within valid dates. No active expiry alerts.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {expiryAlerts.map((exp) => {
                const isExpired = exp.urgency === 'EXPIRED';
                const isCritical = exp.urgency === 'CRITICAL_7_DAYS';

                return (
                  <div
                    key={exp.id}
                    className={`p-3.5 bg-white rounded-xl border space-y-2 shadow-xs ${
                      isExpired
                        ? 'border-rose-300 bg-rose-50/20'
                        : isCritical
                        ? 'border-amber-300 bg-amber-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <span
                          className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            isExpired
                              ? 'bg-rose-600 text-white'
                              : isCritical
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isExpired ? 'EXPIRED' : isCritical ? 'Expires <= 7 Days' : 'Expires <= 30 Days'}
                        </span>
                        <div className="text-xs font-bold text-slate-900 mt-1">
                          {exp.workerName} • {exp.documentLabel}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-mono font-bold text-slate-800">
                          {isExpired ? `${Math.abs(exp.daysRemaining)}d overdue` : `${exp.daysRemaining}d left`}
                        </div>
                        <div className="text-[10px] text-slate-400">{exp.expiryDate}</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-100">
                      <span>Supervisor: {exp.supervisorName || '—'}</span>
                      {exp.currentDeployment && (
                        <span className="text-indigo-700 font-semibold">{exp.currentDeployment}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: WORKER RELEASES & HANDOVERS */}
      {activeSubTab === 'releases' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
            <span>
              Deployment release reminders: 7-day advance notice, overdue departures, and clearance sign-offs.
            </span>
            <span className="text-slate-400">{releaseReminders.length} assignments</span>
          </div>

          {releaseReminders.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
              No upcoming worker releases in the 7-day window.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {releaseReminders.map((rel) => (
                <div key={rel.id} className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-2 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {rel.status.replace(/_/g, ' ')}
                      </span>
                      <div className="text-xs font-bold text-slate-900 mt-1">{rel.workerName}</div>
                      <div className="text-[11px] text-slate-500">
                        {rel.clientName} ({rel.siteName})
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-slate-800">
                        {rel.expectedReleaseDate}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {rel.daysRemaining < 0
                          ? `${Math.abs(rel.daysRemaining)} days overdue`
                          : `in ${rel.daysRemaining} days`}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 flex items-center justify-between">
                    <span>Supervisor: {rel.assignedSupervisorName}</span>
                    <span className="text-indigo-600 font-semibold">Handover Pending</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SUPERVISOR FOLLOW-UP DRAFTS INBOX */}
      {activeSubTab === 'drafts' && (
        <div className="space-y-3">
          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>
                <strong>Human-in-the-Loop Safeguard:</strong> Draft follow-ups are never sent automatically. Click <strong>Approve</strong> or <strong>Mark as Sent</strong> after human verification.
              </span>
            </div>
            <span className="font-mono font-bold">{pendingDraftsCount} drafts awaiting review</span>
          </div>

          {drafts.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
              No draft follow-up messages currently in inbox.
            </div>
          ) : (
            <div className="space-y-3">
              {drafts.map((d) => {
                const isDraft = d.status === 'DRAFT';
                const isApproved = d.status === 'APPROVED';
                const isSent = d.status === 'SENT';
                const isEditing = editingDraftId === d.id;

                return (
                  <div
                    key={d.id}
                    className={`p-4 bg-white rounded-xl border transition-all space-y-3 shadow-xs ${
                      isDraft
                        ? 'border-indigo-200/90'
                        : isSent
                        ? 'border-emerald-200 bg-emerald-50/20'
                        : 'border-slate-200'
                    }`}
                  >
                    {/* Draft Header */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                          {d.channel}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                            isSent
                              ? 'bg-emerald-600 text-white'
                              : isApproved
                              ? 'bg-sky-600 text-white'
                              : 'bg-indigo-600 text-white'
                          }`}
                        >
                          {d.status}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          To: {d.recipientName} ({d.recipientRole})
                        </span>
                        {d.recipientPhone && (
                          <span className="text-[10px] text-slate-400 font-mono">
                            • {d.recipientPhone}
                          </span>
                        )}
                      </div>

                      <div className="text-[10px] text-slate-400 font-mono">
                        Created {new Date(d.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="text-xs text-slate-700 font-semibold">
                      Reason: <span className="font-normal text-slate-600">{d.reason}</span>
                    </div>

                    {/* Body */}
                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={4}
                          value={editingDraftText}
                          onChange={(e) => setEditingDraftText(e.target.value)}
                          className="w-full text-xs font-mono p-2.5 rounded-xl border border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDraftId(null)}
                            className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewDraft(d.id, 'EDIT', editingDraftText)}
                            className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-xs font-bold"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/60 text-xs font-mono text-slate-800 whitespace-pre-line">
                        {d.body}
                      </div>
                    )}

                    {/* Review Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      <div className="text-[10px] text-slate-400">
                        {d.reviewedBy && `Reviewed by ${d.reviewedBy}`}
                        {d.sentAt && ` • Sent at ${new Date(d.sentAt).toLocaleTimeString()}`}
                      </div>

                      <div className="flex items-center gap-2">
                        {!isEditing && isDraft && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDraftId(d.id);
                              setEditingDraftText(d.body);
                            }}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="w-3 h-3" />
                            <span>Edit Text</span>
                          </button>
                        )}

                        {isDraft && (
                          <button
                            type="button"
                            onClick={() => handleReviewDraft(d.id, 'APPROVE')}
                            disabled={draftActionLoading}
                            className="px-3 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                        )}

                        {!isSent && (
                          <button
                            type="button"
                            onClick={() => handleReviewDraft(d.id, 'SEND')}
                            disabled={draftActionLoading}
                            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Mark as Sent</span>
                          </button>
                        )}

                        {!isSent && (
                          <button
                            type="button"
                            onClick={() => handleReviewDraft(d.id, 'DISCARD')}
                            disabled={draftActionLoading}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            Discard
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: AUTOMATION RULES & COOLDOWN SETTINGS */}
      {activeSubTab === 'rules' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
            <span>Configured deterministic background routines and cooldown timers.</span>
            <span>{rules.length} rules loaded</span>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {rules.map((r) => (
              <div
                key={r.id}
                className="p-3.5 bg-white rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{r.name}</span>
                    <span
                      className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        r.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {r.enabled ? 'ENABLED' : 'PAUSED'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Cooldown: {r.cooldownHours}h
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{r.description}</p>
                  {r.lastRunAt && (
                    <div className="text-[10px] text-slate-400 mt-1">
                      Last evaluated: {new Date(r.lastRunAt).toLocaleString()}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleToggleRule(r.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      r.enabled
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {r.enabled ? 'Pause Rule' : 'Enable Rule'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
