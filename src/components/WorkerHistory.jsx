import React, { useState } from 'react';
import api from '../api/client';
import { formatCurrency } from '../lib/utils';
import WorkspaceTabs from './UI/WorkspaceTabs.jsx';
import {
  Search,
  UserRound,
  WalletCards,
  HardHat,
  FileText,
  Download,
  Pencil,
  CalendarDays,
  Building2,
  Clock3,
  AlertCircle,
  CheckCircle2,
  LayoutDashboard,
} from 'lucide-react';

const PPE_ITEMS = ['Safety Helmet', 'Reflective Jacket', 'Safety Shoes', 'Hand Gloves', 'Safety Goggles', 'Ear Plugs'];

const formatDate = (value) => value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : '—';


const StatusBadge = ({ status }) => {
  const normalized = String(status || '').toUpperCase();
  const color = normalized === 'PAID' || normalized === 'VERIFIED' || normalized === 'ISSUED' || normalized === 'ACTIVE'
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : normalized === 'FAILED' || normalized === 'REJECTED'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${color}`}>{String(status || 'Pending').replace(/_/g, ' ')}</span>;
};

export default function WorkerHistory({ onEditWorker }) {
  const [workerId, setWorkerId] = useState('');
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [ppeItem, setPpeItem] = useState(PPE_ITEMS[0]);
  const [savingPpe, setSavingPpe] = useState(false);
  const [historyView, setHistoryView] = useState('overview');

  const loadHistory = async (event) => {
    event?.preventDefault();
    if (!workerId.trim()) return;
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/workers/${encodeURIComponent(workerId.trim())}/history`);
      setHistory(response.data);
    } catch (requestError) {
      setHistory(null);
      setError(requestError.response?.data?.error || 'Unable to load this worker history.');
    } finally {
      setLoading(false);
    }
  };

  const issuePpe = async () => {
    if (!history?.worker?.id || !ppeItem.trim()) return;
    try {
      setSavingPpe(true);
      await api.post(`/workers/${history.worker.id}/ppe`, { item: ppeItem.trim() });
      await loadHistory();
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to record PPE issue.');
    } finally {
      setSavingPpe(false);
    }
  };

  const downloadDocument = async (document) => {
    try {
      const response = await api.get(document.fileUrl, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = window.document.createElement('a');
      link.href = url;
      link.download = `${document.type.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'worker-document'}.pdf`;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Document download failed.');
    }
  };

  const currentSalaryPaid = String(history?.currentSalary?.status || '').toUpperCase() === 'PAID';

  return (
    <section className="space-y-5" aria-label="Worker history lookup">
      <div className="rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 to-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <UserRound className="h-4 w-4 text-violet-700" />
              Worker History & Records
            </div>
            <p className="mt-1 text-xs font-medium text-slate-600">Find any worker by employee ID to review salary, PPE, documents, deployments, and verification history.</p>
          </div>
          <form onSubmit={loadHistory} className="flex w-full max-w-xl gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Worker employee ID</span>
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={workerId}
                onChange={event => setWorkerId(event.target.value.toUpperCase())}
                placeholder="Enter employee ID, e.g. EMP-001"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs font-bold text-slate-900 outline-none focus:border-violet-500"
              />
            </label>
            <button type="submit" disabled={loading || !workerId.trim()} className="rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60">
              {loading ? 'Searching…' : 'Open history'}
            </button>
          </form>
        </div>
        {error && <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"><AlertCircle className="h-4 w-4" />{error}</div>}
      </div>

      {history && (
        <div className="space-y-5 animate-in fade-in">
          <div className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-950 p-5 text-white sm:flex-row sm:items-center">
            <div>
              <div className="text-lg font-black">{history.worker.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono font-bold text-white">{history.worker.workerId}</span>
                <span>{history.worker.skillCategory} · {history.worker.department}</span>
                <span>Joined {formatDate(history.worker.joiningDate)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={history.worker.status} />
              {onEditWorker && (
                <button type="button" onClick={() => onEditWorker(history.worker)} className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-900 hover:bg-slate-100">
                  <Pencil className="h-3.5 w-3.5" /> Edit details
                </button>
              )}
            </div>
          </div>

          <WorkspaceTabs
            title="Worker record workspaces"
            description="Use a focused record view instead of searching through one long worker profile."
            value={historyView}
            onChange={setHistoryView}
            items={[
              { value: 'overview', label: 'Current status', description: 'Salary, attendance and compliance', icon: LayoutDashboard },
              { value: 'records', label: 'Documents & PPE', description: 'Files, downloads and equipment', icon: FileText, badge: history.documents.length },
              { value: 'activity', label: 'Pay & assignments', description: 'Payroll and deployment timeline', icon: WalletCards },
            ]}
          />

          {historyView === 'overview' && (
            <div className="grid gap-3 sm:grid-cols-3">
            <div className={`rounded-2xl border p-4 ${currentSalaryPaid ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600"><WalletCards className="h-3.5 w-3.5" /> This month salary</div>
              <div className="mt-2 flex items-center justify-between gap-2"><StatusBadge status={history.currentSalary.status} /><span className="text-[10px] font-bold text-slate-500">{history.currentSalary.month}</span></div>
              <div className="mt-2 text-lg font-black text-slate-900">{history.currentSalary.netPay ? formatCurrency(history.currentSalary.netPay / 100) : '—'}</div>
              {!currentSalaryPaid && <p className="mt-1 text-[11px] font-medium text-amber-800">{history.currentSalary.reason}</p>}
            </div>
            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600"><CalendarDays className="h-3.5 w-3.5" /> Attendance this month</div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs"><div><strong className="block text-base text-emerald-700">{history.attendanceThisMonth.presentDays}</strong>Present</div><div><strong className="block text-base text-rose-700">{history.attendanceThisMonth.absentDays}</strong>Absent</div><div><strong className="block text-base text-sky-700">{history.attendanceThisMonth.overtimeHours}h</strong>OT</div></div>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600"><CheckCircle2 className="h-3.5 w-3.5" /> Compliance</div>
              <div className="mt-2"><StatusBadge status={history.worker.kycStatus} /></div>
              <div className="mt-2 text-xs font-bold text-slate-700">{history.documents.length} document{history.documents.length === 1 ? '' : 's'} on file</div>
            </div>
            </div>
          )}

          {historyView === 'records' && (
            <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900"><FileText className="h-4 w-4 text-violet-700" /> Documents</div>
              <div className="space-y-2">
                {history.documents.length ? history.documents.map(document => (
                  <div key={document.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                    <div className="min-w-0"><div className="truncate text-xs font-bold text-slate-800">{document.type.replace(/_/g, ' ')}</div><div className="text-[10px] text-slate-500">Added {formatDate(document.uploadedAt)}{document.expiryDate ? ` · Expires ${formatDate(document.expiryDate)}` : ''}</div></div>
                    <div className="flex items-center gap-2"><StatusBadge status={document.status} /><button type="button" onClick={() => downloadDocument(document)} aria-label={`Download ${document.type}`} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:text-violet-700"><Download className="h-3.5 w-3.5" /></button></div>
                  </div>
                )) : <div className="rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-500">No documents are available for this worker.</div>}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900"><HardHat className="h-4 w-4 text-amber-600" /> PPE issue register</div>
              <div className="mb-3 flex gap-2"><select value={ppeItem} onChange={event => setPpeItem(event.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800">{PPE_ITEMS.map(item => <option key={item}>{item}</option>)}</select><button type="button" disabled={savingPpe} onClick={issuePpe} className="rounded-xl bg-amber-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60">{savingPpe ? 'Saving…' : 'Issue PPE'}</button></div>
              <div className="space-y-2">{history.ppeIssues.length ? history.ppeIssues.map(issue => <div key={issue.id} className="flex items-center justify-between rounded-xl bg-amber-50 px-3 py-2"><div><div className="text-xs font-bold text-slate-800">{issue.item}</div><div className="text-[10px] text-slate-500">Issued {formatDate(issue.issuedAt)}</div></div><StatusBadge status={issue.status} /></div>) : <div className="rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-500">No PPE issue is recorded yet.</div>}</div>
            </div>
            </div>
          )}

          {historyView === 'activity' && (
            <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900"><WalletCards className="h-4 w-4 text-emerald-600" /> Salary history</div><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-[10px] uppercase text-slate-400"><tr><th className="pb-2">Month</th><th className="pb-2">Net pay</th><th className="pb-2">Status</th><th className="pb-2">Reason</th></tr></thead><tbody>{history.payrollHistory.length ? history.payrollHistory.map(line => <tr key={line.id} className="border-t border-slate-100"><td className="py-2 font-bold text-slate-700">{line.month}</td><td className="py-2 font-bold text-slate-900">{formatCurrency(line.netPay / 100)}</td><td className="py-2"><StatusBadge status={line.status} /></td><td className="max-w-[180px] py-2 text-[10px] text-slate-500">{line.reason || line.paymentReference || 'Paid / cleared'}</td></tr>) : <tr><td colSpan="4" className="py-4 text-center text-slate-500">No payroll history is available.</td></tr>}</tbody></table></div></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-900"><Building2 className="h-4 w-4 text-sky-700" /> Assignment history</div><div className="space-y-2">{history.deployments.length ? history.deployments.map(deployment => <div key={deployment.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3"><div className="flex items-center justify-between gap-2"><div className="text-xs font-bold text-slate-800">{deployment.clientName} · {deployment.siteName}</div><StatusBadge status={deployment.status} /></div><div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500"><Clock3 className="h-3 w-3" />{formatDate(deployment.startDate)} — {formatDate(deployment.endDate)} · {deployment.shift}</div>{deployment.endReason && <div className="mt-1 text-[10px] text-slate-500">{deployment.endReason}</div>}</div>) : <div className="rounded-xl bg-slate-50 p-3 text-xs font-medium text-slate-500">No assignment history is available.</div>}</div></div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
