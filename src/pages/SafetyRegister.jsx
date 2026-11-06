import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BellRing, CheckCircle2, ClipboardCheck, FileWarning, Search, ShieldAlert, Truck, UserRound } from 'lucide-react';
import api from '../api/client';
import { Button, Card, Input, Modal, SectionHeader, Select, StatCard, formatDate } from '../components/UI/index.jsx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext.jsx';

const blankForm = (recordType) => ({
  recordType,
  subjectType: 'WORKER',
  workerId: '',
  vehicleRegistration: '',
  siteId: '',
  category: recordType === 'FINE' ? 'Unsafe work practice' : 'Safety briefing',
  severity: 'MEDIUM',
  title: '',
  details: '',
  instructionText: '',
  dueDate: '',
  fineAmount: '',
  evidenceUrl: '',
  notifySupervisor: true,
});

const statusClass = (status) => ({
  OPEN: 'border-amber-300 bg-amber-50 text-amber-800',
  ACKNOWLEDGED: 'border-sky-300 bg-sky-50 text-sky-800',
  RESOLVED: 'border-emerald-300 bg-emerald-50 text-emerald-800',
  WAIVED: 'border-slate-300 bg-slate-100 text-slate-700',
}[status] || 'border-slate-300 bg-slate-50 text-slate-700');

const recordTypeLabel = (recordType) => ({ INSTRUCTION: 'Instruction', FINE: 'Fine review', INCIDENT: 'Incident' }[recordType] || recordType);

