import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Glasses, HardHat, Plus, RotateCcw, Search, Shirt, ShieldCheck, Users, X } from 'lucide-react';
import api from '../api/client';

const PPE_CATALOG = [
  { name: 'Safety Helmet', description: 'Head protection', Icon: HardHat, aliases: ['Safety Helmet'] },
  { name: 'Safety T-Shirt', description: 'High-visibility workwear', Icon: Shirt, aliases: ['Safety T-Shirt', 'Reflective Jacket', 'High Visibility Vest'] },
  { name: 'Safety Boots', description: 'Foot protection', Icon: ShieldCheck, aliases: ['Safety Boots', 'Safety Shoes', 'Steel Toe Safety Shoes'] },
  { name: 'Safety Glasses', description: 'Eye protection', Icon: Glasses, aliases: ['Safety Glasses', 'Safety Goggles'] },
];

const normalizeItem = (item) => String(item || '').trim().toLowerCase();

export default function PpeManagement() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [lookupQuery, setLookupQuery] = useState('');
  const [workerSearch, setWorkerSearch] = useState('');
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState(PPE_CATALOG[0].name);
  const [newEquipmentName, setNewEquipmentName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [returningIssueId, setReturningIssueId] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadWorkers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/workers');
      setWorkers(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to load workers and PPE records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkers();
  }, []);

  const ppeRecords = useMemo(() => workers.flatMap(worker => (
    (worker.documents || [])
      .filter(document => String(document.type || '').startsWith('PPE:'))
      .map(document => ({
        id: document.id,
        item: String(document.type).slice(4),
        workerId: worker.id,
        workerCode: worker.workerId,
        workerName: worker.name,
        skillCategory: worker.skillCategory,
        status: document.status || 'ISSUED',
      }))
  )), [workers]);

  const issuedPpe = useMemo(() => ppeRecords.filter(issue => issue.status !== 'RETURNED'), [ppeRecords]);
  const equipmentOptions = useMemo(() => {
    const standardItems = PPE_CATALOG.map(item => item.name);
    const knownItems = ppeRecords.map(issue => issue.item.trim()).filter(Boolean);
    return [...new Set([...standardItems, ...knownItems])].sort((left, right) => left.localeCompare(right));
  }, [ppeRecords]);
  const selectedItemName = selectedEquipment === '__NEW_ITEM__' ? newEquipmentName.trim() : selectedEquipment;
  const selectedWorker = workers.find(worker => worker.id === selectedWorkerId);
  const matchingWorkers = useMemo(() => {
    const query = workerSearch.trim().toLowerCase();
    if (!query) return workers.slice(0, 8);
    return workers
      .filter(worker => `${worker.name} ${worker.workerId} ${worker.phone}`.toLowerCase().includes(query))
      .slice(0, 8);
  }, [workerSearch, workers]);

  const uniqueWorkersWithPpe = new Set(issuedPpe.map(issue => issue.workerId)).size;
  const workerPpeLookup = useMemo(() => {
    const query = lookupQuery.trim().toLowerCase();
    if (!query) return [];
    return workers
      .filter(worker => `${worker.name} ${worker.workerId} ${worker.phone}`.toLowerCase().includes(query))
      .slice(0, 12)
      .map(worker => ({
        ...worker,
        equipment: ppeRecords.filter(issue => issue.workerId === worker.id),
      }));
  }, [lookupQuery, ppeRecords, workers]);

  const selectWorker = (worker) => {
    setSelectedWorkerId(worker.id);
    setWorkerSearch(`${worker.name} · ${worker.workerId}`);
  };

  const closeForm = () => {
    setShowAssignForm(false);
    setWorkerSearch('');
    setSelectedWorkerId('');
    setSelectedEquipment(PPE_CATALOG[0].name);
    setNewEquipmentName('');
    setError('');
  };

  const assignPpe = async (event) => {
    event.preventDefault();
    if (!selectedWorker) {
      setError('Search for and select a worker before assigning PPE.');
      return;
    }
    if (!selectedItemName) {
      setError('Enter the new PPE item name before assigning it.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await api.post(`/workers/${selectedWorker.id}/ppe`, { item: selectedItemName });
      await loadWorkers();
      closeForm();
      setNotice(`${selectedItemName} issued to ${selectedWorker.name}.`);
      window.setTimeout(() => setNotice(''), 4000);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to assign PPE.');
    } finally {
      setSubmitting(false);
    }
  };

  const returnPpe = async (issue) => {
    if (!window.confirm(`Mark ${issue.item} as returned by ${issue.workerName}?`)) return;
    try {
      setReturningIssueId(issue.id);
      setError('');
      await api.post(`/workers/${issue.workerId}/ppe/${issue.id}/return`);
      await loadWorkers();
      setNotice(`${issue.item} returned by ${issue.workerName}.`);
      window.setTimeout(() => setNotice(''), 4000);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to record PPE return.');
    } finally {
      setReturningIssueId('');
    }
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-3xl border border-slate-300 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700"><ShieldCheck className="h-4 w-4" /> Workforce safety register</div>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-slate-900">PPE issue manager</h1>
          <p className="mt-1 text-sm font-medium text-slate-500">Review issued protective equipment, record returns, and assign PPE to any worker.</p>
        </div>
        <button type="button" onClick={() => setShowAssignForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-800">
          <Plus className="h-4 w-4" /> Assign PPE
        </button>
      </section>

      {notice && <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800"><CheckCircle2 className="h-4 w-4" />{notice}</div>}
      {error && !showAssignForm && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PPE_CATALOG.map(({ name, description, Icon, aliases }) => {
          const issued = issuedPpe.filter(issue => aliases.map(normalizeItem).includes(normalizeItem(issue.item))).length;
          return (
            <article key={name} className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Icon className="h-5 w-5" /></span>
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800">Issued</span>
              </div>
              <div className="mt-5 text-3xl font-black tabular-nums text-slate-900">{issued}</div>
              <h2 className="mt-1 text-sm font-extrabold text-slate-900">{name}</h2>
              <p className="mt-1 text-xs font-medium text-slate-500">{description}</p>
            </article>
          );
        })}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <article className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Currently issued items</div>
          <div className="mt-2 text-3xl font-black text-slate-900">{issuedPpe.length}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">PPE currently held by workers</p>
        </article>
        <article className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Workers equipped</div>
          <div className="mt-2 text-3xl font-black text-slate-900">{uniqueWorkersWithPpe}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">Workers with at least one active PPE item</p>
        </article>
        <article className="rounded-2xl border border-slate-300 bg-slate-50 p-4">
          <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500">Worker directory</div>
          <div className="mt-2 text-3xl font-black text-slate-900">{workers.length}</div>
          <p className="mt-1 text-xs font-medium text-slate-500">Available for PPE assignment</p>
        </article>
      </section>

      <section className="rounded-3xl border border-slate-300 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700"><Users className="h-4 w-4" /> Worker PPE lookup</div>
            <h2 className="mt-2 text-lg font-black text-slate-900">Check equipment issued to a worker</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">Search by worker name, employee ID, or phone number. Use Return when equipment is handed back.</p>
          </div>
          <label className="relative w-full sm:max-w-md"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" /><input value={lookupQuery} onChange={event => setLookupQuery(event.target.value)} placeholder="Search worker name or EMP ID" className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600" /></label>
        </div>
        {lookupQuery.trim() && (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {workerPpeLookup.length ? workerPpeLookup.map(worker => {
              const issuedCount = worker.equipment.filter(issue => issue.status !== 'RETURNED').length;
              return (
                <article key={worker.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div><h3 className="text-sm font-extrabold text-slate-900">{worker.name}</h3><p className="mt-0.5 text-[11px] font-semibold text-slate-500">{worker.workerId} · {worker.skillCategory}</p></div>
                    <span className="rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-extrabold text-slate-600">{issuedCount} issued</span>
                  </div>
                  <div className="mt-3 space-y-2">
                    {worker.equipment.length ? worker.equipment.map(issue => (
                      <div key={issue.id} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${issue.status === 'RETURNED' ? 'border-slate-200 bg-white text-slate-500' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                        <span className="text-xs font-bold">{issue.item}</span>
                        {issue.status === 'RETURNED' ? <span className="text-[10px] font-extrabold uppercase tracking-wide">Returned</span> : <button type="button" onClick={() => returnPpe(issue)} disabled={returningIssueId === issue.id} className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2 py-1 text-[10px] font-extrabold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"><RotateCcw className="h-3 w-3" />{returningIssueId === issue.id ? 'Returning…' : 'Return'}</button>}
                      </div>
                    )) : <span className="text-xs font-medium text-slate-500">No PPE assigned yet.</span>}
                  </div>
                </article>
              );
            }) : <div className="md:col-span-2 xl:col-span-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-7 text-center text-sm font-medium text-slate-500">No worker matches “{lookupQuery}”.</div>}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-slate-300 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-base font-extrabold text-slate-900">Recent PPE activity</h2><p className="mt-0.5 text-xs font-medium text-slate-500">Every issue and return stays linked to the worker profile.</p></div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600"><Users className="h-4 w-4 text-emerald-700" />{uniqueWorkersWithPpe} workers equipped</span>
        </div>
        {loading ? <div className="p-8 text-center text-sm font-medium text-slate-500">Loading PPE register…</div> : ppeRecords.length === 0 ? <div className="p-8 text-center text-sm font-medium text-slate-500">No PPE has been assigned yet.</div> : (
          <div className="divide-y divide-slate-100">
            {ppeRecords.slice(0, 12).map(issue => <div key={issue.id} className="flex flex-col gap-2 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"><div><div className="text-sm font-extrabold text-slate-900">{issue.item}</div><div className="mt-0.5 text-xs font-medium text-slate-500">{issue.workerName} · {issue.workerCode} · {issue.skillCategory}</div></div><span className={`w-fit rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide ${issue.status === 'RETURNED' ? 'border-slate-200 bg-slate-100 text-slate-600' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>{issue.status}</span></div>)}
          </div>
        )}
      </section>

      {showAssignForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Assign PPE">
          <form onSubmit={assignPpe} className="w-full max-w-xl rounded-3xl border border-slate-300 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4"><div><div className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700">New issue</div><h2 className="mt-1 text-xl font-black text-slate-900">Assign PPE to worker</h2><p className="mt-1 text-xs font-medium text-slate-500">Select equipment, search a worker, then record the issue.</p></div><button type="button" onClick={closeForm} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>
            <div className="mt-6 space-y-5">
              <label className="block"><span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600">PPE equipment</span><select value={selectedEquipment} onChange={event => { setSelectedEquipment(event.target.value); setError(''); }} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-bold text-slate-800 outline-none focus:border-emerald-600">{equipmentOptions.map(item => <option key={item} value={item}>{item}</option>)}<option value="__NEW_ITEM__">+ Add new PPE item…</option></select></label>
              {selectedEquipment === '__NEW_ITEM__' && <label className="block rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3"><span className="block text-xs font-extrabold text-emerald-900">New PPE item name</span><span className="mt-1 block text-[11px] font-medium text-emerald-800">This becomes available in future PPE assignments after it is issued.</span><input value={newEquipmentName} onChange={event => { setNewEquipmentName(event.target.value); setError(''); }} maxLength={100} placeholder="e.g. Ear Plugs, Safety Harness, Welding Gloves" className="mt-3 w-full rounded-xl border border-emerald-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600" autoFocus /></label>}
              <div><span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-slate-600">Search worker</span><label className="relative block"><Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" /><input value={workerSearch} onChange={event => { setWorkerSearch(event.target.value); setSelectedWorkerId(''); }} placeholder="Search by worker name, ID, or phone" className="w-full rounded-xl border border-slate-300 bg-white py-3 pl-9 pr-3 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-600" autoFocus /></label><div className="mt-2 max-h-52 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1">{matchingWorkers.length ? matchingWorkers.map(worker => <button key={worker.id} type="button" onClick={() => selectWorker(worker)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${selectedWorkerId === worker.id ? 'bg-emerald-700 text-white' : 'hover:bg-white'}`}><span><span className="block text-sm font-extrabold">{worker.name}</span><span className={`block text-[11px] font-medium ${selectedWorkerId === worker.id ? 'text-emerald-100' : 'text-slate-500'}`}>{worker.workerId} · {worker.skillCategory}</span></span><span className={`text-[10px] font-extrabold ${selectedWorkerId === worker.id ? 'text-white' : 'text-slate-400'}`}>{worker.status}</span></button>) : <div className="px-3 py-5 text-center text-xs font-medium text-slate-500">No worker matches this search.</div>}</div></div>
              {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">{error}</div>}
            </div>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={closeForm} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-extrabold text-slate-700 hover:bg-slate-50">Cancel</button><button type="submit" disabled={submitting || !selectedWorker || !selectedItemName} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-extrabold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"><ShieldCheck className="h-4 w-4" />{submitting ? 'Assigning…' : 'Assign PPE'}</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
