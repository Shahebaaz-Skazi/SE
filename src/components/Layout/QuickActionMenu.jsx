import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import {
  Plus,
  UserPlus,
  Receipt,
  FileText,
  Clock,
  Wallet,
  ShieldCheck,
  UserMinus,
  CheckCircle2,
  ChevronDown,
  Building2,
  CreditCard,
  BarChart3,
  ChevronRight,
} from 'lucide-react';

export default function QuickActionMenu({ onNavigate, onTriggerAction }) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  const role = user?.role || 'OWNER';
  const isOwner = role === 'OWNER';

  // Click outside to close & Escape key handler
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleAction = (item) => {
    setIsOpen(false);
    if (item.actionKey && onTriggerAction) {
      onTriggerAction(item.actionKey);
    } else if (item.page) {
      onNavigate(item.page, item.tab);
    }
  };

  const PAGE_MODULES = {
    onboarding: 'workforce', workers: 'workforce', deployments: 'workforce', offboarding: 'workforce',
    attendance: 'attendance', 'absent-desk': 'attendance', quotations: 'finance', invoices: 'finance', collections: 'finance',
    payroll: 'payroll', wizard: 'payroll', reports: 'settings', health: 'settings', approvals: 'operations',
  };
  const defaultModules = role === 'OWNER'
    ? ['dashboard', 'workforce', 'attendance', 'finance', 'payroll', 'operations', 'settings']
    : role === 'ACCOUNTANT'
      ? ['dashboard', 'finance', 'payroll', 'operations']
      : role === 'HR'
        ? ['dashboard', 'workforce', 'attendance', 'operations']
        : role === 'SUPERVISOR'
          ? ['dashboard', 'workforce', 'attendance', 'operations']
          : ['dashboard', 'workforce'];
  const allowedModules = user?.allowedModules?.length ? user.allowedModules : defaultModules;

  // Define role-specific actions with plain-language labels
  const ROLE_ACTIONS = {
    OWNER: [
      {
        id: 'qa-owner-approvals',
        title: 'Review priority approvals',
        subtitle: 'Give director sign-off to decisions waiting on you',
        icon: CheckCircle2,
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        page: 'approvals',
        tab: 'approvals',
      },
      {
        id: 'qa-owner-workforce',
        title: 'Review workforce risks',
        subtitle: 'See onboarding, KYC, and deployment exceptions',
        icon: ShieldCheck,
        color: 'text-sky-700 bg-sky-50 border-sky-200',
        page: 'workers',
        tab: 'workers',
      },
      {
        id: 'qa-owner-attendance',
        title: 'Check site absences',
        subtitle: 'Review coverage gaps before production is affected',
        icon: Clock,
        color: 'text-amber-700 bg-amber-50 border-amber-200',
        page: 'absent-desk',
        tab: 'absent-desk',
      },
      {
        id: 'qa-owner-collections',
        title: 'Review collections',
        subtitle: 'Follow up on invoices and overdue client payments',
        icon: CreditCard,
        color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
        page: 'collections',
        tab: 'collections',
      },
      {
        id: 'qa-owner-payroll',
        title: 'Review payroll close',
        subtitle: 'Check month-end readiness before final approval',
        icon: Wallet,
        color: 'text-teal-700 bg-teal-50 border-teal-200',
        page: 'wizard',
        tab: 'wizard',
      },
      {
        id: 'qa-owner-health',
        title: 'Check system health',
        subtitle: 'Review data imports, controls, and ERP exceptions',
        icon: BarChart3,
        color: 'text-slate-700 bg-slate-100 border-slate-200',
        page: 'health',
        tab: 'health',
      },
    ],
    HR: [
      {
        id: 'qa-candidate',
        title: 'Register New Candidate',
        subtitle: 'Start guided onboarding & document intake',
        icon: UserPlus,
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        page: 'onboarding',
        tab: 'onboarding',
      },
      {
        id: 'qa-kyc',
        title: 'Verify Pending Documents',
        subtitle: 'Review Aadhaar, medical check & bank cards',
        icon: ShieldCheck,
        color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
        page: 'workers',
        tab: 'workers',
      },
      {
        id: 'qa-deploy',
        title: 'Deploy Bench Worker',
        subtitle: 'Assign available worker to factory line',
        icon: Building2,
        color: 'text-sky-700 bg-sky-50 border-sky-200',
        page: 'deployments',
        tab: 'deployments',
      },
      {
        id: 'qa-exit',
        title: 'Start Worker Exit Clearance',
        subtitle: 'Process resignation, dues & experience slip',
        icon: UserMinus,
        color: 'text-rose-700 bg-rose-50 border-rose-200',
        page: 'offboarding',
        tab: 'offboarding',
      },
    ],
    SUPERVISOR: [
      {
        id: 'qa-sup-attend',
        title: 'Mark Today’s Site Attendance',
        subtitle: 'Fast 1-click muster for your deployed workers',
        icon: Clock,
        color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
        page: 'attendance',
        tab: 'attendance',
      },
      {
        id: 'qa-sup-workers',
        title: 'View My Assigned Workers',
        subtitle: 'Check placement, trade skills & status',
        icon: Building2,
        color: 'text-sky-700 bg-sky-50 border-sky-200',
        page: 'workers',
        tab: 'workers',
      },
    ],
    ACCOUNTANT: [
      {
        id: 'qa-acc-invoice',
        title: 'Generate Client Invoice',
        subtitle: 'Create monthly GST bill for plant services',
        icon: Receipt,
        color: 'text-amber-700 bg-amber-50 border-amber-200',
        page: 'invoices',
        tab: 'invoices',
      },
      {
        id: 'qa-acc-pay',
        title: 'Record Client Payment',
        subtitle: 'Log bank UTR reference & clear invoice dues',
        icon: CreditCard,
        color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
        page: 'invoices',
        tab: 'invoices',
      },
      {
        id: 'qa-acc-quote',
        title: 'Prepare Price Quotation',
        subtitle: 'Draft rate card proposal with statutory margins',
        icon: FileText,
        color: 'text-sky-700 bg-sky-50 border-sky-200',
        page: 'quotations',
        tab: 'quotations',
      },
      {
        id: 'qa-acc-payroll',
        title: 'Prepare Monthly Payroll',
        subtitle: 'Review worker wages & export bank NEFT CSV',
        icon: Wallet,
        color: 'text-teal-700 bg-teal-50 border-teal-200',
        page: 'payroll',
        tab: 'payroll',
      },
    ],
    VIEWER: [
      {
        id: 'qa-view-reports',
        title: 'Download Reports',
        subtitle: 'Export attendance, workforce & billing reports',
        icon: BarChart3,
        color: 'text-slate-700 bg-slate-100 border-slate-200',
        page: 'reports',
        tab: 'reports',
      },
    ],
  };

  const actions = (ROLE_ACTIONS[role] || ROLE_ACTIONS.OWNER).filter((action) => {
    const requiredModule = PAGE_MODULES[action.page];
    const moduleAllowed = !requiredModule || allowedModules.includes(requiredModule) || action.page === 'reports';
    return moduleAllowed && (!action.tab || !requiredModule || isSubtabAllowed(user, requiredModule, action.tab));
  });

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen(!isOpen)}
        className={`px-3 sm:px-3.5 py-1.5 rounded-full text-[13px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
          isOpen
            ? 'bg-slate-900 text-white shadow-md'
            : 'bg-[var(--color-primary)] hover:opacity-95 text-white shadow-[var(--color-primary)]/20 hover:shadow-md'
        }`}
        title={isOwner ? 'Executive controls' : 'Quick actions for your role'}
      >
        <Plus className={`w-3.5 h-3.5 stroke-[3] transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`} />
        <span className="hidden sm:inline font-bold">{isOwner ? 'Controls' : 'Create'}</span>
        <ChevronDown className={`w-3 h-3 transition-transform duration-200 opacity-80 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div role="menu" aria-label="Quick actions" className="absolute right-0 top-full mt-3 w-[360px] sm:w-[400px] origin-top-right bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 ring-1 ring-black/5">
          {/* Top subtle caret */}
          <div className="absolute -top-1.5 right-8 w-3 h-3 bg-slate-50 rotate-45 border-t border-l border-slate-200/90" />

          {/* Header */}
          <div className="relative z-10 px-4 py-3 bg-slate-50/95 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                {isOwner ? 'Executive controls' : 'Quick Actions'}
              </span>
              <span className="text-[10px] font-bold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-full shadow-2xs">
                {role}
              </span>
            </div>
            <span className="text-[10px] font-medium text-slate-400">
              Esc to close
            </span>
          </div>

          {/* Action List - No artificial vertical scroll cutting off items */}
          <div className="p-2 space-y-1">
            {actions.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  onClick={() => handleAction(item)}
                  className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition-all flex items-center gap-3.5 group cursor-pointer border border-transparent hover:border-slate-200/60"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border shadow-2xs ${item.color} group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-[var(--color-primary)] transition-colors">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium leading-relaxed mt-0.5 whitespace-normal">
                      {item.subtitle}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                </button>
              );
            })}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span>{actions.length} direct shortcuts</span>
            <span>Click outside to close</span>
          </div>
        </div>
      )}
    </div>
  );
}
