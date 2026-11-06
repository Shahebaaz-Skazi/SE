import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Clock,
  IndianRupee,
  Wallet,
  ShieldCheck,
  Settings,
  LogOut,
  HelpCircle,
  Building2,
  BriefcaseBusiness,
  HardHat,
  BarChart3,
  SlidersHorizontal,
  ChevronRight,
} from 'lucide-react';
import api from '../../api/client';

export default function Sidebar({ active, activeSubTab, onNavigate, userRole, domainNavigationEnabled = false, compactNavigationEnabled = false }) {
  const { user, logout } = useAuth();
  const currentRole = userRole || user?.role || 'OWNER';
  const userAllowedModules = user?.allowedModules;
  const [workerCount, setWorkerCount] = useState(109);

  useEffect(() => {
    let isMounted = true;
    api.get('/dashboard/stats')
      .then(res => {
        if (!isMounted) return;
        const total = res.data?.kpis?.totalWorkers || res.data?.kpis?.activeDeployed;
        if (total && total > 0) setWorkerCount(total);
      })
      .catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const isModuleAllowed = (key) => {
    if (userAllowedModules && Array.isArray(userAllowedModules) && userAllowedModules.length > 0) {
      return userAllowedModules.includes(key);
    }
    if (currentRole === 'OWNER') return true;
    if (currentRole === 'ACCOUNTANT') return ['dashboard', 'finance', 'payroll', 'operations'].includes(key);
    if (currentRole === 'HR') return ['dashboard', 'workforce', 'attendance', 'operations'].includes(key);
    if (currentRole === 'SUPERVISOR') return ['dashboard', 'workforce', 'attendance', 'operations'].includes(key);
    if (currentRole === 'VIEWER') return ['dashboard', 'workforce'].includes(key);
    return false;
  };

  const legacyNavSections = [
    {
      title: 'HOME',
      items: [
        {
          key: 'dashboard',
          label: 'Home',
          icon: LayoutDashboard,
          matchPages: ['dashboard'],
          allowed: isModuleAllowed('dashboard'),
        },
      ],
    },
    {
      title: 'WORKFORCE',
      items: [
        {
          key: 'workforce',
          subTab: domainNavigationEnabled ? 'workers' : undefined,
          label: 'Workers',
          icon: Users,
          matchPages: ['workforce', 'workers', 'onboarding', 'offboarding', 'deployments', 'requirements', 'command-center'],
          match: domainNavigationEnabled
            ? (page, tab) => page === 'workforce' && !['projects', 'deployments', 'requirements'].includes(tab)
            : undefined,
          badge: workerCount,
          allowed: isModuleAllowed('workforce'),
        },
        ...(domainNavigationEnabled ? [
          {
            key: 'clients',
            label: 'Clients',
            icon: Building2,
            page: 'clients',
            match: (page) => page === 'clients',
            allowed: isModuleAllowed('workforce') || isModuleAllowed('finance'),
          },
          {
            key: 'projects-sites',
            label: 'Projects & Sites',
            icon: BriefcaseBusiness,
            page: 'projects-sites',
            match: (page) => page === 'projects-sites',
            allowed: isModuleAllowed('workforce'),
          },
        ] : []),
        {
          key: 'attendance',
          label: 'Attendance',
          icon: Clock,
          matchPages: ['attendance', 'overtime-roster', 'leave-management', 'gate-pass-training', 'mobile-attendance'],
          hasDot: true,
          allowed: isModuleAllowed('attendance'),
        },
      ],
    },
    {
      title: 'BUSINESS',
      items: [
        {
          key: 'finance',
          label: 'Sales & Billing',
          icon: IndianRupee,
          matchPages: ['finance', 'quotations', 'purchase-orders', 'billing-models', 'arrears-revision'],
          allowed: isModuleAllowed('finance'),
        },
        {
          key: 'payroll',
          label: 'Payroll & Accounts',
          icon: Wallet,
          matchPages: ['payroll', 'profit-loss', 'payables-cashbook', 'accounting-tax', 'client-penalties'],
          allowed: isModuleAllowed('payroll'),
        },
      ],
    },
    {
      title: 'SAFETY',
      items: [
        ...(domainNavigationEnabled ? [
          {
            key: 'safety-equipment',
            label: 'Safety & Equipment',
            icon: HardHat,
            page: 'safety-equipment',
            match: (page) => page === 'safety-equipment',
            allowed: isModuleAllowed('operations'),
          },
        ] : []),
        ...(!domainNavigationEnabled ? [{
          key: 'operations',
          label: 'Approvals & Operations',
          icon: ShieldCheck,
          matchPages: ['operations', 'approvals', 'staff-hr', 'stock-inventory', 'worker-welfare', 'leads-pipeline'],
          allowed: isModuleAllowed('operations'),
        }] : []),
      ],
    },
    {
      title: 'GENERAL',
      items: [
        ...(domainNavigationEnabled ? [
          {
            key: 'reports',
            label: 'Reports',
            icon: BarChart3,
            page: 'reports',
            match: (page) => page === 'reports',
            allowed: isModuleAllowed('settings') || currentRole === 'ACCOUNTANT',
          },
          {
            key: 'administration',
            label: 'Administration',
            icon: SlidersHorizontal,
            page: 'administration',
            match: (page) => page === 'administration',
            allowed: isModuleAllowed('settings') || isModuleAllowed('operations'),
          },
        ] : []),
        ...(!domainNavigationEnabled ? [{
          key: 'settings',
          label: 'Reports & Settings',
          icon: Settings,
          matchPages: ['settings', 'reports', 'templates', 'import-export', 'data-tools', 'security-matrix', 'system-health'],
          allowed: isModuleAllowed('settings'),
        }] : []),
        {
          key: 'training',
          page: 'settings',
          subTab: 'training',
          label: 'Help & Training',
          icon: HelpCircle,
          matchPages: ['training', 'training-help'],
          allowed: true,
        },
      ],
    },
  ];

  const compactNavSections = [
    {
      title: 'MAIN WORKSPACES',
      items: [
        { key: 'dashboard', label: 'Home', icon: LayoutDashboard, page: 'dashboard', match: (page) => page === 'dashboard', allowed: isModuleAllowed('dashboard') },
        {
          key: 'workforce', label: 'Workforce', icon: Users, page: 'workforce', subTab: 'workers', badge: workerCount,
          match: (page) => page === 'workforce' || page === 'attendance', allowed: isModuleAllowed('workforce') || isModuleAllowed('attendance'),
          children: [
            { key: 'workforce-workers', label: 'Workers', page: 'workforce', subTab: 'workers', match: (page) => page === 'workforce', allowed: isModuleAllowed('workforce') },
            { key: 'workforce-attendance', label: 'Attendance', page: 'attendance', subTab: 'attendance', match: (page) => page === 'attendance', allowed: isModuleAllowed('attendance') },
          ],
        },
        {
          key: 'business', label: 'Business', icon: BriefcaseBusiness, page: 'clients', subTab: 'directory',
          match: (page) => ['clients', 'projects-sites', 'finance'].includes(page), allowed: isModuleAllowed('workforce') || isModuleAllowed('finance'),
          children: [
            { key: 'business-clients', label: 'Clients', page: 'clients', subTab: 'directory', match: (page) => page === 'clients', allowed: isModuleAllowed('workforce') || isModuleAllowed('finance') },
            { key: 'business-projects', label: 'Projects & Sites', page: 'projects-sites', subTab: 'register', match: (page) => page === 'projects-sites', allowed: isModuleAllowed('workforce') },
            { key: 'business-sales', label: 'Sales & Billing', page: 'finance', subTab: 'quotations', match: (page) => page === 'finance', allowed: isModuleAllowed('finance') },
          ],
        },
        {
          key: 'finance-workspace', label: 'Finance', icon: Wallet, page: 'payroll', subTab: 'payroll',
          match: (page) => page === 'payroll', allowed: isModuleAllowed('payroll'),
          children: [
            { key: 'finance-payroll', label: 'Payroll', page: 'payroll', subTab: 'payroll', match: (page, tab) => page === 'payroll' && tab !== 'cashbook', allowed: isModuleAllowed('payroll') },
            { key: 'finance-accounts', label: 'Accounts', page: 'payroll', subTab: 'cashbook', match: (page, tab) => page === 'payroll' && tab === 'cashbook', allowed: isModuleAllowed('payroll') },
          ],
        },
        {
          key: 'operations-workspace', label: 'Operations', icon: ShieldCheck, page: 'safety-equipment', subTab: 'safety',
          match: (page) => page === 'safety-equipment' || page === 'operations', allowed: isModuleAllowed('operations') && ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'].includes(currentRole),
          children: [
            { key: 'operations-safety', label: 'Safety', page: 'safety-equipment', subTab: 'safety', match: (page, tab) => page === 'safety-equipment' && tab === 'safety', allowed: isModuleAllowed('operations') },
            { key: 'operations-equipment', label: 'Equipment', page: 'safety-equipment', subTab: 'inventory', match: (page, tab) => page === 'safety-equipment' && tab !== 'safety', allowed: isModuleAllowed('operations') },
            { key: 'operations-approvals', label: 'Approvals', page: 'approval-queue', match: (page, tab) => page === 'operations' && tab === 'approvals', allowed: isModuleAllowed('operations') },
          ],
        },
        {
          key: 'management', label: 'Management', icon: SlidersHorizontal, page: () => (isModuleAllowed('settings') || currentRole === 'ACCOUNTANT' ? 'reports' : 'administration'), subTab: () => (isModuleAllowed('settings') || currentRole === 'ACCOUNTANT' ? undefined : 'staff'),
          match: (page) => page === 'reports' || page === 'administration' || page === 'settings', allowed: isModuleAllowed('settings') || isModuleAllowed('operations') || currentRole === 'ACCOUNTANT',
          children: [
            { key: 'management-reports', label: 'Reports', page: 'reports', match: (page) => page === 'reports', allowed: isModuleAllowed('settings') || currentRole === 'ACCOUNTANT' },
            { key: 'management-administration', label: 'Administration', page: 'administration', match: (page) => page === 'administration', allowed: isModuleAllowed('settings') || isModuleAllowed('operations') },
          ],
        },
      ],
    },
  ];

  const navSections = compactNavigationEnabled ? compactNavSections : legacyNavSections;

  return (
    <aside className="hidden md:flex sidebar my-2.5 ml-2.5 mr-1 h-[calc(100vh-1.25rem)] w-[260px] flex-shrink-0 flex-col z-20 bg-white border border-slate-200/80 shadow-[0_2px_16px_rgba(15,23,42,0.03)] rounded-[22px] select-none overflow-hidden">
      {/* Brand Header */}
      <div className="px-5 py-4 border-b border-slate-100/90">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-[14px] flex items-center justify-center text-white shadow-sm flex-shrink-0"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-black text-slate-900 tracking-tight leading-none">
              Sonali ERP
            </div>
            <div className="text-[10px] text-slate-400 font-extrabold tracking-wider uppercase mt-1">
              Labour Contractor
            </div>
          </div>
        </div>
      </div>

      {/* Structured Navigation with Calm Sections */}
      <nav className="flex-1 py-3 px-3.5 space-y-4 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        {navSections.map((sec) => {
          const visibleItems = sec.items.filter(item => item.allowed || item.children?.some((child) => child.allowed));
          if (visibleItems.length === 0) return null;

          return (
            <div key={sec.title} className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 px-3 py-1">
                {sec.title}
              </div>
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const isActive = item.match
                  ? item.match(active, activeSubTab)
                  : item.matchPages.includes(active);
                const visibleChildren = item.children?.filter((child) => child.allowed) || [];

                return (
                  <div key={item.key}>
                    <button
                      onClick={() => onNavigate(typeof item.page === 'function' ? item.page() : (item.page || item.key), typeof item.subTab === 'function' ? item.subTab() : item.subTab)}
                      className={`w-full group flex items-center justify-between px-3 py-2 rounded-[14px] text-[13px] font-bold text-left transition-all duration-150 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                        isActive
                          ? 'shadow-2xs font-extrabold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/80'
                      }`}
                      style={isActive ? { backgroundColor: 'var(--color-primary-soft, rgba(1, 39, 55, 0.08))', color: 'var(--color-primary)' } : {}}
                    >
                      <div className="flex items-center gap-2.5 min-w-0"><Icon className="w-4 h-4 flex-shrink-0 transition-colors" style={isActive ? { color: 'var(--color-primary)' } : {}} /><span className="truncate">{item.label}</span></div>
                      <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">{item.hasDot && <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-2xs" />}{item.badge !== undefined && <span className="min-w-[20px] px-2 py-0.5 rounded-full text-white text-[10px] font-black text-center shadow-2xs" style={{ backgroundColor: 'var(--color-primary)' }}>{item.badge}</span>}{visibleChildren.length > 0 && <ChevronRight className={`h-3.5 w-3.5 transition-transform ${isActive ? 'rotate-90' : ''}`} />}</div>
                    </button>
                    {visibleChildren.length > 0 && isActive && (
                      <div className="ml-5 border-l border-slate-200 py-1 pl-2">
                        {visibleChildren.map((child) => {
                          const childActive = child.match ? child.match(active, activeSubTab) : false;
                          return <button key={child.key} onClick={() => onNavigate(child.page, child.subTab)} className={`flex w-full items-center rounded-lg px-2 py-1.5 text-left text-[11px] font-bold transition-colors ${childActive ? 'text-[var(--color-primary)] bg-slate-50' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'}`}>{child.label}</button>;
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User Profile & Director Sign-Off Capsule */}
      <div className="px-3.5 py-3 border-t border-slate-100 bg-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black bg-[#F87171]/15 text-[#DC2626] border border-[#F87171]/25 flex-shrink-0 font-mono">
              {user?.name ? user.name.substring(0, 2).toUpperCase() : 'SP'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-black text-slate-900 truncate leading-none">
                {user?.name || 'Sonali Patil'}
              </div>
              <div className="text-[10.5px] text-slate-400 font-semibold truncate leading-none mt-1">
                {currentRole === 'OWNER' ? 'Owner & Director' : currentRole}
              </div>
            </div>
          </div>
          <button
            onClick={logout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer flex-shrink-0"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
