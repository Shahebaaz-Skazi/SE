import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal, formatDate } from '../components/UI/index.jsx';
import { PageHeader, Card, KpiCard, StatusPill, Button, ContextActionHeader } from '../components/ui';
import WorkspaceTabs from '../components/UI/WorkspaceTabs.jsx';
import {
  Users,
  Briefcase,
  Plus,
  CheckCircle2,
  AlertCircle,
  ArrowRightLeft,
  UserMinus,
  BarChart2,
  Building2,
  FileText,
  Eye,
  Trash2,
  Sparkles,
  Send,
  ShieldCheck,
  Check,
  Clock,
  Calendar,
  Truck,
  HardHat,
  PhoneCall,
  DollarSign,
  ChevronRight,
  Layers,
  HelpCircle,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const STANDARD_TRADES = [
  'Helpers / Unskilled Labour',
  'CNC Machine Operators',
  'VMC & Milling Operators',
  'MIG / TIG / Arc Welders',
  'Assembly Fitters & Mechanics',
  'Industrial Electricians',
  'Quality Control Inspectors',
  'Material Handlers & Warehouse',
  'Forklift & Crane Operators',
  'Paint Shop Technicians',
  'Tool Room Specialists',
];

const AVAILABLE_SUPERVISORS = [
  { id: 'usr-4', name: 'Kiran Supervisor', phone: '+91 98221 54321', plant: 'Tata Motors Pimpri' },
  { id: 'usr-6', name: 'Sachin Supervisor', phone: '+91 98222 65432', plant: 'Bharat Forge Mundhwa' },
  { id: 'usr-7', name: 'Vikas Supervisor', phone: '+91 98223 76543', plant: 'Mahindra Chakan' },
];

export default function Deployments() {
  const { user } = useAuth();
  const toast = useToast();
  const [deployments, setDeployments] = useState([]);
  const [bench, setBench] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [pos, setPos] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'bench'
  const [skillFilter, setSkillFilter] = useState('All');
  const [toastMessage, setToastMessage] = useState('');

  // Deploy Modal State
  const [showDeployModal, setShowDeployModal] = useState(false);
  const [deployMode, setDeployMode] = useState('bulk'); // 'bulk' | 'single'

  // Order Reference & Destination
  const [orderType, setOrderType] = useState('po'); // 'po' | 'quotation'
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [destinationPlant, setDestinationPlant] = useState('Tata Motors Ltd — Pimpri Plant 1');
  const [locationGate, setLocationGate] = useState('Gate 3 / Heavy Press Shop & Line 2');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [expectedReleaseDate, setExpectedReleaseDate] = useState(
    new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Trade Lines for Bulk Deployment
  const [tradeLines, setTradeLines] = useState([
    { id: 1, trade: 'CNC Machine Operators', count: 35, companyRatePerDay: 950, workerWagePerDay: 650 },
    { id: 2, trade: 'MIG / TIG / Arc Welders', count: 25, companyRatePerDay: 900, workerWagePerDay: 620 },
    { id: 3, trade: 'Assembly Fitters & Mechanics', count: 40, companyRatePerDay: 850, workerWagePerDay: 580 },
    { id: 4, trade: 'Helpers / Unskilled Labour', count: 50, companyRatePerDay: 750, workerWagePerDay: 520 },
  ]);

  // Operational & Logistics Settings
  const [selectedShift, setSelectedShift] = useState('General Shift (08:30 - 17:00)');
  const [selectedSupervisor, setSelectedSupervisor] = useState('usr-4');
  const [transportProvided, setTransportProvided] = useState(true);
  const [ppeIssued, setPpeIssued] = useState(true);
  const [gatePassPrefix, setGatePassPrefix] = useState('GP-TMP-2026-');
  const [overtimeDoubleRate, setOvertimeDoubleRate] = useState(true);
  const [medicalCheckPreverified, setMedicalCheckPreverified] = useState(true);

  // Single Worker Assignment State
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [singleWorkerPoId, setSingleWorkerPoId] = useState('');
  const [singleWorkerShift, setSingleWorkerShift] = useState('General');
  const [overrideOverlap, setOverrideOverlap] = useState(false);

  // Specs Inspection Drawer / Modal
  const [showSpecsModal, setShowSpecsModal] = useState(false);
  const [inspectingOrder, setInspectingOrder] = useState(null);

  // End / Transfer modals
  const [showEndModal, setShowEndModal] = useState(null);
  const [endReason, setEndReason] = useState('');
  const [showTransferModal, setShowTransferModal] = useState(null);
  const [transferSiteId, setTransferSiteId] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [depRes, benchRes, workerRes, poRes, quoRes] = await Promise.all([
        api.get('/deployments'),
        api.get('/deployments/bench'),
        api.get('/workers'),
        api.get('/purchase-orders'),
        api.get('/quotations').catch(() => ({ data: [] })),
      ]);
      setDeployments(depRes.data || []);
      setBench(benchRes.data || []);
      setWorkers(workerRes.data || []);
      setPos(poRes.data || []);
      setQuotations(quoRes.data || []);

      if (workerRes.data?.length > 0) setSelectedWorkerId(workerRes.data[0].id);
      if (poRes.data?.length > 0) {
        setSelectedOrderId(poRes.data[0].id);
        setSingleWorkerPoId(poRes.data[0].id);
        const p0 = poRes.data[0];
        setDestinationPlant(p0.clientName ? `${p0.clientName} — ${p0.siteId || 'Main Plant'}` : p0.siteId || 'Tata Motors Pimpri');
        if (p0.startDate) setStartDate(p0.startDate);
        if (p0.endDate) setExpectedReleaseDate(p0.endDate);
      }
    } catch (err) {
      console.error('Failed to load deployment records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // When user switches order in dropdown
  const handleSelectOrder = (type, id) => {
    setOrderType(type);
    setSelectedOrderId(id);
    if (type === 'po') {
      const selected = pos.find(p => p.id === id);
      if (selected) {
        setDestinationPlant(selected.clientName ? `${selected.clientName} — ${selected.siteId || 'Factory Site'}` : selected.siteId || 'Plant Site');
        if (selected.startDate) setStartDate(selected.startDate);
        if (selected.endDate) setExpectedReleaseDate(selected.endDate);
      }
    } else {
      const selected = quotations.find(q => q.id === id);
      if (selected) {
        setDestinationPlant(selected.clientName ? `${selected.clientName} — ${selected.siteId || 'Factory Site'}` : selected.siteId || 'Plant Site');
        if (selected.validUntil) setExpectedReleaseDate(selected.validUntil);
      }
    }
  };

  // Inspect the currently selected PO or Quotation
  const handleOpenCurrentSpecs = () => {
    let order = null;
    if (orderType === 'po') {
      order = pos.find(p => p.id === selectedOrderId) || pos[0];
    } else {
      order = quotations.find(q => q.id === selectedOrderId) || quotations[0];
    }
    if (order) {
      setInspectingOrder(order);
      setShowSpecsModal(true);
    } else {
      toast.warning('No purchase order or quotation selected to inspect.');
    }
  };

  // Auto-fill trade lines directly from PO or Quotation
  const handleAutoFillFromOrder = (order) => {
    if (!order) return;
    const lines = order.lines || [];
    if (lines.length > 0) {
      const formattedLines = lines.map((l, idx) => {
        const rate = l.ratePerDayPaise ? Math.round(l.ratePerDayPaise / 100) : (l.ratePerDay || 850);
        const wage = l.workerWagePerDay || Math.round(rate * 0.68); // standard ~68% contractor payout
        return {
          id: Date.now() + idx,
          trade: l.trade || l.designation || `Trade Category ${idx + 1}`,
          count: l.headcount || l.quantity || 25,
          companyRatePerDay: rate,
          workerWagePerDay: wage,
        };
      });
      setTradeLines(formattedLines);
      toast.success(`Loaded ${formattedLines.length} trade lines directly from ${order.poNumber || order.quotationNo}!`);
      setShowSpecsModal(false);
    } else {
      toast.info('Selected document does not have itemized trade line items. You can add lines manually below.');
    }
  };

  // Trade Lines Handlers
  const handleAddTradeLine = () => {
    const newId = Date.now();
    setTradeLines([
      ...tradeLines,
      {
        id: newId,
        trade: STANDARD_TRADES[tradeLines.length % STANDARD_TRADES.length],
        count: 20,
        companyRatePerDay: 850,
        workerWagePerDay: 580,
      },
    ]);
  };

  const handleUpdateTradeLine = (id, field, value) => {
    setTradeLines(tradeLines.map(t => {
      if (t.id === id) {
        return { ...t, [field]: value };
      }
      return t;
    }));
  };

  const handleRemoveTradeLine = (id) => {
    if (tradeLines.length === 1) {
      toast.warning('At least one trade line must remain.');
      return;
    }
    setTradeLines(tradeLines.filter(t => t.id !== id));
  };

  // Live Financial Computations
  const totalBulkWorkers = tradeLines.reduce((acc, t) => acc + Number(t.count || 0), 0);
  const totalDailyBilled = tradeLines.reduce(
    (acc, t) => acc + (Number(t.count || 0) * Number(t.companyRatePerDay || 0)),
    0
  );
  const totalDailyWage = tradeLines.reduce(
    (acc, t) => acc + (Number(t.count || 0) * Number(t.workerWagePerDay || 0)),
    0
  );
  const netDailyMargin = totalDailyBilled - totalDailyWage;
  const marginPercentage = totalDailyBilled > 0 ? Math.round((netDailyMargin / totalDailyBilled) * 100) : 0;
  const monthlyRunRate = netDailyMargin * 26; // 26 working days standard

  // Submit Bulk Deployment
  const handleBulkDeploy = async (e) => {
    e.preventDefault();
    if (tradeLines.length === 0) {
      toast.warning('Please add at least one trade category with worker count.');
      return;
    }
    if (totalBulkWorkers <= 0) {
      toast.warning('Please enter a total worker headcount greater than 0.');
      return;
    }

    try {
      setLoading(true);
      const selectedPo = orderType === 'po' ? pos.find(p => p.id === selectedOrderId) : null;
      const selectedQuo = orderType === 'quotation' ? quotations.find(q => q.id === selectedOrderId) : null;
      const clientName = selectedPo?.clientName || selectedQuo?.clientName || 'Client Factory OEM';

      const payload = {
        purchaseOrderId: selectedPo?.id || undefined,
        clientName,
        destinationPlant,
        location: locationGate,
        startDate,
        expectedReleaseDate,
        shift: selectedShift,
        supervisorId: selectedSupervisor,
        supervisorName: AVAILABLE_SUPERVISORS.find(s => s.id === selectedSupervisor)?.name || 'Kiran Supervisor',
        transportProvided,
        ppeIssued,
        gatePassPrefix,
        tradeLines,
      };

      const res = await api.post('/deployments/bulk', payload);

      // Trigger live refresh of notification bell in top navbar
      window.dispatchEvent(new CustomEvent('notifications-refresh'));
      window.dispatchEvent(new CustomEvent('notifications-resolve', { detail: { links: ['deployments'] } }));

      setToastMessage(
        `🎉 Successfully deployed ${totalBulkWorkers} workers to ${destinationPlant}! Live Owner mobile alert dispatched with Operator ID (${user?.name || 'Authorized User'}, ${user?.role || 'HR'}). Daily Profit: +₹${netDailyMargin.toLocaleString('en-IN')}/day.`
      );
      toast.success(`Successfully deployed ${totalBulkWorkers} workers to ${destinationPlant}!`);
      setTimeout(() => setToastMessage(''), 8000);

      setShowDeployModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to execute bulk deployment');
    } finally {
      setLoading(false);
    }
  };

  // Submit Single Worker Deployment (Fallback)
  const handleDeploySingleWorker = async (e) => {
    e.preventDefault();
    try {
      await api.post('/deployments', {
        workerId: selectedWorkerId,
        purchaseOrderId: singleWorkerPoId,
        shift: singleWorkerShift,
        startDate: new Date().toISOString().split('T')[0],
        overrideValidation: overrideOverlap,
      });
      const workerName = workers.find(w => w.id === selectedWorkerId)?.name || 'Worker';
      setToastMessage(`🎉 Worker ${workerName} successfully deployed to site! Placement recorded in live workforce database.`);
      setTimeout(() => setToastMessage(''), 5000);
      setShowDeployModal(false);
      setOverrideOverlap(false);
      fetchData();
    } catch (err) {
      const errorMsg = err.response?.data?.error || 'Failed to deploy worker';
      if (err.response?.data?.requiresOverride) {
        if (confirm(`${errorMsg}\n\nWould you like to log an administrative override?`)) {
          setOverrideOverlap(true);
        }
      } else {
        toast.error(errorMsg);
      }
    }
  };

  const handleEndDeployment = async () => {
    if (!endReason.trim()) { toast.warning('Reason is required'); return; }
    try {
      await api.post(`/deployments/${showEndModal}/end`, { reason: endReason });
      setShowEndModal(null);
      setEndReason('');
      toast.success('Deployment ended successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to end deployment');
    }
  };

  const handleTransferDeployment = async () => {
    if (!transferReason.trim()) { toast.warning('Reason is required'); return; }
    try {
      await api.post(`/deployments/${showTransferModal}/transfer`, {
        newSiteId: transferSiteId || 'site-tm-2',
        reason: transferReason,
      });
      setShowTransferModal(null);
      setTransferReason('');
      toast.success('Worker transferred successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to transfer deployment');
    }
  };

  const filteredBench = skillFilter === 'All' ? bench : bench.filter(b => b.skillCategory === skillFilter);
  const activeCount = deployments.filter(d => d.status === 'ACTIVE').length;
  const benchCount = bench.length;
  const totalCount = activeCount + benchCount;
  const utilization = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  // Aggregate site-wise headcount for chart
  const siteMap = {};
  deployments.filter(d => d.status === 'ACTIVE').forEach(d => {
    const site = d.siteName || d.siteId || 'Tata Motors Pimpri';
    siteMap[site] = (siteMap[site] || 0) + 1;
  });
  const siteChartData = Object.entries(siteMap).map(([site, count]) => ({ site, count }));

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      {/* Calm Stitch Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">
            Workforce Allocation • Client Plant Operations
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            Site Assignments & Available Bench
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Deploy industrial workers in bulk to client POs with multi-trade rates, site logistics, and instant floor verification.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => {
              setDeployMode('bulk');
              setShowDeployModal(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-bold shadow-xs hover:shadow-sm hover:brightness-110 transition-all cursor-pointer"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Deploy Workforce (PO)</span>
          </button>
        </div>
      </div>

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs flex items-center justify-between shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
          <button onClick={() => setToastMessage('')} className="text-emerald-700 font-bold ml-3 cursor-pointer text-base">×</button>
        </div>
      )}

      {/* Row 1: The 4 Hero KPI Cards Matching Stitch (Card 1 Dark Navy) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <KpiCard
          variant="hero"
          label="Working on Site"
          value={activeCount}
          delta="↑ +8% vs last month"
          trend="up"
          onClick={() => setActiveTab('active')}
        />
        <KpiCard
          label="Free / Available Bench"
          value={benchCount}
          delta="Ready for deployment today"
          trend="neutral"
          onClick={() => setActiveTab('bench')}
        />
        <KpiCard
          label="Workforce Utilization"
          value={`${utilization}%`}
          delta="Active vs total workforce"
          trend="up"
          onClick={() => setActiveTab('active')}
        />
        <KpiCard
          label="Client Factory Sites"
          value={Object.keys(siteMap).length || 8}
          delta="Across 8 Tier-1 plants"
          trend="neutral"
          onClick={() => setActiveTab('active')}
        />
      </div>

      {/* Recharts Site Headcount Distribution Chart */}
      {siteChartData.length > 0 && (
        <Card padding="md">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/60">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[var(--color-primary)]" />
                Workers at Each Factory Site
              </h3>
              <p className="text-[12px] text-slate-500 font-medium">Headcount deployed across client manufacturing units</p>
            </div>
            <button
              onClick={() => {
                setDeployMode('bulk');
                setShowDeployModal(true);
              }}
              className="px-3.5 py-1.5 rounded-full bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-[#011E2A] flex items-center gap-1.5 transition-all shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Bulk Deploy to Site</span>
            </button>
          </div>

          <div className="h-44 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={siteChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <XAxis dataKey="site" axisLine={false} tickLine={false} fontSize={11} stroke="#64748b" />
                <YAxis axisLine={false} tickLine={false} fontSize={11} stroke="#94a3b8" allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: 'rgba(1, 39, 55, 0.04)' }}
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(255, 255, 255, 0.9)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
                    background: 'rgba(255, 255, 255, 0.92)',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                  formatter={(val) => [`${val} Workers`, 'Working on Site']}
                />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[8, 8, 0, 0]} maxBarSize={52} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <WorkspaceTabs
        title="Deployment workspaces"
        description="Move workers from a ready bench to live client-site assignments with a clear capacity view."
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { value: 'active', label: 'Active site assignments', description: 'Monitor working workers, sites and releases', icon: Building2, badge: activeCount },
          { value: 'bench', label: 'Ready workforce bench', description: 'Review available people before assignment', icon: Users, badge: benchCount },
        ]}
      />

      <div className="flex items-center justify-end px-1 text-xs text-slate-500 font-medium">
        Contractor supply capacity: <span className="ml-1 font-bold text-slate-800">200–500 heads/batch</span>
      </div>

      {/* TAB: ACTIVE DEPLOYMENTS */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {deployments.length === 0 ? (
            <div className="glass-card rounded-[24px] p-12 text-center text-xs text-slate-500 border border-white/80">
              No workers currently deployed to active purchase orders.
            </div>
          ) : (
            <div className="glass-card rounded-[24px] overflow-hidden border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-white/80 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="p-3.5 pl-5">Worker</th>
                      <th className="p-3.5">Skill Category</th>
                      <th className="p-3.5">Site / PO</th>
                      <th className="p-3.5">Shift</th>
                      <th className="p-3.5">Started</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 pr-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100/70">
                    {deployments.map(d => (
                      <tr key={d.id} className="hover:bg-white/60 transition-colors">
                        <td className="p-3.5 pl-5 font-semibold text-slate-900">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[#012737] text-xs shadow-inner">
                              {(d.worker?.name || 'W').charAt(0)}
                            </div>
                            <div>
                              <div>{d.worker?.name || 'Worker'}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{d.worker?.workerId}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/50">
                            {d.worker?.skillCategory}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <div className="font-semibold text-slate-800">{d.siteName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{d.po?.poNumber}</div>
                        </td>
                        <td className="p-3.5">
                          <span className="font-medium text-slate-700">{d.shift}</span>
                        </td>
                        <td className="p-3.5 text-slate-600">{formatDate(d.startDate)}</td>
                        <td className="p-3.5">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                            d.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                              : 'bg-slate-100 text-slate-600 border border-slate-200/60'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${d.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'}`}></span>
                            {d.status}
                          </span>
                        </td>
                        <td className="p-3.5 pr-5 text-right">
                          {d.status === 'ACTIVE' && (
                            <div className="flex justify-end gap-2">
                              <button
                                onClick={() => { setShowTransferModal(d.id); setTransferReason(''); }}
                                className="px-3 py-1 rounded-full text-[11px] font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200/60 cursor-pointer flex items-center gap-1"
                              >
                                <ArrowRightLeft className="w-3 h-3" />
                                <span>Transfer</span>
                              </button>
                              <button
                                onClick={() => { setShowEndModal(d.id); setEndReason(''); }}
                                className="px-3 py-1 rounded-full text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 cursor-pointer flex items-center gap-1"
                              >
                                <UserMinus className="w-3 h-3" />
                                <span>Release to Bench</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: BENCH WORKERS */}
      {activeTab === 'bench' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Filter Skill:</span>
              <div className="flex gap-1.5 flex-wrap">
                {['All', 'Skilled', 'Semi-Skilled', 'Unskilled', 'Highly Skilled'].map(sk => (
                  <button
                    key={sk}
                    onClick={() => setSkillFilter(sk)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      skillFilter === sk
                        ? 'bg-[var(--color-primary)] text-white shadow-xs'
                        : 'bg-white/80 text-slate-600 hover:bg-white border border-slate-200/60'
                    }`}
                  >
                    {sk}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-xs text-slate-500 font-medium">
              Showing <span className="font-bold text-slate-900">{filteredBench.length}</span> verified workers ready
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBench.map(w => (
              <div
                key={w.id}
                className="glass-card rounded-[22px] p-4 border border-white/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-2xl bg-[var(--color-primary)] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                        {(w.name || 'W').charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs">{w.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{w.workerId}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      On Bench
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Trade:</span>
                      <span className="font-semibold text-slate-800">{w.skillCategory}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Wage Rate:</span>
                      <span className="font-mono font-bold text-slate-900">₹{w.dailyWage || 650}/day</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">ID Verification:</span>
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Aadhaar Verified
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setSelectedWorkerId(w.id);
                    setDeployMode('single');
                    setShowDeployModal(true);
                  }}
                  className="w-full mt-3 py-2 bg-[#012737] text-white text-xs font-bold rounded-xl hover:bg-[#011E2A] transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1"
                >
                  <span>Deploy Worker</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* BULK / SINGLE WORKER DEPLOYMENT MODAL                          */}
      {/* ============================================================== */}
      {showDeployModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-[28px] shadow-2xl border border-white/80 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            {/* Modal Top Bar */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-[#012737] to-slate-900 text-white shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider border border-emerald-400/30">
                      Workforce Dispatch
                    </span>
                    <span className="text-slate-300 text-xs">· Sonali Labour Contractors</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-emerald-400" />
                    Deploy Workforce to Client Work Order
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Supply 20 to 500+ workers with multi-trade rates, plant logistics, and automatic Owner phone notification.
                  </p>
                </div>
                <button
                  onClick={() => setShowDeployModal(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Mode Toggle: Bulk Work Order vs Single Worker */}
              <div className="flex gap-2 mt-4 pt-3 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => setDeployMode('bulk')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    deployMode === 'bulk'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Bulk Work Order (20 – 500+ Workers)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeployMode('single')}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                    deployMode === 'single'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Single Worker Placement</span>
                </button>
              </div>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs">
              {deployMode === 'bulk' ? (
                <form onSubmit={handleBulkDeploy} className="space-y-6">
                  {/* STEP 1: PO / QUOTATION SELECTION & INLINE INSPECTION */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-black flex items-center justify-center">
                          1
                        </span>
                        <label className="font-bold uppercase tracking-wider text-slate-800 text-[11px]">
                          Select Purchase Order (PO) or Approved Quotation
                        </label>
                      </div>

                      {/* Source Type Selector */}
                      <div className="flex items-center bg-white rounded-lg p-0.5 border border-slate-200">
                        <button
                          type="button"
                          onClick={() => {
                            setOrderType('po');
                            if (pos.length > 0) handleSelectOrder('po', pos[0].id);
                          }}
                          className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                            orderType === 'po' ? 'bg-[#012737] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Active POs ({pos.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOrderType('quotation');
                            if (quotations.length > 0) handleSelectOrder('quotation', quotations[0].id);
                          }}
                          className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                            orderType === 'quotation' ? 'bg-[#012737] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Approved Quotations ({quotations.length})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                      <div className="md:col-span-8">
                        <select
                          value={selectedOrderId}
                          onChange={(e) => handleSelectOrder(orderType, e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                        >
                          {orderType === 'po' ? (
                            pos.map(p => (
                              <option key={p.id} value={p.id}>
                                {p.poNumber} — {p.clientName || 'Client'} [{p.siteId || 'Plant'}] (₹{(p.totalValuePaise ? (p.totalValuePaise/100000).toFixed(1) : 0)}L budget)
                              </option>
                            ))
                          ) : (
                            quotations.map(q => (
                              <option key={q.id} value={q.id}>
                                {q.quotationNo} — {q.clientName || 'Client'} [Valid till {q.validUntil}] (₹{((q.grandTotalPaise || 0)/100000).toFixed(1)}L)
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      {/* Prominent Inspection Button */}
                      <div className="md:col-span-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleOpenCurrentSpecs}
                          className="w-full px-3.5 py-2.5 bg-sky-50 text-sky-900 hover:bg-sky-100 border border-sky-300/80 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer text-xs"
                          title="Open and inspect full line items, rates and clauses of this order"
                        >
                          <Eye className="w-4 h-4 text-sky-700" />
                          <span>Inspect PO Specs</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* STEP 2: DESTINATION PLANT & LOCATION */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-black flex items-center justify-center">
                        2
                      </span>
                      <label className="font-bold uppercase tracking-wider text-slate-800 text-[11px]">
                        Destination Manufacturing Plant & Site Gate
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Destination Plant / OEM Unit</label>
                        <input
                          type="text"
                          value={destinationPlant}
                          onChange={(e) => setDestinationPlant(e.target.value)}
                          placeholder="e.g. Tata Motors Ltd — Pimpri Plant 1"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Internal Location / Gate / Bay</label>
                        <input
                          type="text"
                          value={locationGate}
                          onChange={(e) => setLocationGate(e.target.value)}
                          placeholder="e.g. Gate 3 / Heavy Press Shop & Assembly Line 2"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* STEP 3: DEPLOYMENT DATES */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-black flex items-center justify-center">
                          3
                        </span>
                        <label className="font-bold uppercase tracking-wider text-slate-800 text-[11px]">
                          Deployment Duration (From Date to Till Date)
                        </label>
                      </div>
                      <span className="text-[11px] font-bold text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                        {Math.max(1, Math.round((new Date(expectedReleaseDate) - new Date(startDate)) / (1000 * 3600 * 24)))} Days Active Period
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">From Date (Start of Duty)</label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Till Date (Work Order Expiry / Release)</label>
                        <input
                          type="date"
                          value={expectedReleaseDate}
                          onChange={(e) => setExpectedReleaseDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* STEP 4: MULTI-TRADE WORKER HEADCOUNT & RATES BREAKDOWN */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-black flex items-center justify-center">
                          4
                        </span>
                        <div>
                          <label className="font-bold uppercase tracking-wider text-slate-800 text-[11px]">
                            Worker Trades, Headcount & Daily Wages Breakdown
                          </label>
                          <div className="text-[10px] text-slate-500">
                            Specify billing rate client pays vs wage paid to worker for each trade category
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const order = orderType === 'po' ? pos.find(p => p.id === selectedOrderId) : quotations.find(q => q.id === selectedOrderId);
                            handleAutoFillFromOrder(order);
                          }}
                          className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                          <span>Auto-Fill from Order</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleAddTradeLine}
                          className="px-3 py-1.5 bg-[var(--color-primary)] hover:bg-[#011E2A] text-white rounded-xl text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>+ Add Trade Line</span>
                        </button>
                      </div>
                    </div>

                    {/* Trade Lines Table */}
                    <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200 text-[10.5px] uppercase tracking-wider">
                          <tr>
                            <th className="p-3 pl-4">Worker Trade / Type</th>
                            <th className="p-3 text-center w-28">Headcount</th>
                            <th className="p-3 text-right w-36">Client Pays (₹/day)</th>
                            <th className="p-3 text-right w-36">We Pay Worker (₹/day)</th>
                            <th className="p-3 text-right w-32">Daily Margin</th>
                            <th className="p-3 pr-4 text-center w-12">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {tradeLines.map((line, index) => {
                            const perHeadMargin = Number(line.companyRatePerDay || 0) - Number(line.workerWagePerDay || 0);
                            const totalLineMargin = perHeadMargin * Number(line.count || 0);
                            return (
                              <tr key={line.id} className="hover:bg-slate-50/70 transition-colors">
                                <td className="p-2.5 pl-4">
                                  <input
                                    type="text"
                                    list={`trades-list-${line.id}`}
                                    value={line.trade}
                                    onChange={(e) => handleUpdateTradeLine(line.id, 'trade', e.target.value)}
                                    placeholder="Enter or select worker trade"
                                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                                    required
                                  />
                                  <datalist id={`trades-list-${line.id}`}>
                                    {STANDARD_TRADES.map(st => (
                                      <option key={st} value={st} />
                                    ))}
                                  </datalist>
                                </td>
                                <td className="p-2.5 text-center">
                                  <input
                                    type="number"
                                    min="1"
                                    max="1000"
                                    value={line.count}
                                    onChange={(e) => handleUpdateTradeLine(line.id, 'count', Math.max(1, parseInt(e.target.value) || 1))}
                                    className="w-20 px-2 py-1.5 text-center bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                                    required
                                  />
                                </td>
                                <td className="p-2.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <span className="text-slate-400 font-mono text-[11px]">₹</span>
                                    <input
                                      type="number"
                                      min="100"
                                      step="10"
                                      value={line.companyRatePerDay}
                                      onChange={(e) => handleUpdateTradeLine(line.id, 'companyRatePerDay', Math.max(0, parseInt(e.target.value) || 0))}
                                      className="w-24 px-2 py-1.5 text-right bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                                      required
                                    />
                                  </div>
                                </td>
                                <td className="p-2.5 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    <span className="text-slate-400 font-mono text-[11px]">₹</span>
                                    <input
                                      type="number"
                                      min="100"
                                      step="10"
                                      value={line.workerWagePerDay}
                                      onChange={(e) => handleUpdateTradeLine(line.id, 'workerWagePerDay', Math.max(0, parseInt(e.target.value) || 0))}
                                      className="w-24 px-2 py-1.5 text-right bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                                      required
                                    />
                                  </div>
                                </td>
                                <td className="p-2.5 text-right">
                                  <span className={`font-mono font-bold text-[11px] ${totalLineMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                                    {totalLineMargin >= 0 ? `+₹${totalLineMargin.toLocaleString('en-IN')}` : `-₹${Math.abs(totalLineMargin).toLocaleString('en-IN')}`}
                                  </span>
                                  <div className="text-[10px] text-slate-400 font-mono">
                                    +₹{perHeadMargin}/head
                                  </div>
                                </td>
                                <td className="p-2.5 pr-4 text-center">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveTradeLine(line.id)}
                                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                    title="Remove this trade line"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* LIVE FINANCIALS & PROFIT BANNER */}
                    <div className="p-4 rounded-xl bg-gradient-to-r from-emerald-950 via-[#012737] to-slate-900 text-white shadow-md">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                        <div className="border-r border-white/10 pr-2">
                          <div className="text-[10px] uppercase font-bold text-slate-300">Total Headcount</div>
                          <div className="text-xl sm:text-2xl font-black text-emerald-400 font-mono mt-0.5">
                            {totalBulkWorkers} <span className="text-xs font-normal text-slate-300">Workers</span>
                          </div>
                        </div>
                        <div className="border-r border-white/10 pr-2">
                          <div className="text-[10px] uppercase font-bold text-slate-300">Client Daily Billing</div>
                          <div className="text-lg sm:text-xl font-black text-white font-mono mt-0.5">
                            ₹{totalDailyBilled.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div className="border-r border-white/10 pr-2">
                          <div className="text-[10px] uppercase font-bold text-slate-300">Daily Worker Wages</div>
                          <div className="text-lg sm:text-xl font-black text-slate-300 font-mono mt-0.5">
                            ₹{totalDailyWage.toLocaleString('en-IN')}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] uppercase font-bold text-emerald-300">Daily Profit Margin</div>
                          <div className="text-lg sm:text-xl font-black text-emerald-400 font-mono mt-0.5">
                            +₹{netDailyMargin.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[10px] text-emerald-300 font-bold">
                            {marginPercentage}% gross margin
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px] text-slate-300">
                        <span>Projected Monthly Run-Rate (26 working days):</span>
                        <span className="font-mono font-bold text-emerald-300">
                          Billed: ₹{((totalDailyBilled * 26) / 100000).toFixed(2)} Lakhs · Net Profit: +₹{(monthlyRunRate / 100000).toFixed(2)} Lakhs/mo
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* STEP 5: SHIFT, SUPERVISOR & OPERATIONAL LOGISTICS */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-black flex items-center justify-center">
                        5
                      </span>
                      <label className="font-bold uppercase tracking-wider text-slate-800 text-[11px]">
                        Shift, Site Supervisor & Operational Settings
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Shift Timing</label>
                        <select
                          value={selectedShift}
                          onChange={(e) => setSelectedShift(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                        >
                          <option value="General Shift (08:30 - 17:00)">General Shift (08:30 - 17:00)</option>
                          <option value="Morning Shift (06:00 - 14:00)">Morning Shift (06:00 - 14:00)</option>
                          <option value="Second Shift (14:00 - 22:00)">Second Shift (14:00 - 22:00)</option>
                          <option value="Night Shift (22:00 - 06:00)">Night Shift (22:00 - 06:00)</option>
                          <option value="3-Shift Rotational (A/B/C)">3-Shift Rotational (A/B/C)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Plant Supervisor In-Charge</label>
                        <select
                          value={selectedSupervisor}
                          onChange={(e) => setSelectedSupervisor(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                        >
                          {AVAILABLE_SUPERVISORS.map(s => (
                            <option key={s.id} value={s.id}>
                              {s.name} ({s.plant})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Gate Pass Batch Prefix</label>
                        <input
                          type="text"
                          value={gatePassPrefix}
                          onChange={(e) => setGatePassPrefix(e.target.value)}
                          placeholder="e.g. GP-TMP-2026-"
                          className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                        />
                      </div>
                    </div>

                    {/* Operational Checkboxes */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                      <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={transportProvided}
                          onChange={(e) => setTransportProvided(e.target.checked)}
                          className="w-4 h-4 text-[#012737] rounded border-slate-300"
                        />
                        <div>
                          <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <Truck className="w-3.5 h-3.5 text-sky-600" /> Transport Provided by Contractor
                          </div>
                          <div className="text-[10px] text-slate-500">Pick-up bus service mapped to plant routes</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ppeIssued}
                          onChange={(e) => setPpeIssued(e.target.checked)}
                          className="w-4 h-4 text-[#012737] rounded border-slate-300"
                        />
                        <div>
                          <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <HardHat className="w-3.5 h-3.5 text-amber-600" /> Mandatory Safety PPE Issued
                          </div>
                          <div className="text-[10px] text-slate-500">Steel-toe shoes, helmets & high-vis jackets</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={medicalCheckPreverified}
                          onChange={(e) => setMedicalCheckPreverified(e.target.checked)}
                          className="w-4 h-4 text-[#012737] rounded border-slate-300"
                        />
                        <div>
                          <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Medical & ESI Gate Clearance
                          </div>
                          <div className="text-[10px] text-slate-500">Pre-approved health certificate & ESIC active</div>
                        </div>
                      </label>

                      <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-slate-200 hover:border-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={overtimeDoubleRate}
                          onChange={(e) => setOvertimeDoubleRate(e.target.checked)}
                          className="w-4 h-4 text-[#012737] rounded border-slate-300"
                        />
                        <div>
                          <div className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-indigo-600" /> Double Overtime (2.0x OT Rate)
                          </div>
                          <div className="text-[10px] text-slate-500">Calculated as per Factories Act 1948 section 59</div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* INSTANT OWNER PHONE NOTIFICATION PREVIEW */}
                  <div className="p-3.5 rounded-2xl bg-sky-50/80 border border-sky-200 flex items-start gap-3">
                    <div className="p-2 rounded-xl bg-sky-600 text-white shrink-0 mt-0.5">
                      <PhoneCall className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-sky-950 text-xs flex items-center gap-2">
                        <span>Real-Time Owner Alert & Audit Trail Dispatch</span>
                        <span className="px-2 py-0.5 rounded-full bg-sky-200/60 text-sky-800 font-mono text-[10px]">
                          SMS + Mobile Push + App Bell
                        </span>
                      </div>
                      <p className="text-[11px] text-sky-800 mt-0.5">
                        Submitting this form immediately triggers a notification dispatch to <strong>Sonali Patil (Owner, ID: usr-1)</strong> with full audit attribution: authorized by <strong>{user?.name || 'Staff User'} ({user?.role || 'HR'}, ID: {user?.id || 'usr-x'})</strong> on {new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })} IST with client breakdown and profit margins.
                      </p>
                    </div>
                  </div>

                  {/* FORM ACTIONS */}
                  <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowDeployModal(false)}
                      className="px-5 py-2.5 border border-slate-300 rounded-full font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={loading || totalBulkWorkers <= 0}
                      className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-[#012737] text-white font-bold rounded-full hover:brightness-110 shadow-lg shadow-emerald-700/20 transition-all cursor-pointer text-xs flex items-center gap-2 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Deploy {totalBulkWorkers} Workers to Site</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* SINGLE WORKER PLACEMENT (ALTERNATIVE) */
                <form onSubmit={handleDeploySingleWorker} className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900 text-xs">Individual Worker Placement</div>
                      <div className="text-[11px] text-slate-500">Assign a single specialized technician or bench replacement to a site.</div>
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                      Single Mode
                    </span>
                  </div>

                  <div>
                    <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1 text-[11px]">Worker</label>
                    <select
                      value={selectedWorkerId}
                      onChange={(e) => setSelectedWorkerId(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                    >
                      {workers.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.name} ({w.workerId}) — {w.skillCategory || w.skill} [Wage: ₹{w.dailyWage || 650}/day]
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1 text-[11px]">Destination Plant / PO</label>
                      <select
                        value={singleWorkerPoId}
                        onChange={(e) => setSingleWorkerPoId(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                      >
                        {pos.map(p => (
                          <option key={p.id} value={p.id}>
                            {p.clientName ? `${p.clientName} — ${p.siteId || 'Factory'} (${p.poNumber})` : `${p.poNumber}`}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1 text-[11px]">Shift</label>
                      <select
                        value={singleWorkerShift}
                        onChange={(e) => setSingleWorkerShift(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                      >
                        <option value="General">General (8 hrs)</option>
                        <option value="Morning">Morning Shift</option>
                        <option value="Second">Second Shift</option>
                        <option value="Night">Night Shift</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setShowDeployModal(false)}
                      className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
                    >
                      Confirm Placement
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PO / QUOTATION SPECS INSPECTOR MODAL                          */}
      {/* ============================================================== */}
      {showSpecsModal && inspectingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-white rounded-[26px] shadow-2xl border border-white/80 w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-150">
            {/* Top Bar */}
            <div className="p-5 bg-gradient-to-r from-sky-900 to-[#012737] text-white flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-sky-400/20 text-sky-200 text-[10px] font-extrabold uppercase tracking-wider border border-sky-400/30">
                    Order Inspection
                  </span>
                  <span className="text-sky-200 text-xs font-mono">{inspectingOrder.poNumber || inspectingOrder.quotationNo}</span>
                </div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-sky-400" />
                  {inspectingOrder.clientName || 'Client Order Specifications'}
                </h3>
              </div>
              <button
                onClick={() => setShowSpecsModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-bold transition-all cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {/* Order Meta Ribbon */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Document No</div>
                  <div className="font-mono font-bold text-slate-900">{inspectingOrder.poNumber || inspectingOrder.quotationNo}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Client / OEM</div>
                  <div className="font-bold text-slate-900">{inspectingOrder.clientName || 'Industrial Client'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Target Plant</div>
                  <div className="font-bold text-slate-900">{inspectingOrder.siteId || 'Main Plant Unit'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Value</div>
                  <div className="font-mono font-bold text-emerald-700">
                    ₹{((inspectingOrder.totalValuePaise || inspectingOrder.grandTotalPaise || 0) / 100000).toFixed(2)} Lakhs
                  </div>
                </div>
              </div>

              {/* Itemized Line Items */}
              <div>
                <h4 className="font-bold text-slate-900 mb-2 flex items-center justify-between">
                  <span>Authorized Line Items & Trade Headcount</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    {(inspectingOrder.lines || []).length} trades listed in contract
                  </span>
                </h4>

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 text-[10.5px] uppercase tracking-wider">
                      <tr>
                        <th className="p-2.5 pl-3">Trade / Role</th>
                        <th className="p-2.5 text-center">Headcount</th>
                        <th className="p-2.5 text-right">Billing Rate (₹/day)</th>
                        <th className="p-2.5 pr-3 text-right">Overtime Terms</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(inspectingOrder.lines || []).length === 0 ? (
                        <tr>
                          <td colSpan="4" className="p-4 text-center text-slate-400">
                            No specific line item breakdown found in this document.
                          </td>
                        </tr>
                      ) : (
                        (inspectingOrder.lines || []).map((l, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="p-2.5 pl-3 font-semibold text-slate-900">
                              {l.trade || l.designation || `Trade #${idx + 1}`}
                            </td>
                            <td className="p-2.5 text-center font-mono font-bold text-slate-800">
                              {l.headcount || l.quantity || '—'}
                            </td>
                            <td className="p-2.5 text-right font-mono font-bold text-emerald-800">
                              ₹{l.ratePerDayPaise ? Math.round(l.ratePerDayPaise / 100) : (l.ratePerDay || 850)}/day
                            </td>
                            <td className="p-2.5 pr-3 text-right text-slate-600 font-medium text-[11px]">
                              {l.otTerms || '2.0x Double OT'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Statutory Terms Note */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900">
                <strong>Statutory & Commercial Terms:</strong> 8-hour shift standard. Overtime paid at double normal rate under Factories Act 1948 Section 59. GST extra as applicable @ 18%.
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => setShowSpecsModal(false)}
                className="px-4 py-2 border border-slate-300 rounded-full font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer text-xs"
              >
                Close Specs
              </button>
              <button
                type="button"
                onClick={() => handleAutoFillFromOrder(inspectingOrder)}
                className="px-5 py-2 bg-[var(--color-primary)] text-white font-bold rounded-full hover:bg-[#011E2A] transition-all shadow-xs cursor-pointer text-xs flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Apply All Lines to Deployment Plan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* END DEPLOYMENT MODAL */}
      {showEndModal && (
        <Modal title="End Worker Deployment" onClose={() => setShowEndModal(null)}>
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">Ending an assignment releases the worker back to the bench. A reason is required.</p>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Reason for Ending</label>
              <textarea
                rows="3"
                value={endReason}
                onChange={(e) => setEndReason(e.target.value)}
                placeholder="e.g. Project phase completed, worker requested leave, or client requirement reduced."
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                required
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowEndModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleEndDeployment}
                className="px-5 py-2 bg-rose-600 text-white font-bold rounded-full hover:bg-rose-700 shadow-md shadow-rose-600/20 cursor-pointer"
              >
                Confirm End
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* TRANSFER MODAL */}
      {showTransferModal && (
        <Modal title="Transfer Worker to New Site" onClose={() => setShowTransferModal(null)}>
          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Target Site</label>
              <select
                value={transferSiteId}
                onChange={(e) => setTransferSiteId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
              >
                <option value="site-tm-2">Chikhali Parts Depot</option>
                <option value="site-tm-3">Bhosari Component Assembly</option>
              </select>
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Transfer Reason</label>
              <textarea
                rows="3"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder="e.g. Urgent demand at Chikhali depot"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                required
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowTransferModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleTransferDeployment}
                className="px-5 py-2 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
