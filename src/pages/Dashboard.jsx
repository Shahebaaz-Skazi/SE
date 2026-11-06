import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { formatCurrency } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import {
  Card,
  KpiCard,
  StatusPill,
  Button,
  SegmentedControl,
} from '../components/ui';
import {
  Users,
  TrendingUp,
  Receipt,
  AlertCircle,
  Clock,
  Wallet,
  CheckCircle2,
  BarChart3,
  PieChart as PieIcon,
  Factory,
  ArrowRight,
  ShieldCheck,
  Building2,
  Upload,
  Plus,
  Shield,
  FileText,
  Calendar,
  ArrowUpRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const EMPTY_STATS = {
  kpis: {
    activeDeployed: 0,
    benchWorkers: 0,
    totalWorkers: 0,
    activeSites: 0,
    monthlyRevenuePaise: 0,
    monthlyProfitPaise: 0,
    grossMargin: '0%',
    pendingApprovals: 0,
    unpaidInvoices: 0,
    todayAttendanceRate: null,
  },
  needsAttention: [],
  financialTrend: [],
};

const ROLE_TASKS = {
  OWNER: {
    title: 'Pending management actions',
    description: 'Approvals, workforce exceptions, collections, and payroll items requiring review.',
    actions: [
      { label: 'Review approvals', page: 'operations', tab: 'approvals', icon: CheckCircle2 },
      { label: 'Review workforce risks', page: 'workers', tab: 'workers', icon: ShieldCheck },
      { label: 'Review collections', page: 'collections', tab: 'collections', icon: Wallet },
    ],
  },
  HR: {
    title: 'Support today’s workforce',
    description: 'Register workers, complete onboarding, and make safe assignments.',
    actions: [
      { label: 'Add worker', page: 'onboarding', tab: 'onboarding', icon: Users },
      { label: 'Check workers', page: 'workers', tab: 'workers', icon: ShieldCheck },
      { label: 'Assign workers', page: 'deployments', tab: 'deployments', icon: Building2 },
    ],
  },
  SUPERVISOR: {
    title: 'Run your site today',
    description: 'Record attendance, find workers, and act on site exceptions.',
    actions: [
      { label: 'Mark attendance', page: 'attendance', tab: 'attendance', icon: Clock },
      { label: 'View workers', page: 'workers', tab: 'workers', icon: Users },
      { label: 'Check absences', page: 'absent-desk', tab: 'absent-desk', icon: AlertCircle },
    ],
  },
  ACCOUNTANT: {
    title: 'Keep billing and payroll on track',
    description: 'Review invoices, payments, payroll, and exceptions.',
    actions: [
      { label: 'Create invoice', page: 'invoices', tab: 'invoices', icon: Receipt },
      { label: 'Record payment', page: 'collections', tab: 'collections', icon: Wallet },
      { label: 'Review payroll', page: 'payroll', tab: 'payroll', icon: FileText },
    ],
  },
  VIEWER: {
    title: 'Find the information you need',
    description: 'Search authorised worker records and review their current status.',
    actions: [
      { label: 'Find worker', page: 'workers', tab: 'workers', icon: Users },
    ],
  },
};

function OwnerInsightCard({ insights, onNavigate, loading }) {
  const [showAll, setShowAll] = useState(false);
  const tone = {
    critical: 'border-rose-200 bg-rose-50 text-rose-800',
    high: 'border-amber-200 bg-amber-50 text-amber-800',
    medium: 'border-sky-200 bg-sky-50 text-sky-800',
  };
  const visibleInsights = showAll ? insights : insights.slice(0, 3);
  return <section className="rounded-[22px] border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-sky-50 p-4 sm:p-5 shadow-xs">
    <div className="flex flex-col gap-2 border-b border-emerald-100 pb-3 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Owner insights</p><h2 className="mt-1 text-base font-black tracking-tight text-slate-900">What needs your attention today</h2><p className="mt-0.5 text-[11px] font-medium text-slate-600">Calculated from approvals, verification, attendance, collections, payroll, work orders, and safety records.</p></div><span className="w-fit rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide text-emerald-800">{`${insights.length} item${insights.length === 1 ? '' : 's'} to review`}</span></div>
    {loading ? <div className="py-5 text-center text-sm font-medium text-slate-500">Checking business records…</div> : insights.length === 0 ? <div className="mt-3 rounded-xl border border-emerald-200 bg-white px-3 py-3 text-xs font-bold text-emerald-800"><CheckCircle2 className="mr-2 inline h-4 w-4" />No owner action is pending right now.</div> : <><div className="mt-3 grid gap-2 lg:grid-cols-3">{visibleInsights.map(insight => <article key={insight.id} className={`rounded-xl border p-3 ${tone[insight.severity] || tone.medium}`}><div className="flex items-start gap-2"><span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80"><AlertCircle className="h-3.5 w-3.5" /></span><div className="min-w-0 flex-1"><h3 className="text-xs font-extrabold text-slate-900">{insight.title}</h3><p className="mt-1 text-[11px] font-medium leading-4 text-slate-600">{insight.detail}</p><button type="button" onClick={() => onNavigate(insight.page, insight.tab)} className="mt-2 inline-flex items-center gap-1 text-[10px] font-extrabold text-slate-800 hover:underline">{insight.actionLabel}<ArrowRight className="h-3 w-3" /></button></div></div></article>)}</div>{insights.length > 3 && <button type="button" onClick={() => setShowAll(value => !value)} className="mt-3 text-[11px] font-extrabold text-emerald-800 hover:underline">{showAll ? 'Show fewer insights' : `Show ${insights.length - 3} more insight${insights.length - 3 === 1 ? '' : 's'}`}</button>}</>}
  </section>;
}

export default function Dashboard({ onNavigate, language }) {
  const { user } = useAuth();
  const currentRole = user?.role || 'OWNER';
  const isOwner = currentRole === 'OWNER';

  const [stats, setStats] = useState(null);
  const [workforceData, setWorkforceData] = useState(null);
  const [projectData, setProjectData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyticsView, setAnalyticsView] = useState('both'); // 'both' | 'revenue' | 'cost'
  const [themeColor, setThemeColor] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('theme-color') : null) || '#012737');

  useEffect(() => {
    const handleTheme = (e) => {
      if (e.detail?.color) setThemeColor(e.detail.color);
    };
    window.addEventListener('theme-changed', handleTheme);
    return () => window.removeEventListener('theme-changed', handleTheme);
  }, []);

  useEffect(() => {
    let isMounted = true;
    Promise.allSettled([
      api.get('/dashboard/stats'),
      api.get('/workforce/command-summary'),
      api.get('/dashboard/projects'),
    ]).then(([statsRes, wfRes, projectRes]) => {
      if (!isMounted) return;
      if (statsRes.status === 'fulfilled' && statsRes.value.data) {
        setStats(statsRes.value.data);
      }
      if (wfRes.status === 'fulfilled' && wfRes.value.data) {
        setWorkforceData(wfRes.value.data);
      }
      if (projectRes.status === 'fulfilled' && projectRes.value.data) {
        setProjectData(projectRes.value.data);
      }
      setLoading(false);
    }).catch(() => {
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const kpis = stats?.kpis || EMPTY_STATS.kpis;
  const rawTrend = stats?.financialTrend || EMPTY_STATS.financialTrend;
  const roleTasks = ROLE_TASKS[currentRole] || ROLE_TASKS.VIEWER;
  const ownerInsights = stats?.ownerInsights || [];

  const financialTrend = React.useMemo(() => {
    if (!rawTrend.length) return [];
    const monthOrder = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
    return [...rawTrend].sort((a, b) => {
      const [aM, aY] = (a.month || '').trim().split(' ');
      const [bM, bY] = (b.month || '').trim().split(' ');
      const valA = (parseInt(aY, 10) || 2026) * 12 + (monthOrder[aM] ?? 0);
      const valB = (parseInt(bY, 10) || 2026) * 12 + (monthOrder[bM] ?? 0);
      return valA - valB;
    });
  }, [rawTrend]);

  const totalWorkers = workforceData?.summary?.totalActiveWorkers ?? kpis.totalWorkers ?? 0;
  const deployedWorkers = workforceData?.summary?.currentlyDeployed ?? kpis.activeDeployed ?? 0;
  const activeProjects = projectData?.projects || [];

  const averageProjectProgress = activeProjects.length
    ? Math.round(activeProjects.reduce((total, project) => total + (Number(project.progressPercent) || 0), 0) / activeProjects.length)
    : null;
  const progressData = [
    { name: 'Completed', value: averageProjectProgress || 0, color: themeColor || '#012737' },
    { name: 'Remaining', value: Math.max(0, 100 - (averageProjectProgress || 0)), color: '#E2E8F0' },
  ];

  return (
    <div className="space-y-5 pb-16 md:pb-8">
      {/* ==================================================================== */}
      {/* CALM STITCH PAGE HEADER */}
      {/* ==================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Operational status and financial summary.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Secondary Action: Export Brief */}
          <button
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Brief</span>
          </button>

          {/* Primary Action */}
          <button
            onClick={() => onNavigate(isOwner ? 'approvals' : 'deployments')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-bold shadow-xs hover:shadow-sm hover:brightness-110 transition-all cursor-pointer"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            {isOwner ? <ShieldCheck className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isOwner ? 'Open Approval Queue' : 'Deploy Workers'}</span>
          </button>
        </div>
      </div>

      {isOwner ? <OwnerInsightCard insights={ownerInsights} onNavigate={onNavigate} loading={loading} /> : <section className="rounded-[22px] border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--color-primary)]">Priority actions</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-slate-900">{roleTasks.title}</h2>
            <p className="mt-1 text-xs font-medium text-slate-600">{roleTasks.description}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {roleTasks.actions.map((action, index) => {
              const Icon = action.icon;
              const isPrimary = index === 0;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => onNavigate(action.page, action.tab)}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                    isPrimary
                      ? 'bg-[var(--color-primary)] text-white shadow-[0_4px_16px_var(--color-theme-glow)] hover:brightness-110'
                      : 'border border-slate-200 bg-white text-slate-700 shadow-xs hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {action.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>}

      {false && isOwner && (
        <section className="rounded-[22px] border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50/60 p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-indigo-700">Management modules</p>
              <h2 className="mt-1 text-lg font-black tracking-tight text-slate-900">Operational review</h2>
              <p className="mt-1 text-xs font-medium text-slate-600">Open a module to review current status and pending items.</p>
            </div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Owner oversight</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: 'Approvals', detail: 'Director sign-off', page: 'approvals', tab: 'approvals', icon: CheckCircle2 },
              { label: 'Workforce', detail: 'KYC & onboarding risk', page: 'workers', tab: 'workers', icon: ShieldCheck },
              { label: 'Attendance', detail: 'Absence coverage', page: 'absent-desk', tab: 'absent-desk', icon: Clock },
              { label: 'Collections', detail: 'Client receivables', page: 'collections', tab: 'collections', icon: Wallet },
              { label: 'Payroll', detail: 'Month-end readiness', page: 'wizard', tab: 'wizard', icon: FileText },
              { label: 'System health', detail: 'Data & controls', page: 'health', tab: 'health', icon: Shield },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <button key={action.label} type="button" onClick={() => onNavigate(action.page, action.tab)} className="rounded-2xl border border-white bg-white/90 p-3 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-sm">
                  <span className="mb-3 flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><Icon className="h-4 w-4" /></span>
                  <span className="block text-xs font-extrabold text-slate-900">{action.label}</span>
                  <span className="mt-1 block text-[10px] font-medium text-slate-500">{action.detail}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* ROW 1: THE 4 HERO KPI CARDS (Card 1 is Dark Midnight Navy) */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* KPI 1: Active Deployments (Anchor Dark Navy Card) */}
        <KpiCard
          variant="hero"
          label="Active Deployments"
          value={`${deployedWorkers} / ${totalWorkers}`}
          delta="Current deployed workers"
          trend="neutral"
          onClick={() => onNavigate('deployments')}
        />

        {/* KPI 2: Total Billed (MTD) */}
        <KpiCard
          label="Total Billed (MTD)"
          value={formatCurrency((Number(kpis.monthlyRevenuePaise) || 0) / 100)}
          delta="Current month billed value"
          trend="neutral"
          onClick={() => onNavigate('invoices')}
        />

        {/* KPI 3: Pending Collection */}
        <KpiCard
          label="Pending Collection"
          value={formatCurrency((Number(kpis.unpaidInvoicesPaise) || 0) / 100)}
          delta="Outstanding receivables"
          trend="neutral"
          onClick={() => onNavigate('invoices')}
        />

        {/* KPI 4: Factory Attendance */}
        <KpiCard
          label="Factory Attendance"
          value={kpis.todayAttendanceRate || 'Not available'}
          delta="From today’s posted attendance"
          trend="neutral"
          onClick={() => onNavigate('attendance')}
        />
      </div>

      <section className="rounded-[22px] border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--color-primary)]">Live project board</p>
            <h2 className="mt-1 text-lg font-black tracking-tight text-slate-900">Active projects</h2>
            <p className="mt-1 text-xs font-medium text-slate-500">Deployment duration, workers on site, and latest attendance.</p>
          </div>
          <button type="button" onClick={() => onNavigate('deployments')} className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-extrabold text-slate-700 transition hover:bg-slate-100 sm:self-auto">
            <Building2 className="h-3.5 w-3.5" /> View all sites
          </button>
        </div>

        {activeProjects.length === 0 ? (
          <div className="py-10 text-center text-xs font-medium text-slate-400">No active client projects are available yet.</div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {activeProjects.map((project) => {
              const formatDate = (value) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
              const attendanceLabel = project.attendanceRate === null ? 'Not marked yet' : `${project.attendanceRate}%`;
              const attendanceTone = project.attendanceRate === null
                ? 'text-slate-500 bg-slate-100'
                : project.attendanceRate >= 95
                  ? 'text-emerald-700 bg-emerald-50'
                  : project.attendanceRate >= 85
                    ? 'text-amber-700 bg-amber-50'
                    : 'text-rose-700 bg-rose-50';

              return (
                <button key={project.siteId} type="button" onClick={() => onNavigate('deployments')} className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-extrabold uppercase tracking-wider text-slate-500">{project.clientName}</p>
                      <h3 className="mt-1 truncate text-sm font-black text-slate-900">{project.siteName}</h3>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-extrabold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Live</span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Project progress</p>
                        <p className="mt-1 text-xs font-bold text-slate-700">{project.elapsedDays} of {project.totalDays} days completed</p>
                      </div>
                      <strong className="text-2xl font-black tabular-nums text-[var(--color-primary)]">{project.progressPercent}%</strong>
                    </div>
                    <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-700" style={{ width: `${project.progressPercent}%` }} />
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">People on site</span>
                      <strong className="mt-1 block text-base font-black text-slate-900">{project.deployedWorkers}</strong>
                    </div>
                    <div className={`rounded-xl px-2.5 py-2 ${attendanceTone}`}>
                      <span className="block text-[10px] font-bold uppercase tracking-wider opacity-80">Today attendance</span>
                      <strong className="mt-1 block text-base font-black">{attendanceLabel}</strong>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 text-[10px] font-semibold text-slate-500">
                    <span>Started {formatDate(project.startDate)}</span>
                    <span className={project.daysRemaining <= 14 ? 'font-extrabold text-amber-700' : 'font-extrabold text-slate-700'}>{project.daysRemaining} days left</span>
                  </div>
                  <div className="mt-1 flex items-center gap-1 text-[10px] font-medium text-slate-500"><Calendar className="h-3 w-3" />{project.endDateEstimated ? 'Estimated end' : 'Expected end'}: {formatDate(project.endDate)}</div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ==================================================================== */}
      {/* ROW 2: MAIN OPERATIONAL GRID (Left 8 Cols, Right 4 Cols) */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ================= LEFT COLUMN: ANALYTICS + SUPERVISORS + PROGRESS ================= */}
        <div className="lg:col-span-8 space-y-5">
          {/* Main Chart Card: Workforce & Shift Analytics / Client Billing vs Wages */}
          <div className="bg-white rounded-[22px] p-5 sm:p-6 border border-slate-200/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-3 gap-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-slate-900" />
                  Billing and wage trend
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Recorded invoice totals and payroll cost by month
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-50 text-sky-700 border border-sky-200/60 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
                  Database records
                </span>

                <SegmentedControl
                  options={[
                    { label: 'Both', value: 'both' },
                    { label: 'Billing', value: 'revenue' },
                    { label: 'Wages', value: 'cost' },
                  ]}
                  value={analyticsView}
                  onChange={setAnalyticsView}
                />
              </div>
            </div>

            {/* Thick Bar Chart Area */}
            <div className="w-full h-[260px] pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={financialTrend}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                  barGap={4}
                  barCategoryGap="12%"
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="#F1F5F9"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={{ stroke: '#E2E8F0', strokeWidth: 1 }}
                    tickLine={false}
                    fontSize={11}
                    fontWeight={600}
                    stroke="#64748B"
                    tickMargin={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    fontSize={11}
                    fontWeight={600}
                    stroke="#94A3B8"
                    tickFormatter={(val) => `₹${(val / 100000).toFixed(0)}L`}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(11, 23, 40, 0.03)', radius: 8 }}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #E2E8F0',
                      boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
                      background: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '10px 14px',
                    }}
                    formatter={(val, name) => [
                      formatCurrency(Number(val)),
                      name === 'revenue' ? 'Client Billing' : 'Worker Wages',
                    ]}
                  />
                  {(analyticsView === 'both' || analyticsView === 'revenue') && (
                    <Bar
                      dataKey="revenue"
                      name="revenue"
                      fill={themeColor || 'var(--color-primary)'}
                      radius={[8, 8, 0, 0]}
                      barSize={analyticsView === 'both' ? 46 : 68}
                      maxBarSize={72}
                    />
                  )}
                  {(analyticsView === 'both' || analyticsView === 'cost') && (
                    <Bar
                      dataKey="cost"
                      name="cost"
                      fill="#0284C7"
                      radius={[8, 8, 0, 0]}
                      barSize={analyticsView === 'both' ? 46 : 68}
                      maxBarSize={72}
                    />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Bottom Legend Matching Stitch */}
            <div className="flex items-center justify-center gap-6 pt-3 mt-1 border-t border-slate-100 text-xs font-bold text-slate-600">
              <div className="flex items-center gap-2">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--color-primary)' }}
                />
                <span>Client billing</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7]" />
                <span>Worker wages</span>
              </div>
            </div>
          </div>

          {/* Subgrid: Shift Supervisors & Leads + Project Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Shift Supervisors & Leads */}
            <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                      Supervisor roster
                    </h3>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Live roster data is not connected to this dashboard
                    </p>
                  </div>
                  <button
                    onClick={() => onNavigate(isOwner ? 'workers' : 'onboarding', isOwner ? 'workers' : 'onboarding')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-slate-100 border border-slate-200/70 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>Open workforce</span>
                  </button>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium leading-5 text-amber-900">
                  Use Workforce operations to review current supervisor assignments. This dashboard does not have a live roster feed yet.
                </div>
              </div>

              <div className="pt-3 mt-2 border-t border-slate-100">
                <button
                  onClick={() => onNavigate('workforce')}
                  className="w-full text-center text-[11px] font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                >
                  View All 14 Recruiter Teams →
                </button>
              </div>
            </div>

            {/* Project Progress Gauge Card */}
            <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-2">
                  <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                    Project Progress
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">Monthly</span>
                </div>

                <div className="h-44 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={progressData}
                        cx="50%"
                        cy="65%"
                        startAngle={180}
                        endAngle={0}
                        innerRadius={62}
                        outerRadius={92}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {progressData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-end pb-3 pointer-events-none">
                    <span className="text-3xl font-black text-slate-900 leading-none">
                      {averageProjectProgress === null ? '—' : `${averageProjectProgress}%`}
                    </span>
                    <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase mt-1">
                      {averageProjectProgress === null ? 'NO ACTIVE PROJECT DATA' : 'AVERAGE COMPLETE'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4 pt-3 border-t border-slate-100 text-[11px] font-bold text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: 'var(--color-primary)' }}
                  />
                  <span>Completed</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-300" />
                  <span>Remaining</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: SUPERVISOR GATE + PLANTS + TIME TRACKER ================= */}
        <div className="lg:col-span-4 space-y-5">
          {/* Card 1: Supervisor Gate Review (Action Banner) */}
          <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                GATE AUTHORISATION
              </span>
              <span className="w-2 h-2 rounded-full bg-amber-400" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 leading-snug">
                Gate workflow unavailable
              </h3>
              <p className="text-xs text-slate-500 font-medium mt-1">
                No verified gate authorisation data is available for this dashboard.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] font-extrabold text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" />
                Gate authorization is not connected
              </span>
            </div>
          </div>

          {/* Card 2: Active Client Plants */}
          <div className="bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-xs">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                Active Client Plants
              </h3>
              <button
                onClick={() => onNavigate('finance', 'quotations')}
                className="text-xs font-bold text-sky-600 hover:text-sky-800 transition-colors cursor-pointer"
              >
                {isOwner ? 'Review quotations' : '+ New Contract'}
              </button>
            </div>

            <div className="space-y-3">
              {activeProjects.slice(0, 3).map((plant) => (
                <div key={plant.siteId} className="flex items-center justify-between gap-3 p-1">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${plant.color} font-mono flex-shrink-0`}>
                      {String(plant.clientName || plant.siteName || '?').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate leading-snug">
                        {plant.siteName}
                      </div>
                      <div className="text-[10.5px] text-slate-400 font-medium truncate">
                        {plant.clientName || 'Client not recorded'}
                      </div>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${plant.pill} flex-shrink-0 shadow-2xs`}>
                      {plant.deployedWorkers} Workers
                  </span>
                </div>
              ))}
              {activeProjects.length === 0 && <p className="py-4 text-center text-xs font-medium text-slate-400">No active client plants are available.</p>}
            </div>

            <div className="pt-3 mt-3 border-t border-slate-100">
              <button
                onClick={() => onNavigate('deployments')}
                className="w-full text-center text-[11px] font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                View All Manufacturing Client Sites →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
