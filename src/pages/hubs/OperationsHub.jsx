import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Approvals from '../Approvals.jsx';
import StaffHR from '../StaffHR.jsx';
import StockInventory from '../StockInventory.jsx';
import WorkerWelfare from '../WorkerWelfare.jsx';
import LeadsPipeline from '../LeadsPipeline.jsx';
import SafetyRegister from '../SafetyRegister.jsx';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import { SegmentedControl } from '../../components/ui';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';

export default function OperationsHub({ onNavigate, language, initialTab = 'approvals' }) {
  const { user } = useAuth();
  const role = user?.role || 'OWNER';

  const ALL_TABS = [
    { label: 'Pending Approvals', value: 'approvals', roles: ['OWNER', 'ACCOUNTANT'] },
    { label: 'Team', value: 'staff', roles: ['OWNER', 'HR'] },
    { label: 'Safety Stock & PPE', value: 'inventory', roles: ['OWNER', 'HR', 'SUPERVISOR'] },
    { label: 'Safety Register', value: 'safety', roles: ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'] },
    { label: 'Worker Welfare', value: 'welfare', roles: ['OWNER', 'HR'] },
    { label: 'Client Leads', value: 'leads', roles: ['OWNER'] },
  ];

  const tabOptions = ALL_TABS.filter(t => t.roles.includes(role) && isSubtabAllowed(user, 'operations', t.value));
  const fallbackTab = tabOptions[0]?.value || 'inventory';

  const [tab, setTab] = useState(initialTab || fallbackTab);

  useEffect(() => {
    if (initialTab) {
      const isAllowed = tabOptions.some(t => t.value === initialTab);
      setTab(isAllowed ? initialTab : fallbackTab);
    }
  }, [initialTab, role]);

  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation title="Approvals & Operations" description="Approve controlled actions and manage team, safety, stock, welfare, and leads." tabs={tabOptions} value={activeTabValue} onChange={setTab} />

      <WorkflowGuide
        title="Common operations tasks"
        description="Use approvals for decisions. Use safety and stock records for evidence—do not mark an item closed until the supporting action is recorded."
        onNavigate={onNavigate}
        allowedTabs={tabOptions.map((option) => option.value)}
        steps={[
          { label: 'Review a pending decision', detail: 'Open the approval queue to approve, return, or reject with the recorded reason.', page: 'operations', tab: 'approvals' },
          { label: 'Log a safety issue or fine', detail: 'Record the incident, affected worker or vehicle, evidence, amount, and follow-up status.', page: 'operations', tab: 'safety' },
          { label: 'Check PPE stock', detail: 'Review issued and available items before assigning or replacing equipment.', page: 'operations', tab: 'inventory' },
        ]}
      />

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'approvals' && <Approvals onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'staff' && <StaffHR onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'inventory' && <StockInventory onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'safety' && <SafetyRegister />}
        {activeTabValue === 'welfare' && <WorkerWelfare onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'leads' && <LeadsPipeline onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
