import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatCurrency, WorkspaceTabs } from '../components/UI/index.jsx';
import {
  Briefcase,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Plus,
  Search,
  Filter,
  Building2,
  MapPin,
  Zap,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Layers,
  FileText,
  CheckSquare,
  Square,
  UserCheck,
  RefreshCw,
  Grid,
  List,
} from 'lucide-react';

const COMMON_TRADES = [
  'Skilled Welder',
  'CNC Operator',
  'Semi-skilled Fitter',
  'Unskilled Helper',
  'Industrial Electrician',
  'Quality Inspector',
  'Forklift Operator',
  'Assembly Line Operator',
  'Packaging & Dispatch Labour',
];

export default function Requirements({ onNavigate }) {
  const { user } = useAuth();
  const toast = useToast();

  const [requirements, setRequirements] = useState([]);
  const [clients, setClients] = useState([]);
  const [pos, setPos] = useState([]);
  const [benchWorkers, setBenchWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'OPEN' | 'FILLED'
  const [clientFilter, setClientFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Bench Matching & Deployment Modal
  const [matchingModalOpen, setMatchingModalOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState(null);
  const [matchingBench, setMatchingBench] = useState([]);
  const [otherBench, setOtherBench] = useState([]);
  const [loadingBench, setLoadingBench] = useState(false);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState([]);
  const [deployShift, setDeployShift] = useState('General');
  const [deployStartDate, setDeployStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [deploying, setDeploying] = useState(false);
  const [showOtherBench, setShowOtherBench] = useState(false);

  // Create Requirement Modal
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createClientId, setCreateClientId] = useState('');
  const [createSiteId, setCreateSiteId] = useState('');
  const [createPoId, setCreatePoId] = useState('');
  const [createSkillCategory, setCreateSkillCategory] = useState(COMMON_TRADES[0]);
  const [customSkill, setCustomSkill] = useState('');
  const [createHeadcount, setCreateHeadcount] = useState(5);
  const [createNeededDate, setCreateNeededDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [creating, setCreating] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [reqRes, clientRes, poRes, benchRes] = await Promise.all([
        api.get('/requirements'),
        api.get('/clients'),
        api.get('/purchase-orders'),
        api.get('/deployments/bench').catch(() => ({ data: [] })),
      ]);
      setRequirements(reqRes.data || []);
      setClients(clientRes.data || []);
      setPos(poRes.data || []);
      setBenchWorkers(benchRes.data || []);

      if (clientRes.data && clientRes.data.length > 0) {
        setCreateClientId(clientRes.data[0].id);
        setCreateSiteId(clientRes.data[0].sites?.[0]?.id || '');
      }
    } catch (err) {
      console.error('Failed to load requirements data:', err);
      toast.error('Failed to load requirements data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Update site options when client changes in Create modal
  useEffect(() => {
    if (createClientId) {
      const selectedClient = clients.find(c => c.id === createClientId);
      if (selectedClient && selectedClient.sites && selectedClient.sites.length > 0) {
        setCreateSiteId(selectedClient.sites[0].id);
      } else {
        setCreateSiteId('');
      }
    }
  }, [createClientId, clients]);

  // Derived KPI Stats
  const stats = useMemo(() => {
    let totalHeadcount = 0;
    let totalFilled = 0;
    let openRequirementsCount = 0;
    let filledRequirementsCount = 0;

    requirements.forEach(r => {
      const needed = Number(r.headcount || r.headcountRequired || 0);
      const filled = Number(r.headcountFilled || 0);
      totalHeadcount += needed;
      totalFilled += Math.min(needed, filled);

      if (filled >= needed) {
        filledRequirementsCount++;
      } else {
        openRequirementsCount++;
      }
    });

    const openPositions = Math.max(0, totalHeadcount - totalFilled);
    const fulfillmentPct = totalHeadcount > 0 ? Math.round((totalFilled / totalHeadcount) * 100) : 100;

    return {
      totalHeadcount,
      totalFilled,
      openPositions,
      openRequirementsCount,
      filledRequirementsCount,
      fulfillmentPct,
      benchCount: benchWorkers.length,
    };
  }, [requirements, benchWorkers]);

  // Filtered requirements
  const filteredRequirements = useMemo(() => {
    return requirements.filter(req => {
      const skill = (req.skillCategory || '').toLowerCase();
      const clientName = (req.client?.name || '').toLowerCase();
      const siteName = (req.site?.name || '').toLowerCase();
      const poNum = (req.purchaseOrder?.poNumber || '').toLowerCase();
      const q = searchQuery.toLowerCase().trim();

      const matchesSearch = !q || skill.includes(q) || clientName.includes(q) || siteName.includes(q) || poNum.includes(q);

      const needed = Number(req.headcount || req.headcountRequired || 0);
      const filled = Number(req.headcountFilled || 0);
      const isFilled = filled >= needed;

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'OPEN' && !isFilled) ||
        (statusFilter === 'FILLED' && isFilled);

      const matchesClient = clientFilter === 'ALL' || req.clientId === clientFilter;

      return matchesSearch && matchesStatus && matchesClient;
    });
  }, [requirements, searchQuery, statusFilter, clientFilter]);

  // Open bench matching modal
  const handleOpenMatchingModal = async (req) => {
    setSelectedReq(req);
    setSelectedWorkerIds([]);
    setDeployShift('General');
    setShowOtherBench(false);
    setMatchingModalOpen(true);

    try {
      setLoadingBench(true);
      const res = await api.get(`/requirements/${req.id}/matching-workers`);
      if (Array.isArray(res.data)) {
        setMatchingBench(res.data);
        setOtherBench([]);
      } else {
        setMatchingBench(res.data.matching || []);
        setOtherBench(res.data.others || []);
      }
    } catch (err) {
      console.error('Failed to load matching bench workers:', err);
      toast.error('Failed to load bench candidates for this trade');
    } finally {
      setLoadingBench(false);
    }
  };

  // Toggle worker selection in deployment modal
  const toggleWorkerSelection = (workerId) => {
    setSelectedWorkerIds(prev =>
      prev.includes(workerId) ? prev.filter(id => id !== workerId) : [...prev, workerId]
    );
  };

  // Select all required workers from matching bench
  const handleSelectAllNeeded = () => {
    if (!selectedReq) return;
    const needed = Math.max(0, (selectedReq.headcount || selectedReq.headcountRequired || 0) - (selectedReq.headcountFilled || 0));
    const candidateIds = matchingBench.slice(0, needed).map(w => w.id);
    setSelectedWorkerIds(candidateIds);
  };

  // Batch deploy selected bench workers
  const handleBatchDeploy = async () => {
    if (!selectedReq || selectedWorkerIds.length === 0) return;
    try {
      setDeploying(true);
      const res = await api.post(`/requirements/${selectedReq.id}/deploy-batch`, {
        workerIds: selectedWorkerIds,
        shift: deployShift,
        startDate: deployStartDate,
      });

      toast.success(res.data.message || `✓ Deployed ${selectedWorkerIds.length} worker(s) successfully!`);
      setMatchingModalOpen(false);
      setSelectedWorkerIds([]);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to deploy selected workers');
    } finally {
      setDeploying(false);
    }
  };

  // Create new requirement
  const handleCreateRequirement = async (e) => {
    e.preventDefault();
    const finalSkill = customSkill.trim() || createSkillCategory;
    if (!createClientId || !createSiteId || !finalSkill) {
      toast.error('Please fill in Client, Site, and Skill Trade');
      return;
    }

    try {
      setCreating(true);
      await api.post('/requirements', {
        clientId: createClientId,
        siteId: createSiteId,
        purchaseOrderId: createPoId || undefined,
        skillCategory: finalSkill,
        headcountRequired: Number(createHeadcount),
        neededByDate: createNeededDate,
      });

      toast.success(`✓ Requirement for ${createHeadcount} ${finalSkill}s created!`);
      setCreateModalOpen(false);
      setCustomSkill('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create requirement');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-8 text-xs">
      {/* ==================================================================== */}
      {/* 1. TOP HEADER & WORKSPACE BANNER */}
      {/* ==================================================================== */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary)]/8 border border-[var(--color-primary)]/15 text-[var(--color-primary)] text-[10px] font-black tracking-wider uppercase mb-1.5">
            <Layers className="w-3 h-3" />
            <span>Demand Planning & Indent Tracking</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Client Worker Requirements & Allocation
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1 max-w-2xl leading-relaxed">
            Track labour indents requested by client factories, match trades against bench availability, and execute 1-click batch deployments.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          {(user?.role === 'OWNER' || user?.role === 'HR') && (
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-4 sm:px-5 py-2.5 rounded-full bg-[var(--color-primary)] hover:opacity-95 text-white text-xs font-bold shadow-md shadow-[var(--color-primary)]/20 hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>New Requirement</span>
            </button>
          )}
        </div>
      </div>

      <WorkspaceTabs
        title="Requirement planning workspaces"
        description="Plan client demand in a visual board or use the compact register for high-volume updates."
        value={viewMode}
        onChange={setViewMode}
        items={[
          { value: 'grid', label: 'Requirement board', description: 'See demand, urgency and fulfilment at a glance', icon: Grid, badge: `${stats.openRequirementsCount} open` },
          { value: 'table', label: 'Requirement register', description: 'Scan and update many client indents quickly', icon: List, badge: `${pos.length} total` },
        ]}
      />

      {/* ==================================================================== */}
      {/* 2. EXECUTIVE METRICS BAR */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Open Vacancies */}
        <div className="p-4 rounded-2xl bg-white/85 border border-white/90 backdrop-blur-xl shadow-xs flex items-center gap-3.5">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border shadow-2xs ${
            stats.openPositions > 0 ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'
          }`}>
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Open Positions
            </div>
            <div className="text-xl font-black text-slate-900 mt-0.5">
              {stats.openPositions} <span className="text-xs font-semibold text-slate-500">needed</span>
            </div>
            <div className="text-[10px] text-amber-700 font-bold mt-0.5">
              {stats.openRequirementsCount} active demand indents
            </div>
          </div>
        </div>

        {/* Total Requisitions */}
        <div className="p-4 rounded-2xl bg-white/85 border border-white/90 backdrop-blur-xl shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Total Demand
            </div>
            <div className="text-xl font-black text-slate-900 mt-0.5">
              {stats.totalHeadcount} <span className="text-xs font-semibold text-slate-500">requested</span>
            </div>
            <div className="text-[10px] text-slate-500 font-semibold mt-0.5">
              Across {clients.length} manufacturing plants
            </div>
          </div>
        </div>

        {/* Fulfillment Rate */}
        <div className="p-4 rounded-2xl bg-white/85 border border-white/90 backdrop-blur-xl shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Fulfillment Rate
            </div>
            <div className="text-xl font-black text-slate-900 mt-0.5">
              {stats.fulfillmentPct}% <span className="text-xs font-semibold text-emerald-600">({stats.totalFilled}/{stats.totalHeadcount})</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.fulfillmentPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bench Workers Ready */}
        <div className="p-4 rounded-2xl bg-white/85 border border-white/90 backdrop-blur-xl shadow-xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-2xs">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              Ready on Bench
            </div>
            <div className="text-xl font-black text-slate-900 mt-0.5">
              {stats.benchCount} <span className="text-xs font-semibold text-slate-500">available</span>
            </div>
            <div className="text-[10px] text-indigo-700 font-bold mt-0.5">
              Active medical & UIDAI verified
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 3. SEARCH & FILTER CONTROLS */}
      {/* ==================================================================== */}
      <div className="p-3 bg-white/80 border border-white/90 rounded-2xl backdrop-blur-xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by trade (Welder, Fitter, Helper...), client, site, PO..."
            className="w-full h-9 rounded-full bg-slate-50 border border-slate-200/80 pl-9 pr-3 text-xs font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:bg-white transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Filter Pills & Client Dropdown */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-slate-100/90 rounded-full p-0.5 text-[11px] font-bold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All ({requirements.length})
            </button>
            <button
              onClick={() => setStatusFilter('OPEN')}
              className={`px-3 py-1 rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'OPEN'
                  ? 'bg-amber-500 text-white shadow-2xs font-extrabold'
                  : 'text-amber-800 hover:text-amber-950'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-200" />
              <span>Needs Workers ({stats.openRequirementsCount})</span>
            </button>
            <button
              onClick={() => setStatusFilter('FILLED')}
              className={`px-3 py-1 rounded-full transition-all cursor-pointer ${
                statusFilter === 'FILLED'
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Fulfilled ({stats.filledRequirementsCount})
            </button>
          </div>

          {/* Client Filter */}
          <select
            value={clientFilter}
            onChange={e => setClientFilter(e.target.value)}
            className="h-8 px-3 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold outline-none focus:ring-1 focus:ring-[var(--color-primary)] cursor-pointer"
          >
            <option value="ALL">All Clients</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 4. CONTENT LISTING: GRID OR TABLE */}
      {/* ==================================================================== */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-slate-400" />
          <p className="text-xs text-slate-500 font-medium">Loading requirements & bench availability...</p>
        </div>
      ) : filteredRequirements.length === 0 ? (
        <div className="p-12 text-center bg-white/80 border border-slate-200/80 rounded-2xl">
          <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-800">No worker requirements match your filter</div>
          <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
            {searchQuery
              ? `No indents found matching "${searchQuery}". Clear your search to see all demands.`
              : 'All plant requirements are fulfilled, or no client demands are currently logged.'}
          </p>
          {(user?.role === 'OWNER' || user?.role === 'HR') && (
            <button
              onClick={() => setCreateModalOpen(true)}
              className="mt-4 px-4 py-2 rounded-full bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
            >
              + Log New Client Demand
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* VISUAL CARD GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredRequirements.map(req => {
            const needed = Number(req.headcount || req.headcountRequired || 0);
            const filled = Number(req.headcountFilled || 0);
            const remaining = Math.max(0, needed - filled);
            const isFull = filled >= needed;
            const fillPct = needed > 0 ? Math.round((filled / needed) * 100) : 100;
            const clientName = req.client?.name || clients.find(c => c.id === req.clientId)?.name || 'Client OEM';
            const siteName = req.site?.name || 'Main Manufacturing Plant';
            const poNum = req.purchaseOrder?.poNumber || 'Open Indent';

            return (
              <div
                key={req.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between space-y-4 shadow-xs hover:shadow-md ${
                  isFull
                    ? 'bg-white/90 border-slate-200/90'
                    : 'bg-gradient-to-br from-white via-white/95 to-amber-50/30 border-amber-200/80 ring-1 ring-amber-400/20'
                }`}
              >
                {/* Card Top: Trade Title, Badges & Plant */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2.5">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-base font-black text-slate-900 tracking-tight">
                          {req.skillCategory}
                        </span>
                        {/* Status Pill */}
                        {isFull ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            <span>Fully Staffed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-white shadow-2xs">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                            <span>{remaining} Worker{remaining > 1 ? 's' : ''} Needed</span>
                          </span>
                        )}
                      </div>

                      {/* Plant and Client */}
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold mt-1">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                        <span className="font-bold text-slate-800">{clientName}</span>
                        <span className="text-slate-300">·</span>
                        <span className="text-slate-500">{siteName}</span>
                      </div>
                    </div>

                    {/* PO Tag */}
                    <div className="text-right flex-shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-600 font-mono text-[10px] font-bold">
                        <FileText className="w-3 h-3 text-slate-400" />
                        <span>{poNum}</span>
                      </span>
                    </div>
                  </div>

                  {/* Headcount Progress Bar */}
                  <div className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 mt-3">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-bold text-slate-700">
                        {filled} of {needed} Workers Deployed
                      </span>
                      <span className={`font-black font-mono ${isFull ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {fillPct}% Fulfilled
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFull ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(fillPct, 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2 pt-1 border-t border-slate-200/50">
                      <div className="flex items-center gap-1 text-slate-600">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>Needed by: <strong className="text-slate-800">{formatDate(req.neededByDate)}</strong></span>
                      </div>
                      <div className="font-bold text-slate-700">
                        {remaining > 0 ? (
                          <span className="text-rose-600 font-extrabold">{remaining} vacancy remaining</span>
                        ) : (
                          <span className="text-emerald-700">Quota complete</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-1">
                  {!isFull ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenMatchingModal(req)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-bold text-xs shadow-md shadow-emerald-700/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                      >
                        <Zap className="w-4 h-4 fill-amber-300 text-amber-300" />
                        <span>Deploy from Bench ({remaining} Needed)</span>
                      </button>
                      <button
                        onClick={() => onNavigate && onNavigate('onboarding')}
                        className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                        title="Recruit new worker for this skill"
                      >
                        + Recruit
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-2 rounded-xl bg-emerald-50/60 border border-emerald-100">
                      <div className="flex items-center gap-1.5 text-emerald-800 font-bold text-xs">
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span>Requirement 100% active on site</span>
                      </div>
                      <button
                        onClick={() => onNavigate && onNavigate('workers')}
                        className="text-xs font-bold text-[var(--color-primary)] hover:underline cursor-pointer flex items-center gap-1"
                      >
                        <span>View Workers</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* COMPACT TABLE VIEW */
        <div className="p-1 bg-white/90 border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Skill Trade</th>
                  <th className="p-3.5">Client & Factory Site</th>
                  <th className="p-3.5">Work Order PO</th>
                  <th className="p-3.5 text-center">Required</th>
                  <th className="p-3.5 text-center">Placed</th>
                  <th className="p-3.5 text-center">Openings</th>
                  <th className="p-3.5">Needed By Date</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequirements.map(req => {
                  const needed = Number(req.headcount || req.headcountRequired || 0);
                  const filled = Number(req.headcountFilled || 0);
                  const remaining = Math.max(0, needed - filled);
                  const isFull = filled >= needed;
                  const clientName = req.client?.name || clients.find(c => c.id === req.clientId)?.name || 'Client OEM';
                  const siteName = req.site?.name || 'Main Plant';

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-bold text-slate-900">
                        {req.skillCategory}
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{clientName}</div>
                        <div className="text-[11px] text-slate-400">{siteName}</div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-600 font-semibold">
                        {req.purchaseOrder?.poNumber || '—'}
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-slate-800">
                        {needed}
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold text-emerald-700">
                        {filled}
                      </td>
                      <td className="p-3.5 text-center font-mono font-bold">
                        {remaining > 0 ? (
                          <span className="text-rose-600 font-black">{remaining}</span>
                        ) : (
                          <span className="text-slate-400">0</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">
                        {formatDate(req.neededByDate)}
                      </td>
                      <td className="p-3.5">
                        {isFull ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                            ✓ Fulfilled
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            Needs {remaining}
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        {!isFull ? (
                          <button
                            onClick={() => handleOpenMatchingModal(req)}
                            className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs cursor-pointer inline-flex items-center gap-1"
                          >
                            <Zap className="w-3 h-3" />
                            <span>Deploy ({remaining})</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Staffed</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. INTERACTIVE BENCH MATCHING & BATCH DEPLOY MODAL */}
      {/* ==================================================================== */}
      {matchingModalOpen && selectedReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b border-slate-100 flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Bench Matching Algorithm
                  </span>
                </div>
                <h2 className="text-lg font-black text-slate-900 mt-0.5">
                  Deploy Workers: {selectedReq.skillCategory}
                </h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mt-1">
                  <span>{selectedReq.client?.name || 'Client Factory'}</span>
                  <span>·</span>
                  <span>{selectedReq.site?.name || 'Plant'}</span>
                  <span>·</span>
                  <span className="text-amber-700 font-bold">
                    {Math.max(0, (selectedReq.headcount || selectedReq.headcountRequired || 0) - (selectedReq.headcountFilled || 0))} needed
                  </span>
                </div>
              </div>
              <button
                onClick={() => setMatchingModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 flex-1 overflow-y-auto space-y-4">
              {/* Deployment Settings (Shift & Start Date) */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Assign Shift
                  </label>
                  <select
                    value={deployShift}
                    onChange={e => setDeployShift(e.target.value)}
                    className="w-full h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 outline-none"
                  >
                    <option value="General">General Shift (09:00 - 18:00)</option>
                    <option value="Shift A">Shift A - Morning (06:00 - 14:00)</option>
                    <option value="Shift B">Shift B - Afternoon (14:00 - 22:00)</option>
                    <option value="Shift C">Shift C - Night (22:00 - 06:00)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Deployment Start Date
                  </label>
                  <input
                    type="date"
                    value={deployStartDate}
                    onChange={e => setDeployStartDate(e.target.value)}
                    className="w-full h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 outline-none"
                  >
                  </input>
                </div>
              </div>

              {/* Bench Candidates List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-bold text-slate-800">
                    Exact Trade Match Bench Pool ({matchingBench.length})
                  </div>
                  {matchingBench.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllNeeded}
                      className="text-[11px] font-bold text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Select Needed ({Math.min(matchingBench.length, Math.max(0, (selectedReq.headcount || selectedReq.headcountRequired || 0) - (selectedReq.headcountFilled || 0)))})
                    </button>
                  )}
                </div>

                {loadingBench ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto text-slate-400" />
                    <p className="text-xs">Checking active bench database...</p>
                  </div>
                ) : matchingBench.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-200 rounded-xl space-y-2">
                    <AlertCircle className="w-6 h-6 text-amber-500 mx-auto" />
                    <div className="text-xs font-bold text-slate-800">
                      No active workers currently on bench with exact skill "{selectedReq.skillCategory}"
                    </div>
                    <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                      All workers in this trade are already deployed on active client plants, or pending medical renewals.
                    </p>
                    <div className="pt-2 flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMatchingModalOpen(false);
                          onNavigate && onNavigate('onboarding');
                        }}
                        className="px-4 py-1.5 rounded-full bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
                      >
                        + Onboard New {selectedReq.skillCategory}
                      </button>
                      {otherBench.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setShowOtherBench(!showOtherBench)}
                          className="px-4 py-1.5 rounded-full border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-100"
                        >
                          {showOtherBench ? 'Hide' : `Show Other Available Bench (${otherBench.length})`}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {matchingBench.map(w => {
                      const isSelected = selectedWorkerIds.includes(w.id);
                      return (
                        <div
                          key={w.id}
                          onClick={() => toggleWorkerSelection(w.id)}
                          className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                            isSelected
                              ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-400/30'
                              : 'bg-white border-slate-200/80 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex-shrink-0 text-slate-400">
                              {isSelected ? (
                                <CheckSquare className="w-5 h-5 text-emerald-600" />
                              ) : (
                                <Square className="w-5 h-5 text-slate-300" />
                              )}
                            </div>
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 flex-shrink-0">
                              {w.name ? w.name.slice(0, 2).toUpperCase() : 'W'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-xs truncate">
                                  {w.name}
                                </span>
                                <span className="px-1.5 py-0.2 rounded-md bg-slate-100 font-mono text-[10px] text-slate-500 font-semibold">
                                  {w.workerId || 'EMP'}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2 mt-0.5">
                                <span>Phone: {w.phone || '—'}</span>
                                <span>·</span>
                                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                                  <span>Medical & Police Clear</span>
                                </span>
                              </div>
                            </div>
                          </div>

                          <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 flex-shrink-0">
                            {w.skillCategory}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Show Other Bench Workers if toggled or exact matches empty */}
                {showOtherBench && otherBench.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-slate-200 space-y-2">
                    <div className="text-xs font-bold text-slate-700">
                      Cross-Skilling Bench Candidates ({otherBench.length})
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {otherBench.map(w => {
                        const isSelected = selectedWorkerIds.includes(w.id);
                        return (
                          <div
                            key={w.id}
                            onClick={() => toggleWorkerSelection(w.id)}
                            className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 text-xs ${
                              isSelected
                                ? 'bg-emerald-50/80 border-emerald-300'
                                : 'bg-slate-50/80 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Square className="w-4 h-4 text-slate-300" />
                              )}
                              <span className="font-bold text-slate-800">{w.name}</span>
                              <span className="text-slate-400 font-mono text-[10px]">({w.workerId})</span>
                            </div>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white border border-slate-200 text-slate-600">
                              {w.skillCategory}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-700">
                <span>Selected: </span>
                <span className="text-emerald-700 font-black">{selectedWorkerIds.length} worker(s)</span>
                <span className="text-slate-400 font-normal">
                  {' '}· {Math.max(0, (selectedReq.headcount || selectedReq.headcountRequired || 0) - (selectedReq.headcountFilled || 0))} needed
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMatchingModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBatchDeploy}
                  disabled={selectedWorkerIds.length === 0 || deploying}
                  className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-emerald-600/20 cursor-pointer transition-all flex items-center gap-1.5"
                >
                  {deploying ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Deploying...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Confirm & Deploy ({selectedWorkerIds.length})</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 6. CREATE REQUIREMENT MODAL */}
      {/* ==================================================================== */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="p-5 bg-gradient-to-r from-slate-50 via-white to-slate-50 border-b border-slate-100 flex items-start justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[var(--color-primary)]">
                  Labour Requisition
                </span>
                <h2 className="text-lg font-black text-slate-900 mt-0.5">
                  Log Client Worker Requirement
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Record new manpower demand from client factory.
                </p>
              </div>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRequirement} className="p-5 space-y-4">
              {/* Client & Plant Site */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Client OEM Company *
                  </label>
                  <select
                    value={createClientId}
                    onChange={e => setCreateClientId(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)]"
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Target Plant Site *
                  </label>
                  <select
                    value={createSiteId}
                    onChange={e => setCreateSiteId(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)]"
                  >
                    {clients
                      .find(c => c.id === createClientId)
                      ?.sites?.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      )) || <option value="">No sites defined</option>}
                  </select>
                </div>
              </div>

              {/* Trade Selection */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Skill Trade / Role Required *
                </label>
                <select
                  value={createSkillCategory}
                  onChange={e => setCreateSkillCategory(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)] mb-2"
                >
                  {COMMON_TRADES.map(trade => (
                    <option key={trade} value={trade}>
                      {trade}
                    </option>
                  ))}
                  <option value="CUSTOM">-- Other Custom Trade --</option>
                </select>

                {createSkillCategory === 'CUSTOM' && (
                  <input
                    type="text"
                    value={customSkill}
                    onChange={e => setCustomSkill(e.target.value)}
                    placeholder="Enter custom trade title (e.g. Laser Cutter Operator)..."
                    className="w-full h-9 px-3 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                    required
                  />
                )}
              </div>

              {/* Headcount & Target Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Headcount Required (Workers) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={createHeadcount}
                    onChange={e => setCreateHeadcount(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Needed By Joining Date *
                  </label>
                  <input
                    type="date"
                    value={createNeededDate}
                    onChange={e => setCreateNeededDate(e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)]"
                  />
                </div>
              </div>

              {/* Linked Work Order / PO (Optional) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Link to Purchase Order (Optional)
                </label>
                <select
                  value={createPoId}
                  onChange={e => setCreatePoId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:bg-white focus:ring-1 focus:ring-[var(--color-primary)]"
                >
                  <option value="">No linked PO (Spot Indent / Advance Requisition)</option>
                  {pos
                    .filter(po => !createClientId || po.clientId === createClientId)
                    .map(po => (
                      <option key={po.id} value={po.id}>
                        {po.poNumber} — Valid till {formatDate(po.endDate)}
                      </option>
                    ))}
                </select>
              </div>

              {/* Footer Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-full bg-[var(--color-primary)] hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-[var(--color-primary)]/20 cursor-pointer transition-all flex items-center gap-1.5"
                >
                  {creating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Save Requirement</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
