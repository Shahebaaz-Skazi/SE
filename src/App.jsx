import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import Sidebar from './components/Layout/Sidebar.jsx';
import BottomNav from './components/Layout/BottomNav.jsx';
import GlobalSearch from './components/Layout/GlobalSearch.jsx';
import QuickActionMenu from './components/Layout/QuickActionMenu.jsx';
import SonaliAiInbox from './components/SonaliAiInbox.jsx';
import Login from './pages/Login.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { ErrorBoundary } from './components/ui';
import { Bell, AlertTriangle, Database } from 'lucide-react';
import { generateThemeVariables, applyThemeToDocument, BRAND_THEME_VERSION, DEFAULT_CREAM, DEFAULT_COLOUR1 } from './lib/theme';
import api from './api/client';
import { isSubtabAllowed } from './lib/subtabAccess';
import { compactNavigationEnabled, domainNavigationEnabled } from './config/featureFlags';
import './index.css';

// Lazy load master hubs
const Dashboard     = lazy(() => import('./pages/Dashboard.jsx'));
const WorkforceHub  = lazy(() => import('./pages/hubs/WorkforceHub.jsx'));
const AttendanceHub = lazy(() => import('./pages/hubs/AttendanceHub.jsx'));
const FinanceHub    = lazy(() => import('./pages/hubs/FinanceHub.jsx'));
const PayrollHub    = lazy(() => import('./pages/hubs/PayrollHub.jsx'));
const OperationsHub = lazy(() => import('./pages/hubs/OperationsHub.jsx'));
const SettingsHub   = lazy(() => import('./pages/hubs/SettingsHub.jsx'));
const ProjectsSitesHub = lazy(() => import('./pages/hubs/ProjectsSitesHub.jsx'));
const ClientsHub = lazy(() => import('./pages/hubs/ClientsHub.jsx'));
const SafetyEquipmentHub = lazy(() => import('./pages/hubs/SafetyEquipmentHub.jsx'));
const ReportsDomainHub = lazy(() => import('./pages/hubs/ReportsDomainHub.jsx'));
const AdministrationHub = lazy(() => import('./pages/hubs/AdministrationHub.jsx'));
const OwnerDashboard = lazy(() => import('./pages/OwnerDashboard.jsx'));
const SelfServicePortal = lazy(() => import('./pages/SelfServicePortal.jsx'));
const FirstRunSetupWizard = lazy(() => import('./pages/FirstRunSetupWizard.jsx'));

