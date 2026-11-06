import React, { useState, useEffect } from 'react';
import { PageHeader, Card, KpiCard, StatusPill, Button } from '../components/ui';
import { formatCurrency } from '../lib/utils';
import api from '../api/client';
import { 
  TrendingUp, DollarSign, Wallet, ShieldAlert, BarChart3, 
  PieChart as PieIcon, ArrowUpRight, ArrowDownRight, RefreshCw, 
  AlertCircle, Calendar, Building2, Briefcase
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';

export default function ProfitLoss() {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [pnlData, setPnlData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  const fetchPnl = async (month = selectedMonth) => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await api.get(`/financials/pnl?month=${month}`);
      if (res.data) {
        setPnlData(res.data.current);
        if (res.data.history && Array.isArray(res.data.history)) {
          setHistory(res.data.history);
        }
      }
    } catch (err) {
      console.error('Failed to load P&L from API:', err);
      setFetchError(err.response?.data?.error || err.message || 'Failed to connect to database for financial reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPnl(selectedMonth);
  }, [selectedMonth]);

  const current = pnlData || {
    month: selectedMonth,
    revenue: 0,
    workerWages: 0,
    employerPf: 0,
    employerEsi: 0,
    bonusProvision: 0,
    employerCost: 0,
    otherExpenses: 0,
    totalCost: 0,
    netProfit: 0,
    marginPercent: '0.0',
    clientMargins: [],
    poMargins: [],
  };

  const revenue = current.revenue || 0;
  const wages = current.workerWages || 0;
  const employerCost = current.employerCost || wages;
  const expenses = current.otherExpenses || 0;
  const netProfit = current.netProfit || 0;
  const margin = current.marginPercent || '0.0';

  // Cost breakdown donut
  const costBreakdownData = [
    { name: 'Worker Wages (In-Hand)', value: Math.max(0, wages), color: 'var(--color-primary)' },
    { name: 'Employer PF & ESIC', value: Math.max(0, (current.employerPf || 0) + (current.employerEsi || 0)), color: '#F87171' },
    { name: 'Site Expenses', value: Math.max(0, expenses), color: '#FBBF24' },
    { name: 'Net Profit', value: Math.max(0, netProfit), color: '#34D399' },
  ];

  // Comparison data for trend chart
  const comparisonData = history.map(d => ({
    month: d.month,
    revenue: d.revenue,
    wages: d.workerWages,
    profit: d.netProfit,
  }));

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Profit & Loss (P&L) Statement</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Realized client revenue vs actual employer payroll CTC and verified site expenses
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Month selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/70 border border-slate-200/80 shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-900 border-none outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => fetchPnl(selectedMonth)}
            disabled={loading}
            className="p-2 rounded-2xl bg-white/70 border border-slate-200/80 hover:bg-white text-slate-600 hover:text-slate-900 transition-colors shadow-xs"
            title="Refresh financial data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {fetchError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={() => fetchPnl(selectedMonth)}
            className="px-3 py-1 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          variant="hero"
          label="Total Billed Client Revenue"
          value={formatCurrency(revenue)}
          delta={`${selectedMonth} Tax Invoices`}
          trend="neutral"
          icon={<DollarSign className="w-4 h-4 text-white" />}
        />
        <KpiCard
          label="Total Employer Payroll Cost (CTC)"
          value={formatCurrency(employerCost)}
          delta="Gross wages + Employer PF/ESI"
          trend="neutral"
          icon={<Wallet className="w-4 h-4 text-slate-700" />}
        />
        <KpiCard
          label="Operating Expenses"
          value={formatCurrency(expenses)}
          delta="Verified expense logs"
          trend="neutral"
          icon={<ShieldAlert className="w-4 h-4 text-amber-600" />}
        />
        <KpiCard
          label="Net Operating Profit"
          value={formatCurrency(netProfit)}
          delta={`${margin}% profit margin`}
          trend="up"
          icon={<TrendingUp className="w-4 h-4 text-emerald-600" />}
        />
      </div>

      {/* Charts: Historical Trend & Cost Allocation Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Historical Bar Chart */}
        <Card className="lg:col-span-2 flex flex-col h-[340px]" padding="md">
          <div className="flex items-center justify-between pb-3 mb-2 border-b border-white/60">
            <div>
              <h3 className="text-[15px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[var(--color-primary)]" />
                Revenue, Wages & Net Profit
              </h3>
              <p className="text-[12px] text-slate-500 font-medium">Billed revenue vs wage registers across recorded months</p>
            </div>
          </div>

          <div className="flex-1 w-full min-h-0 pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} stroke="#64748b" />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  fontSize={11}
                  stroke="#94a3b8"
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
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
                  formatter={(val, name) => [formatCurrency(Number(val)), name === 'revenue' ? 'Client Revenue' : name === 'wages' ? 'Worker Wages' : 'Net Profit']}
                />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '10px', fontSize: '11px', fontWeight: 600 }}
                />
                <Bar dataKey="revenue" name="Client Revenue" fill="var(--color-primary)" radius={[8, 8, 0, 0]} maxBarSize={48} />
                <Bar dataKey="wages" name="Worker Wages" fill="#F87171" radius={[8, 8, 0, 0]} maxBarSize={48} />
                <Bar dataKey="profit" name="Net Profit" fill="#34D399" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Cost Allocation Donut */}
        <Card className="flex flex-col h-[340px]" padding="md">
          <div className="flex items-center justify-between pb-3 mb-1 border-b border-white/60">
            <h3 className="text-[15px] font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-[var(--color-primary)]" />
              Cost & Margin Breakdown
            </h3>
            <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              {margin}% Margin
            </span>
          </div>

          <div className="flex-1 relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={costBreakdownData}
                  innerRadius={65}
                  outerRadius={88}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {costBreakdownData.map((entry, idx) => (
                    <Cell key={`cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => formatCurrency(Number(val))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[24px] font-black font-mono text-emerald-700 leading-none">
                {margin}%
              </span>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Net Margin</span>
            </div>
          </div>

          <div className="flex justify-center gap-2 pt-2 border-t border-white/50 text-[10px] font-semibold text-slate-600 flex-wrap">
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[var(--color-primary)]" /> In-Hand</div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-400" /> Employer Statutory</div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Site Exp</div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Profit</div>
          </div>
        </Card>
      </div>

      {/* CLIENT-WISE MARGIN ANALYSIS TABLE */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#012737]" />
            <span>Client-Wise Profit & Margin Breakdown ({selectedMonth})</span>
          </div>
          <span className="text-slate-500 font-normal">{current.clientMargins?.length || 0} Active Clients</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3 pl-5">Client Name</th>
                <th className="p-3 text-right">Invoiced Revenue</th>
                <th className="p-3 text-right">Labor Cost (CTC)</th>
                <th className="p-3 text-right">Allocated Expenses</th>
                <th className="p-3 text-right">Net Profit</th>
                <th className="p-3 text-center pr-5">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {current.clientMargins && current.clientMargins.length > 0 ? (
                current.clientMargins.map((cm, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-3 pl-5 font-bold text-slate-900">{cm.clientName}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">{formatCurrency(cm.revenue)}</td>
                    <td className="p-3 text-right font-mono text-rose-700 font-medium">{formatCurrency(cm.laborCost)}</td>
                    <td className="p-3 text-right font-mono text-amber-700 font-medium">{formatCurrency(cm.otherExpenses)}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-700">{formatCurrency(cm.netProfit)}</td>
                    <td className="p-3 text-center pr-5 font-mono">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        Number(cm.marginPercent) >= 20 ? 'bg-emerald-100 text-emerald-800' :
                        Number(cm.marginPercent) >= 10 ? 'bg-blue-100 text-blue-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {cm.marginPercent}%
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">
                    No client-wise transactions recorded for this month
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* PO-WISE MARGIN ANALYSIS TABLE */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-[#012737]" />
            <span>Purchase Order (PO) Margin Tracking ({selectedMonth})</span>
          </div>
          <span className="text-slate-500 font-normal">{current.poMargins?.length || 0} POs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3 pl-5">PO Number</th>
                <th className="p-3">Client</th>
                <th className="p-3 text-right">Billed Revenue</th>
                <th className="p-3 text-right">Labor Cost</th>
                <th className="p-3 text-right">Net Profit</th>
                <th className="p-3 text-center pr-5">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {current.poMargins && current.poMargins.length > 0 ? (
                current.poMargins.map((pm, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-3 pl-5 font-mono font-bold text-slate-900">{pm.poNumber}</td>
                    <td className="p-3 text-slate-700 font-medium">{pm.clientName}</td>
                    <td className="p-3 text-right font-mono font-bold text-slate-900">{formatCurrency(pm.revenue)}</td>
                    <td className="p-3 text-right font-mono text-rose-700 font-medium">{formatCurrency(pm.laborCost)}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-700">{formatCurrency(pm.netProfit)}</td>
                    <td className="p-3 text-center pr-5 font-mono">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                        {pm.marginPercent}%
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">
                    No purchase order margins recorded for this month
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
