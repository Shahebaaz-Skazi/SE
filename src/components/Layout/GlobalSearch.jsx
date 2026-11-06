import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  X,
  Users,
  FileText,
  ShoppingBag,
  Receipt,
  Wallet,
  TrendingUp,
  Clock,
  ShieldCheck,
  UserPlus,
  Package,
  Inbox,
  BarChart3,
  Lock,
  ArrowRight,
  Building2,
  Factory,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import api from '../../api/client';

// Searchable Registry in plain, everyday words
const SEARCH_INDEX = [
  // Workers Hub
  { id: 'nav-workers', title: 'Worker List & Recruiter Dashboard', subtitle: 'View all registered workers, recruiter accountability & plant deployments', category: 'Page', page: 'workers', tab: 'workers', icon: Users, keywords: ['worker', 'workers', 'list', 'labour', 'directory', 'wages', 'team', 'recruiter', 'kiran', 'rahul', 'sonali'] },
  { id: 'nav-onboarding', title: 'Add New Worker (Onboarding)', subtitle: 'Register a new candidate, collect Aadhaar, medical check & bank details', category: 'Action', page: 'onboarding', tab: 'onboarding', icon: UserPlus, keywords: ['onboard', 'onboarding', 'add worker', 'new worker', 'hire', 'joining', 'aadhaar', 'medical'] },
  { id: 'nav-offboarding', title: 'Worker Exit & Final Pay', subtitle: 'Process resignation, store clearance, and final wage settlement slip', category: 'Page', page: 'offboarding', tab: 'offboarding', icon: Users, keywords: ['offboard', 'exit', 'settlement', 'final pay', 'clearance', 'resign', 'leaving'] },
  { id: 'nav-deployments', title: 'Site Assignments & Available Bench', subtitle: 'Assign free workers to client factory lines and check who is on bench', category: 'Page', page: 'deployments', tab: 'deployments', icon: Building2, keywords: ['deploy', 'deployment', 'bench', 'free', 'available', 'site', 'factory', 'plant', 'assign'] },
  { id: 'nav-requirements', title: 'Client Worker Demands', subtitle: 'Track open worker vacancies and indents requested by client factories', category: 'Page', page: 'requirements', tab: 'requirements', icon: FileText, keywords: ['requirement', 'demand', 'vacancy', 'openings', 'indent', 'need workers'] },

  // Attendance Hub
  { id: 'nav-attendance', title: 'Daily Attendance Muster', subtitle: 'Mark present, absent, overtime, and night shift for plant workers today', category: 'Action', page: 'attendance', tab: 'attendance', icon: Clock, keywords: ['attendance', 'present', 'absent', 'muster', 'daily', 'today', 'marking', 'shift'] },
  { id: 'nav-overtime', title: 'Overtime & Shift Duties', subtitle: 'Track extra hours worked and shift duty rosters', category: 'Page', page: 'overtime-roster', tab: 'overtime', icon: Clock, keywords: ['overtime', 'ot', 'extra hours', 'night shift', 'duty', 'shifts'] },
  { id: 'nav-leaves', title: 'Leave Requests & Approvals', subtitle: 'Check worker leave applications and record approved chutti', category: 'Page', page: 'leave-management', tab: 'leaves', icon: Clock, keywords: ['leave', 'leaves', 'holiday', 'vacation', 'sick', 'chutti'] },
  { id: 'nav-gatepass', title: 'Factory Gate Pass & Safety Training', subtitle: 'Plant entry badges, gate pass renewals, and safety induction status', category: 'Page', page: 'gate-pass-training', tab: 'gatepass', icon: ShieldCheck, keywords: ['gate pass', 'gatepass', 'safety', 'training', 'entry', 'pass', 'badge'] },

  // Finance Hub
  { id: 'nav-quotations', title: 'Price Quotations & Rate Proposals', subtitle: 'Draft, calculate statutory margins, and submit price proposals for approval', category: 'Page', page: 'quotations', tab: 'quotations', icon: FileText, keywords: ['quote', 'quotes', 'quotation', 'estimate', 'price', 'rate', 'bid', 'margin'] },
  { id: 'nav-pos', title: 'Client Work Orders (POs)', subtitle: 'Track work order contract amounts, funds consumed, and expiry dates', category: 'Page', page: 'purchase-orders', tab: 'orders', icon: ShoppingBag, keywords: ['po', 'pos', 'purchase order', 'work order', 'order', 'tata', 'mahindra', 'budget'] },
  { id: 'nav-invoices', title: 'Client Bills & GST Invoices', subtitle: 'Monthly GST bills sent to client factories and record received payments', category: 'Page', page: 'invoices', tab: 'invoices', icon: Receipt, keywords: ['invoice', 'invoices', 'bill', 'bills', 'gst', 'payment', 'billing', 'unpaid', 'paid'] },
  { id: 'nav-billing-models', title: 'Billing Rates & Minimum Wages', subtitle: 'Check agreed client rate cards and government minimum wages by zone', category: 'Page', page: 'billing-models', tab: 'billing', icon: FileText, keywords: ['rates', 'rate card', 'minimum wage', 'billing model', 'charges'] },

  // Payroll Hub
  { id: 'nav-payroll', title: 'Monthly Salary Register (Payroll)', subtitle: 'Review worker net pay, PF & ESIC deductions, and export bank NEFT CSV', category: 'Action', page: 'payroll', tab: 'payroll', icon: Wallet, keywords: ['payroll', 'salary', 'wages', 'payout', 'pf', 'esic', 'net pay', 'bank transfer', 'neft', 'disburse'] },
  { id: 'nav-pl', title: 'Profit & Loss (P&L)', subtitle: 'Track total client billing, worker wage costs, and net contractor profit', category: 'Page', page: 'profit-loss', tab: 'pl', icon: TrendingUp, keywords: ['profit', 'loss', 'p&l', 'margin', 'income', 'expenses', 'earning'] },
  { id: 'nav-cashbook', title: 'Petty Cash & Site Expenses', subtitle: 'Record site cash expenses, supervisor travel, and local purchases', category: 'Page', page: 'payables-cashbook', tab: 'cashbook', icon: Wallet, keywords: ['cash book', 'cash', 'petty cash', 'daily expense', 'kharcha'] },

  // Operations & Settings Hub
  { id: 'nav-approvals', title: 'Pending Authorizations & Approvals', subtitle: 'Quotations, salary batches, and rate revisions waiting for director sign-off', category: 'Action', page: 'approvals', tab: 'approvals', icon: Inbox, keywords: ['approval', 'approvals', 'pending', 'sign off', 'authorize'] },
  { id: 'nav-reports', title: 'Reports & Downloads Hub', subtitle: 'Download attendance sheets, monthly wage registers, and compliance CSVs', category: 'Page', page: 'reports', tab: 'reports', icon: BarChart3, keywords: ['report', 'reports', 'download', 'pdf', 'excel', 'archive', 'compliance'] },
];