// Map legacy / direct subpage keys to their corresponding parent Hub and subtab
const SUBPAGE_ROUTING_MAP = {
  // Workforce
  'command-center':      { hub: 'workforce', tab: 'command-center' },
  'workforce-command':   { hub: 'workforce', tab: 'command-center' },
  workers:               { hub: 'workforce', tab: 'workers' },
  projects:              { hub: 'workforce', tab: 'projects' },
  'worker-history':      { hub: 'workforce', tab: 'worker-history' },
  ppe:                   { hub: 'workforce', tab: 'ppe' },
  onboarding:            { hub: 'workforce', tab: 'onboarding' },
  deployments:           { hub: 'workforce', tab: 'deployments' },
  requirements:          { hub: 'workforce', tab: 'requirements' },
  'client-relationships': { hub: 'workforce', tab: 'requirements' },
  offboarding:           { hub: 'workforce', tab: 'offboarding' },
  // Legacy workforce locations remain protected aliases. New domain routes are
  // registered below and reuse these same stateful components.

  // Attendance
  attendance:            { hub: 'attendance', tab: 'attendance' },
  'holiday-calendar':    { hub: 'attendance', tab: 'calendar' },
  'supervisor-attendance': { hub: 'attendance', tab: 'mobile' },
  'mobile-attendance':   { hub: 'attendance', tab: 'mobile' },
  'absent-desk':         { hub: 'attendance', tab: 'absent-desk' },
  'overtime-roster':     { hub: 'attendance', tab: 'overtime' },
  'leave-management':    { hub: 'attendance', tab: 'leaves' },
  'gate-pass-training':  { hub: 'attendance', tab: 'gatepass' },

  // Finance
  quotations:            { hub: 'finance', tab: 'quotations' },
  'purchase-orders':     { hub: 'finance', tab: 'orders' },
  invoices:              { hub: 'finance', tab: 'invoices' },
  collections:           { hub: 'finance', tab: 'collections' },
  'collections-cockpit': { hub: 'finance', tab: 'collections' },
  'margin-guard':        { hub: 'finance', tab: 'margin-guard' },
  'billing-models':      { hub: 'finance', tab: 'billing' },
  'arrears-revision':    { hub: 'finance', tab: 'arrears' },
  'invoice-submissions': { hub: 'finance', tab: 'ses' },

  // Payroll
  payroll:               { hub: 'payroll', tab: 'payroll' },
  'month-end-wizard':    { hub: 'payroll', tab: 'wizard' },
  wizard:                { hub: 'payroll', tab: 'wizard' },
  'profit-loss':         { hub: 'payroll', tab: 'pl' },
  'payables-cashbook':   { hub: 'payroll', tab: 'cashbook' },
  'accounting-tax':      { hub: 'payroll', tab: 'tax' },
  'client-penalties':    { hub: 'payroll', tab: 'penalties' },

  // Operations
  approvals:             { hub: 'operations', tab: 'approvals' },
  'staff-hr':            { hub: 'operations', tab: 'staff' },
  'stock-inventory':     { hub: 'operations', tab: 'inventory' },
  'safety-register':     { hub: 'operations', tab: 'safety' },
  'worker-welfare':      { hub: 'operations', tab: 'welfare' },
  'leads-pipeline':      { hub: 'operations', tab: 'leads' },
  'approval-queue':      { hub: 'operations', tab: 'approvals' },

  // Settings & Pilot Readiness
  reports:                   { hub: 'settings', tab: 'reports' },
  templates:                 { hub: 'settings', tab: 'templates' },
  'import-export':           { hub: 'settings', tab: 'import-export' },
  'data-tools':              { hub: 'settings', tab: 'datatools' },
  'security-matrix':         { hub: 'settings', tab: 'security' },
  rules:                     { hub: 'settings', tab: 'rules' },
  'rules-confirmation':      { hub: 'settings', tab: 'rules' },
  'data-import-kit':         { hub: 'settings', tab: 'import-kit' },
  'import-kit':              { hub: 'settings', tab: 'import-kit' },
  'parallel-reconciliation': { hub: 'settings', tab: 'reconciliation' },
  reconciliation:            { hub: 'settings', tab: 'reconciliation' },
  'system-health':           { hub: 'settings', tab: 'health' },
  health:                    { hub: 'settings', tab: 'health' },
  training:                  { hub: 'settings', tab: 'training' },
  'training-help':           { hub: 'settings', tab: 'training' },
  users:                     { hub: 'settings', tab: 'users' },
  'user-management':         { hub: 'settings', tab: 'users' },
};

const HUB_MAP = {
  dashboard:  Dashboard,
  'owner-dashboard': OwnerDashboard,
  workforce:  WorkforceHub,
  attendance: AttendanceHub,
  finance:    FinanceHub,
  payroll:    PayrollHub,
  operations: OperationsHub,
  settings:   SettingsHub,
  'projects-sites': ProjectsSitesHub,
  clients: ClientsHub,
  'safety-equipment': SafetyEquipmentHub,
  reports: ReportsDomainHub,
  administration: AdministrationHub,
};

