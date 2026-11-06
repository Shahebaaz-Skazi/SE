import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CalendarDays, CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import { Modal } from '../components/UI/index.jsx';

const formatDate = (value) => new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
  weekday: 'short', day: '2-digit', month: 'long', year: 'numeric',
});

export default function NationalHolidayCalendar() {
  const { user } = useAuth();
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [calendar, setCalendar] = useState({ holidays: [], message: '' });
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ date: `${new Date().getFullYear()}-01-01`, name: '' });
  const [saving, setSaving] = useState(false);

  const loadCalendar = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/calendar/holidays?year=${year}`);
      setCalendar(response.data || { holidays: [], message: '' });
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to load the national holiday calendar.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCalendar(); }, [year]);

  const addHoliday = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await api.post('/calendar/holidays', form);
      setShowAdd(false);
      setForm({ date: `${year}-01-01`, name: '' });
      await loadCalendar();
      toast.success('National holiday added to the company calendar.');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to add the national holiday.');
    } finally {
      setSaving(false);
    }
  };

  const canMaintainCalendar = user?.role === 'OWNER';
  return (
    <div className="space-y-6">
      <section className="rounded-[24px] border border-slate-300 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700"><CalendarDays className="h-4 w-4" /> Company calendar policy</div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">National holidays and Sundays</h1>
            <p className="mt-1 max-w-2xl text-sm font-medium text-slate-600">Every Sunday and every date in this list is a company holiday. Other dates remain working dates unless a worker has an approved personal leave.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2"><select value={year} onChange={(event) => setYear(Number(event.target.value))} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-bold text-slate-700"><option value={year - 1}>{year - 1}</option><option value={year}>{year}</option><option value={year + 1}>{year + 1}</option></select>{canMaintainCalendar && <button type="button" onClick={() => { setForm({ date: `${year}-01-01`, name: '' }); setShowAdd(true); }} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800"><Plus className="h-4 w-4" /> Add declared national holiday</button>}</div>
        </div>
      </section>

      <section className="rounded-[24px] border border-emerald-300 bg-emerald-50 p-5">
        <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" /><div><div className="text-sm font-extrabold text-emerald-950">Calendar enforcement is active</div><div className="mt-1 text-xs font-medium leading-relaxed text-emerald-800">Attendance becomes Holiday automatically every Sunday and on these national dates. Manual holiday marking, overtime, AI sheet scans, bulk attendance uploads, and working muster sheets are blocked. Leave requests skip these dates and do not reduce leave balance.</div></div></div>
      </section>

      <section className="rounded-[24px] border border-slate-300 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <div className="flex items-center justify-between gap-3"><div><div className="text-lg font-extrabold text-slate-950">{year} company holidays</div><div className="mt-1 text-xs font-medium text-slate-500">Every Sunday is automatic; {calendar.holidays?.length || 0} national holiday date(s) are configured.</div></div><div className="rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-[11px] font-extrabold text-slate-600">SUNDAYS + NATIONAL</div></div>
        {loading ? <div className="py-16 text-center text-sm font-bold text-slate-500">Loading calendar…</div> : <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{calendar.holidays?.map(holiday => <div key={holiday.date} className="rounded-2xl border border-slate-300 bg-slate-50/70 p-4"><div className="flex items-start justify-between gap-3"><div><div className="text-sm font-extrabold text-slate-950">{holiday.name}</div><div className="mt-1 text-xs font-medium text-slate-600">{formatDate(holiday.date)}</div></div><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /></div><div className="mt-4 inline-flex rounded-full border border-emerald-200 bg-white px-2 py-1 text-[10px] font-extrabold text-emerald-800">{holiday.source === 'SYSTEM' ? 'Core national holiday' : 'Owner-confirmed national holiday'}</div></div>)}</div>}
      </section>

      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add declared national holiday" width="max-w-lg">
        <form onSubmit={addHoliday} className="space-y-4 p-5 sm:p-6"><div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">Only add a formally declared national holiday. Local events, normal working dates, and optional festival days must not be added here.</div><label className="block text-xs font-extrabold text-slate-700">Date<input type="date" required value={form.date} onChange={(event) => setForm(value => ({ ...value, date: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label><label className="block text-xs font-extrabold text-slate-700">Official holiday name<input required minLength="3" value={form.name} onChange={(event) => setForm(value => ({ ...value, name: event.target.value }))} placeholder="e.g. Declared national holiday" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label><div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowAdd(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-extrabold text-slate-700">Cancel</button><button disabled={saving} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Add national holiday'}</button></div></form>
      </Modal>
    </div>
  );
}
