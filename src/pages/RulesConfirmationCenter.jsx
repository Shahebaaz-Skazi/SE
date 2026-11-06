import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { Modal } from '../components/UI/index.jsx';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Lock,
  UserCheck,
  Scale,
  Building2,
  Calendar,
  FileCheck2,
  RefreshCw,
  Sparkles,
  Award,
  FileText,
  RotateCcw,
} from 'lucide-react';

export default function RulesConfirmationCenter({ onNavigate }) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [data, setData] = useState({
    allConfirmed: false,
    unconfirmedCount: 0,
    totalRules: 0,
    rules: [],
  });
  const [loading, setLoading] = useState(false);
  const [selectedRule, setSelectedRule] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [form, setForm] = useState({
    notes: '',
    proofFileName: '',
    proofFileUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await api.get('/rules/all');
      setData(res.data);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('system-setup-updated'));
      }
    } catch (err) {
      console.error('Failed to load rules confirmation list', err);
      showToast({ title: 'Fetch Error', message: 'Could not load rules from server.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleOpenConfirm = (rule) => {
    setSelectedRule(rule);
    setForm({
      notes: rule.notes || 'Verified against statutory circulars and advisory documentation.',
      proofFileName: rule.proofFileName || 'CA_Confirmation_Reference_2026.pdf',
      proofFileUrl: rule.proofFileUrl || '',
    });
    setConfirmModalOpen(true);
  };

  const handleRevoke = async (ruleKey) => {
    if (!window.confirm('Are you sure you want to revoke confirmation for this rule? Calculations will revert to unconfirmed warning state.')) {
      return;
    }
    try {
      const res = await api.post(`/rules/${ruleKey}/unconfirm`, { reason: 'Revoked by authority for re-audit' });
      showToast({ title: 'Sign-off Revoked', message: res.data.message, type: 'info' });
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('system-setup-updated'));
      }
      fetchRules();
    } catch (err) {
      showToast({ title: 'Error', message: err.response?.data?.error || 'Failed to revoke confirmation', type: 'error' });
    }
  };

  const handleConfirmSubmit = async (e) => {
    e.preventDefault();
    if (!selectedRule) return;

    try {
      setSubmitting(true);
      const res = await api.post(`/rules/${selectedRule.ruleKey}/confirm`, {
        notes: form.notes.trim(),
        proofFileName: form.proofFileName.trim(),
        proofFileUrl: form.proofFileUrl.trim(),
      });
      showToast({
        title: 'Rule Confirmed',
        message: res.data.message || 'Rule successfully confirmed.',
        type: 'success',
      });
      setConfirmModalOpen(false);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('system-setup-updated'));
      }
      fetchRules();
    } catch (err) {
      console.error('Failed to confirm rule', err);
      showToast({
        title: 'Confirmation Failed',
        message: err.response?.data?.error || 'Could not save rule confirmation.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const confirmedCount = data.totalRules - data.unconfirmedCount;
  const progressPercent = data.totalRules > 0 ? Math.round((confirmedCount / data.totalRules) * 100) : 0;

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Top Banner Card */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-1">
            <Scale className="w-3.5 h-3.5 text-indigo-600" />
            Statutory Compliance & Legal Sign-Off
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Rules Confirmation Center & Go-Live Gate
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Owner and Statutory Approver legal sign-offs for statutory wage ceilings, tax slabs, and labor rules
          </p>
        </div>

        <button
          onClick={fetchRules}
          disabled={loading}
          className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer self-start sm:self-auto"
          title="Refresh Rules"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Progress & Go-Live Meter */}
      <div className={`p-6 rounded-[28px] border transition-all ${
        data.allConfirmed
          ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-xl shadow-emerald-500/10'
          : 'bg-white border-slate-200 shadow-xs'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              {data.allConfirmed ? (
                <ShieldCheck className="w-5 h-5 text-white" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-500" />
              )}
              <h2 className="text-base font-extrabold tracking-tight">
                {data.allConfirmed
                  ? 'All Statutory & Operational Rules Formally Confirmed'
                  : `${data.unconfirmedCount} Rules Awaiting Formal Sign-Off`}
              </h2>
            </div>
            <p className={`text-xs ${data.allConfirmed ? 'text-emerald-100' : 'text-slate-500'}`}>
              {data.allConfirmed
                ? 'System is 100% verified for legal compliance. Payroll and invoicing outputs are certified for official submission.'
                : 'Until all rules are confirmed by the Owner or Statutory Approver, outputs carry the warning: "Calculations based on unconfirmed rules".'}
            </p>
          </div>

          <div className="text-right flex-shrink-0">
            <div className="text-2xl font-black">
              {confirmedCount} / {data.totalRules}
            </div>
            <div className={`text-[11px] font-bold ${data.allConfirmed ? 'text-emerald-200' : 'text-slate-400'}`}>
              {progressPercent}% Complete
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-4 w-full bg-black/10 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              data.allConfirmed ? 'bg-white' : 'bg-[var(--color-primary)]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Rules List */}
      <div className="space-y-3">
        {data.rules.map((rule) => {
          const isConfirmed = rule.isConfirmed;
          return (
            <div
              key={rule.ruleKey}
              className={`p-5 rounded-[24px] border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isConfirmed
                  ? 'bg-emerald-50/40 border-emerald-200/80 shadow-xs'
                  : 'bg-white border-slate-200/80 shadow-xs'
              }`}
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-slate-900">{rule.title}</span>
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    rule.category === 'STATUTORY_CA'
                      ? 'bg-purple-100 text-purple-700'
                      : 'bg-blue-100 text-blue-700'
                  }`}>
                    {rule.category === 'STATUTORY_CA' ? 'STATUTORY REQUIREMENT' : 'COMPANY POLICY'}
                  </span>
                  {isConfirmed ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      CONFIRMED
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      UNCONFIRMED
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>

                <div className="flex items-center gap-3 pt-1 text-xs">
                  <span className="text-slate-400 font-medium">Applied Setting:</span>
                  <span className="font-mono font-bold text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                    {rule.currentValue}
                  </span>
                </div>

                {/* Confirmation Footer */}
                {isConfirmed && (
                  <div className="pt-2 text-[11px] text-emerald-800 font-medium flex flex-wrap items-center gap-2">
                    <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      Confirmed by <strong>{rule.confirmedByUserName || rule.confirmedByName || 'Owner'}</strong>
                      {rule.confirmedByUserRole && ` (${rule.confirmedByUserRole})`} on {rule.confirmedAt ? new Date(rule.confirmedAt).toLocaleDateString('en-IN') : 'Recent'}
                    </span>
                    {rule.proofFileName && (
                      <span className="text-[10px] bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full font-mono">
                        Proof: {rule.proofFileName}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-center">
                {isConfirmed && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(rule.ruleKey)}
                    className="px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-all cursor-pointer flex items-center gap-1"
                    title="Revoke confirmation"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Revoke</span>
                  </button>
                )}
                <button
                  onClick={() => handleOpenConfirm(rule)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    isConfirmed
                      ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      : 'bg-[var(--color-primary)] text-white hover:bg-[#011e2a] shadow-xs'
                  }`}
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>{isConfirmed ? 'Update Sign-Off' : 'Confirm Rule'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && selectedRule && (
        <Modal
          isOpen={confirmModalOpen}
          onClose={() => setConfirmModalOpen(false)}
          title={`Sign-Off: ${selectedRule.title}`}
        >
          <form onSubmit={handleConfirmSubmit} className="space-y-4 pt-1">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <div className="font-bold text-slate-900 mb-1">{selectedRule.title}</div>
              <div>Current Applied Value: <strong className="text-[var(--color-primary)]">{selectedRule.currentValue}</strong></div>
              <div className="mt-1 text-[11px] text-slate-500">{selectedRule.description}</div>
            </div>

            {/* Authenticated Authority Info */}
            <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-xl text-xs flex items-center gap-2.5">
              <UserCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <div>
                <span className="text-slate-500">Signing Authority: </span>
                <strong className="text-slate-900">{user?.name || 'Owner Administrator'}</strong>
                <span className="text-indigo-600 font-bold ml-1.5">[{user?.role || 'OWNER'}]</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Proof Document File Name / Reference (Optional)
              </label>
              <input
                type="text"
                value={form.proofFileName}
                onChange={(e) => setForm({ ...form, proofFileName: e.target.value })}
                placeholder="e.g. CA_Confirmation_Letter_FY2026.pdf or Email Ref #402"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Audit Notes & Legal Justification
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Reference relevant government notifications, circulars, or CA advisory letter"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{submitting ? 'Submitting...' : 'Confirm & Sign-Off'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