function PageLoader() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
        <span className="text-xs text-slate-500 font-medium">Loading workspace module...</span>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading, logout } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [activeSubTab, setActiveSubTab] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const language = 'EN';
  const [setupStatus, setSetupStatus] = useState(null);
  const mainRef = useRef(null);
  const notificationMenuRef = useRef(null);

  const fetchSetupStatus = async () => {
    try {
      const res = await api.get('/system/setup-status');
      setSetupStatus(res.data);
    } catch (err) {
      console.error('Failed to load system setup status', err);
    }
  };

  useEffect(() => {
    fetchSetupStatus();

    const handleUpdate = () => {
      fetchSetupStatus();
    };

    window.addEventListener('system-setup-updated', handleUpdate);
    window.addEventListener('rules-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);

    // Periodic sync every 10s to ensure banner disappears automatically once confirmed
    const interval = setInterval(fetchSetupStatus, 10000);

    return () => {
      window.removeEventListener('system-setup-updated', handleUpdate);
      window.removeEventListener('rules-updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('theme-version', BRAND_THEME_VERSION);
    localStorage.setItem('theme-color', DEFAULT_COLOUR1);
    localStorage.removeItem('theme-vars');
    applyThemeToDocument(generateThemeVariables(DEFAULT_COLOUR1, DEFAULT_CREAM));
  }, []);

  useEffect(() => {
    const loadNotifications = () => {
      if (user) {
        api.get('/notifications')
          .then(res => setNotifications(res.data))
          .catch(err => console.error(err));
      }
    };

    const resolveNotifications = async (event) => {
      const links = event.detail?.links;
      if (!Array.isArray(links) || links.length === 0) return;
      try {
        await api.post('/notifications/resolve', { links });
        setNotifications(prev => prev.filter(notification => !links.includes(notification.link)));
      } catch (err) {
        console.error('Failed to resolve notifications', err);
      }
    };

    loadNotifications();
    window.addEventListener('notifications-refresh', loadNotifications);
    window.addEventListener('notifications-resolve', resolveNotifications);
    return () => {
      window.removeEventListener('notifications-refresh', loadNotifications);
      window.removeEventListener('notifications-resolve', resolveNotifications);
    };
  }, [user]);

  useEffect(() => {
    if (!showNotifMenu) return undefined;

    const closeOnOutsideClick = (event) => {
      if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target)) {
        setShowNotifMenu(false);
      }
    };

    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setShowNotifMenu(false);
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showNotifMenu]);

  const isModuleAllowed = (hubKey) => {
    if (!user) return false;
    const allowed = (user.allowedModules && user.allowedModules.length > 0) ? user.allowedModules : (
      user.role === 'ACCOUNTANT' ? ['dashboard', 'finance', 'payroll', 'operations'] :
      user.role === 'HR' ? ['dashboard', 'workforce', 'attendance', 'operations'] :
      user.role === 'SUPERVISOR' ? ['dashboard', 'workforce', 'attendance', 'operations'] :
      user.role === 'VIEWER' ? ['dashboard', 'workforce'] : ['dashboard']
    );
    return allowed.includes(hubKey);
  };

  const isDestinationAllowed = (hubKey, tabKey) => {
    if (hubKey === 'projects-sites') {
      const sourceTab = { register: 'projects', staffing: 'deployments', requirements: 'requirements' }[tabKey || 'register'];
      return isModuleAllowed('workforce') && isSubtabAllowed(user, 'workforce', sourceTab);
    }
    if (hubKey === 'clients') {
      if (tabKey === 'requirements') return isModuleAllowed('workforce') && isSubtabAllowed(user, 'workforce', 'requirements');
      if (tabKey === 'leads') return isModuleAllowed('operations') && isSubtabAllowed(user, 'operations', 'leads');
      return isModuleAllowed('workforce') || isModuleAllowed('finance');
    }
    if (hubKey === 'safety-equipment') {
      const sourceTab = tabKey === 'safety' ? 'safety' : 'inventory';
      return isModuleAllowed('operations') && isSubtabAllowed(user, 'operations', sourceTab);
    }
    if (hubKey === 'reports') return isModuleAllowed('settings') || user?.role === 'ACCOUNTANT';
    if (hubKey === 'administration') {
      if (tabKey === 'staff' || !tabKey) return isModuleAllowed('operations') && isSubtabAllowed(user, 'operations', 'staff');
      const sourceTab = { import: 'import-kit' }[tabKey] || tabKey;
      return isModuleAllowed('settings') && isSubtabAllowed(user, 'settings', sourceTab);
    }
    const isSharedSupportPage = hubKey === 'settings' && ['reports', 'training', 'templates'].includes(tabKey);
    return (isModuleAllowed(hubKey) || isSharedSupportPage) && (!tabKey || isSubtabAllowed(user, hubKey, tabKey));
  };

  useEffect(() => {
    if (user && !isDestinationAllowed(activePage, activeSubTab)) {
      setActivePage('dashboard');
      setActiveSubTab(null);
    }
  }, [user, activePage]);

  // Public Self-Service access for workers and clients with signed tokens
  const isSelfService = typeof window !== 'undefined' && (
    window.location.search.includes('token=') ||
    window.location.pathname.startsWith('/self-service')
  );

  if (isSelfService) {
    return (
      <Suspense fallback={<PageLoader />}>
        <SelfServicePortal />
      </Suspense>
    );
  }

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return <Login />;
  }

  const navigate = (page, subTab = null) => {
    fetchSetupStatus();
    let targetHub = page;
    let targetTab = subTab;

    const DOMAIN_ROUTE_MAP = {
      'projects-sites': { hub: 'projects-sites', tab: 'register' },
      clients: { hub: 'clients', tab: 'directory' },
      'safety-equipment': { hub: 'safety-equipment', tab: 'inventory' },
      reports: { hub: 'reports', tab: null },
      administration: { hub: 'administration', tab: 'staff' },
    };

    if (DOMAIN_ROUTE_MAP[page]) {
      targetHub = DOMAIN_ROUTE_MAP[page].hub;
      targetTab = subTab || DOMAIN_ROUTE_MAP[page].tab;
    }

    // If navigating to a direct subpage (e.g. 'onboarding' or 'purchase-orders'), resolve to the parent Hub
    if (!DOMAIN_ROUTE_MAP[page] && SUBPAGE_ROUTING_MAP[page]) {
      const route = SUBPAGE_ROUTING_MAP[page];
      targetHub = route.hub;
      targetTab = subTab || route.tab;
    }

    // Role-based boundary guard: Prevent unauthorized access to foreign hubs
    if (!isDestinationAllowed(targetHub, targetTab)) {
      console.warn(`[RBAC] Access blocked to module "${targetHub}" for user ${user?.email} (${user?.role})`);
      setActivePage('dashboard');
      setActiveSubTab(null);
      return;
    }

    setActivePage(targetHub);
    setActiveSubTab(targetTab);
    setShowNotifMenu(false);
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = async () => {
    try {
      const reviewedIds = notifications.filter(notification => !notification.read).map(notification => notification.id);
      await api.post('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      window.setTimeout(async () => {
        try {
          await Promise.all(reviewedIds.map(id => api.delete(`/notifications/${id}`)));
          setNotifications(prev => prev.filter(notification => !reviewedIds.includes(notification.id)));
        } catch (err) {
          console.error('Failed to dismiss reviewed notifications', err);
        }
      }, 30000);
    } catch (err) {
      console.error(err);
    }
  };

  const markSingleRead = async (id, link) => {
    try {
      await api.post(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? ({ ...n, read: true }) : n));
      window.setTimeout(async () => {
        try {
          await api.delete(`/notifications/${id}`);
          setNotifications(prev => prev.filter(notification => notification.id !== id));
        } catch (err) {
          console.error('Failed to dismiss reviewed notification', err);
        }
      }, 30000);
      if (link) navigate(link);
    } catch (err) {
      console.error(err);
    }
  };

  const ActiveComponent = HUB_MAP[activePage] || Dashboard;

  return (
    <div className="h-screen w-screen text-slate-900 flex flex-col md:flex-row selection:bg-slate-200 selection:text-slate-900 antialiased relative overflow-hidden bg-white">
      {/* Streamlined Desktop Sidebar (Always Locked in Viewport) */}
      <Sidebar
        active={activePage}
        activeSubTab={activeSubTab}
        onNavigate={navigate}
        userRole={user.role}
        domainNavigationEnabled={domainNavigationEnabled}
        compactNavigationEnabled={compactNavigationEnabled}
      />

      {/* Main Content Area (Calm Smooth Scroll Container) */}
      <div className="flex-1 min-w-0 h-screen flex flex-col overflow-hidden relative">
        {/* Top Header Bar with Global Omnisearch */}
        <div className="px-2 sm:px-3 lg:px-4 pt-2.5 pb-1 flex-shrink-0 relative z-40">
          <header className="relative z-40 flex items-center justify-between px-4 sm:px-5 py-2.5 bg-white border border-slate-200/80 shadow-[0_2px_14px_rgba(15,23,42,0.03)] rounded-[22px] gap-3">
          {/* Brand Left */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div
              className="md:hidden w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs text-white shadow-xs font-mono"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              SE
            </div>
            <div>
              <span className="font-black text-[15px] text-slate-900 tracking-tight">
                Sonali ERP
              </span>
              <span className="hidden sm:inline-block text-[10px] ml-2 bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">
                Industrial ERP
              </span>
            </div>
          </div>

          {/* Center: Global Omnisearch Command Bar */}
          <div className="flex-1 w-full max-w-md lg:max-w-xl mx-2 hidden sm:flex items-center">
            <GlobalSearch onNavigate={navigate} />
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {/* Contextual "+ Create" Quick Action Menu */}
            <QuickActionMenu onNavigate={navigate} />

            {false && <div className="flex items-center bg-slate-100/90 border border-slate-200/70 rounded-full p-0.5 text-xs font-bold shadow-2xs">
              <button
                onClick={() => setLanguage('EN')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${language === 'EN' ? 'text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
                style={language === 'EN' ? { backgroundColor: 'var(--color-primary)' } : {}}
              >
                EN
              </button>
              <button
                onClick={() => setLanguage('MR')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${language === 'MR' ? 'text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
                style={language === 'MR' ? { backgroundColor: 'var(--color-primary)' } : {}}
                title="मराठी"
              >
                मराठी
              </button>
              <button
                onClick={() => setLanguage('HI')}
                className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${language === 'HI' ? 'text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`}
                style={language === 'HI' ? { backgroundColor: 'var(--color-primary)' } : {}}
                title="हिंदी"
              >
                हिंदी
              </button>
            </div>}

            {/* Notification Bell Dropdown */}
            <div className="relative" ref={notificationMenuRef}>
              <button
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="relative w-9 h-9 rounded-full flex items-center justify-center bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-700 shadow-2xs transition-all cursor-pointer"
                title="Notifications & Alerts"
              >
                <Bell className="w-4 h-4 text-slate-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 bg-rose-500 text-white text-[9.5px] font-black rounded-full flex items-center justify-center shadow-2xs border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white border border-slate-200/90 rounded-[20px] shadow-2xl z-50 p-4 space-y-3 text-xs animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
                    <span className="font-extrabold text-slate-900 text-sm">Notifications & Alerts</span>
                    {unreadCount > 0 && (
                      <button onClick={markAllRead} className="text-xs text-[var(--color-primary)] font-bold hover:underline cursor-pointer">
                        Mark all as read
                      </button>
                    )}
                  </div>

                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-slate-400 text-xs">No notifications.</div>
                    ) : (
                      notifications.map(n => (
                        <div
                          key={n.id}
                          onClick={() => markSingleRead(n.id, n.link)}
                          className={`p-3 rounded-[14px] border cursor-pointer transition-all ${
                            n.read
                              ? 'bg-white border-slate-100 text-slate-600 hover:bg-slate-50'
                              : 'bg-slate-50/80 border-slate-200/70 shadow-xs text-slate-900 hover:bg-slate-100/80'
                          }`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className="font-bold text-xs text-slate-900">{n.title}</span>
                            {!n.read && <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0 mt-1" />}
                          </div>
                          <div className="text-xs text-slate-500 mt-1 leading-snug">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Capsule (Stitch Style) */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200/80">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black bg-[#F87171]/15 text-[#DC2626] border border-[#F87171]/25 uppercase font-mono shadow-2xs">
                {user.name ? user.name.substring(0, 2).toUpperCase() : 'SP'}
              </div>
              <div className="hidden sm:block text-left text-xs leading-none">
                <div className="font-bold text-[12.5px] text-slate-900">{user.name || 'Sonali Patil'}</div>
                <div className="text-[10.5px] text-slate-400 font-semibold mt-0.5">{user.email || 'sonali@enterprises.in'}</div>
              </div>
            </div>
          </div>
        </header>
      </div>

      <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden scroll-smooth relative [scrollbar-gutter:stable]">

        {/* Persistent Demo Mode Banner */}
        {setupStatus?.isDemoMode && (
          <div className="bg-amber-500 text-slate-950 px-4 sm:px-6 py-2 text-xs font-bold flex items-center justify-between border-b border-amber-600/30 z-20">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-black/20 text-slate-950 text-[10px] uppercase font-extrabold tracking-wider shrink-0">
                DEMO EVALUATION MODE
              </span>
              <span className="truncate">Operating on sample MIDC industrial dataset. Not for real statutory payroll or tax filing.</span>
            </div>
            <button
              onClick={() => navigate('settings', 'import-kit')}
              className="underline hover:text-white cursor-pointer text-xs font-semibold ml-2 shrink-0"
            >
              Production Import &rarr;
            </button>
          </div>
        )}

        {/* Persistent Unconfirmed Rules Warning Banner */}
        {setupStatus?.unconfirmedRulesCount > 0 && (
          <div className="bg-rose-600 text-white px-4 sm:px-6 py-2 text-xs font-semibold flex items-center justify-between border-b border-rose-700/50 shadow-sm z-20">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="truncate">
                <strong>{setupStatus.unconfirmedRulesCount} Statutory Rules Pending CA / Owner Confirmation.</strong> Results flagged &quot;based on unconfirmed rules&quot;.
              </span>
            </div>
            <button
              onClick={() => navigate('settings', 'rules')}
              className="bg-white text-rose-700 px-3 py-1 rounded-full text-xs font-bold hover:bg-rose-50 cursor-pointer shrink-0 ml-2 shadow-xs"
            >
              Rules Center &rarr;
            </button>
          </div>
        )}

        {/* Mobile Search Input Bar */}
        <div className="sm:hidden px-4 pt-3">
          <GlobalSearch onNavigate={navigate} />
        </div>

        {/* Page Content */}
        <div className="flex-1 px-2 sm:px-3 lg:px-4 py-2.5 pb-24 md:pb-12 max-w-7xl mx-auto w-full">
          <ErrorBoundary onReset={() => navigate('dashboard')}>
            <Suspense fallback={<PageLoader />}>
              <ActiveComponent
                onNavigate={navigate}
                language={language}
                initialTab={activeSubTab || undefined}
              />
            </Suspense>
          </ErrorBoundary>
        </div>
      </main>
      </div>

      {/* Mobile Bottom Nav Bar */}
      <BottomNav active={activePage} onNavigate={navigate} userRole={user.role} />
      <SonaliAiInbox onNavigate={navigate} />
    </div>
  );
}
