import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Clock,
  IndianRupee,
  Wallet,
  ShieldCheck,
  Settings,
  Building2,
  HardHat,
  Grid
} from 'lucide-react';
import { compactNavigationEnabled, domainNavigationEnabled } from '../../config/featureFlags';

const LEGACY_BOTTOM_MODULES = [
  { key: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { key: 'workforce', label: 'Workers', icon: Users },
  { key: 'attendance', label: 'Attendance', icon: Clock },
  { key: 'finance', label: 'Billing', icon: IndianRupee },
  { key: 'payroll', label: 'Payroll', icon: Wallet },
  { key: 'operations', label: 'Operations', icon: ShieldCheck },
  { key: 'settings', label: 'Reports', icon: Settings },
];

const DOMAIN_BOTTOM_MODULES = [
  { key: 'dashboard', label: 'Home', icon: LayoutDashboard, source: ['dashboard'] },
  { key: 'workforce', label: 'Workers', icon: Users, source: ['workforce'], subTab: 'workers' },
  { key: 'clients', label: 'Clients', icon: Building2, source: ['workforce', 'finance'] },
  { key: 'projects-sites', label: 'Projects', icon: Building2, source: ['workforce'] },
  { key: 'attendance', label: 'Attendance', icon: Clock, source: ['attendance'] },
  { key: 'finance', label: 'Billing', icon: IndianRupee, source: ['finance'] },
  { key: 'payroll', label: 'Payroll', icon: Wallet, source: ['payroll'] },
  { key: 'safety-equipment', label: 'Safety', icon: HardHat, source: ['operations'] },
  { key: 'reports', label: 'Reports', icon: Settings, source: ['settings', 'finance'] },
  { key: 'administration', label: 'Admin', icon: ShieldCheck, source: ['settings', 'operations'] },
];

const COMPACT_BOTTOM_MODULES = [
  { key: 'dashboard', label: 'Home', icon: LayoutDashboard, source: ['dashboard'] },
  { key: 'workforce', label: 'Workforce', icon: Users, source: ['workforce'], subTab: 'workers' },
  { key: 'clients', label: 'Business', icon: Building2, source: ['workforce', 'finance'] },
  { key: 'payroll', label: 'Finance', icon: Wallet, source: ['payroll'], subTab: 'payroll' },
  { key: 'safety-equipment', label: 'Operations', icon: ShieldCheck, source: ['operations'], subTab: 'safety' },
  { key: 'reports', label: 'Management', icon: Settings, source: ['settings', 'operations', 'finance'] },
];

export default function BottomNav({ active, onNavigate, userRole }) {
  const { user } = useAuth();
  const currentRole = userRole || user?.role || 'OWNER';
  const userAllowedModules = user?.allowedModules;

  // Filter allowed modules
  const navigationModules = compactNavigationEnabled ? COMPACT_BOTTOM_MODULES : (domainNavigationEnabled ? DOMAIN_BOTTOM_MODULES : LEGACY_BOTTOM_MODULES);
  const allowed = navigationModules.filter(m => {
    const sourceKeys = m.source || [m.key];
    if (userAllowedModules && Array.isArray(userAllowedModules) && userAllowedModules.length > 0) {
      return sourceKeys.some((key) => userAllowedModules.includes(key));
    }
    if (currentRole === 'OWNER') return true;
    if (currentRole === 'ACCOUNTANT') return sourceKeys.some((key) => ['dashboard', 'finance', 'payroll', 'operations'].includes(key));
    if (currentRole === 'HR') return sourceKeys.some((key) => ['dashboard', 'workforce', 'attendance', 'operations'].includes(key));
    if (currentRole === 'SUPERVISOR') return sourceKeys.some((key) => ['dashboard', 'workforce', 'attendance', 'operations'].includes(key));
    if (currentRole === 'VIEWER') return sourceKeys.some((key) => ['dashboard', 'workforce'].includes(key));
    return false;
  });

  const [showMore, setShowMore] = useState(false);

  // If 4 or fewer allowed modules, show all directly without "More"
  const showMoreButton = allowed.length > 4;
  const directTabs = showMoreButton ? allowed.slice(0, 3) : allowed;
  const drawerTabs = showMoreButton ? allowed.slice(3) : [];
  const isMoreActive = drawerTabs.some(m => m.key === active);

  const handleTab = (key) => {
    if (key === 'more') {
      setShowMore(s => !s);
    } else {
      setShowMore(false);
      const item = allowed.find((module) => module.key === key);
      onNavigate(key, item?.subTab);
    }
  };

  return (
    <>
      {/* More drawer overlay */}
      {showMore && (
        <div
          className="flex md:hidden fixed bottom-16 left-0 right-0 z-40 px-4 pb-2"
          style={{ animation: 'fadeInUp 0.2s ease-out' }}
        >
          <div className="bg-white rounded-[20px] p-4 border border-slate-200/80 shadow-2xl w-full max-h-80 overflow-y-auto space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-2 pb-1">
              Enterprise Modules
            </div>
            <div className="grid grid-cols-1 gap-2">
              {drawerTabs.map(item => {
                const Icon = item.icon;
                const isActive = active === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => { onNavigate(item.key, item.subTab); setShowMore(false); }}
                    className={`flex items-center gap-3 p-3 rounded-[18px] text-xs font-bold transition-all text-left cursor-pointer border ${
                      isActive
                        ? 'text-white bg-[var(--color-primary)] border-transparent shadow-[0_4px_16px_var(--color-theme-glow)]'
                        : 'text-slate-800 bg-white/80 border-white/90 hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Backdrop */}
      {showMore && (
        <div
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-xs md:hidden"
          onClick={() => setShowMore(false)}
        />
      )}

      {/* Main bottom nav bar */}
      <nav className="flex md:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur-3xl bg-white/80 border-t border-white/80 shadow-[0_-8px_30px_rgba(0,0,0,0.04)] px-3 py-1.5 justify-around items-center safe-area-pb">
        {directTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => handleTab(tab.key)}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-full transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                isActive ? 'text-[var(--color-primary)] font-bold scale-105' : 'text-slate-400 font-semibold hover:text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px]">{tab.label}</span>
            </button>
          );
        })}

        {showMoreButton && (
          <button
            onClick={() => handleTab('more')}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-full transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
              isMoreActive ? 'text-[var(--color-primary)] font-bold scale-105' : 'text-slate-400 font-semibold hover:text-slate-600'
            }`}
          >
            <Grid className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">More</span>
          </button>
        )}
      </nav>
    </>
  );
}
