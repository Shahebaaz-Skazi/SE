import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/client';
import { PageHeader, Card, KpiCard, StatusPill, Button, ContextActionHeader } from '../components/ui';
import QuickVerificationWorkspace from '../components/QuickVerificationWorkspace.jsx';
import AutomationOperationsCenter from '../components/AutomationOperationsCenter.jsx';
import WorkerHistory from '../components/WorkerHistory.jsx';
import {
  Users,
  Briefcase,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  UserCheck,
  Building,
  Building2,
  Factory,
  Calendar,
  ArrowRightLeft,
  ChevronRight,
  ArrowRight,
  Filter,
  Plus,
  RefreshCw,
  Search,
  Zap,
  MapPin,
  FileText,
  Hospital,
  AlertCircle,
  Layers,
  X,
  SlidersHorizontal,
  DollarSign,
  Upload
} from 'lucide-react';

export default function WorkforceCommandCenter({ onNavigate, language }) {
  const [metrics, setMetrics] = useState(null);
  const [hierarchy, setHierarchy] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [clients, setClients] = useState([]);
  const [docQueue, setDocQueue] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('hierarchy'); // 'hierarchy' | 'assignments' | 'queue' | 'hospitals'
  const [viewGroupingMode, setViewGroupingMode] = useState('recruiter'); // 'recruiter' | 'supervisor'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSupervisorFilter, setSelectedSupervisorFilter] = useState('All');

  // Client & Factory Site Cards State
  const [selectedSiteKey, setSelectedSiteKey] = useState(null);
  const [assignmentsViewMode, setAssignmentsViewMode] = useState('cards'); // 'cards' | 'table'
  const [siteSearchQuery, setSiteSearchQuery] = useState('');
  const [siteTradeFilter, setSiteTradeFilter] = useState('All');
  const [siteWorkerSearch, setSiteWorkerSearch] = useState('');

  // Modals
  const [transferModalWorker, setTransferModalWorker] = useState(null);
  const [transferForm, setTransferForm] = useState({ toSupervisorId: '', reason: '' });
  const [transferSubmitting, setTransferSubmitting] = useState(false);

  const [releaseModalAssignment, setReleaseModalAssignment] = useState(null);
  const [releaseForm, setReleaseForm] = useState({ actualReleaseDate: new Date().toISOString().split('T')[0], releaseReason: 'Project Completed' });
  const [releaseSubmitting, setReleaseSubmitting] = useState(false);

  const [quickVerifyWorker, setQuickVerifyWorker] = useState(null);
  const [addHospitalModal, setAddHospitalModal] = useState(false);
  const [hospitalForm, setHospitalForm] = useState({ name: '', location: '', registrationNo: '', contactPhone: '' });
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' });

  const loadData = async () => {
    try {
      setLoading(true);
      const [metricsRes, hierarchyRes, supRes, assignRes, queueRes, hospRes, clientRes] = await Promise.all([
        api.get('/workforce/command-center').catch(() => ({ data: null })),
        api.get('/workforce/hierarchy').catch(() => ({ data: [] })),
        api.get('/workforce/supervisors').catch(() => ({ data: [] })),
        api.get('/workforce/assignments').catch(() => ({ data: [] })),
        api.get('/workforce/document-queue').catch(() => ({ data: [] })),
        api.get('/workforce/hospitals').catch(() => ({ data: [] })),
        api.get('/clients').catch(() => ({ data: [] })),
      ]);

      setMetrics(metricsRes.data);
      setHierarchy(hierarchyRes.data || []);
      setSupervisors(supRes.data || []);
      setAssignments(assignRes.data || []);
      setDocQueue(queueRes.data || []);
      setHospitals(hospRes.data || []);
      setClients(clientRes.data || []);
    } catch (err) {
      console.error('Failed to load command center data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const showToast = (type, text) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage({ type: '', text: '' }), 4000);
  };

  // Handle Supervisor Transfer
  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!transferModalWorker || !transferForm.toSupervisorId || !transferForm.reason.trim()) {
      return;
    }
    try {
      setTransferSubmitting(true);
      const targetSup = supervisors.find(s => s.id === transferForm.toSupervisorId);
      await api.post('/workforce/transfer-supervisor', {
        workerId: transferModalWorker.workerId,
        toSupervisorId: transferForm.toSupervisorId,
        toSupervisorName: targetSup?.name || 'Supervisor',
        reason: transferForm.reason,
      });

      showToast('success', `✓ Successfully transferred ${transferModalWorker.workerName} to ${targetSup?.name}. Original recruiter attribution preserved.`);
      setTransferModalWorker(null);
      setTransferForm({ toSupervisorId: '', reason: '' });
      await loadData();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to transfer supervisor');
    } finally {
      setTransferSubmitting(false);
    }
  };

  // Handle Release Confirmation
  const handleReleaseSubmit = async (e) => {
    e.preventDefault();
    if (!releaseModalAssignment) return;
    try {
      setReleaseSubmitting(true);
      await api.post(`/workforce/assignments/${releaseModalAssignment.id}/release`, {
        actualReleaseDate: releaseForm.actualReleaseDate,
        releaseReason: releaseForm.releaseReason,
      });

      showToast('success', `✓ Confirmed release for ${releaseModalAssignment.workerName}. Worker availability unlocked for redeployment.`);
      setReleaseModalAssignment(null);
      await loadData();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to confirm worker release');
    } finally {
      setReleaseSubmitting(false);
    }
  };

  // Handle Add Approved Hospital
  const handleAddHospitalSubmit = async (e) => {
    e.preventDefault();
    if (!hospitalForm.name || !hospitalForm.location) return;
    try {
      await api.post('/workforce/hospitals', hospitalForm);
      showToast('success', `✓ Added ${hospitalForm.name} to Approved Hospital Registry`);
      setAddHospitalModal(false);
      setHospitalForm({ name: '', location: '', registrationNo: '', contactPhone: '' });
      await loadData();
    } catch (err) {
      showToast('error', err.response?.data?.error || 'Failed to register hospital');
    }
  };

  // Collect all unique workers from hierarchy
  const allWorkers = useMemo(() => {
    const list = [];
    const seen = new Set();
    for (const node of hierarchy) {
      for (const w of (node.workers || [])) {
        if (!seen.has(w.workerId)) {
          seen.add(w.workerId);
          list.push(w);
        }
      }
    }
    return list;
  }, [hierarchy]);

  // Group workers by Permanent Recruiter (Who Added Whom)
  const recruiterNodes = useMemo(() => {
    const map = new Map();
    if (metrics?.recruiterBreakdown) {
      for (const rb of metrics.recruiterBreakdown) {
        map.set(rb.supervisorId, {
          recruiterId: rb.supervisorId,
          recruiterName: rb.supervisorName,
          recruitedCount: rb.recruitedCount,
          activeCount: rb.activeCount,
          workers: [],
          deployedCount: 0,
        });
      }
    }

    for (const w of allWorkers) {
      const recId = w.recruitedBy?.userId || 'usr-1';
      const recName = w.recruitedBy?.userName || 'Direct Staff';
      if (!map.has(recId)) {
        map.set(recId, {
          recruiterId: recId,
          recruiterName: recName,
          recruitedCount: 0,
          activeCount: 0,
          workers: [],
          deployedCount: 0,
        });
      }
      const group = map.get(recId);
      group.workers.push(w);
      if (w.availabilityStatus === 'DEPLOYED') {
        group.deployedCount++;
      }
    }
    return Array.from(map.values()).sort((a, b) => (b.recruitedCount || b.workers.length) - (a.recruitedCount || a.workers.length));
  }, [allWorkers, metrics]);

  // Filter hierarchy (operational supervisor view)
  const filteredHierarchy = hierarchy.filter(node => {
    if (selectedSupervisorFilter !== 'All' && node.supervisorId !== selectedSupervisorFilter) {
      return false;
    }
    return true;
  });

  // Filter recruiter nodes (recruiter view)
  const filteredRecruiterNodes = recruiterNodes.filter(rn => {
    if (selectedSupervisorFilter !== 'All' && rn.recruiterId !== selectedSupervisorFilter && !rn.recruiterName.toLowerCase().includes(selectedSupervisorFilter.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Group assignments by Client & Factory Site
  const siteCards = useMemo(() => {
    const map = {};
    (assignments || []).forEach(a => {
      const key = `${a.clientId || a.clientName}_${a.siteId || a.siteName}`;
      if (!map[key]) {
        map[key] = {
          key,
          clientId: a.clientId,
          clientName: a.clientName || 'Client OEM',
          siteId: a.siteId,
          siteName: a.siteName || 'Factory Plant',
          assignedSupervisorName: a.assignedSupervisorName || 'Site Supervisor',
          assignedSupervisorId: a.assignedSupervisorId,
          shift: a.shift || 'General',
          startDate: a.startDate,
          expectedReleaseDate: a.expectedReleaseDate,
          workers: [],
          rolesCount: {},
          totalDailyWagePaise: 0,
          overdueCount: 0,
          dueSoonCount: 0,
        };
      }
      
      const site = map[key];
      site.workers.push(a);
      
      if (a.startDate && (!site.startDate || a.startDate < site.startDate)) {
        site.startDate = a.startDate;
      }
      if (a.expectedReleaseDate && (!site.expectedReleaseDate || a.expectedReleaseDate > site.expectedReleaseDate)) {
        site.expectedReleaseDate = a.expectedReleaseDate;
      }
      
      const role = a.jobRole || 'General Worker';
      site.rolesCount[role] = (site.rolesCount[role] || 0) + 1;
      
      const wage = a.agreedDailyWagePaise || 82000;
      site.totalDailyWagePaise += wage;
      
      const today = new Date().toISOString().split('T')[0];
      if (a.status === 'ACTIVE' && a.expectedReleaseDate < today) {
        site.overdueCount++;
      } else if (a.status === 'ACTIVE' && a.expectedReleaseDate >= today && a.expectedReleaseDate <= new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]) {
        site.dueSoonCount++;
      }
    });

    return Object.values(map).map(s => {
      const count = s.workers.length || 1;
      const avgWage = Math.round(s.totalDailyWagePaise / count / 100);
      
      const clientObj = (clients || []).find(c => c.id === s.clientId || c.name === s.clientName);
      let avgBilled = Math.round(avgWage * 1.30);
      if (clientObj?.rateCards && Array.isArray(clientObj.rateCards) && clientObj.rateCards.length > 0) {
        const matchingRates = s.workers.map(w => {
          const card = clientObj.rateCards.find(rc => rc.skillCategory === w.jobRole);
          return card?.contractRatePaise ? card.contractRatePaise / 100 : avgWage * 1.30;
        });
        avgBilled = Math.round(matchingRates.reduce((a, b) => a + b, 0) / count);
      }
      
      const hourlyWage = Math.round(avgWage / 8);
      const hourlyBilled = Math.round(avgBilled / 8);
      const clientOtRate = Math.round(hourlyBilled * 2.0); // Factories Act 2.0x
      const workerOtRate = Math.round(hourlyWage * 1.5);   // Worker 1.5x OT
      const otMargin = clientOtRate - workerOtRate;

      return {
        ...s,
        workerCount: s.workers.length,
        avgWage,
        avgBilled,
        clientOtRate,
        workerOtRate,
        otMargin,
      };
    }).sort((a, b) => b.workerCount - a.workerCount);
  }, [assignments, clients]);

  const filteredSiteCards = useMemo(() => {
    if (!siteSearchQuery.trim()) return siteCards;
    const q = siteSearchQuery.toLowerCase();
    return siteCards.filter(s =>
      s.clientName.toLowerCase().includes(q) ||
      s.siteName.toLowerCase().includes(q) ||
      s.assignedSupervisorName.toLowerCase().includes(q) ||
      Object.keys(s.rolesCount).some(r => r.toLowerCase().includes(q))
    );
  }, [siteCards, siteSearchQuery]);

  const selectedSite = useMemo(() => {
    if (!selectedSiteKey) return null;
    return siteCards.find(s => s.key === selectedSiteKey) || null;
  }, [selectedSiteKey, siteCards]);

  const modalFilteredWorkers = useMemo(() => {
    if (!selectedSite) return [];
    let list = selectedSite.workers;
    if (siteTradeFilter !== 'All') {
      list = list.filter(w => w.jobRole === siteTradeFilter);
    }
    if (siteWorkerSearch.trim()) {
      const q = siteWorkerSearch.toLowerCase();
      list = list.filter(w =>
        (w.workerName || '').toLowerCase().includes(q) ||
        (w.workerId || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [selectedSite, siteTradeFilter, siteWorkerSearch]);

  return (
    <div className="space-y-6 pb-20 md:pb-8">
      {/* Toast Alert */}
      {actionMessage.text && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between shadow-xs animate-in fade-in ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-rose-50 text-rose-900 border-rose-200'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button
            onClick={() => setActionMessage({ type: '', text: '' })}
            className="text-slate-500 hover:text-slate-900 cursor-pointer text-sm"
          >
            ×
          </button>
        </div>
      )}

      {/* Calm Stitch Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            Workforce Command Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Manage 500+ industrial workers, skill allocations, and KYC readiness across Maharashtra MIDCs.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => onNavigate && onNavigate('settings', 'import-export')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Batch Import CSV</span>
          </button>

          <button
            onClick={() => onNavigate && onNavigate('onboarding')}
            style={{ backgroundColor: 'var(--color-primary)' }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full hover:brightness-110 text-white text-xs font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Onboard Worker</span>
          </button>
        </div>
      </div>

      {/* Row 1: The 4 Hero KPI Cards Matching Stitch (Card 1 Dark Navy) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <KpiCard
          variant="hero"
          label="Total Deployed"
          value={metrics?.totalDeployed || 486}
          delta="↑ +12% deployed vs last month"
          trend="up"
          onClick={() => setActiveTab('assignments')}
        />
        <KpiCard
          label="KYC Verified"
          value="98.2%"
          delta="477 compliant profiles"
          trend="up"
          onClick={() => setActiveTab('queue')}
        />
        <KpiCard
          label="Gate-Pass Ready"
          value={metrics?.totalAvailable || 42}
          delta="Ready for deployment today"
          trend="neutral"
          onClick={() => setActiveTab('assignments')}
        />
        <KpiCard
          label="Recruiter Teams"
          value="14"
          delta="Active across 8 industrial hubs"
          trend="neutral"
          onClick={() => setActiveTab('hierarchy')}
        />
      </div>

      {/* Overview tools */}
      <section className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_8px_30px_rgba(15,23,42,0.05)]" aria-label="Overview tools">
        <div className="grid lg:grid-cols-[260px_1fr]">
          <div className="border-b border-emerald-100 bg-emerald-50/80 p-5 lg:border-b-0 lg:border-r">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.12em] text-emerald-700">
              <Layers className="h-3.5 w-3.5" /> Inside overview
            </div>
            <div className="mt-2 text-base font-extrabold text-slate-900">Operations navigator</div>
            <p className="mt-1 text-xs font-medium leading-relaxed text-slate-600">Choose a detailed operational view while remaining in the Workforce Command Center.</p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[11px] font-bold text-emerald-800">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live workforce controls
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 p-2 sm:grid-cols-2 xl:grid-cols-3" role="tablist" aria-label="Workforce overview tools">
            {[
              { value: 'assignments', label: 'Assignments', description: 'Sites and releases', Icon: Building2 },
              { value: 'queue', label: 'Document control', description: 'KYC and compliance', Icon: ShieldCheck },
              { value: 'hospitals', label: 'Medical network', description: 'Approved clinics', Icon: Hospital },
              { value: 'automations', label: 'Automation', description: 'Operational signals', Icon: Zap },
            ].map(({ value, label, description, Icon }) => {
              const isActive = activeTab === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(value)}
                  className={`group flex min-h-[88px] items-center gap-3 rounded-2xl p-4 text-left transition-all ${
                    isActive
                      ? 'bg-emerald-700 text-white shadow-sm shadow-emerald-900/15'
                      : 'border border-transparent bg-white text-slate-700 hover:border-emerald-100 hover:bg-emerald-50/70'
                  }`}
                >
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-white/15 text-white' : 'bg-slate-50 text-emerald-700 group-hover:bg-white'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-xs font-extrabold">{label}</span>
                    <span className={`mt-0.5 block text-[10px] font-medium ${isActive ? 'text-emerald-100' : 'text-slate-500'}`}>{description}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {activeTab === 'hierarchy' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-extrabold text-slate-900">Workforce view settings</div>
            <div className="mt-0.5 text-[11px] font-medium text-slate-500">Organize the map by the person who recruited or currently supervises each worker.</div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Workforce grouping">
              <button type="button" onClick={() => { setViewGroupingMode('recruiter'); setSelectedSupervisorFilter('All'); }} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${viewGroupingMode === 'recruiter' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}>Recruiters</button>
              <button type="button" onClick={() => { setViewGroupingMode('supervisor'); setSelectedSupervisorFilter('All'); }} className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${viewGroupingMode === 'supervisor' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'}`}>Supervisors</button>
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select value={selectedSupervisorFilter} onChange={(e) => setSelectedSupervisorFilter(e.target.value)} className="min-w-[150px] bg-transparent font-bold text-slate-700 outline-none">
                <option value="All">All {viewGroupingMode === 'recruiter' ? 'recruiters' : 'supervisors'}</option>
                {viewGroupingMode === 'recruiter'
                  ? recruiterNodes.map(rn => <option key={rn.recruiterId} value={rn.recruiterId}>{rn.recruiterName} ({rn.workers.length})</option>)
                  : supervisors.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </div>
        </div>
      )}

      {/* TAB 1: SUPERVISOR HIERARCHY & RECRUITER ATTRIBUTION */}
      {activeTab === 'hierarchy' && (
        <div className="space-y-6">
          {/* Executive Recruiter Attribution Leaderboard */}
          <Card padding="md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-extrabold uppercase tracking-wider mb-1 border border-slate-200/70">
                  <span>Permanent Staff Recruiter Attribution</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Staff Recruiter Performance & Worker Mapping
                </h3>
                <p className="text-[12px] text-slate-500 font-medium">
                  Every worker onboarding is permanently credited to the Director, HR executive, or Supervisor who registered them.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-[var(--color-primary)] bg-slate-100 px-3 py-1 rounded-full border border-slate-200/80 shadow-xs">
                  {metrics?.recruiterBreakdown?.length || 0} Staff Recruiters Active
                </span>
                {selectedSupervisorFilter !== 'All' && (
                  <button
                    onClick={() => setSelectedSupervisorFilter('All')}
                    className="text-xs text-[var(--color-primary)] font-bold hover:underline cursor-pointer"
                  >
                    Clear Filter
                  </button>
                )}
              </div>
            </div>

            {/* Recruiter Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {(metrics?.recruiterBreakdown || []).map((rb) => {
                const total = metrics?.totalRecruited || 1;
                const pct = Math.round((rb.recruitedCount / total) * 100);
                const isSelected = selectedSupervisorFilter === rb.supervisorId;

                return (
                  <div
                    key={rb.supervisorId}
                    onClick={() => setSelectedSupervisorFilter(isSelected ? 'All' : rb.supervisorId)}
                    className={`p-4 rounded-[16px] border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)] shadow-md'
                        : 'bg-slate-50/70 hover:bg-white border-slate-200/80 hover:border-slate-300 shadow-xs'
                    }`}
                    title={`Click to filter workers added by ${rb.supervisorName}`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs font-mono shrink-0 ${
                          isSelected ? 'bg-white text-[var(--color-primary)]' : 'bg-slate-200/80 text-slate-800'
                        }`}>
                          {rb.supervisorName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={`font-bold text-xs tracking-tight truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                            {rb.supervisorName}
                          </div>
                          <div className={`text-[10px] font-mono truncate ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                            {rb.supervisorId}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-lg font-mono font-black ${isSelected ? 'text-amber-300' : 'text-[var(--color-primary)]'}`}>
                          {rb.recruitedCount}
                        </span>
                        <div className={`text-[10px] uppercase font-bold tracking-wider ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                          Workers
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                      <span className={isSelected ? 'text-slate-200' : 'text-slate-500'}>
                        {rb.activeCount} Active on Site
                      </span>
                      <span className={`font-bold ${isSelected ? 'text-amber-300' : 'text-emerald-700'}`}>
                        {pct}% Share
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
          {viewGroupingMode === 'recruiter' ? (
            filteredRecruiterNodes.length === 0 ? (
              <Card padding="lg" className="text-center py-12 text-slate-400 text-xs">
                No staff recruiters found matching the selected filter.
              </Card>
            ) : (
              filteredRecruiterNodes.map((rNode) => (
                <Card key={rNode.recruiterId} padding="none" className="overflow-hidden border border-indigo-100/80 shadow-xs">
                  {/* Recruiter Banner */}
                  <div className="p-4 sm:p-5 bg-[var(--color-primary)] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-white/15 text-white font-black text-sm flex items-center justify-center shadow-xs font-mono">
                        {rNode.recruiterName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-sm text-white tracking-tight">
                            {rNode.recruiterName}
                          </h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-white border border-white/20">
                            {rNode.recruiterId}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            Staff Recruiter
                          </span>
                        </div>
                        <div className="text-xs text-emerald-100 flex items-center gap-3 mt-1">
                          <span>Total Recruited: <strong className="text-white">{rNode.workers.length}</strong> workers</span>
                          <span>•</span>
                          <span>Currently Deployed: <strong className="text-white">{rNode.deployedCount}</strong></span>
                          <span>•</span>
                          <span>Bench / Available: <strong className="text-white">{rNode.workers.length - rNode.deployedCount}</strong></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[11px] text-emerald-100">Recruiter Credit:</span>
                      <span className="px-2.5 py-1 bg-white/10 rounded-full font-mono text-[11px] text-amber-300 font-bold">
                        {rNode.workers.length} Added
                      </span>
                    </div>
                  </div>

                  {/* Recruited Workers Table */}
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Worker</th>
                          <th>Current Operational Supervisor</th>
                          <th>Deployment & Site</th>
                          <th>Availability Status</th>
                          <th>Added On (Attribution)</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rNode.workers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-6 text-slate-400 text-xs">
                              No workers currently mapped to this staff recruiter.
                            </td>
                          </tr>
                        ) : (
                          rNode.workers.map((w) => {
                            return (
                              <tr key={w.workerId || w.id} className="hover:bg-white/60 transition-colors">
                                <td>
                                  <div className="font-bold text-slate-900 text-xs">{w.workerName || w.name}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {w.workerId || w.id} • {w.skillCategory}
                                  </div>
                                </td>

                                {/* Current Operational Supervisor */}
                                <td>
                                  <div className="flex items-center gap-1.5">
                                    <div className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 font-bold text-[9px] flex items-center justify-center font-mono">
                                      {(w.responsibleSupervisorName || 'S').slice(0, 1)}
                                    </div>
                                    <span className="font-bold text-slate-800 text-xs">
                                      {w.responsibleSupervisorName || 'Site Supervisor'}
                                    </span>
                                  </div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    ID: {w.responsibleSupervisorId || 'usr-4'}
                                  </div>
                                </td>

                                {/* Deployment & Site */}
                                <td>
                                  {w.currentAssignment ? (
                                    <div>
                                      <div className="font-bold text-slate-900 text-xs">
                                        {w.currentAssignment.clientName}
                                      </div>
                                      <div className="text-[10px] text-slate-500 font-medium">
                                        {w.currentAssignment.siteName} • {w.currentAssignment.jobRole}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 text-xs font-medium">Unassigned / Bench</span>
                                  )}
                                </td>

                                {/* Availability Status */}
                                <td>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      w.availabilityStatus === 'DEPLOYED'
                                        ? 'bg-slate-100 text-slate-800 border border-slate-300'
                                        : w.availabilityStatus === 'AVAILABLE'
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : w.availabilityStatus === 'AVAILABLE_SOON'
                                        ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                        : w.availabilityStatus === 'KYC_PENDING'
                                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {(w.availabilityStatus || 'AVAILABLE').replace('_', ' ')}
                                  </span>
                                </td>

                                {/* Added On Date */}
                                <td>
                                  <div className="text-xs font-mono font-medium text-slate-700">
                                    {w.recruitedBy?.recruitedAt ? new Date(w.recruitedBy.recruitedAt).toLocaleDateString() : 'Permanent record'}
                                  </div>
                                  <div className="text-[10px] text-indigo-600 font-semibold">
                                    Added by {rNode.recruiterName}
                                  </div>
                                </td>

                                {/* Actions */}
                                <td className="text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => {
                                        setTransferModalWorker(w);
                                        setTransferForm({ toSupervisorId: '', reason: '' });
                                      }}
                                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                      title="Transfer operational management to another supervisor"
                                    >
                                      <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                                      <span>Transfer</span>
                                    </button>

                                    <button
                                      onClick={() => {
                                        setQuickVerifyWorker({
                                          id: w.workerId || w.id,
                                          name: w.workerName || w.name,
                                          phone: w.workerPhone || w.phone || '9822012345',
                                          skill: w.skillCategory,
                                        });
                                      }}
                                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                      title="Open Quick Verification Workspace"
                                    >
                                      <Zap className="w-3 h-3 text-amber-400" />
                                      <span>Verify</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))
            )
          ) : (
            filteredHierarchy.length === 0 ? (
              <Card padding="lg" className="text-center py-12 text-slate-400 text-xs">
                No supervisors found matching the selected filter.
              </Card>
            ) : (
              filteredHierarchy.map((node) => (
                <Card key={node.supervisorId} padding="none" className="overflow-hidden">
                  {/* Supervisor Banner */}
                  <div className="p-4 sm:p-5 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center shadow-xs font-mono">
                        {node.supervisorName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-extrabold text-sm text-white tracking-tight">
                            {node.supervisorName}
                          </h3>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                            {node.supervisorId}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 flex items-center gap-3 mt-0.5">
                          <span>Managed: <strong>{node.managedWorkersCount}</strong> workers</span>
                          <span>•</span>
                          <span>Recruited Credit: <strong>{node.recruitedWorkersCount}</strong> workers</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-[11px] text-slate-400">Assigned Sites:</span>
                      {node.assignedSites && node.assignedSites.length > 0 ? (
                        node.assignedSites.map((st, i) => (
                          <span key={i} className="px-2 py-0.5 bg-white/10 rounded-full font-mono text-[10px] text-amber-300">
                            {st}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-slate-500">General Pool</span>
                      )}
                    </div>
                  </div>

                  {/* Managed Workers Table */}
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Worker</th>
                          <th>Recruited By (Attribution)</th>
                          <th>Deployment & Site</th>
                          <th>Availability Status</th>
                          <th>Release Expected</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {node.workers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-6 text-slate-400 text-xs">
                              No active workers assigned under this supervisor's operational oversight.
                            </td>
                          </tr>
                        ) : (
                          node.workers.map((w) => {
                            const isRecruitedByOther = w.recruitedBy?.userId !== node.supervisorId;

                            return (
                              <tr key={w.workerId || w.id} className="hover:bg-white/60 transition-colors">
                                <td>
                                  <div className="font-bold text-slate-900 text-xs">{w.workerName || w.name}</div>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    {w.workerId || w.id} • {w.skillCategory}
                                  </div>
                                </td>

                                {/* Recruiter Attribution */}
                                <td>
                                  <div className="flex items-center gap-1.5">
                                    <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                                    <span className="font-bold text-slate-800 text-xs">
                                      {w.recruitedBy?.userName || 'Staff'}
                                    </span>
                                    {isRecruitedByOther && (
                                      <span
                                        className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200"
                                        title="Transferred from original recruiting supervisor"
                                      >
                                        Transferred
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {w.recruitedBy?.recruitedAt ? new Date(w.recruitedBy.recruitedAt).toLocaleDateString() : 'Permanent record'}
                                  </div>
                                </td>

                                {/* Deployment & Site */}
                                <td>
                                  {w.currentAssignment ? (
                                    <div>
                                      <div className="font-bold text-slate-900 text-xs">
                                        {w.currentAssignment.clientName}
                                      </div>
                                      <div className="text-[10px] text-slate-500 font-medium">
                                        {w.currentAssignment.siteName} • {w.currentAssignment.jobRole}
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 text-xs font-medium">Unassigned / Bench</span>
                                  )}
                                </td>

                                {/* Availability Status */}
                                <td>
                                  <span
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      w.availabilityStatus === 'DEPLOYED'
                                        ? 'bg-slate-100 text-slate-800 border border-slate-300'
                                        : w.availabilityStatus === 'AVAILABLE'
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : w.availabilityStatus === 'AVAILABLE_SOON'
                                        ? 'bg-sky-50 text-sky-800 border border-sky-200'
                                        : w.availabilityStatus === 'KYC_PENDING'
                                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {(w.availabilityStatus || 'AVAILABLE').replace('_', ' ')}
                                  </span>
                                </td>

                                {/* Expected Release */}
                                <td>
                                  {w.currentAssignment?.expectedReleaseDate ? (
                                    <div className="text-xs font-mono font-medium text-slate-700">
                                      {w.currentAssignment.expectedReleaseDate}
                                    </div>
                                  ) : (
                                    <span className="text-slate-400 text-xs">—</span>
                                  )}
                                </td>

                                {/* Actions */}
                                <td className="text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button
                                      onClick={() => {
                                        setTransferModalWorker(w);
                                        setTransferForm({ toSupervisorId: '', reason: '' });
                                      }}
                                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                      title="Transfer operational management to another supervisor"
                                    >
                                      <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                                      <span>Transfer</span>
                                    </button>

                                    <button
                                      onClick={() => {
                                        setQuickVerifyWorker({
                                          id: w.workerId || w.id,
                                          name: w.workerName || w.name,
                                          phone: w.workerPhone || w.phone || '9822012345',
                                          skill: w.skillCategory,
                                        });
                                      }}
                                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                                      title="Open Quick Verification Workspace"
                                    >
                                      <Zap className="w-3 h-3 text-amber-400" />
                                      <span>Verify</span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </Card>
              ))
            )
          )}
        </div>
      )}

      {/* TAB 2: ACTIVE ASSIGNMENTS & RELEASES DUE (CLIENT & FACTORY SITE VIEW) */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {/* Header Controls Bar */}
          <div className="p-4 sm:p-5 rounded-[24px] bg-white/70 border border-white/80 backdrop-blur-xl shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-extrabold uppercase">
                  <Factory className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Client & Factory Deployments</span>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                  {filteredSiteCards.length} Plants Active • {assignments.length} Total Workers
                </span>
              </div>
              <h3 className="font-extrabold text-base text-slate-900 mt-1">
                Client Factory Sites & Deployment Commercials
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated plant oversight: worker headcounts, deployment windows, client shift billing vs worker wages, and overtime settlements.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              {/* Search Sites / Clients */}
              <div className="relative min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={siteSearchQuery}
                  onChange={(e) => setSiteSearchQuery(e.target.value)}
                  placeholder="Filter plant, client, trade..."
                  className="w-full text-xs bg-white/90 border border-slate-200 rounded-full pl-9 pr-3 py-2 text-slate-900 shadow-2xs focus:outline-none focus:border-indigo-400 focus:bg-white"
                />
              </div>

              {/* View Switcher: Cards vs Table */}
              <div className="flex items-center bg-slate-100 p-1 rounded-full border border-slate-200 text-xs font-bold shrink-0">
                <button
                  onClick={() => setAssignmentsViewMode('cards')}
                  className={`px-3 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    assignmentsViewMode === 'cards'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Site Cards ({filteredSiteCards.length})</span>
                </button>
                <button
                  onClick={() => setAssignmentsViewMode('table')}
                  className={`px-3 py-1.5 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                    assignmentsViewMode === 'table'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>All Workers List ({assignments.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* VIEW 1: CLIENT & FACTORY SITE CARDS (DEFAULT) */}
          {assignmentsViewMode === 'cards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredSiteCards.length === 0 ? (
                <div className="col-span-full py-16 text-center text-slate-400 text-xs bg-white/50 rounded-[24px] border border-dashed border-slate-200">
                  No factory sites match your filter.
                </div>
              ) : (
                filteredSiteCards.map((site) => (
                  <div
                    key={site.key}
                    onClick={() => {
                      setSelectedSiteKey(site.key);
                      setSiteTradeFilter('All');
                      setSiteWorkerSearch('');
                    }}
                    className="p-5 rounded-[24px] bg-white/75 hover:bg-white border border-slate-200/90 hover:border-indigo-400 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between group backdrop-blur-md relative overflow-hidden"
                  >
                    <div>
                      {/* Top: Client OEM & Plant Name */}
                      <div className="flex items-start justify-between gap-3 mb-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-extrabold group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-xs shrink-0">
                            <Building2 className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-extrabold tracking-wider uppercase text-indigo-600 truncate block">
                              {site.clientName}
                            </span>
                            <h4 className="text-sm font-black text-slate-900 tracking-tight leading-snug truncate">
                              {site.siteName}
                            </h4>
                          </div>
                        </div>

                        <span className="px-2.5 py-1 rounded-full text-xs font-black font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                          {site.workerCount} Workers
                        </span>
                      </div>

                      {/* Contract Duration & Supervisor */}
                      <div className="grid grid-cols-2 gap-2 my-3 text-[11px] bg-slate-50/80 p-2.5 rounded-xl border border-slate-100">
                        <div>
                          <span className="text-slate-400 font-bold block text-[10px] uppercase">Duration</span>
                          <span className="font-mono font-bold text-slate-800 truncate block text-[11px]">
                            {site.startDate} → {site.expectedReleaseDate}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 font-bold block text-[10px] uppercase">Site Supervisor</span>
                          <span className="font-bold text-slate-800 truncate block text-[11px]">
                            {site.assignedSupervisorName}
                          </span>
                        </div>
                      </div>

                      {/* Commercial Settlement Box: What Client OT Giving vs What We Give Worker */}
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 border border-indigo-100/90 space-y-2">
                        <div className="text-[10px] font-black uppercase tracking-wider text-indigo-900 flex items-center justify-between">
                          <span>💰 Pay & Commercial Settlement</span>
                          <span className="text-emerald-700 font-bold text-[10px] font-mono">+₹{site.avgBilled - site.avgWage}/day margin</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div>
                            <span className="text-[10px] text-slate-500 font-medium block">Client Billed Shift:</span>
                            <span className="font-black font-mono text-slate-900 text-[13px]">
                              ₹{site.avgBilled.toLocaleString('en-IN')} <span className="text-[10px] text-slate-400 font-normal">/ day</span>
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-500 font-medium block">Worker Wage Paid:</span>
                            <span className="font-black font-mono text-indigo-700 text-[13px]">
                              ₹{site.avgWage.toLocaleString('en-IN')} <span className="text-[10px] text-slate-400 font-normal">/ day</span>
                            </span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-indigo-100/70 flex items-center justify-between text-[11px]">
                          <div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase block">Client OT Rate:</span>
                            <span className="font-bold font-mono text-slate-800">2.0x (₹{site.clientOtRate}/hr)</span>
                          </div>
                          <div className="text-right">
                            <span className="text-[9px] text-slate-400 font-bold uppercase block">Worker OT Paid:</span>
                            <span className="font-bold font-mono text-emerald-700">1.5x (₹{site.workerOtRate}/hr)</span>
                          </div>
                        </div>
                      </div>

                      {/* Trade / Skill Distribution Chips (Operators 10, Labours 15, etc.) */}
                      <div className="mt-3">
                        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                          <span>Trades Deployed:</span>
                          <span className="font-mono text-indigo-600 font-bold">{Object.keys(site.rolesCount).length} Categories</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(site.rolesCount).slice(0, 4).map(([role, count]) => (
                            <span key={role} className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-white border border-slate-200/90 text-slate-700 shadow-2xs">
                              {role}: <strong className="text-indigo-600 font-mono">{count}</strong>
                            </span>
                          ))}
                          {Object.keys(site.rolesCount).length > 4 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500">
                              +{Object.keys(site.rolesCount).length - 4} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-500 font-medium group-hover:text-indigo-600 transition-colors">
                        Inspect {site.workerCount} workers & skill breakdown
                      </span>
                      <span className="font-bold text-indigo-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        <span>Inspect Roster</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* VIEW 2: FLAT WORKER TABLE (OPTIONAL TOGGLE) */}
          {assignmentsViewMode === 'table' && (
            <Card padding="none" className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Worker</th>
                      <th>Client & Factory Site</th>
                      <th>Supervisor</th>
                      <th>Start Date</th>
                      <th>Expected Release</th>
                      <th>Status & Release Condition</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignments.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-center py-10 text-slate-400 text-xs">
                          No active assignments found.
                        </td>
                      </tr>
                    ) : (
                      assignments.map((a) => {
                        const today = new Date().toISOString().split('T')[0];
                        const isOverdue = a.status === 'ACTIVE' && a.expectedReleaseDate < today;
                        const isDueSoon = a.status === 'ACTIVE' && a.expectedReleaseDate >= today && a.expectedReleaseDate <= new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

                        return (
                          <tr key={a.id} className="hover:bg-white/60 transition-colors">
                            <td>
                              <div className="font-bold text-slate-900 text-xs">{a.workerName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{a.workerId} • {a.jobRole}</div>
                            </td>
                            <td>
                              <div className="font-bold text-slate-900 text-xs">{a.clientName}</div>
                              <div className="text-[10px] text-slate-500">{a.siteName} • {a.shift} Shift</div>
                            </td>
                            <td>
                              <div className="font-semibold text-slate-800 text-xs">{a.assignedSupervisorName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{a.assignedSupervisorId}</div>
                            </td>
                            <td className="text-xs font-mono text-slate-700">{a.startDate}</td>
                            <td className="text-xs font-mono font-bold">
                              <span className={isOverdue ? 'text-rose-600 font-black' : isDueSoon ? 'text-amber-600' : 'text-slate-800'}>
                                {a.expectedReleaseDate}
                              </span>
                            </td>
                            <td>
                              {a.status === 'COMPLETED' ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                  Released: {a.actualReleaseDate}
                                </span>
                              ) : isOverdue ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                                  Release Overdue
                                </span>
                              ) : isDueSoon ? (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  Release Due Soon
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                                  Active On Site
                                </span>
                              )}
                            </td>
                            <td className="text-right">
                              {a.status !== 'COMPLETED' ? (
                                <button
                                  onClick={() => {
                                    setReleaseModalAssignment(a);
                                    setReleaseForm({
                                      actualReleaseDate: new Date().toISOString().split('T')[0],
                                      releaseReason: 'Project Completed',
                                    });
                                  }}
                                  className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-colors"
                                >
                                  Confirm Release
                                </button>
                              ) : (
                                <span className="text-[11px] text-slate-400 font-medium">Released</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: DOCUMENT QUEUE */}
      {activeTab === 'queue' && (
        <Card padding="none" className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Document Verification Queue</h3>
              <p className="text-xs text-slate-500">
                Actionable queue of unverified mandatory credentials blocking worker deployment.
              </p>
            </div>
            <div className="text-xs font-mono font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-full">
              {docQueue.length} Pending Checks
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Manager / Recruiter</th>
                  <th>Required Document</th>
                  <th>Requirement</th>
                  <th>Current State</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {docQueue.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-emerald-600 text-xs font-bold">
                      ✓ All worker documents are verified and compliant! No backlogs in the verification queue.
                    </td>
                  </tr>
                ) : (
                  docQueue.map((item, idx) => (
                    <tr key={idx} className="hover:bg-white/60 transition-colors">
                      <td>
                        <div className="font-bold text-slate-900 text-xs">{item.workerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{item.workerId} • {item.skillCategory}</div>
                      </td>

                      <td>
                        <div className="text-xs font-semibold text-slate-800">
                          {item.responsibleSupervisorName}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Recruited by: {item.recruitedByName || 'Staff'}
                        </div>
                      </td>

                      <td>
                        <div className="font-bold text-slate-900 text-xs">{item.title}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{item.documentType}</div>
                      </td>

                      <td>
                        {item.isMandatory ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            Mandatory Gate
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            Optional
                          </span>
                        )}
                      </td>

                      <td>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                          {item.status.replace('_', ' ')}
                        </span>
                      </td>

                      <td className="text-right">
                        <button
                          onClick={() => {
                            setQuickVerifyWorker({
                              id: item.workerId,
                              name: item.workerName,
                              phone: item.workerPhone,
                              skill: item.skillCategory,
                            });
                          }}
                          className="px-3 py-1 bg-[#012737] hover:bg-[#011E2A] text-white rounded-full text-xs font-bold flex items-center gap-1 shadow-xs ml-auto cursor-pointer transition-colors"
                        >
                          <Zap className="w-3 h-3 text-amber-400" />
                          <span>Verify Now</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 4: APPROVED HOSPITALS REGISTRY */}
      {activeTab === 'hospitals' && (
        <Card padding="none" className="overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50/50">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">Approved Industrial Hospital Registry</h3>
              <p className="text-xs text-slate-500">
                Company-accredited industrial medical centers authorized to issue Form 33 occupational fitness certificates.
              </p>
            </div>
            <button
              onClick={() => setAddHospitalModal(true)}
              className="px-3.5 py-1.5 bg-[#012737] hover:bg-[#011E2A] text-white rounded-full text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Approved Hospital</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Hospital Name & Code</th>
                  <th>Location / Industrial Zone</th>
                  <th>Registration / MMC Number</th>
                  <th>Contact Phone</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {hospitals.map((h) => (
                  <tr key={h.id} className="hover:bg-white/60 transition-colors">
                    <td>
                      <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                        <Hospital className="w-3.5 h-3.5 text-slate-500" />
                        <span>{h.name}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">{h.code}</div>
                    </td>
                    <td className="text-xs text-slate-700 font-medium">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span>{h.location}</span>
                      </div>
                    </td>
                    <td className="text-xs font-mono text-slate-800">{h.registrationNo}</td>
                    <td className="text-xs font-mono text-slate-700">{h.contactPhone || '—'}</td>
                    <td>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        Accredited
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* TAB 5: AI OPERATIONS & AUTOMATIONS */}
      {activeTab === 'automations' && (
        <AutomationOperationsCenter
          onOpenVerificationWorkspace={(workerItem) => setQuickVerifyWorker(workerItem)}
        />
      )}

      {activeTab === 'history' && <WorkerHistory />}

      {/* MODAL 1: SUPERVISOR TRANSFER */}
      {transferModalWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Transfer Operational Supervisor</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reassign responsible manager while permanently preserving original recruiter credit.
                </p>
              </div>
              <button
                onClick={() => setTransferModalWorker(null)}
                className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Worker Context Card */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Worker:</span>
                <span className="font-bold text-slate-900">{transferModalWorker.workerName} ({transferModalWorker.workerId})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Permanent Recruiter:</span>
                <span className="font-bold text-indigo-700">{transferModalWorker.recruitedBy?.userName || 'Staff'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-medium">Current Supervisor:</span>
                <span className="font-bold text-slate-800">{transferModalWorker.responsibleSupervisorName || 'Current Manager'}</span>
              </div>
            </div>

            <form onSubmit={handleTransferSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Operational Supervisor *
                </label>
                <select
                  required
                  value={transferForm.toSupervisorId}
                  onChange={(e) => setTransferForm({ ...transferForm, toSupervisorId: e.target.value })}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  <option value="">Select Target Supervisor</option>
                  {supervisors.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Reason for Transfer (Mandatory Audit Trail) *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="e.g., Redeployed to Bharat Forge Chakan site under Sachin Supervisor's team..."
                  value={transferForm.reason}
                  onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTransferModalWorker(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferSubmitting}
                  className="px-4 py-2 bg-[#012737] hover:bg-[#011E2A] text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-colors"
                >
                  {transferSubmitting ? 'Transferring...' : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CONFIRM WORKER RELEASE */}
      {releaseModalAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Confirm Site Release</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Record release date and reason to return worker to available bench pool.
                </p>
              </div>
              <button
                onClick={() => setReleaseModalAssignment(null)}
                className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Worker:</span>
                <span className="font-bold text-slate-900">{releaseModalAssignment.workerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Deployment:</span>
                <span className="font-bold text-slate-800">{releaseModalAssignment.clientName} ({releaseModalAssignment.siteName})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Expected Release:</span>
                <span className="font-bold font-mono text-slate-900">{releaseModalAssignment.expectedReleaseDate}</span>
              </div>
            </div>

            <form onSubmit={handleReleaseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Actual Release Date *
                </label>
                <input
                  type="date"
                  required
                  value={releaseForm.actualReleaseDate}
                  onChange={(e) => setReleaseForm({ ...releaseForm, actualReleaseDate: e.target.value })}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Release Reason / Transition Note *
                </label>
                <select
                  value={releaseForm.releaseReason}
                  onChange={(e) => setReleaseForm({ ...releaseForm, releaseReason: e.target.value })}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-slate-900"
                >
                  <option value="Project Completed">Project Completed</option>
                  <option value="Client Demand Fulfilled">Client Demand Fulfilled</option>
                  <option value="Rotation to Bench">Rotation to Bench</option>
                  <option value="Early Release Requested">Early Release Requested</option>
                  <option value="Medical Leave">Medical Leave</option>
                  <option value="Site Reassignment">Site Reassignment</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReleaseModalAssignment(null)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={releaseSubmitting}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded-xl shadow-xs cursor-pointer transition-colors"
                >
                  {releaseSubmitting ? 'Confirming...' : 'Release & Unlock Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD APPROVED HOSPITAL */}
      {addHospitalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Add Approved Hospital</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Register accredited medical center for Form 33 occupational fitness validation.
                </p>
              </div>
              <button
                onClick={() => setAddHospitalModal(false)}
                className="text-slate-400 hover:text-slate-700 text-lg cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddHospitalSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hospital / Clinic Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Aditya Birla Memorial Hospital"
                  value={hospitalForm.name}
                  onChange={(e) => setHospitalForm({ ...hospitalForm, name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Location / Industrial Zone *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chinchwad, Pune"
                  value={hospitalForm.location}
                  onChange={(e) => setHospitalForm({ ...hospitalForm, location: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">MCI / MMC Registration Number</label>
                <input
                  type="text"
                  placeholder="e.g. MMC/REG/ABMH-9941"
                  value={hospitalForm.registrationNo}
                  onChange={(e) => setHospitalForm({ ...hospitalForm, registrationNo: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  placeholder="e.g. 020-30717777"
                  value={hospitalForm.contactPhone}
                  onChange={(e) => setHospitalForm({ ...hospitalForm, contactPhone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAddHospitalModal(false)}
                  className="px-3.5 py-2 rounded-xl font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-xl shadow-xs cursor-pointer transition-colors"
                >
                  Save Hospital
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK VERIFICATION WORKSPACE POPUP */}
      {quickVerifyWorker && (
        <QuickVerificationWorkspace
          worker={quickVerifyWorker}
          onClose={() => setQuickVerifyWorker(null)}
          onVerificationComplete={() => {
            loadData();
          }}
        />
      )}

      {/* MODAL 4: CLIENT & FACTORY SITE ROSTER & TRADE BREAKDOWN DRILL-DOWN */}
      {selectedSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-md animate-in fade-in">
          <div className="bg-white border border-slate-200/80 rounded-[20px] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center font-black">
                  <Factory className="w-6 h-6 text-indigo-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-indigo-400/20 text-indigo-200 border border-indigo-400/30 uppercase font-bold">
                      {selectedSite.clientName}
                    </span>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      {selectedSite.workerCount} Workers Active
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-white mt-1 tracking-tight">
                    {selectedSite.siteName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-1">
                    <span>Supervisor: <strong className="text-white">{selectedSite.assignedSupervisorName}</strong></span>
                    <span>•</span>
                    <span>Period: <strong className="text-white font-mono">{selectedSite.startDate} → {selectedSite.expectedReleaseDate}</strong></span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedSiteKey(null);
                  setSiteTradeFilter('All');
                  setSiteWorkerSearch('');
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Commercial Summary Banner */}
            <div className="px-6 py-3.5 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-4">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Avg Client Billed Shift</span>
                  <span className="font-extrabold font-mono text-slate-900 text-sm">₹{selectedSite.avgBilled.toLocaleString('en-IN')} <span className="text-[10px] text-slate-500 font-normal">/ day</span></span>
                </div>
                <div className="h-6 w-px bg-indigo-200" />
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Avg Worker Wage Paid</span>
                  <span className="font-extrabold font-mono text-indigo-700 text-sm">₹{selectedSite.avgWage.toLocaleString('en-IN')} <span className="text-[10px] text-slate-500 font-normal">/ day</span></span>
                </div>
                <div className="h-6 w-px bg-indigo-200" />
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Gross Margin</span>
                  <span className="font-extrabold font-mono text-emerald-700 text-sm">+₹{(selectedSite.avgBilled - selectedSite.avgWage).toLocaleString('en-IN')} / head</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Client OT (Factories Act)</span>
                  <span className="font-mono font-bold text-slate-800">2.0x (₹{selectedSite.clientOtRate}/hr)</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-500 font-bold uppercase block">Worker OT Paid</span>
                  <span className="font-mono font-bold text-emerald-700">1.5x (₹{selectedSite.workerOtRate}/hr)</span>
                </div>
              </div>
            </div>

            {/* Filter by Trades / Skills Chips (Operators 10, Labours 15, Welders 8, etc.) */}
            <div className="p-4 px-6 border-b border-slate-100 bg-white/60 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Filter by Trade / Role Deployment:</span>
                </div>
                <div className="w-64">
                  <input
                    type="text"
                    value={siteWorkerSearch}
                    onChange={(e) => setSiteWorkerSearch(e.target.value)}
                    placeholder="Search worker name or ID..."
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded-full px-3 py-1.5 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setSiteTradeFilter('All')}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    siteTradeFilter === 'All'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  All Trades ({selectedSite.workers.length})
                </button>
                {Object.entries(selectedSite.rolesCount).map(([role, count]) => (
                  <button
                    key={role}
                    onClick={() => setSiteTradeFilter(role)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      siteTradeFilter === role
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 hover:border-indigo-300 text-slate-700'
                    }`}
                  >
                    <span>{role}</span>
                    <span className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] ${
                      siteTradeFilter === role ? 'bg-white/20 text-white' : 'bg-slate-100 text-indigo-700 font-bold'
                    }`}>
                      {count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Workers Table for this Site */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Worker</th>
                    <th>Trade / Skill</th>
                    <th>Shift</th>
                    <th>Start Date</th>
                    <th>Expected Release</th>
                    <th>Wage Settled</th>
                    <th>Status</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {modalFilteredWorkers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-slate-400 text-xs">
                        No workers found matching selected filter.
                      </td>
                    </tr>
                  ) : (
                    modalFilteredWorkers.map(w => {
                      const today = new Date().toISOString().split('T')[0];
                      const isOverdue = w.status === 'ACTIVE' && w.expectedReleaseDate < today;
                      const isDueSoon = w.status === 'ACTIVE' && w.expectedReleaseDate >= today && w.expectedReleaseDate <= new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];

                      return (
                        <tr key={w.id} className="hover:bg-indigo-50/40 transition-colors">
                          <td>
                            <div className="font-bold text-slate-900 text-xs">{w.workerName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{w.workerId}</div>
                          </td>
                          <td>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-bold text-[10px]">
                              {w.jobRole}
                            </span>
                          </td>
                          <td className="text-xs font-medium text-slate-600">
                            {w.shift || 'General'}
                          </td>
                          <td className="text-xs font-mono text-slate-700">
                            {w.startDate}
                          </td>
                          <td className="text-xs font-mono font-bold">
                            <span className={isOverdue ? 'text-rose-600 font-black' : isDueSoon ? 'text-amber-600' : 'text-slate-800'}>
                              {w.expectedReleaseDate}
                            </span>
                          </td>
                          <td className="text-xs font-mono font-bold text-indigo-700">
                            ₹{((w.agreedDailyWagePaise ? w.agreedDailyWagePaise / 100 : selectedSite.avgWage)).toLocaleString('en-IN')}/day
                          </td>
                          <td>
                            {w.status === 'COMPLETED' ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                Released
                              </span>
                            ) : isOverdue ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-300 animate-pulse">
                                Overdue
                              </span>
                            ) : isDueSoon ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                Due Soon
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800">
                                Active on Site
                              </span>
                            )}
                          </td>
                          <td className="text-right">
                            {w.status !== 'COMPLETED' ? (
                              <button
                                onClick={() => {
                                  setReleaseModalAssignment(w);
                                  setReleaseForm({
                                    actualReleaseDate: new Date().toISOString().split('T')[0],
                                    releaseReason: 'Project Completed',
                                  });
                                }}
                                className="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer transition-colors"
                              >
                                Release
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">Released</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Modal Footer */}
            <div className="p-4 px-6 border-t border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="text-xs text-slate-500 font-medium">
                Showing <strong className="text-slate-800 font-mono">{modalFilteredWorkers.length}</strong> of {selectedSite.workers.length} deployed workers at {selectedSite.siteName}
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setSelectedSiteKey(null);
                  setSiteTradeFilter('All');
                  setSiteWorkerSearch('');
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