export default function SafetyRegister() {
  const { user } = useAuth();
  const toast = useToast();
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState({ total: 0, open: 0, instructions: 0, pendingFineAmountPaise: 0 });
  const [workers, setWorkers] = useState([]);
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [workerSearch, setWorkerSearch] = useState('');
  const [modalType, setModalType] = useState(null);
  const [form, setForm] = useState(blankForm('INSTRUCTION'));
  const [submitting, setSubmitting] = useState(false);
  const [resolutionRecord, setResolutionRecord] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [disposition, setDisposition] = useState('RESOLVED');

  const canManage = ['OWNER', 'HR', 'SUPERVISOR'].includes(user?.role);
  const canClose = ['OWNER', 'HR'].includes(user?.role);

  const load = async () => {
    try {
      setLoading(true);
      const [recordsResponse, contextResponse] = await Promise.all([
        api.get('/safety/records', { params: { search, type: typeFilter, status: statusFilter } }),
        api.get('/safety/context'),
      ]);
      setRecords(recordsResponse.data.records || []);
      setSummary(recordsResponse.data.summary || { total: 0, open: 0, instructions: 0, pendingFineAmountPaise: 0 });
      setWorkers(contextResponse.data.workers || []);
      setSites(contextResponse.data.sites || []);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to load the safety register');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [typeFilter, statusFilter]);

  const filteredWorkers = useMemo(() => {
    const query = workerSearch.trim().toLowerCase();
    if (!query) return workers.slice(0, 100);
    return workers.filter(worker => `${worker.name} ${worker.workerId} ${worker.skillCategory}`.toLowerCase().includes(query));
  }, [workers, workerSearch]);

  const openCreate = (recordType) => {
    setWorkerSearch('');
    setForm(blankForm(recordType));
    setModalType(recordType);
  };

  const updateForm = (key, value) => setForm(current => ({ ...current, [key]: value }));

  const submitRecord = async (event) => {
    event.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/safety/records', {
        ...form,
        fineAmountPaise: form.recordType === 'FINE' ? Math.round(Number(form.fineAmount || 0) * 100) : 0,
      });
      toast.success(form.recordType === 'FINE' ? 'Safety fine logged for review.' : 'Safety instruction logged and sent to the responsible team.');
      setModalType(null);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to save safety record');
    } finally {
      setSubmitting(false);
    }
  };

  const acknowledge = async (record) => {
    try {
      await api.post(`/safety/records/${record.id}/acknowledge`);
      toast.success(`${record.recordNo} acknowledged.`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to acknowledge record');
    }
  };

  const closeRecord = async (event) => {
    event.preventDefault();
    if (!resolutionRecord) return;
    try {
      setSubmitting(true);
      await api.post(`/safety/records/${resolutionRecord.id}/resolve`, { disposition, resolutionNotes });
      toast.success(`${resolutionRecord.recordNo} closed.`);
      setResolutionRecord(null);
      setResolutionNotes('');
      await load();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to close safety record');
    } finally {
      setSubmitting(false);
    }
  };

  const runSearch = async (event) => {
    event.preventDefault();
    await load();
  };

  return (
    <div className="space-y-6 pb-20 text-xs md:pb-6">
      <SectionHeader
        title="Safety register"
        subtitle="Record safety instructions, incidents, and internal worker or company-vehicle fine reviews. Client debit notes remain in Client Penalties."
        action={canManage ? <div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => openCreate('INSTRUCTION')}><BellRing className="mr-1.5 h-3.5 w-3.5" /> Send instruction</Button><Button size="sm" variant="gold" onClick={() => openCreate('FINE')}><FileWarning className="mr-1.5 h-3.5 w-3.5" /> Log safety fine</Button></div> : null}
      />

      <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950">
        <div className="flex items-start gap-2"><ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" /><div><strong>Fine control:</strong> a fine here is an internal review record, not an automatic wage deduction. Owner or HR must close or waive it after the required disciplinary and statutory process.</div></div>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={<ClipboardCheck className="h-5 w-5 text-emerald-700" />} label="Safety records" value={summary.total} sub="Instructions, fines & incidents" />
        <StatCard icon={<AlertTriangle className="h-5 w-5 text-amber-700" />} label="Open actions" value={summary.open} sub="Need acknowledgement or closure" />
        <StatCard icon={<BellRing className="h-5 w-5 text-sky-700" />} label="Instructions" value={summary.instructions} sub="Logged for the safety team" />
        <StatCard icon={<FileWarning className="h-5 w-5 text-rose-700" />} label="Fine value under review" value={`₹${Math.round(Number(summary.pendingFineAmountPaise || 0) / 100).toLocaleString('en-IN')}`} sub="Not posted to payroll" />
      </div>

      <Card className="overflow-hidden border border-slate-300 bg-white shadow-[0_10px_32px_rgba(15,23,42,0.05)]">
        <form onSubmit={runSearch} className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-end">
          <Input label="Find safety record" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Reference, worker name, employee ID, vehicle number…" />
          <Select label="Record type" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} className="lg:w-44"><option value="ALL">All types</option><option value="INSTRUCTION">Instructions</option><option value="FINE">Fine reviews</option><option value="INCIDENT">Incidents</option></Select>
          <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="lg:w-40"><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="ACKNOWLEDGED">Acknowledged</option><option value="RESOLVED">Resolved</option><option value="WAIVED">Waived</option></Select>
          <Button type="submit" size="sm" variant="secondary"><Search className="mr-1.5 h-3.5 w-3.5" /> Search</Button>
        </form>

        {loading ? <div className="py-16 text-center font-semibold text-slate-500">Loading safety records…</div> : records.length === 0 ? <div className="py-16 text-center"><ShieldAlert className="mx-auto h-8 w-8 text-slate-300" /><div className="mt-3 font-bold text-slate-700">No safety records match this view.</div><div className="mt-1 text-slate-500">Use “Send instruction” or “Log safety fine” to start the register.</div></div> : <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left"><thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-500"><tr><th className="px-5 py-3">Record</th><th className="px-4 py-3">Subject</th><th className="px-4 py-3">Site & category</th><th className="px-4 py-3">Instruction / details</th><th className="px-4 py-3">Fine review</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y divide-slate-200">{records.map(record => <tr key={record.id} className="align-top hover:bg-slate-50/70"><td className="px-5 py-4"><div className="font-extrabold text-slate-950">{record.recordNo}</div><div className="mt-1 inline-flex rounded-full border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">{recordTypeLabel(record.recordType)}</div><div className="mt-1 text-[10px] text-slate-500">{formatDate(record.createdAt)} · {record.createdBy?.name}</div></td><td className="px-4 py-4">{record.subjectType === 'WORKER' ? <div className="flex items-center gap-2"><UserRound className="h-4 w-4 text-emerald-700" /><div><div className="font-bold text-slate-900">{record.worker?.name || 'Worker unavailable'}</div><div className="text-[10px] text-slate-500">{record.worker?.workerId} · {record.worker?.skillCategory}</div></div></div> : <div className="flex items-center gap-2"><Truck className="h-4 w-4 text-sky-700" /><div className="font-bold text-slate-900">{record.vehicleRegistration}</div><div className="text-[10px] text-slate-500">Company vehicle</div></div>}</td><td className="px-4 py-4"><div className="font-bold text-slate-900">{record.site ? `${record.site.client?.name || ''} · ${record.site.name}` : 'No site selected'}</div><div className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{record.category} · {record.severity}</div></td><td className="max-w-xs px-4 py-4"><div className="font-bold text-slate-900">{record.title}</div><div className="mt-1 line-clamp-2 text-slate-600">{record.instructionText || record.details}</div>{record.dueDate && <div className="mt-2 text-[10px] font-bold text-amber-700">Due {formatDate(record.dueDate)}</div>}</td><td className="px-4 py-4">{record.recordType === 'FINE' ? <><div className="font-extrabold text-rose-700">₹{Math.round(record.fineAmountPaise / 100).toLocaleString('en-IN')}</div><div className="mt-1 text-[10px] font-bold text-slate-500">{record.fineStatus.replaceAll('_', ' ')}</div></> : <span className="text-slate-400">—</span>}</td><td className="px-4 py-4"><span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-extrabold ${statusClass(record.status)}`}>{record.status.replaceAll('_', ' ')}</span>{record.resolutionNotes && <div className="mt-2 max-w-40 text-[10px] text-slate-500">{record.resolutionNotes}</div>}</td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2">{canManage && record.status === 'OPEN' && <button type="button" onClick={() => acknowledge(record)} className="rounded-full border border-sky-300 bg-white px-3 py-1.5 text-[10px] font-extrabold text-sky-800 hover:bg-sky-50">Acknowledge</button>}{canClose && ['OPEN', 'ACKNOWLEDGED'].includes(record.status) && <button type="button" onClick={() => { setResolutionRecord(record); setDisposition('RESOLVED'); setResolutionNotes(''); }} className="rounded-full bg-emerald-700 px-3 py-1.5 text-[10px] font-extrabold text-white hover:bg-emerald-800">Close</button>}</div></td></tr>)}</tbody></table></div>}
      </Card>

      <Modal isOpen={Boolean(modalType)} onClose={() => setModalType(null)} title={modalType === 'FINE' ? 'Log safety fine for review' : 'Send safety instruction'} width="max-w-3xl">
        <form onSubmit={submitRecord} className="space-y-4">
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700">{modalType === 'FINE' ? 'This registers an internal fine for Owner or HR review. It does not deduct money from a worker or company account.' : 'The responsible supervisor and Owner/HR receive a notification so the instruction can be briefed and acknowledged.'}</div>
          <div className="grid gap-4 md:grid-cols-2"><Select label="Subject" value={form.subjectType} onChange={(event) => updateForm('subjectType', event.target.value)}><option value="WORKER">Worker</option><option value="COMPANY_VEHICLE">Company vehicle</option></Select><Select label="Site (optional)" value={form.siteId} onChange={(event) => updateForm('siteId', event.target.value)}><option value="">No site selected</option>{sites.map(site => <option key={site.id} value={site.id}>{site.clientName} — {site.name}</option>)}</Select></div>
          {form.subjectType === 'WORKER' ? <div className="space-y-2"><Input label="Search worker" value={workerSearch} onChange={(event) => setWorkerSearch(event.target.value)} placeholder="Name, employee ID, or skill…" /><Select label="Worker" value={form.workerId} onChange={(event) => updateForm('workerId', event.target.value)} required><option value="">Select worker</option>{filteredWorkers.map(worker => <option key={worker.id} value={worker.id}>{worker.name} · {worker.workerId} · {worker.skillCategory}</option>)}</Select></div> : <Input label="Vehicle registration" value={form.vehicleRegistration} onChange={(event) => updateForm('vehicleRegistration', event.target.value.toUpperCase())} placeholder="e.g. MH 12 AB 1234" required />}
          <div className="grid gap-4 md:grid-cols-3"><Input label="Category" value={form.category} onChange={(event) => updateForm('category', event.target.value)} required /><Select label="Severity" value={form.severity} onChange={(event) => updateForm('severity', event.target.value)}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option><option value="CRITICAL">Critical</option></Select><Input type="date" label="Corrective due date" value={form.dueDate} onChange={(event) => updateForm('dueDate', event.target.value)} /></div>
          <Input label="Short title" value={form.title} onChange={(event) => updateForm('title', event.target.value)} placeholder="e.g. PPE helmet not used in welding bay" required />
          <label className="block text-xs font-bold text-slate-700">Details<textarea value={form.details} onChange={(event) => updateForm('details', event.target.value)} required rows="3" className="form-input mt-1.5 w-full px-3.5 py-2.5 text-xs" placeholder="What happened, where, and what was observed?" /></label>
          {modalType === 'FINE' ? <div className="grid gap-4 md:grid-cols-2"><Input type="number" min="1" step="1" label="Proposed fine amount (₹)" value={form.fineAmount} onChange={(event) => updateForm('fineAmount', event.target.value)} required /><Input label="Evidence file link (optional)" value={form.evidenceUrl} onChange={(event) => updateForm('evidenceUrl', event.target.value)} placeholder="Upload link or document reference" /></div> : <label className="block text-xs font-bold text-slate-700">Safety instruction<textarea value={form.instructionText} onChange={(event) => updateForm('instructionText', event.target.value)} required rows="3" className="form-input mt-1.5 w-full px-3.5 py-2.5 text-xs" placeholder="Clear action the worker or vehicle operator must follow" /></label>}
          <label className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700"><input type="checkbox" checked={form.notifySupervisor} onChange={(event) => updateForm('notifySupervisor', event.target.checked)} className="h-4 w-4 accent-emerald-700" /> Notify the assigned supervisor and Owner/HR</label>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalType(null)} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700">Cancel</button><button type="submit" disabled={submitting} className="rounded-full bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-60">{submitting ? 'Saving…' : modalType === 'FINE' ? 'Log fine for review' : 'Send instruction'}</button></div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(resolutionRecord)} onClose={() => setResolutionRecord(null)} title={`Close ${resolutionRecord?.recordNo || 'safety record'}`} width="max-w-lg">
        <form onSubmit={closeRecord} className="space-y-4"><div className="rounded-xl border border-slate-300 bg-slate-50 p-3 text-xs text-slate-700">Closing keeps the original report and adds a permanent resolution audit entry.</div><Select label="Decision" value={disposition} onChange={(event) => setDisposition(event.target.value)}><option value="RESOLVED">Resolved / corrective action completed</option><option value="WAIVED">Waived after review</option></Select><label className="block text-xs font-bold text-slate-700">Resolution notes<textarea value={resolutionNotes} onChange={(event) => setResolutionNotes(event.target.value)} required rows="4" className="form-input mt-1.5 w-full px-3.5 py-2.5 text-xs" placeholder="State what was checked, corrected, or why it was waived." /></label><div className="flex justify-end gap-2"><button type="button" onClick={() => setResolutionRecord(null)} className="rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700">Cancel</button><button disabled={submitting} className="rounded-full bg-emerald-700 px-5 py-2 text-xs font-extrabold text-white disabled:opacity-60">{submitting ? 'Saving…' : 'Confirm closure'}</button></div></form>
      </Modal>
    </div>
  );
}
