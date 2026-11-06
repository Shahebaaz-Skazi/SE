import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  ShieldAlert,
  AlertTriangle,
  TrendingDown,
  Percent,
  Building2,
  FileText,
  DollarSign,
  RefreshCw,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';

export default function MarginGuard({ onNavigate }) {
  const { showToast } = useToast();
  const [data, setData] = useState({
    totalWarnings: 0,
    criticalCount: 0,
    warnings: [],
  });
  const [loading, setLoading] = useState(false);

  const fetchMarginGuard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/financials/margin-guard');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load margin guard', err);
      showToast({ title: 'Fetch Error', message: 'Could not load margin guard data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarginGuard();
  }, []);

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold mb-1">
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            Statutory Profit & Margin Guard
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Rate Card & Contract Margin Protection
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time audit preventing contract billing rates below statutory employer CTC (PF, ESI, Bonus, Gratuity with wage ceilings)
          </p>
          {data.statutoryConfig && (
            <div className={`mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold ${
              data.statutoryConfig.isConfirmed
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}>
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              <span>{data.statutoryConfig.disclaimer}</span>
              <span className="opacity-70 font-mono">
                (PF: {data.statutoryConfig.pfEmployerPercent}%, ESI: {data.statutoryConfig.esiEmployerPercent}%, Bonus: {data.statutoryConfig.bonusEmployerPercent}%)
              </span>
            </div>
          )}
        </div>

        <button
          onClick={fetchMarginGuard}
          disabled={loading}
          className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer self-start sm:self-auto"
          title="Refresh margin guard"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-card p-4 rounded-2xl border border-rose-200 bg-rose-50/50">
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            Critical Loss Risks (Below Cost)
          </div>
          <div className="text-2xl font-black font-mono text-rose-900 mt-1">
            {data.criticalCount} Rate Cards
          </div>
          <div className="text-[11px] text-rose-600 mt-0.5">
            Billing rate is LOWER than statutory employer CTC (Wage ceilings applied)
          </div>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-amber-200 bg-amber-50/50">
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
            Total Operational Warnings
          </div>
          <div className="text-2xl font-black font-mono text-amber-900 mt-1">
            {data.totalWarnings} Alerts
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">
            Tight margins (&lt;10%) and PO budget exhaustions (&gt;90%)
          </div>
        </div>
      </div>

      {/* Warnings List */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          Live Margin Guard Violations & Warnings
        </h2>

        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
            Auditing contracts, rate cards, and PO lines...
          </div>
        ) : data.warnings.length === 0 ? (
          <div className="glass-card p-12 rounded-3xl text-center border border-emerald-200 bg-emerald-50/30">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-emerald-900">All Rate Cards Healthy!</h3>
            <p className="text-xs text-emerald-700 mt-1">
              Every contract rate card provides sufficient statutory gross margin. Zero below-cost risks detected.
            </p>
          </div>
        ) : (
          data.warnings.map((w, idx) => (
            <div
              key={idx}
              className={`glass-card p-4 rounded-2xl border transition-all ${
                w.severity === 'CRITICAL'
                  ? 'border-rose-300 bg-rose-50/50 shadow-sm'
                  : 'border-amber-200 bg-amber-50/30 shadow-xs'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 ${
                      w.severity === 'CRITICAL'
                        ? 'bg-rose-600 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {w.severity === 'CRITICAL' ? <ShieldAlert className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-sm text-slate-900">
                        {w.clientName} {w.skillCategory ? `— ${w.skillCategory}` : ''}
                      </h3>
                      <span
                        className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider ${
                          w.severity === 'CRITICAL'
                            ? 'bg-rose-200 text-rose-900'
                            : 'bg-amber-200 text-amber-900'
                        }`}
                      >
                        {w.severity}
                      </span>
                    </div>

                    <p className="text-xs font-semibold text-slate-700 mt-1 leading-snug">
                      {w.message}
                    </p>

                    {w.billingRateRupees && (
                      <div className="flex items-center gap-3 mt-2 text-xs font-mono">
                        <span className="text-slate-500">
                          Billing Rate: <strong>₹{w.billingRateRupees}/day</strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-rose-700 font-bold">
                          Employer CTC: <strong>₹{w.employerCostRupees}/day</strong>
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-slate-700">
                          Margin: <strong>{w.marginPercent}%</strong>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="self-end sm:self-center">
                  <button
                    onClick={() => onNavigate(w.type === 'PO_BUDGET_EXHAUSTION' ? 'purchase-orders' : 'billing-models')}
                    className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-50 flex items-center gap-1 cursor-pointer shadow-xs"
                  >
                    <span>Fix Rate Card</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
