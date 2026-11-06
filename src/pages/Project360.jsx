import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { Modal } from '../components/UI/index.jsx';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  BadgeIndianRupee,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileText,
  FolderOpen,
  History,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';

const PROJECT_FILTERS = ['ALL', 'ACTIVE', 'COMPLETED', 'SETUP'];
const DETAIL_TABS = ['Overview', 'Workforce', 'Commercials', 'Payroll & costs', 'Documents', 'Safety', 'Activity'];

const formatMoney = (paise = 0) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format((Number(paise) || 0) / 100);

const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric',
}) : 'Not set';

const projectStatusClass = (status) => ({
  ACTIVE: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  COMPLETED: 'border-slate-200 bg-slate-100 text-slate-700',
  SETUP: 'border-amber-200 bg-amber-50 text-amber-800',
  UNCONFIGURED: 'border-slate-200 bg-slate-50 text-slate-600',
}[status] || 'border-slate-200 bg-slate-50 text-slate-600');

function StatusPill({ status }) {
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-extrabold tracking-wide ${projectStatusClass(status)}`}>{String(status || 'UNKNOWN').replace('_', ' ')}</span>;
}

function Metric({ label, value, help, tone = 'default' }) {
  const tones = {
    default: 'border-slate-200 bg-white',
    green: 'border-emerald-700 bg-emerald-700 text-white',
    amber: 'border-amber-200 bg-amber-50',
    blue: 'border-sky-200 bg-sky-50',
  };
  return (
    <div className={`rounded-2xl border p-4 ${tones[tone] || tones.default}`}>
      <div className={`text-[10px] font-extrabold uppercase tracking-wide ${tone === 'green' ? 'text-emerald-100' : 'text-slate-500'}`}>{label}</div>
      <div className={`mt-2 text-2xl font-extrabold tracking-tight ${tone === 'green' ? 'text-white' : 'text-slate-950'}`}>{value}</div>
      {help && <div className={`mt-1 text-xs font-medium ${tone === 'green' ? 'text-emerald-100' : 'text-slate-500'}`}>{help}</div>}
    </div>
  );
}

function EmptyBlock({ title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-10 text-center">
      <div className="text-sm font-extrabold text-slate-800">{title}</div>
      <div className="mt-1 text-xs font-medium text-slate-500">{description}</div>
    </div>
  );
}

export default function Project360({ onNavigate }) {
  const { user } = useAuth();
  const toast = useToast();
  const role = user?.role || 'VIEWER';
  const canEditProject = ['OWNER', 'HR', 'ACCOUNTANT'].includes(role);
  const canPostUpdate = ['OWNER', 'HR', 'ACCOUNTANT', 'SUPERVISOR'].includes(role);
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, completed: 0, setup: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedProject, setSelectedProject] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState('Overview');
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', address: '' });
  const [updateForm, setUpdateForm] = useState({ category: 'OPERATIONS', note: '' });
  const [saving, setSaving] = useState(false);
  const [urlProjectHandled, setUrlProjectHandled] = useState(false);

  const loadProjects = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/projects');
      setProjects(response.data?.projects || []);
      setSummary(response.data?.summary || { total: 0, active: 0, completed: 0, setup: 0 });
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to load the project register.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProjects(); }, []);

  useEffect(() => {
    if (urlProjectHandled || !projects.length || typeof window === 'undefined') return;
    const projectId = new URLSearchParams(window.location.search).get('project');
    setUrlProjectHandled(true);
    if (!projectId) return;
    const project = projects.find(item => item.id === projectId);
    if (project) openProject(project, false);
  }, [projects, urlProjectHandled]);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter(project => {
      const statusMatches = statusFilter === 'ALL'
        || project.status === statusFilter
        || (statusFilter === 'SETUP' && project.status === 'UNCONFIGURED');
      const searchMatches = !query || `${project.client?.name} ${project.site?.name}`.toLowerCase().includes(query);
      return statusMatches && searchMatches;
    });
  }, [projects, search, statusFilter]);

  const openProject = async (project, updateUrl = true) => {
    try {
      setDetailLoading(true);
      setDetailTab('Overview');
      setSelectedProject(project);
      if (updateUrl && typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('project', project.id);
        window.history.pushState({ project: project.id }, '', url);
      }
      const response = await api.get(`/projects/${project.id}`);
      setSelectedProject(response.data.project);
    } catch (requestError) {
      toast.error(requestError.response?.data?.error || 'Unable to load project details.');
      setSelectedProject(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshSelected = async () => {
    if (!selectedProject?.id) return;
    const response = await api.get(`/projects/${selectedProject.id}`);
    setSelectedProject(response.data.project);
    await loadProjects();
  };

  const openEdit = () => {
    setEditForm({ name: selectedProject.site?.name || '', address: selectedProject.site?.address || '' });
    setShowEdit(true);
  };

  const saveProjectDetails = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await api.put(`/projects/${selectedProject.id}`, editForm);
      setShowEdit(false);
      await refreshSelected();
      toast.success('Project site details updated.');
    } catch (requestError) {
      toast.error(requestError.response?.data?.error || 'Unable to update project details.');
    } finally {
      setSaving(false);
    }
  };

  const addProjectUpdate = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      await api.post(`/projects/${selectedProject.id}/updates`, updateForm);
      setUpdateForm({ category: 'OPERATIONS', note: '' });
      await refreshSelected();
      toast.success('Project update recorded in the audit timeline.');
    } catch (requestError) {
      toast.error(requestError.response?.data?.error || 'Unable to record the project update.');
    } finally {
      setSaving(false);
    }
  };

  const navigate = (page) => {
    setSelectedProject(null);
    onNavigate?.(page);
  };

  const closeProjectRecord = () => {
    setSelectedProject(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('project');
      window.history.replaceState({}, '', url);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleProjectHistory = () => {
      const projectId = new URLSearchParams(window.location.search).get('project');
      if (!projectId) {
        setSelectedProject(null);
        return;
      }

      if (selectedProject?.id === projectId) return;
      const project = projects.find(item => item.id === projectId);
      if (project) openProject(project, false);
    };

    window.addEventListener('popstate', handleProjectHistory);
    return () => window.removeEventListener('popstate', handleProjectHistory);
  }, [projects, selectedProject?.id]);

  if (selectedProject) {
    return <ProjectRecordWorkspace
      project={selectedProject}
      loading={detailLoading}
      canEditProject={canEditProject}
      canPostUpdate={canPostUpdate}
      detailTab={detailTab}
      setDetailTab={setDetailTab}
      onBack={closeProjectRecord}
      onEdit={openEdit}
      onNavigate={navigate}
      updateForm={updateForm}
      setUpdateForm={setUpdateForm}
      addProjectUpdate={addProjectUpdate}
      saving={saving}
    />;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[24px] border border-slate-300 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-emerald-700"><Building2 className="h-4 w-4" /> Project register</div>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-950">Project 360</h1>
            <p className="mt-1 text-sm font-medium text-slate-600">Client sites, work orders, deployed workers, attendance, documents, billing, and recorded updates.</p>
          </div>
          <button type="button" onClick={loadProjects} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh register
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ['All projects', summary.total, 'ALL'],
            ['Live projects', summary.active, 'ACTIVE'],
            ['Completed', summary.completed, 'COMPLETED'],
            ['Setup / no activity', summary.setup, 'SETUP'],
          ].map(([label, count, value]) => (
            <button key={value} type="button" onClick={() => setStatusFilter(value)} className={`rounded-2xl border p-3 text-left transition ${statusFilter === value ? 'border-emerald-700 bg-emerald-700 text-white shadow-sm' : 'border-slate-300 bg-slate-50/70 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50'}`}>
              <div className={`text-[10px] font-extrabold uppercase tracking-wide ${statusFilter === value ? 'text-emerald-100' : 'text-slate-500'}`}>{label}</div>
              <div className="mt-1 text-2xl font-extrabold">{count}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-[24px] border border-slate-300 bg-white p-4 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search client or project site" className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm font-medium text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
          </div>
          <div className="flex flex-wrap gap-2">
            {PROJECT_FILTERS.map(filter => <button key={filter} type="button" onClick={() => setStatusFilter(filter)} className={`rounded-lg px-3 py-2 text-[11px] font-extrabold transition ${statusFilter === filter ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'}`}>{filter === 'ALL' ? 'All status' : filter.replace('_', ' ')}</button>)}
          </div>
        </div>
      </section>

      {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</div>}
      {loading ? (
        <div className="rounded-[24px] border border-slate-300 bg-white px-6 py-16 text-center text-sm font-bold text-slate-500">Loading project register…</div>
      ) : filteredProjects.length === 0 ? (
        <EmptyBlock title="No project sites match this view" description="Create a client site, quotation, requirement, or work order to begin tracking a project." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {filteredProjects.map(project => {
            const progress = project.progressPercent ?? 0;
            const attendance = project.workforce?.attendanceRate;
            return (
              <button key={project.id} type="button" onClick={() => openProject(project)} className="group rounded-[22px] border border-slate-300 bg-white p-5 text-left shadow-[0_5px_18px_rgba(15,23,42,0.035)] transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-[0_12px_26px_rgba(15,23,42,0.08)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-extrabold uppercase tracking-wide text-slate-500">{project.client?.name}</div>
                    <div className="mt-1 truncate text-lg font-extrabold text-slate-950">{project.site?.name}</div>
                    <div className="mt-1 flex items-center gap-1 text-xs font-medium text-slate-500"><MapPin className="h-3.5 w-3.5" /> {project.site?.address || 'Address not recorded'}</div>
                  </div>
                  <StatusPill status={project.status} />
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div><div className="text-[10px] font-extrabold uppercase text-slate-500">Deployed</div><div className="mt-1 text-xl font-extrabold text-slate-950">{project.workforce?.deployedCount || 0}</div></div>
                  <div><div className="text-[10px] font-extrabold uppercase text-slate-500">Attendance</div><div className="mt-1 text-xl font-extrabold text-slate-950">{attendance === null || attendance === undefined ? '—' : `${attendance}%`}</div></div>
                  <div><div className="text-[10px] font-extrabold uppercase text-slate-500">Pending pay</div><div className="mt-1 text-sm font-extrabold text-slate-950">{formatMoney(project.commercial?.pendingCollectionPaise)}</div></div>
                </div>
                <div className="mt-5">
                  <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-500"><span>Project period</span><span>{project.progressPercent === null ? 'Dates not set' : `${progress}% elapsed`}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} /></div>
                  <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-500"><span>{formatDate(project.startDate)}</span><span>{project.daysRemaining === null ? 'No end date' : project.daysRemaining >= 0 ? `${project.daysRemaining} days remaining` : `${Math.abs(project.daysRemaining)} days overdue`}</span><span>{formatDate(project.endDate)}</span></div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <Modal isOpen={Boolean(selectedProject)} onClose={() => setSelectedProject(null)} title={selectedProject ? `${selectedProject.client?.name || ''} · ${selectedProject.site?.name || ''}` : 'Project details'} width="max-w-6xl">
        {detailLoading || !selectedProject ? <div className="p-10 text-center text-sm font-bold text-slate-500">Loading complete project record…</div> : (
          <div className="p-5 sm:p-6">
            <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2"><StatusPill status={selectedProject.status} /><span className="text-xs font-bold text-slate-500">Last site update {formatDate(selectedProject.updatedAt)}</span></div>
                <div className="mt-3 flex items-center gap-2 text-sm font-medium text-slate-600"><MapPin className="h-4 w-4 text-emerald-700" /> {selectedProject.site?.address || 'Address not recorded'}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {canEditProject && <button type="button" onClick={openEdit} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"><Pencil className="h-4 w-4" /> Edit site</button>}
              </div>
            </div>

            <div className="mt-5 flex gap-1 overflow-x-auto rounded-xl border border-slate-300 bg-slate-50 p-1">
              {DETAIL_TABS.map(tab => <button key={tab} type="button" onClick={() => setDetailTab(tab)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-extrabold transition ${detailTab === tab ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{tab}</button>)}
            </div>

            {detailTab === 'Overview' && <ProjectOverview project={selectedProject} onNavigate={navigate} />}
            {detailTab === 'Workforce' && <ProjectWorkforce project={selectedProject} onNavigate={navigate} />}
            {detailTab === 'Commercials' && <ProjectCommercials project={selectedProject} onNavigate={navigate} />}
            {detailTab === 'Payroll & costs' && <ProjectPayroll project={selectedProject} onNavigate={navigate} />}
            {detailTab === 'Documents' && <ProjectDocuments project={selectedProject} />}
            {detailTab === 'Safety' && <ProjectSafety project={selectedProject} onNavigate={navigate} />}
            {detailTab === 'Activity' && <ProjectActivity project={selectedProject} canPostUpdate={canPostUpdate} updateForm={updateForm} setUpdateForm={setUpdateForm} addProjectUpdate={addProjectUpdate} saving={saving} />}
          </div>
        )}
      </Modal>

      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit project site" width="max-w-xl">
        <form onSubmit={saveProjectDetails} className="space-y-4 p-5 sm:p-6">
          <label className="block text-xs font-extrabold text-slate-700">Project site name<input required value={editForm.name} onChange={(event) => setEditForm(form => ({ ...form, name: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label>
          <label className="block text-xs font-extrabold text-slate-700">Site address<textarea value={editForm.address} onChange={(event) => setEditForm(form => ({ ...form, address: event.target.value }))} rows="3" className="mt-1.5 w-full resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label>
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setShowEdit(false)} className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-extrabold text-slate-700">Cancel</button><button disabled={saving} className="rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60">{saving ? 'Saving…' : 'Save project details'}</button></div>
        </form>
      </Modal>
    </div>
  );
}

function ProjectOverview({ project, onNavigate }) {
  const commercial = project.commercial || {};
  const workforce = project.workforce || {};
  const payroll = project.payroll || {};
  return <div className="mt-5 space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Deployed now" value={workforce.deployedCount || 0} help={`${workforce.filledCount || 0}/${workforce.requiredCount || 0} requirement filled`} tone="green" />
      <Metric label="Latest attendance" value={workforce.attendanceRate === null || workforce.attendanceRate === undefined ? '—' : `${workforce.attendanceRate}%`} help={workforce.attendanceRecordedOn ? `Recorded ${formatDate(workforce.attendanceRecordedOn)}` : 'No attendance posted'} />
      <Metric label="PO value" value={formatMoney(commercial.totalValuePaise)} help={`${commercial.purchaseOrders?.length || 0} linked work order(s)`} tone="blue" />
      <Metric label="Pending collection" value={formatMoney(commercial.pendingCollectionPaise)} help={`${commercial.invoices?.length || 0} invoice(s) linked`} tone={commercial.pendingCollectionPaise ? 'amber' : 'default'} />
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Client billing plan" value={formatMoney(commercial.ratePlan?.clientBillingPaise)} help="Linked quotation line items" tone="blue" />
      <Metric label="Worker pay plan" value={formatMoney(commercial.ratePlan?.workerPayPaise)} help="Quoted pay for planned worker-days" />
      <Metric label="Company charge plan" value={formatMoney(commercial.ratePlan?.companyChargePaise)} help="Client billing less worker pay" tone="green" />
      <Metric label="Site payroll paid" value={formatMoney(payroll.paidPaise)} help={`${payroll.unallocatedLines || 0} line(s) awaiting site allocation`} tone={payroll.unallocatedLines ? 'amber' : 'default'} />
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-300 bg-slate-50/60 p-4">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900"><CalendarDays className="h-4 w-4 text-emerald-700" /> Project period</div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><div className="text-[10px] font-extrabold uppercase text-slate-500">Started</div><div className="mt-1 font-bold text-slate-800">{formatDate(project.startDate)}</div></div><div><div className="text-[10px] font-extrabold uppercase text-slate-500">Scheduled end</div><div className="mt-1 font-bold text-slate-800">{formatDate(project.endDate)}</div></div></div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${project.progressPercent || 0}%` }} /></div>
        <div className="mt-2 text-xs font-bold text-slate-600">{project.progressPercent === null ? 'Add a work order with dates to calculate progress.' : `${project.progressPercent}% of the scheduled period elapsed · ${project.daysRemaining >= 0 ? `${project.daysRemaining} days remaining` : `${Math.abs(project.daysRemaining)} days overdue`}`}</div>
      </div>
      <div className="rounded-2xl border border-slate-300 bg-white p-4">
        <div className="text-sm font-extrabold text-slate-900">Project controls</div>
        <div className="mt-1 text-xs font-medium text-slate-500">Use the source record for each business action; nothing is overwritten or deleted here.</div>
        <div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-xs font-extrabold text-slate-700">Workforce<span className="mt-1 block text-[10px] font-medium text-slate-500">Full deployment and attendance detail is in this record.</span></div><div className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-xs font-extrabold text-slate-700">Commercials<span className="mt-1 block text-[10px] font-medium text-slate-500">Rates, quotations, PO, invoices, receipts and collections.</span></div><div className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-xs font-extrabold text-slate-700">Payroll & costs<span className="mt-1 block text-[10px] font-medium text-slate-500">Worker payment allocation and payroll state.</span></div><div className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-3 text-xs font-extrabold text-slate-700">Safety & PPE<span className="mt-1 block text-[10px] font-medium text-slate-500">Fines, penalties and equipment movement.</span></div></div>
      </div>
    </div>
  </div>;
}

function ProjectRecordWorkspace({ project, loading, canEditProject, canPostUpdate, onBack, onEdit, onNavigate, updateForm, setUpdateForm, addProjectUpdate, saving }) {
  if (loading) {
    return <div className="rounded-[22px] border border-slate-300 bg-white px-6 py-16 text-center text-sm font-bold text-slate-500">Loading project record…</div>;
  }

  return (
    <div className="space-y-5 pb-10">
      <section className="rounded-[22px] border border-slate-300 bg-white p-5 shadow-sm sm:p-6">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"><X className="h-3.5 w-3.5" /> Back to projects</button>
        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusPill status={project.status} /><span className="text-xs font-bold text-slate-500">Updated {formatDate(project.updatedAt)}</span></div>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-950">{project.client?.name || 'Client'} · {project.site?.name || 'Project site'}</h1>
            <p className="mt-1 flex items-center gap-1 text-sm font-medium text-slate-600"><MapPin className="h-4 w-4 text-emerald-700" /> {project.site?.address || 'Address not recorded'}</p>
          </div>
          {canEditProject && <button type="button" onClick={onEdit} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"><Pencil className="h-4 w-4" /> Edit project</button>}
        </div>
      </section>

      <section aria-label="Project summary"><ProjectOverview project={project} onNavigate={onNavigate} /></section>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="rounded-[22px] border border-slate-300 bg-white p-5"><h2 className="mb-4 text-base font-black text-slate-950">Workforce on this project</h2><ProjectWorkforce project={project} onNavigate={onNavigate} /></section>
        <section className="rounded-[22px] border border-slate-300 bg-white p-5"><h2 className="mb-4 text-base font-black text-slate-950">Commercial position</h2><ProjectCommercials project={project} onNavigate={onNavigate} /></section>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="rounded-[22px] border border-slate-300 bg-white p-5"><h2 className="mb-4 text-base font-black text-slate-950">Payroll and cost record</h2><ProjectPayroll project={project} onNavigate={onNavigate} /></section>
        <section className="rounded-[22px] border border-slate-300 bg-white p-5"><h2 className="mb-4 text-base font-black text-slate-950">Safety and PPE</h2><ProjectSafety project={project} onNavigate={onNavigate} /></section>
      </div>

      <section className="rounded-[22px] border border-slate-300 bg-white p-5"><h2 className="mb-4 text-base font-black text-slate-950">Project documents</h2><ProjectDocuments project={project} /></section>
      <section className="rounded-[22px] border border-slate-300 bg-white p-5"><ProjectActivity project={project} canPostUpdate={canPostUpdate} updateForm={updateForm} setUpdateForm={setUpdateForm} addProjectUpdate={addProjectUpdate} saving={saving} /></section>
    </div>
  );
}

function ProjectWorkforce({ project }) {
  const workers = project.workforce?.workers || [];
  return <div className="mt-5 space-y-5"><div><div className="text-lg font-extrabold text-slate-950">Workforce and attendance</div><div className="text-xs font-medium text-slate-500">Every worker assignment remains linked to this project site.</div></div>
    {(project.requirements || []).length > 0 && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{project.requirements.map(requirement => <div key={requirement.id} className="rounded-2xl border border-slate-300 bg-slate-50/60 p-4"><div className="text-sm font-extrabold text-slate-900">{requirement.skillCategory}</div><div className="mt-2 text-xs font-medium text-slate-600">{requirement.headcountFilled}/{requirement.headcount} workers filled · Needed {formatDate(requirement.neededByDate)}</div><div className="mt-3 inline-flex rounded-full border border-slate-200 bg-white px-2 py-1 text-[10px] font-extrabold text-slate-600">{requirement.status}</div></div>)}</div>}
    {workers.length === 0 ? <EmptyBlock title="No workers are assigned" description="Use Assign Workers to deploy approved workers to this project site." /> : <div className="overflow-x-auto rounded-2xl border border-slate-300"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Shift</th><th className="px-4 py-3">Assignment</th><th className="px-4 py-3">Documents</th></tr></thead><tbody>{workers.map(worker => <tr key={worker.deploymentId} className="border-t border-slate-200"><td className="px-4 py-3"><div className="font-extrabold text-slate-900">{worker.name}</div><div className="mt-0.5 text-[11px] text-slate-500">{worker.employeeId} · {worker.skillCategory}</div></td><td className="px-4 py-3 font-semibold text-slate-700">{worker.shift}</td><td className="px-4 py-3"><StatusPill status={worker.status} /></td><td className="px-4 py-3 font-semibold text-slate-700">{worker.documents.length} record(s)</td></tr>)}</tbody></table></div>}</div>;
}

function ProjectCommercials({ project }) {
  const commercial = project.commercial || {};
  const ratePlan = commercial.ratePlan || {};
  const renderMoney = (value) => <span className="font-extrabold text-slate-900">{formatMoney(value)}</span>;
  return <div className="mt-5 space-y-5"><div><div className="text-lg font-extrabold text-slate-950">Commercial records</div><div className="text-xs font-medium text-slate-500">Quotation, work order, invoice, receipt, and collection status from the finance ledger.</div></div>
    <div className="grid gap-3 sm:grid-cols-3"><Metric label="PO value" value={formatMoney(commercial.totalValuePaise)} /><Metric label="Invoiced" value={formatMoney(commercial.invoicedPaise)} tone="blue" /><Metric label="Received" value={formatMoney(commercial.receivedPaise)} tone="green" /></div>
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="text-sm font-extrabold text-slate-900">Current rate plan</div>
      <div className="mt-1 text-xs font-medium text-slate-600">Client rate, worker pay, and exact company charge per worker-day. Source: {ratePlan.sourceQuotationNos?.length ? ratePlan.sourceQuotationNos.join(', ') : 'No approved or PO-linked quotation yet'}.</div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3"><Metric label="Client billing" value={formatMoney(ratePlan.clientBillingPaise)} /><Metric label="Worker pay" value={formatMoney(ratePlan.workerPayPaise)} /><Metric label="Company charge" value={formatMoney(ratePlan.companyChargePaise)} tone="green" /></div>
    </div>
    <CommercialTable title="Rate plan by trade" empty="No approved or PO-linked quotation rate plan is available." rows={ratePlan.lines || []} columns={[['Quotation', row => row.quotationNo], ['Trade / workers', row => `${row.trade} • ${row.headcount} worker(s) • ${row.durationDays} days`], ['Client rate / day', row => renderMoney(row.clientRatePerDayPaise)], ['Worker pay / day', row => renderMoney(row.workerRatePerDayPaise)], ['Company charge / day', row => renderMoney(row.companyChargePerDayPaise)]]} />
    <CommercialTable title="Quotation register" empty="No quotation is linked to this site." rows={commercial.quotations || []} columns={[['Number', row => row.quotationNo], ['Status', row => row.status], ['Value', row => renderMoney(row.grandTotalPaise)], ['Valid until', row => formatDate(row.validUntil)]]} />
    <CommercialTable title="Work orders" empty="No work order is linked to this site." rows={commercial.purchaseOrders || []} columns={[['Number', row => row.poNumber], ['Status', row => row.status], ['Value', row => renderMoney(row.totalValuePaise)], ['Period', row => `${formatDate(row.startDate)} – ${formatDate(row.endDate)}`]]} />
    <CommercialTable title="Invoices and collections" empty="No invoice is linked through a work order." rows={commercial.invoices || []} columns={[['Invoice', row => row.invoiceNo], ['Status', row => row.status], ['Invoice value', row => renderMoney(row.totalPaise)], ['Outstanding', row => renderMoney(row.pendingPaise)]]} />
    <ProjectCommercialDetail commercial={commercial} />
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900"><strong>Record protection:</strong> Commercial records are not deleted from Project 360. Amend, cancel, or close the original quotation / work order so billing history stays auditable.</div>
  </div>;
}

function CommercialTable({ title, empty, rows, columns }) {
  return <div className="overflow-x-auto rounded-2xl border border-slate-300"><div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-extrabold text-slate-900">{title}</div>{rows.length === 0 ? <div className="px-4 py-7 text-center text-xs font-medium text-slate-500">{empty}</div> : <table className="min-w-full text-left text-xs"><thead className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500"><tr>{columns.map(([label]) => <th key={label} className="px-4 py-3">{label}</th>)}</tr></thead><tbody>{rows.map((row, index) => <tr key={row.id || index} className="border-t border-slate-200">{columns.map(([label, render]) => <td key={label} className="px-4 py-3 font-medium text-slate-700">{render(row)}</td>)}</tr>)}</tbody></table>}</div>;
}

function CommercialDetailCard({ title, children }) {
  return <section className="rounded-2xl border border-slate-300 bg-white p-4"><div className="mb-4 text-sm font-extrabold text-slate-950">{title}</div>{children}</section>;
}

function DateValue({ label, value }) {
  return <div><div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-xs font-bold text-slate-800">{formatDate(value)}</div></div>;
}

function ProjectCommercialDetail({ commercial }) {
  const quotations = commercial.quotations || [];
  const orders = commercial.purchaseOrders || [];
  const invoices = commercial.invoices || [];
  return <div className="space-y-4">
    <div className="pt-1 text-lg font-extrabold text-slate-950">Full commercial record</div>
    {quotations.map(quote => <CommercialDetailCard key={quote.id} title={`Quotation ${quote.quotationNo}`}><div className="flex flex-wrap items-center justify-between gap-2"><StatusPill status={quote.status} /><span className="text-xs font-bold text-slate-900">Version {quote.versionNum}</span></div><div className="mt-4 grid gap-3 sm:grid-cols-4"><DateValue label="Created" value={quote.createdAt} /><DateValue label="Last updated" value={quote.updatedAt} /><DateValue label="Valid until" value={quote.validUntil} /><DateValue label="Follow-up date" value={quote.followUpDate} /></div><div className="mt-4 grid gap-3 sm:grid-cols-5"><Metric label="Subtotal" value={formatMoney(quote.subtotalPaise)} /><Metric label="CGST" value={formatMoney(quote.cgstPaise)} /><Metric label="SGST" value={formatMoney(quote.sgstPaise)} /><Metric label="IGST" value={formatMoney(quote.igstPaise)} /><Metric label="Quoted total" value={formatMoney(quote.grandTotalPaise)} tone="green" /></div>{quote.termsTemplate && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><strong className="text-slate-800">Terms:</strong> {quote.termsTemplate}</div>}{quote.rejectionReason && <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs text-rose-700"><strong>Rejection reason:</strong> {quote.rejectionReason}</div>}<CommercialTable title="Quoted worker rates" empty="No line item is recorded." rows={quote.lineItems || []} columns={[['Trade', row => row.trade], ['Workers', row => row.headcount], ['Days', row => row.durationDays], ['Client rate/day', row => formatMoney(row.clientRatePerDayPaise)], ['Worker pay/day', row => formatMoney(row.workerRatePerDayPaise)], ['Company charge/day', row => formatMoney(row.companyChargePerDayPaise)], ['Line total', row => formatMoney(row.amountPaise)]]} /></CommercialDetailCard>)}
    {orders.map(order => <CommercialDetailCard key={order.id} title={`Work order ${order.poNumber}`}><div className="flex flex-wrap items-center justify-between gap-2"><StatusPill status={order.status} /><span className="text-xs font-bold text-slate-800">Linked quote: {order.quotationNo || 'Not linked'}</span></div><div className="mt-4 grid gap-3 sm:grid-cols-4"><DateValue label="PO created" value={order.createdAt} /><DateValue label="PO last updated" value={order.updatedAt} /><DateValue label="Contract start" value={order.startDate} /><DateValue label="Contract end" value={order.endDate} /></div><div className="mt-4 grid gap-3 sm:grid-cols-2"><Metric label="Total PO value" value={formatMoney(order.totalValuePaise)} tone="blue" /><Metric label="Consumed value" value={formatMoney(order.consumedValuePaise)} /></div>{order.closeReason && <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><strong className="text-slate-800">Close reason:</strong> {order.closeReason}</div>}{order.amendments?.length > 0 && <div className="mt-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-600"><strong className="text-slate-800">Amendments:</strong> {order.amendments.length} recorded amendment(s).</div>}{order.lines?.length > 0 && <div className="mt-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-600"><strong className="text-slate-800">PO line data:</strong> {order.lines.map((line, index) => <div key={index} className="mt-2 border-t border-slate-100 pt-2">{line.trade || line.description || `Line ${index + 1}`} · {line.headcount || line.quantity || 0} worker/item(s) · {line.durationDays || '—'} day(s) · client {formatMoney(line.ratePerDayPaise || line.rate || 0)} · worker {formatMoney(line.workerRatePerDayPaise || 0)}</div>)}</div>}</CommercialDetailCard>)}
    {invoices.map(invoice => <CommercialDetailCard key={invoice.id} title={`Invoice ${invoice.invoiceNo}`}><div className="flex flex-wrap items-center justify-between gap-2"><StatusPill status={invoice.status} /><span className="text-xs font-bold text-slate-800">Payment reference: {invoice.paymentReference || 'Not recorded'}</span></div><div className="mt-4 grid gap-3 sm:grid-cols-4"><DateValue label="Invoice date" value={invoice.date} /><DateValue label="Due date" value={invoice.dueDate} /><DateValue label="Paid date" value={invoice.paidDate} /><DateValue label="Record updated" value={invoice.updatedAt} /></div><div className="mt-4 grid gap-3 sm:grid-cols-4"><Metric label="Invoice total" value={formatMoney(invoice.totalPaise)} tone="blue" /><Metric label="Received" value={formatMoney(invoice.paidAmountPaise)} tone="green" /><Metric label="Outstanding" value={formatMoney(invoice.pendingPaise)} tone={invoice.pendingPaise ? 'amber' : 'default'} /><Metric label="Penalty deductions" value={formatMoney(invoice.penaltyDeductionsPaise)} /></div><div className="mt-4 grid gap-3 sm:grid-cols-4 text-xs"><div><strong>Billable workers:</strong> {invoice.workerCount}</div><div><strong>Days worked:</strong> {invoice.daysWorked}</div><div><strong>Client rate/day:</strong> {formatMoney(invoice.ratePerDayPaise)}</div><div><strong>Billing month:</strong> {invoice.month || 'Not recorded'}</div></div>{invoice.description && <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{invoice.description}</div>}<CommercialTable title="Receipts received" empty="No client receipt is linked to this invoice." rows={invoice.receipts || []} columns={[['Receipt', row => row.receiptNo], ['Received on', row => formatDate(row.date)], ['Amount', row => formatMoney(row.amountPaise)], ['TDS', row => formatMoney((row.tdsDeductedPaise || 0) + (row.gstTdsDeductedPaise || 0))], ['Mode', row => row.paymentMode], ['Reference', row => row.referenceNo || '—'], ['Reversal', row => row.isReversed ? 'Reversed' : 'No']]} /></CommercialDetailCard>)}
  </div>;
}

function ProjectPayroll({ project }) {
  const payroll = project.payroll || {};
  const records = payroll.records || [];
  return <div className="mt-5 space-y-5">
    <div><div className="text-lg font-extrabold text-slate-950">Worker payroll and payment</div><div className="text-xs font-medium text-slate-500">Payroll is allocated to this project only from attendance posted at this site for the payroll month.</div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Allocated gross pay" value={formatMoney(payroll.grossPaise)} help="Attendance-based site allocation" /><Metric label="Allocated net pay" value={formatMoney(payroll.netPaise)} help="After payroll deductions" /><Metric label="Paid" value={formatMoney(payroll.paidPaise)} help="Payment completed" tone="green" /><Metric label="Pending payment" value={formatMoney(payroll.pendingPaise)} help={`${payroll.unallocatedLines || 0} line(s) need attendance allocation`} tone={payroll.pendingPaise || payroll.unallocatedLines ? 'amber' : 'default'} /></div>
    <CommercialTable title="Payroll records for assigned workers" empty="No payroll record is available for workers assigned to this project." rows={records} columns={[['Month', row => row.month], ['Worker', row => <><div className="font-extrabold text-slate-900">{row.workerName}</div><div className="text-[10px] text-slate-500">{row.employeeId || 'No employee ID'}</div></>], ['Attendance at this site', row => row.allocationMethod === 'SITE_ATTENDANCE' ? `${row.allocatedDays} of ${row.daysWorked} paid day(s)` : 'Attendance not posted'], ['Site net pay', row => formatMoney(row.siteAllocatedNetPaise)], ['Payment', row => <><StatusPill status={row.status} /><div className="mt-1 text-[10px] text-slate-500">{row.paymentReference || row.failureReason || (row.paidAt ? `Paid ${formatDate(row.paidAt)}` : 'No payment reference')}</div></>]]} />
    {payroll.unallocatedLines > 0 && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-medium text-amber-900"><strong>Allocation check needed:</strong> {payroll.unallocatedLines} payroll record(s) belong to workers assigned here but have no matching attendance at this site for that payroll month. They remain visible, but are excluded from project cost totals until attendance is posted.</div>}
  </div>;
}

function ProjectSafety({ project }) {
  const safety = project.safety || {};
  const workerName = (workerId) => project.workforce?.workers?.find(worker => worker.workerId === workerId)?.name || 'Site / vehicle record';
  return <div className="mt-5 space-y-5">
    <div><div className="text-lg font-extrabold text-slate-950">Safety, fines and PPE</div><div className="text-xs font-medium text-slate-500">Project-specific safety records, client penalties, and equipment issued from stock.</div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Metric label="Open safety items" value={safety.openCount || 0} help="Requires follow-up" tone={safety.openCount ? 'amber' : 'default'} /><Metric label="Safety fines" value={formatMoney(safety.totalFinePaise)} help="Worker or vehicle fine records" /><Metric label="Client penalties" value={formatMoney(safety.clientPenaltyTotalPaise)} help="Recorded against this site" tone={safety.clientPenaltyTotalPaise ? 'amber' : 'default'} /><Metric label="PPE on issue" value={Math.max(0, (safety.ppeIssued || 0) - (safety.ppeReturned || 0))} help={`${safety.ppeIssued || 0} issued · ${safety.ppeReturned || 0} returned`} tone="green" /></div>
    <CommercialTable title="Safety register" empty="No safety instruction, incident, or fine is recorded for this project." rows={safety.records || []} columns={[['Record', row => <><div className="font-extrabold text-slate-900">{row.recordNo}</div><div className="text-[10px] text-slate-500">{row.recordType} · {row.category}</div></>], ['Subject', row => row.vehicleRegistration || workerName(row.workerId)], ['Item', row => row.title], ['Status', row => <><StatusPill status={row.status} /><div className="mt-1 text-[10px] text-slate-500">{row.severity} · Due {formatDate(row.dueDate)}</div></>], ['Fine', row => `${formatMoney(row.fineAmountPaise)} · ${row.fineStatus}`]]} />
    <CommercialTable title="PPE movement" empty="No PPE movement is recorded for this project site." rows={safety.ppe || []} columns={[['Date', row => formatDate(row.date)], ['Equipment', row => row.itemName], ['Worker', row => workerName(row.workerId)], ['Movement', row => row.type], ['Quantity', row => row.quantity], ['Notes', row => row.notes || '—']]} />
    <CommercialTable title="Client penalty register" empty="No client penalty is recorded for this project." rows={safety.clientPenalties || []} columns={[['Date', row => formatDate(row.incidentDate)], ['Category', row => row.category], ['Description', row => row.description], ['Amount', row => formatMoney(row.amountPaise)], ['Status', row => row.status]]} />
  </div>;
}

function ProjectDocuments({ project }) {
  const documents = project.documents || [];
  return <div className="mt-5"><div className="mb-4"><div className="text-lg font-extrabold text-slate-950">Worker documents on this project</div><div className="text-xs font-medium text-slate-500">Only documents attached to workers assigned at this project site are listed.</div></div>{documents.length === 0 ? <EmptyBlock title="No worker documents are available" description="Upload worker documents during onboarding; they will appear here once the worker is assigned." /> : <div className="overflow-x-auto rounded-2xl border border-slate-300"><table className="min-w-full text-left text-xs"><thead className="bg-slate-50 text-[10px] font-extrabold uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Document</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Expiry</th><th className="px-4 py-3">File</th></tr></thead><tbody>{documents.map(document => <tr key={document.id} className="border-t border-slate-200"><td className="px-4 py-3"><div className="font-extrabold text-slate-900">{document.workerName}</div><div className="text-[11px] text-slate-500">{document.employeeId}</div></td><td className="px-4 py-3 font-semibold text-slate-700">{document.type}</td><td className="px-4 py-3"><StatusPill status={document.status} /></td><td className="px-4 py-3 font-medium text-slate-600">{formatDate(document.expiryDate)}</td><td className="px-4 py-3">{document.fileUrl ? <a href={document.fileUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-extrabold text-emerald-700 hover:underline"><FolderOpen className="h-3.5 w-3.5" /> Open</a> : <span className="text-slate-400">No file</span>}</td></tr>)}</tbody></table></div>}</div>;
}

function ProjectActivity({ project, canPostUpdate, updateForm, setUpdateForm, addProjectUpdate, saving }) {
  const timeline = project.timeline || [];
  return <div className="mt-5 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]"><div><div className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-950"><History className="h-5 w-5 text-emerald-700" /> Project activity</div>{timeline.length === 0 ? <EmptyBlock title="No project updates recorded" description="Record the first operational update to create a permanent audit trail." /> : <div className="space-y-3">{timeline.map(item => <div key={item.id} className="rounded-2xl border border-slate-300 bg-white p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-extrabold text-slate-600">{item.category}</span><span className="text-[11px] font-medium text-slate-500">{formatDate(item.createdAt)}</span></div><div className="mt-3 text-sm font-semibold text-slate-800">{item.note}</div><div className="mt-2 text-xs font-medium text-slate-500">{item.userName}{item.userRole ? ` · ${item.userRole}` : ''}</div></div>)}</div>}</div><div className="h-fit rounded-2xl border border-slate-300 bg-slate-50/70 p-4"><div className="flex items-center gap-2 text-sm font-extrabold text-slate-900"><Plus className="h-4 w-4 text-emerald-700" /> Record operational update</div><p className="mt-1 text-xs font-medium text-slate-500">Updates are permanent audit records. Do not use this for confidential personal data.</p>{canPostUpdate ? <form onSubmit={addProjectUpdate} className="mt-4 space-y-3"><select value={updateForm.category} onChange={(event) => setUpdateForm(form => ({ ...form, category: event.target.value }))} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700"><option value="OPERATIONS">Operations</option><option value="ATTENDANCE">Attendance</option><option value="CLIENT">Client communication</option><option value="COMMERCIAL">Commercial</option><option value="SAFETY">Safety</option></select><textarea required minLength="3" maxLength="1000" rows="5" value={updateForm.note} onChange={(event) => setUpdateForm(form => ({ ...form, note: event.target.value }))} placeholder="Describe the verified operational update…" className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium outline-none placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /><button disabled={saving} className="w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-60">{saving ? 'Recording…' : 'Record update'}</button></form> : <div className="mt-4 rounded-xl border border-slate-300 bg-white px-3 py-4 text-xs font-medium text-slate-600">Your access is read-only. Contact the project owner, HR, supervisor, or accounts team to add an update.</div>}</div></div>;
}
