import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import WorkforceCommandCenter from '../WorkforceCommandCenter.jsx';
import Workers from '../Workers.jsx';
import Onboarding from '../Onboarding.jsx';
import Deployments from '../Deployments.jsx';
import Requirements from '../Requirements.jsx';
import Offboarding from '../Offboarding.jsx';
import PpeManagement from '../PpeManagement.jsx';
import WorkerHistory from '../../components/WorkerHistory.jsx';
import Project360 from '../Project360.jsx';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import { domainNavigationEnabled, workforceDirectoryLandingEnabled } from '../../config/featureFlags';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';
import {
  LayoutDashboard,
  Users,
  History,
  UserPlus,
  MapPinned,
  ClipboardList,
  HardHat,
  Building2,
  LogOut,
} from 'lucide-react';

export default function WorkforceHub({ onNavigate, language, initialTab }) {
  const { user } = useAuth();
  const role = user?.role || 'OWNER';

  const ALL_TABS = [
    { label: 'Workforce operations', description: 'Assignments, queue & clinics', value: 'command-center', icon: LayoutDashboard, roles: ['OWNER', 'HR'] },
    { label: 'All Workers', description: 'Directory & profiles', value: 'workers', icon: Users, roles: ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'] },
    { label: 'Project 360', description: 'Sites, PO & progress', value: 'projects', icon: Building2, roles: ['OWNER', 'HR', 'SUPERVISOR', 'ACCOUNTANT', 'VIEWER'] },
    { label: 'Worker History', description: 'Pay, PPE & records', value: 'worker-history', icon: History, roles: ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'] },
    { label: 'PPE', description: 'Issue safety equipment', value: 'ppe', icon: HardHat, roles: ['OWNER', 'HR', 'SUPERVISOR'] },
    { label: 'Add Worker', description: 'Start onboarding', value: 'onboarding', icon: UserPlus, roles: ['OWNER', 'HR'] },
    { label: 'Assign Workers', description: 'Sites & releases', value: 'deployments', icon: MapPinned, roles: ['OWNER', 'HR', 'SUPERVISOR'] },
    { label: 'Client Requirements', description: 'Demand planning', value: 'requirements', icon: ClipboardList, roles: ['OWNER', 'HR'] },
    { label: 'Worker Exit', description: 'Clearance & settlement', value: 'offboarding', icon: LogOut, roles: ['OWNER', 'HR'] },
  ];

  const tabOptions = ALL_TABS.filter(t => t.roles.includes(role) && isSubtabAllowed(user, 'workforce', t.value));
  const primaryTabOptions = domainNavigationEnabled
    ? tabOptions.filter((tabOption) => !['command-center', 'projects', 'deployments', 'requirements'].includes(tabOption.value))
    : tabOptions;
  const fallbackTab = primaryTabOptions[0]?.value || tabOptions[0]?.value || 'workers';
  const defaultLandingTab = workforceDirectoryLandingEnabled ? 'workers' : 'command-center';
  const preferredLandingTab = tabOptions.some((option) => option.value === defaultLandingTab)
    ? defaultLandingTab
    : fallbackTab;

  const [tab, setTab] = useState(initialTab || preferredLandingTab);

  useEffect(() => {
    if (initialTab) {
      const isAllowed = tabOptions.some(t => t.value === initialTab);
      setTab(isAllowed ? initialTab : preferredLandingTab);
    }
  }, [initialTab, role, preferredLandingTab]);

  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;
  const isPrimaryTab = primaryTabOptions.some((option) => option.value === activeTabValue);

  return (
    <div className="space-y-5">
      <WorkspaceNavigation
        title="Workers"
        description="Find people, complete onboarding, manage assignments, and review workforce records."
        tabs={primaryTabOptions}
        value={isPrimaryTab ? activeTabValue : undefined}
        onChange={setTab}
      />

      {(!workforceDirectoryLandingEnabled || activeTabValue === 'command-center') && (
        <WorkflowGuide
          title="Common workforce tasks"
          description="Use the shortest correct path. The system will show missing documents, unavailable workers, or assignment conflicts before you continue."
          onNavigate={onNavigate}
          allowedTabs={tabOptions.map((option) => option.value)}
          steps={[
            { label: 'Add a new worker', detail: 'Start onboarding. If documents are missing, save the profile and complete verification later.', page: 'workers', tab: 'onboarding' },
            { label: 'Put a worker on a site', detail: 'Use Assign Workers after the worker is available and the client requirement exists.', page: 'workers', tab: 'deployments' },
            { label: 'Find a past worker record', detail: 'Check identity, pay, PPE, documents, and deployment history in one place.', page: 'workers', tab: 'worker-history' },
          ]}
        />
      )}

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'command-center' && <WorkforceCommandCenter onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'workers' && <Workers onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'projects' && <Project360 onNavigate={onNavigate} />}
        {activeTabValue === 'worker-history' && <WorkerHistory />}
        {activeTabValue === 'ppe' && <PpeManagement />}
        {activeTabValue === 'onboarding' && <Onboarding onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'deployments' && <Deployments onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'requirements' && <Requirements onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'offboarding' && <Offboarding onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
