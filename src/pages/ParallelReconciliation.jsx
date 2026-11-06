import React, { useState } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  Scale,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FileSpreadsheet,
  Layers,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

export default function ParallelReconciliation({ onNavigate }) {
  const { showToast } = useToast();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [rawText, setRawText] = useState('');
  const [reconciling, setReconciling] = useState(false);
  const [result, setResult] = useState(null);

  const sampleData = `WorkerCode,Name,GrossWage,PF,ESI,PT,NetPay
EMP-001,Santosh Shinde,18000,2160,135,200,15505
EMP-002,Sunil Patil,14000,1680,105,200,12015
EMP-003,Pooja Jadhav,16000,1800,0,0,14200`;

  const handleRunReconciliation = async () => {
    const textToParse = rawText.trim() || sampleData;
    const lines = textToParse.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length <= 1) {
      showToast({ title: 'Validation', message: 'Please provide CSV rows with headers.', type: 'error' });
      return;
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const vals = lines[i].split(',').map((v) => v.trim());
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = vals[idx];
      });
      rows.push({
        workerCode: row.workercode || row.code,
        name: row.name,
        grossWage: Number(row.grosswage || row.gross || 0),
        pf: Number(row.pf || 0),
        esi: Number(row.esi || 0),
        pt: Number(row.pt || 0),
        netPay: Number(row.netpay || row.net || 0),
      });
    }

    try {
      setReconciling(true);
      const res = await api.post('/reconciliation/payroll', {
        month,
        clientPayrollRows: rows,
      });
      setResult(res.data);
      showToast({
        title: 'Reconciliation Complete',
        message: `Processed ${res.data.summary.totalWorkersCompared} workers. Accuracy: ${res.data.summary.accuracyRate}`,
        type: 'success',
      });
    } catch (err) {
      console.error('Reconciliation failed', err);
      showToast({ title: 'Reconciliation Error', message: err.response?.data?.error || 'Failed to reconcile.', type: 'error' });
    } finally {
      setReconciling(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold mb-1">
            <Scale className="w-3.5 h-3.5 text-indigo-600" />
            Parallel-Run Proof of Numbers
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Payroll & Invoicing Parallel Reconciliation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare client's legacy calculations against Sonali ERP statutory engine with rule diagnosis
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-4 py-2 border border-slate-200 bg-white/90 rounded-full text-xs font-bold text-slate-800 shadow-xs focus:outline-none"
          />
        </div>
      </div>

      {/* Upload or Paste Client Legacy Sheet */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
            Paste Client's Legacy Payroll Sheet (CSV Format)
          </h2>
          <button
            onClick={() => setRawText(sampleData)}
            className="text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            Insert Sample Client Sheet
          </button>
        </div>

        <textarea
          rows={5}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`WorkerCode,Name,GrossWage,PF,ESI,PT,NetPay\nEMP-001,Santosh Shinde,18000,2160,135,200,15505`}
          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono bg-slate-50 focus:outline-none focus:border-[var(--color-primary)]"
        />

        <div className="flex justify-end">
          <button
            onClick={handleRunReconciliation}
            disabled={reconciling}
            className="px-5 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-[#011e2a] shadow-xs cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reconciling ? 'animate-spin' : ''}`} />
            <span>{reconciling ? 'Comparing Numbers...' : 'Run Parallel Reconciliation'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {result && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="glass-card p-4 rounded-2xl border text-center">
            <div className="text-2xl font-black font-mono text-slate-900">{result.summary.totalWorkersCompared}</div>
            <div className="text-[10px] uppercase font-bold text-slate-500 mt-1">Workers Evaluated</div>
          </div>
          <div className="glass-card p-4 rounded-2xl border text-center">
            <div className="text-2xl font-black font-mono text-emerald-700">{result.summary.matchedCount}</div>
            <div className="text-[10px] uppercase font-bold text-slate-500 mt-1">Exact Matches</div>
          </div>
          <div className="glass-card p-4 rounded-2xl border text-center">
            <div className="text-2xl font-black font-mono text-amber-600">{result.summary.discrepancyCount}</div>
            <div className="text-[10px] uppercase font-bold text-slate-500 mt-1">Rule Variances</div>
          </div>
          <div className="glass-card p-4 rounded-2xl border text-center">
            <div className="text-2xl font-black font-mono text-indigo-700">{result.summary.accuracyRate}</div>
            <div className="text-[10px] uppercase font-bold text-slate-500 mt-1">Reconciliation Score</div>
          </div>
        </div>
      )}

      {/* Discrepancy Breakdown Table */}
      {result && result.comparisons && (
        <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
            Worker-by-Worker Variance & Statutory Rule Explanations
          </h2>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="p-3">Worker</th>
                  <th className="p-3 text-right">Client Net</th>
                  <th className="p-3 text-right">System Net</th>
                  <th className="p-3 text-right">Diff</th>
                  <th className="p-3">Statutory Rule Cause Diagnosis</th>
                  <th className="p-3 text-center">Match</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.comparisons.map((c, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{c.workerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{c.workerCode}</div>
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-700">
                      ₹{Number(c.clientNet).toLocaleString('en-IN')}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">
                      ₹{Number(c.systemNet).toLocaleString('en-IN')}
                    </td>
                    <td className={`p-3 text-right font-mono font-bold ${c.diff === 0 ? 'text-slate-400' : 'text-amber-700'}`}>
                      {c.diff > 0 ? `+₹${c.diff.toFixed(2)}` : c.diff < 0 ? `-₹${Math.abs(c.diff).toFixed(2)}` : '₹0'}
                    </td>
                    <td className="p-3 text-slate-600 font-medium max-w-xs">
                      {c.explanation}
                    </td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.status === 'MATCH'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
