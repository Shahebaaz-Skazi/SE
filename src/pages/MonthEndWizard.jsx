import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Lock,
  FileSpreadsheet,
  Receipt,
  Download,
  RefreshCw,
  Sparkles,
  Calendar,
} from 'lucide-react';

export default function MonthEndWizard({ onNavigate }) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [data, setData] = useState({
    completedCount: 0,
    totalSteps: 12,
    progressPercent: 0,
    canFinalize: false,
    steps: [],
  });
  const [loading, setLoading] = useState(false);

  const fetchWizardStatus = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/month-end-wizard/status?month=${month}`);
      setData(res.data);
    } catch (err) {
      console.error('Failed to load month-end wizard status', err);
      showToast({ title: 'Fetch Error', message: 'Could not load month-end checklist status.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWizardStatus();
  }, [month]);

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Top Banner Card */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
            Zero-Dispute Operations Engine
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Month-End Closing Wizard & Pre-Flight Checklist
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Step-by-step audit guard preventing salary errors, billing leaks, and compliance penalties
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-4 py-2 border border-slate-200 bg-white/90 rounded-full text-xs font-bold text-slate-800 shadow-xs focus:outline-none"
          />
          <button
            onClick={fetchWizardStatus}
            disabled={loading}
            className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
            title="Refresh checklist status"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Progress Bar & KPI Summary */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Month-End Readiness ({month})
            </span>
            <div className="text-2xl font-black font-mono text-slate-900 mt-0.5">
              {data.completedCount} of {data.totalSteps} Milestones Verified
            </div>
          </div>
          <div className="text-right">
            <span className="text-2xl font-black font-mono text-[var(--color-primary)]">
              {data.progressPercent}%
            </span>
            <div className="text-[10px] text-slate-400 font-semibold">Overall Completion</div>
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[var(--color-primary)] to-emerald-500 transition-all duration-500 rounded-full"
            style={{ width: `${data.progressPercent}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
          <span>{data.totalSteps - data.completedCount} Action Items Pending</span>
          {data.canFinalize ? (
            <span className="text-emerald-700 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              All blockers cleared. Ready to disburse salary and bill clients!
            </span>
          ) : (
            <span className="text-amber-700 font-bold flex items-center gap-1">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              Resolve all blockers below before bank file disbursement
            </span>
          )}
        </div>
      </div>

      {/* 12-Step Guided Checklist */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
            Auditing database records for {month}...
          </div>
        ) : (
          data.steps.map((step, idx) => {
            const isCompleted = step.status === 'COMPLETED';
            return (
              <div
                key={step.id}
                className={`glass-card p-4 rounded-2xl border transition-all ${
                  isCompleted
                    ? 'border-emerald-200/80 bg-white/90 shadow-xs'
                    : 'border-amber-200/90 bg-amber-50/30 shadow-sm'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-amber-500 text-white shadow-xs'
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm text-slate-900">{step.title}</h3>
                        <span
                          className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                            isCompleted
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isCompleted ? 'Verified' : 'Action Required'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{step.description}</p>

                      {/* Blocker details if any */}
                      {step.blockers && step.blockers.length > 0 && (
                        <div className="mt-2 text-xs font-semibold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 inline-block">
                          Blocker: {step.blockers.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right side stats & 1-click fix link */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                    <span className="text-xs font-mono font-bold text-slate-600">
                      {step.stats}
                    </span>

                    <button
                      onClick={() => onNavigate(step.fixLink.replace('/', ''))}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        isCompleted
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-[var(--color-primary)] text-white hover:bg-[#011e2a] shadow-xs'
                      }`}
                    >
                      <span>{isCompleted ? 'Inspect' : 'Fix Blocker'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
