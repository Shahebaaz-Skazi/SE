import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { PageHeader, Card, KpiCard, StatusPill, Button } from '../components/ui';
import { ShoppingBag, DollarSign, Plus, CheckCircle2, AlertTriangle, TrendingUp, BarChart2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext.jsx';

const STATUS_MAP = {
  Open: 'badge-blue',
  'In Progress': 'badge-yellow',
  Completed: 'badge-green',
  Closed: 'badge-gray',
  Expired: 'badge-red',
  Cancelled: 'badge-red',
};

export default function PurchaseOrders() {
  const { user } = useAuth();
  const toast = useToast();
  const [pos, setPos] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedPO, setSelectedPO] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAmendModal, setShowAmendModal] = useState(false);
  const [amendReason, setAmendReason] = useState('');
  const [amendNewValue, setAmendNewValue] = useState('');
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeReason, setCloseReason] = useState('');

  // Create PO Form state
  const [newPoNumber, setNewPoNumber] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-10-31');
  const [totalValue, setTotalValue] = useState(500000);
  const [lines, setLines] = useState([
    { skillCategory: 'Skilled Welder', headcountRequired: 3, ratePerDay: 800 },
  ]);

  const fetchPOs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/purchase-orders');
      setPos(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const res = await api.get('/clients');
      setClients(res.data);
      if (res.data.length > 0) {
        setSelectedClientId(res.data[0].id);
        setSelectedSiteId(res.data[0].sites[0]?.id || '');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchPOs();
    fetchClients();
  }, []);

  const openPODetail = async (po) => {
    try {
      const res = await api.get(`/purchase-orders/${po.id}`);
      setSelectedPO(res.data);
      setActiveTab('overview');
    } catch (err) {
      toast.error('Failed to load PO details');
    }
  };

  const handleCreatePO = async (e) => {
    e.preventDefault();
    try {
      await api.post('/purchase-orders', {
        poNumber: newPoNumber,
        clientId: selectedClientId,
        siteId: selectedSiteId,
        startDate,
        endDate,
        totalValuePaise: Math.round(Number(totalValue) * 100),
        lines: lines.map(l => ({
          skillCategory: l.skillCategory,
          headcountRequired: Number(l.headcountRequired),
          ratePerDayPaise: Math.round(Number(l.ratePerDay) * 100),
        })),
      });

      setShowCreateModal(false);
      toast.success('Purchase Order created successfully');
      fetchPOs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create PO');
    }
  };

  const handleAmendPO = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/purchase-orders/${selectedPO.id}/amend`, {
        reason: amendReason,
        newValuePaise: Math.round(Number(amendNewValue) * 100),
      });
      setShowAmendModal(false);
      setAmendReason('');
      setAmendNewValue('');
      toast.success('Purchase Order amended successfully');
      openPODetail(selectedPO);
      fetchPOs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to amend PO');
    }
  };

  const handleClosePO = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/purchase-orders/${selectedPO.id}/close`, { reason: closeReason });
      setShowCloseModal(false);
      setCloseReason('');
      toast.success('Purchase Order closed');
      openPODetail(selectedPO);
      fetchPOs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to close PO');
    }
  };

  const handleRenewPO = async (id) => {
    try {
      const res = await api.post(`/purchase-orders/${id}/renew`);
      toast.success(`Created Renewed PO: ${res.data.poNumber}`);
      fetchPOs();
    } catch (err) {
      toast.error('Failed to renew PO');
    }
  };

  const filtered = filterStatus === 'All' ? pos : pos.filter(p => p.status === filterStatus);

  const getClientName = (cId) => clients.find(c => c.id === cId)?.name || 'Client';

  const totalCeiling = pos.reduce((acc, p) => acc + (p.totalValue || 0), 0);
  const totalConsumed = pos.reduce((acc, p) => acc + (p.consumedValue || 0), 0);
  const activeCount = pos.filter(p => p.status === 'Open' || p.status === 'In Progress').length;
  const avgBurn = totalCeiling > 0 ? Math.round((totalConsumed / totalCeiling) * 100) : 0;

  // Chart data for active POs
  const poChartData = pos.slice(0, 6).map(p => ({
    name: p.poNumber,
    consumed: Math.round(p.consumedValue || 0),
    remaining: Math.max(0, Math.round((p.totalValue || 0) - (p.consumedValue || 0))),
  }));

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      <PageHeader
        title="Client Work Orders (POs)"
        subtitle="Track order budgets, billing balance, expiry dates, and required worker count"
        actions={
          (user?.role === 'OWNER' || user?.role === 'ACCOUNTANT') && (
            <Button
              variant="primary"
              icon={<Plus className="w-4 h-4" />}
              onClick={() => setShowCreateModal(true)}
            >
              + Record Work Order
            </Button>
          )
        }
      />

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          variant="hero"
          label="Active Work Orders"
          value={activeCount}
          delta={`${pos.length} total orders recorded`}
          trend="up"
          icon={<ShoppingBag className="w-4 h-4 text-white" />}
        />
        <KpiCard
          label="Total Order Amount"
          value={formatCurrency(totalCeiling)}
          delta="Total value approved by clients"
          trend="neutral"
          icon={<DollarSign className="w-4 h-4 text-slate-700" />}
        />
        <KpiCard
          label="Amount Billed So Far"
          value={formatCurrency(totalConsumed)}
          delta={`${avgBurn}% of total order budget used`}
          trend="up"
          icon={<TrendingUp className="w-4 h-4 text-emerald-600" />}
        />
        <KpiCard
          label="Remaining Order Balance"
          value={formatCurrency(Math.max(0, totalCeiling - totalConsumed))}
          delta="Money left to bill in future"
          trend="neutral"
          icon={<CheckCircle2 className="w-4 h-4 text-sky-600" />}
        />
      </div>

      {/* Recharts PO Burn Stacked Bar Chart */}
      {poChartData.length > 0 && (
        <Card padding="md">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/60">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-[var(--color-primary)]" />
                Order Amount Used vs Remaining
              </h3>
              <p className="text-[12px] text-slate-500 font-medium">See how much money is already billed and how much is left per order</p>
            </div>
          </div>

          <div className="h-44 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={poChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={11} stroke="#64748b" />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  fontSize={11}
                  stroke="#94a3b8"
                  tickFormatter={(val) => `₹${(val / 100000).toFixed(1)}L`}
                />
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
                  formatter={(val, name) => [formatCurrency(Number(val)), name === 'consumed' ? 'Amount Billed' : 'Remaining Balance']}
                />
                <Legend verticalAlign="top" align="right" iconType="circle" wrapperStyle={{ paddingBottom: '8px', fontSize: '11px', fontWeight: 600 }} />
                <Bar dataKey="consumed" name="Amount Billed" stackId="a" fill="var(--color-primary)" radius={[0, 0, 0, 0]} maxBarSize={48} />
                <Bar dataKey="remaining" name="Remaining Balance" stackId="a" fill="#93C5FD" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 pb-1 overflow-x-auto">
        {['All', 'Open', 'In Progress', 'Completed', 'Closed', 'Expired'].map(st => {
          const count = st === 'All' ? pos.length : pos.filter(p => p.status === st).length;
          return (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                filterStatus === st
                  ? 'bg-[var(--color-primary)] text-white shadow-xs'
                  : 'backdrop-blur-xl bg-white/60 text-slate-700 border border-white/80 hover:bg-white/80'
              }`}
            >
              <span>{st}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${filterStatus === st ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-700'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* PO Grid */}
      {loading ? (
        <div className="text-center py-12 text-xs text-slate-500">Loading purchase orders...</div>
      ) : filtered.length === 0 ? (
        <div className="backdrop-blur-2xl bg-white/45 border border-white/80 rounded-[24px] p-8 text-center text-xs text-slate-500 font-semibold shadow-xs">
          No purchase orders found for: {filterStatus}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map(po => {
            const consumedPct = po.totalValuePaise > 0 ? Math.round((po.consumedValuePaise / po.totalValuePaise) * 100) : 0;
            return (
              <div key={po.id} className="backdrop-blur-2xl bg-white/45 rounded-[24px] p-6 border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),inset_0_-1px_1px_rgba(0,0,0,0.02),0_10px_32px_rgba(15,23,42,0.05)] hover:bg-white/65 hover:-translate-y-1 hover:shadow-[inset_0_1px_2px_rgba(255,255,255,1),0_16px_44px_rgba(15,23,42,0.08)] transition-all flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-slate-900">{po.poNumber}</span>
                        <span className={`badge ${STATUS_MAP[po.status]}`}>{po.status}</span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1.5 font-semibold">
                        {getClientName(po.clientId)} · {formatDate(po.startDate)} → {formatDate(po.endDate)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-base font-extrabold font-mono text-slate-900">
                        {formatCurrency(po.totalValuePaise / 100)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-semibold">
                        Remaining: {formatCurrency((po.totalValuePaise - po.consumedValuePaise) / 100)}
                      </div>
                    </div>
                  </div>

                  {/* Alerts if any */}
                  {po.alerts && po.alerts.length > 0 && (
                    <div className="mb-3 space-y-1.5">
                      {po.alerts.map((al, idx) => (
                        <div key={idx} className="px-3 py-1.5 bg-amber-50/80 border border-amber-200/80 rounded-[14px] text-[11px] font-bold text-amber-900 flex items-center gap-1.5 shadow-xs">
                          ⚠️ {al}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Budget Consumption Progress */}
                  <div className="mb-4 backdrop-blur-md bg-white/60 p-3 rounded-[18px] border border-white/80 shadow-xs">
                    <div className="flex justify-between text-xs font-bold text-slate-700 mb-1.5">
                      <span className="uppercase text-[11px] tracking-wider text-slate-500">Budget Consumption</span>
                      <span className="font-mono">{consumedPct}%</span>
                    </div>
                    <div className="w-full bg-slate-200/70 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${consumedPct >= 100 ? 'bg-rose-500' : consumedPct >= 80 ? 'bg-amber-500' : 'bg-[#012737]'}`}
                        style={{ width: `${Math.min(consumedPct, 100)}%` }}
                      />
                    </div>
                  </div>

                  {/* Headcount requirement summary */}
                  <div className="text-xs text-slate-600 mb-3 space-y-1.5">
                    {po.lines.map((l, idx) => (
                      <div key={idx} className="flex justify-between text-[11px] font-medium">
                        <span>👷 {l.skillCategory}</span>
                        <span className="font-bold text-slate-900 font-mono">{l.headcountDeployed} / {l.headcountRequired} Deployed</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2.5 pt-3.5 border-t border-white/60 text-xs">
                  <button
                    onClick={() => openPODetail(po)}
                    className="px-4 py-2 bg-[#012737] text-white rounded-full font-bold hover:brightness-110 shadow-[0_4px_12px_rgba(1,39,55,0.25)] transition-all cursor-pointer"
                  >
                    View Details & Tabs →
                  </button>
                  {po.status === 'Closed' && (
                    <button
                      onClick={() => handleRenewPO(po.id)}
                      className="btn-outline px-4 py-2 rounded-full font-bold text-slate-700 cursor-pointer"
                    >
                      Renew PO
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PO DETAIL MODAL WITH TABS */}
      {selectedPO && (
        <Modal title={`PO Detail: ${selectedPO.poNumber}`} onClose={() => setSelectedPO(null)} size="max-w-4xl">
          <div className="space-y-4">
            {/* Tabs Header */}
            <div className="flex gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs">
              {[
                { key: 'overview', label: 'Overview' },
                { key: 'lines', label: 'Required Lines' },
                { key: 'amendments', label: `Amendments (${selectedPO.amendments?.length || 0})` },
                { key: 'workers', label: `Workers Deployed (${selectedPO.deployedWorkers?.length || 0})` },
                { key: 'attendance', label: 'Attendance Summary' },
                { key: 'history', label: 'History' },
              ].map(t => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    activeTab === t.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* TAB: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Client</div>
                    <div className="text-slate-900 font-bold mt-0.5">{getClientName(selectedPO.clientId)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Status</div>
                    <div className="mt-0.5"><span className={`badge ${STATUS_MAP[selectedPO.status]}`}>{selectedPO.status}</span></div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Duration</div>
                    <div className="text-slate-900 font-semibold mt-0.5">{formatDate(selectedPO.startDate)} → {formatDate(selectedPO.endDate)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Total Value</div>
                    <div className="text-slate-900 font-mono font-bold mt-0.5">{formatCurrency(selectedPO.totalValuePaise / 100)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Consumed Value</div>
                    <div className="text-slate-900 font-mono font-bold mt-0.5">{formatCurrency(selectedPO.consumedValuePaise / 100)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px] font-semibold uppercase">Remaining Value</div>
                    <div className="text-emerald-700 font-mono font-bold mt-0.5">{formatCurrency((selectedPO.totalValuePaise - selectedPO.consumedValuePaise) / 100)}</div>
                  </div>
                </div>

                {selectedPO.closeReason && (
                  <div className="p-3 bg-slate-100 border border-slate-200 rounded-lg text-slate-700">
                    <strong>Closure Reason:</strong> {selectedPO.closeReason}
                  </div>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  {selectedPO.status !== 'Closed' && (
                    <>
                      <button
                        onClick={() => setShowAmendModal(true)}
                        className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg hover:bg-slate-800"
                      >
                        + Create Amendment
                      </button>
                      <button
                        onClick={() => setShowCloseModal(true)}
                        className="px-3 py-1.5 bg-rose-600 text-white font-semibold rounded-lg hover:bg-rose-700"
                      >
                        Close PO
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* TAB: LINES */}
            {activeTab === 'lines' && (
              <div className="space-y-3 text-xs">
                <table className="w-full text-left border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 font-semibold text-slate-700">
                    <tr>
                      <th className="p-2.5">Trade / Skill</th>
                      <th className="p-2.5 text-center">Required Headcount</th>
                      <th className="p-2.5 text-center">Deployed Headcount</th>
                      <th className="p-2.5 text-right">Daily Rate (Paise)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedPO.lines.map((l, i) => (
                      <tr key={i} className="border-t border-slate-100">
                        <td className="p-2.5 font-medium">{l.skillCategory}</td>
                        <td className="p-2.5 text-center font-bold text-slate-900">{l.headcountRequired}</td>
                        <td className="p-2.5 text-center font-bold text-emerald-700">{l.headcountDeployed}</td>
                        <td className="p-2.5 text-right font-mono font-semibold">{formatCurrency(l.ratePerDayPaise / 100)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB: AMENDMENTS */}
            {activeTab === 'amendments' && (
              <div className="space-y-3 text-xs">
                {selectedPO.amendments?.length === 0 ? (
                  <div className="text-center py-6 text-slate-400">No amendments recorded for this PO.</div>
                ) : (
                  selectedPO.amendments.map((amd, idx) => (
                    <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{amd.amendmentNo} · {formatDate(amd.date)}</span>
                        <span>{formatCurrency(amd.previousValuePaise / 100)} → {formatCurrency(amd.newValuePaise / 100)}</span>
                      </div>
                      <div className="text-slate-600"><strong>Reason:</strong> {amd.reason}</div>
                      <div className="text-[10px] text-slate-400">Changed by: {amd.changedBy}</div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB: WORKERS DEPLOYED */}
            {activeTab === 'workers' && (
              <div className="space-y-3 text-xs">
                {selectedPO.deployedWorkers?.length === 0 ? (
                  <div className="text-center py-6 text-slate-400">No workers currently deployed on this PO.</div>
                ) : (
                  <table className="w-full text-left border border-slate-200 rounded-lg overflow-hidden">
                    <thead className="bg-slate-100 font-semibold text-slate-700">
                      <tr>
                        <th className="p-2.5">Code</th>
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Trade</th>
                        <th className="p-2.5">Shift</th>
                        <th className="p-2.5">Deployed Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedPO.deployedWorkers.map((w, i) => (
                        <tr key={i} className="border-t border-slate-100">
                          <td className="p-2.5 font-mono text-slate-500">{w.workerId}</td>
                          <td className="p-2.5 font-bold text-slate-900">{w.name}</td>
                          <td className="p-2.5">{w.skillCategory}</td>
                          <td className="p-2.5">{w.shift}</td>
                          <td className="p-2.5">{formatDate(w.startDate)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {/* TAB: ATTENDANCE SUMMARY */}
            {activeTab === 'attendance' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-center">
                  <div>
                    <div className="text-[10px] uppercase font-semibold text-slate-400">Total Man-Days</div>
                    <div className="text-xl font-bold font-mono text-slate-900 mt-1">{selectedPO.attendanceSummary?.totalDaysPresent || 0}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-semibold text-slate-400">Total OT Hours</div>
                    <div className="text-xl font-bold font-mono text-slate-900 mt-1">{selectedPO.attendanceSummary?.totalOvertimeHours || 0} hrs</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase font-semibold text-slate-400">Billed Consumed</div>
                    <div className="text-xl font-bold font-mono text-emerald-700 mt-1">{formatCurrency((selectedPO.attendanceSummary?.estimatedBillingPaise || 0) / 100)}</div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: HISTORY */}
            {activeTab === 'history' && (
              <div className="space-y-2 text-xs text-slate-600">
                <div>• Created on {formatDate(selectedPO.createdAt)}</div>
                {selectedPO.linkedQuotationId && <div>• Generated from Quotation {selectedPO.linkedQuotationId}</div>}
                {selectedPO.renewedFromPoId && <div>• Renewed from previous PO {selectedPO.renewedFromPoId}</div>}
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* CREATE PO MODAL */}
      {showCreateModal && (
        <Modal title="Create Client Purchase Order" onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCreatePO} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">PO Number</label>
                <input
                  type="text"
                  placeholder="e.g. PO-TM-2026-004"
                  value={newPoNumber}
                  onChange={(e) => setNewPoNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Client</label>
                <select
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                >
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">PO Total Value (₹)</label>
                <input
                  type="number"
                  value={totalValue}
                  onChange={(e) => setTotalValue(e.target.value)}
                  className="w-full px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowCreateModal(false)} className="px-3 py-1.5 border border-slate-300 rounded-lg">Cancel</button>
              <button type="submit" style={{ backgroundColor: 'var(--color-primary)' }} className="px-4 py-1.5 text-white font-bold rounded-lg hover:brightness-110 shadow-xs cursor-pointer">Create PO</button>
            </div>
          </form>
        </Modal>
      )}

      {/* AMEND PO MODAL */}
      {showAmendModal && (
        <Modal title={`Amend PO: ${selectedPO.poNumber}`} onClose={() => setShowAmendModal(false)}>
          <form onSubmit={handleAmendPO} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">New Total PO Value (₹)</label>
              <input
                type="number"
                placeholder="e.g. 1200000"
                value={amendNewValue}
                onChange={(e) => setAmendNewValue(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Amendment Reason</label>
              <textarea
                rows="3"
                placeholder="e.g. Rate revision or duration extension"
                value={amendReason}
                onChange={(e) => setAmendReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAmendModal(false)} className="px-3 py-1.5 border border-slate-300 rounded">Cancel</button>
              <button type="submit" style={{ backgroundColor: 'var(--color-primary)' }} className="px-4 py-1.5 text-white font-bold rounded hover:brightness-110 shadow-xs cursor-pointer">Record Amendment</button>
            </div>
          </form>
        </Modal>
      )}

      {/* CLOSE PO MODAL */}
      {showCloseModal && (
        <Modal title={`Close PO: ${selectedPO.poNumber}`} onClose={() => setShowCloseModal(false)}>
          <form onSubmit={handleClosePO} className="space-y-4 text-xs">
            <p className="text-slate-600">Closing a PO stops further worker deployments and unlocks final billing reconciliation. A reason is mandatory.</p>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Closure Reason</label>
              <textarea
                rows="3"
                placeholder="e.g. Work completed satisfactorily, final bills paid."
                value={closeReason}
                onChange={(e) => setCloseReason(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCloseModal(false)} className="px-3 py-1.5 border border-slate-300 rounded">Cancel</button>
              <button type="submit" className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded hover:bg-rose-700">Confirm Closure</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
