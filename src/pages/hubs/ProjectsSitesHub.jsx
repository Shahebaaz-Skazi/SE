import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import Project360 from '../Project360.jsx';
import Deployments from '../Deployments.jsx';
import Requirements from '../Requirements.jsx';
import { Building2, ClipboardList, MapPinned } from 'lucide-react';

const TABS = [
  { label: 'Project register', value: 'register', sourceTab: 'projects', icon: Building2, roles: ['OWNER', 'HR', 'SUPERVISOR', 'ACCOUNTANT', 'VIEWER'] },
  { label: 'Staffing & deployments', value: 'staffing', sourceTab: 'deployments', icon: MapPinned, roles: ['OWNER', 'HR', 'SUPERVISOR'] },
  { label: 'Site requirements', value: 'requirements', sourceTab: 'requirements', icon: ClipboardList, roles: ['OWNER', 'HR'] },
];

export default function ProjectsSitesHub({ onNavigate, language, initialTab = 'register' }) {
  const { user } = useAuth();
  const role = user?.role || 'VIEWER';
  const tabOptions = TABS.filter((tab) => tab.roles.includes(role) && isSubtabAllowed(user, 'workforce', tab.sourceTab));
  const fallbackTab = tabOptions[0]?.value || 'register';
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(tabOptions.some((option) => option.value === initialTab) ? initialTab : fallbackTab);
  }, [initialTab, role, fallbackTab]);

  const activeTab = tabOptions.some((option) => option.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation
        title="Projects & Sites"
        description="Review project records, site staffing, and recorded requirements. Commercial records remain managed in Sales & Billing."
        tabs={tabOptions}
        value={activeTab}
        onChange={setTab}
      />
      <div id={`workspace-panel-${activeTab}`} role="tabpanel" aria-live="polite">
        {activeTab === 'register' && <Project360 onNavigate={onNavigate} />}
        {activeTab === 'staffing' && <Deployments onNavigate={onNavigate} language={language} />}
        {activeTab === 'requirements' && <Requirements onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
