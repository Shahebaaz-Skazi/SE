import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Building2,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  RefreshCw,
  CreditCard,
  FileText,
  DollarSign,
} from 'lucide-react';

export default function OwnerDashboard({ onNavigate }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const fetchSummary = async () => {
    try {
      setLoading(true);
      const res = await api.get('/owner-dashboard/summary');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load owner dashboard summary', err);
      showToast({ title: 'Fetch Error', message: 'Could not load executive cash flow summary.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const handleQuickApproval = async (id, type, action) => {
    try {
      setProcessingId(id);
      const res = await api.post('/owner-dashboard/quick-approve', { id, type, action });
      showToast({
        title: action === 'APPROVE' ? 'Approved' : 'Rejected',
        message: res.data.message || 'Approval processed successfully.',
        type: action === 'APPROVE' ? 'success' : 'info',
      });
      fetchSummary();
    } catch (err) {
      console.error('Quick approve failed', err);
      showToast({
        title: 'Action Failed',
        message: err.response?.data?.error || 'Could not process approval.',
        type: 'error',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const pulse = data?.pulse || {
    moneyInWeek: 0,
    moneyInMonth: 0,
    moneyOutWeek: 0,
    moneyOutMonth: 0,
    totalReceivables: 0,
    netPositionMonth: 0,
  };

  const cashflow = data?.cashflowForecast || {
    projectedInflowTotal: 0,
    projectedOutflowTotal: 0,
    netCashflow30Days: 0,
    timeline: [],
  };

  const clientOutstanding = data?.clientOutstanding || [];
  const pendingApprovals = data?.pendingApprovals || [];

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Top Header Card */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
            Executive Financial Pulse
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Owner Phone Dashboard & Cashflow Radar
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time cash in/out, 30-day liquidity forecast, and 1-tap mobile approvals
          </p>
        </div>

        <button
          onClick={fetchSummary}
          disabled={loading}
          className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer self-start sm:self-auto"
          title="Refresh dashboard"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Financial Pulse Cards (Week vs Month) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Money In Week */}
        <div className="glass-card p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40">
          <div className="flex items-center justify-between text-[11px] font-bold text-emerald-800 uppercase tracking-wider">
            <span>Money IN (This Week)</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black font-mono text-emerald-900 mt-1.5">
            ₹{pulse.moneyInWeek.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5">
            Month Total: ₹{pulse.moneyInMonth.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Money Out Week */}
        <div className="glass-card p-4 rounded-2xl border border-rose-200 bg-rose-50/40">
          <div className="flex items-center justify-between text-[11px] font-bold text-rose-800 uppercase tracking-wider">
            <span>Money OUT (This Week)</span>
            <ArrowDownRight className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-black font-mono text-rose-900 mt-1.5">
            ₹{pulse.moneyOutWeek.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-rose-700 mt-0.5">
            Month Total: ₹{pulse.moneyOutMonth.toLocaleString('en-IN')}
          </div>
        </div>

        {/* Net Monthly Position */}
        <div className="glass-card p-4 rounded-2xl border border-slate-200 bg-white/80">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Net Monthly Cash Position
          </div>
          <div className={`text-2xl font-black font-mono mt-1.5 ${pulse.netPositionMonth >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
            ₹{pulse.netPositionMonth.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Collections minus salary & expenses</div>
        </div>

        {/* Total Receivables */}
        <div className="glass-card p-4 rounded-2xl border border-slate-200 bg-white/80">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Client Receivables
          </div>
          <div className="text-2xl font-black font-mono text-[var(--color-primary)] mt-1.5">
            ₹{pulse.totalReceivables.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Pending client invoice collections</div>
        </div>
      </div>

      {/* 30-Day Cash-Flow Forecast */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--color-primary)]" />
              30-Day Cash Flow Forecast Radar
            </h2>
            <p className="text-xs text-slate-500">
              Expected client receipts by due date vs scheduled monthly wage payout & statutory dues
            </p>
          </div>

          <div className="text-left sm:text-right">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Projected Net Liquidity:</span>
            <div className={`text-lg font-black font-mono ${cashflow.netCashflow30Days >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              ₹{cashflow.netCashflow30Days.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Timeline Events */}
        <div className="space-y-2">
          {cashflow.timeline.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No cash flow events scheduled for the next 30 days.
            </div>
          ) : (
            cashflow.timeline.map((evt, idx) => (
              <div
                key={idx}
                className={`p-3 rounded-xl border flex items-center justify-between text-xs transition-all ${
                  evt.type === 'INFLOW'
                    ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50/50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="font-mono font-bold text-slate-600 bg-white px-2 py-1 rounded-lg border border-slate-200 text-[11px]">
                    {evt.date}
                  </div>
                  <div>
                    <div className="font-bold">{evt.description}</div>
                    <div className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">
                      {evt.type === 'INFLOW' ? 'Expected Client Remittance' : 'Statutory / Wage Payout'}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span className={`font-mono font-black text-sm ${evt.type === 'INFLOW' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {evt.type === 'INFLOW' ? '+' : '-'}₹{evt.amountRupees.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pending Approvals (1-Tap Quick Action) */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            1-Tap Executive Approvals ({pendingApprovals.length})
          </h2>
          <span className="text-[11px] text-slate-400 font-semibold">Instant Director Sign-off</span>
        </div>

        {pendingApprovals.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            ✓ All pending items cleared! No proposals or muster corrections waiting for approval.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingApprovals.map((appr) => (
              <div
                key={appr.id}
                className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-xs text-slate-900">{appr.title}</span>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 uppercase">
                      {appr.type}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{appr.subtitle}</div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    onClick={() => handleQuickApproval(appr.id, appr.type, 'REJECT')}
                    disabled={processingId === appr.id}
                    className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 font-bold text-xs hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                  >
                    Reject
                  </button>

                  <button
                    onClick={() => handleQuickApproval(appr.id, appr.type, 'APPROVE')}
                    disabled={processingId === appr.id}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-700 cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{processingId === appr.id ? 'Approving...' : '1-Tap Approve'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Outstanding Receivables by Client */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-slate-500" />
          Client Receivables & Overdue Age Breakdown
        </h2>

        <div className="rounded-2xl overflow-hidden border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
              <tr>
                <th className="p-3 pl-4">Client Name</th>
                <th className="p-3">Total Pending Outstanding</th>
                <th className="p-3 pr-4 text-right">Age &gt; 30 Days</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientOutstanding.map((c, i) => (
                <tr key={i} className="hover:bg-slate-50/50">
                  <td className="p-3 pl-4 font-bold text-slate-900">{c.clientName}</td>
                  <td className="p-3 font-mono font-black text-slate-800">
                    ₹{c.totalOutstanding.toLocaleString('en-IN')}
                  </td>
                  <td className="p-3 pr-4 text-right font-mono font-bold text-rose-700">
                    ₹{c.overdue30Plus.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