export default function GlobalSearch({ onNavigate }) {
  const { user } = useAuth();
  const currentRole = user?.role || 'OWNER';
  const userAllowedModules = user?.allowedModules || (
    currentRole === 'OWNER' ? ['dashboard', 'workforce', 'attendance', 'finance', 'payroll', 'operations', 'settings'] :
    currentRole === 'ACCOUNTANT' ? ['dashboard', 'finance', 'payroll'] :
    currentRole === 'HR' ? ['dashboard', 'workforce', 'attendance', 'operations'] :
    currentRole === 'SUPERVISOR' ? ['dashboard', 'attendance'] : ['dashboard']
  );

  const canSeeWorkforce = userAllowedModules.includes('workforce') || currentRole === 'SUPERVISOR';
  const canSeeFinance = userAllowedModules.includes('finance');

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Live entities state
  const [workers, setWorkers] = useState([]);
  const [clients, setClients] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [quotations, setQuotations] = useState([]);

  const containerRef = useRef(null);
  const inputRef = useRef(null);

  // Load live data for fast indexing
  useEffect(() => {
    Promise.all([
      api.get('/workers').catch(() => ({ data: [] })),
      api.get('/clients').catch(() => ({ data: [] })),
      api.get('/invoices').catch(() => ({ data: [] })),
      api.get('/quotations').catch(() => ({ data: [] })),
    ]).then(([wRes, cRes, iRes, qRes]) => {
      setWorkers(wRes.data || []);
      setClients(cRes.data || []);
      setInvoices(iRes.data || []);
      setQuotations(qRes.data || []);
    });
  }, []);

  // Global Keyboard listener for "/" and "Ctrl+K"
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.key === '/' || (e.ctrlKey && e.key.toLowerCase() === 'k')) && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const cleanQ = query.trim().toLowerCase();

  const PAGE_TO_MODULE = {
    workers: 'workforce',
    onboarding: 'workforce',
    offboarding: 'workforce',
    deployments: 'workforce',
    requirements: 'workforce',
    attendance: 'attendance',
    'overtime-roster': 'attendance',
    'leave-management': 'attendance',
    'gate-pass-training': 'attendance',
    quotations: 'finance',
    'purchase-orders': 'finance',
    invoices: 'finance',
    'billing-models': 'finance',
    payroll: 'payroll',
    'profit-loss': 'payroll',
    'payables-cashbook': 'payroll',
    approvals: 'operations',
    reports: 'settings',
  };

  // Match system pages and actions strictly according to user permissions
  const matchedModules = cleanQ.length > 0
    ? SEARCH_INDEX.filter(item => {
        const requiredMod = PAGE_TO_MODULE[item.page];
        if (requiredMod && !userAllowedModules.includes(requiredMod)) return false;
        if (item.page === 'profit-loss' && currentRole !== 'OWNER') return false;
        return (
          item.title.toLowerCase().includes(cleanQ) ||
          item.subtitle.toLowerCase().includes(cleanQ) ||
          item.keywords.some(k => k.includes(cleanQ))
        );
      }).slice(0, 4)
    : [];

  // Match live workers (by name, EMP ID, phone, trade skill, or recruiter)
  const matchedWorkers = (cleanQ.length > 0 && canSeeWorkforce)
    ? workers
        .filter(w => {
          const nameMatch = (w.name || '').toLowerCase().includes(cleanQ);
          const idMatch = (w.workerId || w.id || '').toLowerCase().includes(cleanQ);
          const phoneMatch = (w.phone || '').includes(cleanQ);
          const skillMatch = (w.skillCategory || w.skill || '').toLowerCase().includes(cleanQ);
          const recMatch = (w.recruitedBy?.userName || '').toLowerCase().includes(cleanQ);
          return nameMatch || idMatch || phoneMatch || skillMatch || recMatch;
        })
        .slice(0, 4)
        .map(w => ({
          id: `w-${w.id}`,
          title: w.name,
          subtitle: `${w.workerId || w.id} • ${w.skillCategory || w.skill || 'Worker'} • Recruiter: ${w.recruitedBy?.userName || 'Staff'}`,
          category: 'Worker',
          type: 'worker',
          worker: w,
          icon: Users,
        }))
    : [];

  // Match client companies & plants
  const matchedClients = (cleanQ.length > 0 && (canSeeWorkforce || canSeeFinance))
    ? clients
        .filter(c => (c.name || '').toLowerCase().includes(cleanQ) || (c.sites || []).some(s => s.name?.toLowerCase().includes(cleanQ)))
        .slice(0, 2)
        .map(c => ({
          id: `client-${c.id}`,
          title: c.name,
          subtitle: `Client Company • ${(c.sites || []).length} Manufacturing Plant(s)`,
          category: 'Client',
          type: 'client',
          client: c,
          icon: Factory,
        }))
    : [];

  // Match live invoices & bills
  const matchedInvoices = (cleanQ.length > 0 && canSeeFinance)
    ? invoices
        .filter(i => {
          const idMatch = (i.id || i.invoiceNo || '').toLowerCase().includes(cleanQ);
          const clientMatch = (i.clientName || i.billTo || '').toLowerCase().includes(cleanQ);
          return idMatch || clientMatch;
        })
        .slice(0, 2)
        .map(i => ({
          id: `inv-${i.id}`,
          title: `Invoice #${i.id || i.invoiceNo}`,
          subtitle: `${i.clientName || i.billTo || 'Client'} • Status: ${i.status || 'Pending'} • ₹${(i.grandTotal || 0).toLocaleString('en-IN')}`,
          category: 'Invoice',
          type: 'invoice',
          invoice: i,
          icon: Receipt,
        }))
    : [];

  // Match price quotations
  const matchedQuotations = (cleanQ.length > 0 && canSeeFinance)
    ? quotations
        .filter(q => {
          const idMatch = (q.id || '').toLowerCase().includes(cleanQ);
          const clientMatch = (q.clientName || '').toLowerCase().includes(cleanQ);
          return idMatch || clientMatch;
        })
        .slice(0, 2)
        .map(q => ({
          id: `quote-${q.id}`,
          title: `Quotation #${q.id}`,
          subtitle: `${q.clientName || 'Client'} • Status: ${q.status || 'Draft'} • Valid until ${q.validUntil || '2026-12-31'}`,
          category: 'Quotation',
          type: 'quotation',
          quotation: q,
          icon: FileText,
        }))
    : [];

  const allResults = [
    ...matchedModules.map(m => ({ ...m, type: 'module' })),
    ...matchedWorkers,
    ...matchedClients,
    ...matchedInvoices,
    ...matchedQuotations,
  ];

  const handleSelect = (item) => {
    if (item.type === 'module') {
      onNavigate(item.page, item.tab);
    } else if (item.type === 'worker') {
      onNavigate('workers');
    } else if (item.type === 'client') {
      onNavigate('deployments');
    } else if (item.type === 'invoice') {
      onNavigate('invoices');
    } else if (item.type === 'quotation') {
      onNavigate('quotations');
    }
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDownInInput = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (allResults.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + allResults.length) % (allResults.length || 1));
    } else if (e.key === 'Enter' && allResults[selectedIndex]) {
      e.preventDefault();
      handleSelect(allResults[selectedIndex]);
    }
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {/* Search Input Box */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDownInInput}
          placeholder="Search workers, client plants, gate passes..."
          className="w-full h-9 rounded-full border border-slate-200/70 bg-slate-100/75 pl-9 pr-12 text-[13px] font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20 focus:bg-white placeholder:text-slate-400 placeholder:font-medium transition-all"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setIsOpen(false);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-0.5 rounded-full"
            title="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        ) : (
          <kbd className="hidden sm:inline-block absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-slate-400 px-1.5 py-0.5 rounded-md bg-white border border-slate-200 shadow-2xs">
            ⌘K
          </kbd>
        )}
      </div>

      {/* Omnisearch Dropdown Results */}
      {isOpen && (
        <div className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 w-[340px] sm:w-[480px] lg:w-[520px] max-w-[90vw] mt-2.5 bg-white border border-slate-200/90 rounded-[20px] shadow-2xl z-50 p-3 max-h-[460px] overflow-y-auto animate-in fade-in zoom-in-95 duration-150">
          {cleanQ.length === 0 ? (
            <div className="p-3">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <span>Frequent Contractor Tasks</span>
                <span className="text-[10px] font-bold text-[var(--color-primary)]">Direct Shortcuts</span>
              </div>
              <div className="space-y-1">
                {[
                  { title: 'Mark Today’s Site Attendance', sub: 'Fast 1-click muster marking for deployed workers', page: 'attendance', tab: 'attendance', icon: Clock },
                  { title: 'Add New Worker (Onboarding)', sub: 'Register candidate, collect Aadhaar & medical', page: 'onboarding', tab: 'onboarding', icon: UserPlus },
                  { title: 'Available Bench Workers', sub: 'Assign verified workers to client factory lines', page: 'deployments', tab: 'deployments', icon: Building2 },
                  { title: 'Client Bills & Invoices', sub: 'Check GST invoices and record payment receipts', page: 'invoices', tab: 'invoices', icon: Receipt },
                  { title: 'Run Monthly Salary (Payroll)', sub: 'Verify wages and export bank NEFT CSV', page: 'payroll', tab: 'payroll', icon: Wallet },
                ].map((quick, idx) => {
                  const QuickIcon = quick.icon;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        onNavigate(quick.page, quick.tab);
                        setIsOpen(false);
                      }}
                      className="w-full text-left p-2.5 rounded-2xl hover:bg-slate-50 transition-all flex items-center justify-between group cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)]/8 text-[var(--color-primary)] flex items-center justify-center flex-shrink-0">
                          <QuickIcon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 group-hover:text-[var(--color-primary)] transition-colors">
                            {quick.title}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">{quick.sub}</div>
                        </div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all" />
                    </button>
                  );
                })}
              </div>
            </div>
          ) : allResults.length === 0 ? (
            <div className="p-8 text-center">
              <HelpCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <div className="text-xs font-bold text-slate-800">No matching records found for "{query}"</div>
              <p className="text-[11px] text-slate-400 mt-1">
                Try searching by worker name, EMP code, client (e.g. Tata, Mahindra), or invoice number.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 flex items-center justify-between">
                <span>Matching Results ({allResults.length})</span>
                <span className="text-[10px] text-slate-400">↑↓ to navigate · Enter to select</span>
              </div>
              {allResults.map((item, idx) => {
                const ItemIcon = item.icon || Users;
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    className={`w-full text-left p-2.5 rounded-2xl transition-all flex items-center justify-between group cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--color-primary)]/8 border border-[var(--color-primary)]/20'
                        : 'hover:bg-slate-50 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 border shadow-2xs ${
                          item.category === 'Worker'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : item.category === 'Client'
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : item.category === 'Invoice'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.category === 'Quotation'
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <ItemIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate group-hover:text-[var(--color-primary)] transition-colors">
                            {item.title}
                          </span>
                          <span className="text-[9px] font-extrabold px-2 py-0.2 rounded-full uppercase tracking-wider bg-slate-100 text-slate-600">
                            {item.category}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[var(--color-primary)] group-hover:translate-x-0.5 transition-all flex-shrink-0 ml-2" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
