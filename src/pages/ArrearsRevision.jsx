import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { formatCurrency, formatDate } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext';

export default function ArrearsRevision() {
  const { showToast } = useToast();
  const [revisions, setRevisions] = useState([]);
  const [skillCategory, setSkillCategory] = useState('Skilled Welder');
  const [effectiveDate, setEffectiveDate] = useState('2026-01-01');
  const [revisionType, setRevisionType] = useState('PERCENTAGE');
  const [revisionValue, setRevisionValue] = useState(8); // +8%
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchRevisions = async () => {
    try {
      const res = await api.get('/arrears/revisions');
      setRevisions(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRevisions();
  }, []);

  const handleRunPreview = async () => {
    try {
      setLoading(true);
      const res = await api.post('/arrears/revisions/preview', {
        skillCategory,
        effectiveDate,
        revisionType,
        revisionValue: Number(revisionValue),
      });
      setPreview(res.data);
      showToast({ title: 'Preview Generated', message: 'Wage revision calculation completed.', type: 'info' });
    } catch (err) {
      showToast({ title: 'Preview Failed', message: err.response?.data?.error || 'Failed to generate revision preview', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCommitRevision = async () => {
    try {
      await api.post('/arrears/revisions/commit', {
        skillCategory,
        effectiveDate,
        revisionType,
        revisionValue: Number(revisionValue),
      });
      showToast({ title: 'Arrears Committed', message: 'Bulk wage revision committed! Supplementary payroll lines generated.', type: 'success' });
      setPreview(null);
      fetchRevisions();
    } catch (err) {
      showToast({ title: 'Commit Failed', message: err.response?.data?.error || 'Commit failed', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Wage Compliance Engine
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Bulk Wage Revision & Arrears</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Apply retroactive wage revisions across trade categories. Certified historical payroll remains locked while generating supplementary wage disbursements and client billing adjustments.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revision Form */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100/80">
            <div className="w-8 h-8 rounded-full bg-[#012737]/10 text-[#012737] flex items-center justify-center font-black text-xs">
              ⚙️
            </div>
            <div>
              <h2 className="font-bold text-sm text-[#012737]">Configure Wage Revision</h2>
              <p className="text-[11px] text-slate-400">Specify parameters and effective retroactive date</p>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5 text-xs">Target Skill Category</label>
            <select
              value={skillCategory}
              onChange={(e) => setSkillCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
            >
              <option value="Skilled Welder">Skilled Welder</option>
              <option value="Semi-skilled Fitter">Semi-skilled Fitter</option>
              <option value="Unskilled Helper">Unskilled Helper</option>
              <option value="Quality Inspector">Quality Inspector</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5 text-xs">Effective Date</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5 text-xs">Revision Type</label>
              <select
                value={revisionType}
                onChange={(e) => setRevisionType(e.target.value)}
                className="w-full px-3 py-2 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_ADDITION">Fixed (₹/day)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5 text-xs">
              Revision Value ({revisionType === 'PERCENTAGE' ? '%' : '₹/day'})
            </label>
            <input
              type="number"
              value={revisionValue}
              onChange={(e) => setRevisionValue(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-bold text-[#012737] focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
              required
            />
          </div>

          <div className="p-3.5 bg-blue-50/70 border border-blue-100 rounded-2xl text-[11px] text-blue-900/80 leading-relaxed">
            <span className="font-bold text-blue-950">🛡️ Integrity Guarantee:</span> Locked historical payroll runs remain untouched. Arrears are calculated against certified historical muster rolls and queued as a supplementary payroll disbursement.
          </div>

          <button
            onClick={handleRunPreview}
            disabled={loading}
            className="w-full py-3 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Simulating Calculations...
              </span>
            ) : (
              '⚡ Generate Pre-Flight Simulation'
            )}
          </button>
        </div>

        {/* Pre-Flight Preview & History */}
        <div className="lg:col-span-2 space-y-5">
          {preview && (
            <div className="glass-card p-6 space-y-5 border-emerald-500/20">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100/80">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
                  <h3 className="font-black text-sm text-[#012737]">Pre-Flight Arrear Simulation Preview</h3>
                </div>
                <span className="px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-800 text-[11px] font-bold rounded-full">
                  Awaiting Confirmation
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="bg-white/70 p-3.5 rounded-2xl border border-white/80 shadow-xs text-center">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Workers Impacted</div>
                  <div className="font-black text-base text-[#012737] mt-1">{preview.affectedWorkersCount} Operatives</div>
                </div>
                <div className="bg-white/70 p-3.5 rounded-2xl border border-white/80 shadow-xs text-center">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Worker Wage Arrears</div>
                  <div className="font-black text-base font-mono text-emerald-600 mt-1">
                    {formatCurrency(preview.wageArrearsTotalPaise / 100)}
                  </div>
                </div>
                <div className="bg-white/70 p-3.5 rounded-2xl border border-white/80 shadow-xs text-center">
                  <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Client Billing Arrears</div>
                  <div className="font-black text-base font-mono text-[#012737] mt-1">
                    {formatCurrency(preview.billingArrearsTotalPaise / 100)}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 overflow-hidden bg-white/50">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#012737]/5 font-bold text-[#012737]">
                    <tr>
                      <th className="p-3">Operative</th>
                      <th className="p-3 text-center">Certified Man-Days</th>
                      <th className="p-3 text-right">Wage Arrears (Payable)</th>
                      <th className="p-3 text-right">Billing Arrears (Receivable)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {preview.sampleArrearBreakdown.map((row, i) => (
                      <tr key={i} className="hover:bg-white/80 transition-colors">
                        <td className="p-3 font-bold text-slate-800">{row.workerName}</td>
                        <td className="p-3 text-center font-mono text-slate-600">{row.pastDays} Days</td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-600">{formatCurrency(row.wageDiffPaise / 100)}</td>
                        <td className="p-3 text-right font-mono font-bold text-[#012737]">{formatCurrency(row.billingDiffPaise / 100)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setPreview(null)}
                  className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer"
                >
                  Discard Simulation
                </button>
                <button
                  onClick={handleCommitRevision}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-full shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all cursor-pointer"
                >
                  Confirm & Commit Supplementary Arrears
                </button>
              </div>
            </div>
          )}

          {/* Past Revision History */}
          <div className="glass-card p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100/80">
              <div>
                <h3 className="font-black text-sm text-[#012737]">Wage Revision Audit Log</h3>
                <p className="text-[11px] text-slate-400">Historical records of retroactive wage revisions</p>
              </div>
              <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
                {revisions.length} Recorded
              </span>
            </div>

            <div className="space-y-3">
              {revisions.map((rev) => (
                <div key={rev.id} className="p-4 bg-white/70 hover:bg-white/90 border border-white/80 rounded-2xl flex justify-between items-center shadow-xs transition-all">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-sm text-[#012737]">{rev.revisionNo}</span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                        {rev.status}
                      </span>
                    </div>
                    <div className="text-slate-500 mt-1 text-[11px]">
                      Trade: <strong className="text-slate-700">{rev.skillCategory}</strong> · Effective from: <strong className="text-slate-700">{formatDate(rev.effectiveDate)}</strong> (+{rev.revisionValue}%)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-black text-emerald-600 text-sm">{formatCurrency(rev.preview.wageArrearsTotalPaise / 100)}</div>
                    <div className="text-[10px] text-slate-400 font-medium">Approved by {rev.approvedBy}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
