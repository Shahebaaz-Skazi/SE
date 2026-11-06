import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import UserManagement from '../UserManagement.jsx';
import ReportsHub from '../ReportsHub.jsx';
import DocumentTemplates from '../DocumentTemplates.jsx';
import ImportExport from '../ImportExport.jsx';
import DataTools from '../DataTools.jsx';
import SecurityMatrix from '../SecurityMatrix.jsx';
import DataImportKit from '../DataImportKit.jsx';
import RulesConfirmationCenter from '../RulesConfirmationCenter.jsx';
import ParallelReconciliation from '../ParallelReconciliation.jsx';
import SystemOperationsHealth from '../SystemOperationsHealth.jsx';
import TrainingHelpHub from '../TrainingHelpHub.jsx';
import { SegmentedControl } from '../../components/ui';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';

export default function SettingsHub({ onNavigate, language, initialTab = 'users' }) {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';
  const canViewFinancialReports = ['OWNER', 'ACCOUNTANT'].includes(user?.role);

  // Define tab options strictly by role
  const tabOptions = [
    ...(isOwner ? [{ label: 'Users & Roles', value: 'users' }] : []),
    ...(canViewFinancialReports ? [{ label: 'Reports', value: 'reports' }] : []),
    ...(isOwner ? [{ label: 'Confirm Rules', value: 'rules' }] : []),
    ...(isOwner ? [{ label: 'Import Data', value: 'import-kit' }] : []),
    ...(isOwner ? [{ label: 'Check Imported Data', value: 'reconciliation' }] : []),
    ...(isOwner ? [{ label: 'System Health', value: 'health' }] : []),
    { label: 'Help & Training', value: 'training' },
    ...(isOwner ? [{ label: 'Templates', value: 'templates' }] : []),
    ...(isOwner ? [{ label: 'Security & Roles', value: 'security' }] : []),
  ].filter(tabOption => isSubtabAllowed(user, 'settings', tabOption.value));

  const fallbackTab = tabOptions[0]?.value || 'reports';
  const defaultTab = isOwner ? (tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab) : (initialTab === 'users' ? fallbackTab : (tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab));
  const [tab, setTab] = useState(defaultTab);

  useEffect(() => {
    if (initialTab) {
      if (!isOwner && initialTab === 'users') {
        setTab(fallbackTab);
      } else {
        setTab(tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab);
      }
    }
  }, [initialTab, isOwner, user]);

  // Ensure current tab is valid for current role
  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation title="Reports & Settings" description="Manage users, rules, data imports, system checks, reports, and training." tabs={tabOptions} value={activeTabValue} onChange={setTab} />

      <WorkflowGuide
        title="Common administration tasks"
        description="Use these controls deliberately. If a data-import or system task is not configured, the ERP should say so rather than acting as if it completed."
        onNavigate={onNavigate}
        allowedTabs={tabOptions.map((option) => option.value)}
        steps={[
          { label: 'Create or change a staff user', detail: 'Set the role and only the sidebar sections that person needs for their job.', page: 'settings', tab: 'users' },
          { label: 'Review reports', detail: 'Open reports for authorised summaries rather than relying on browser screenshots or copied data.', page: 'settings', tab: 'reports' },
          { label: 'Get help with a task', detail: 'Use training to find the approved process before changing records or system rules.', page: 'settings', tab: 'training' },
        ]}
      />

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'users' && isOwner && <UserManagement onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'reports' && <ReportsHub onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'rules' && isOwner && <RulesConfirmationCenter onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'import-kit' && isOwner && <DataImportKit onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'reconciliation' && isOwner && <ParallelReconciliation onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'health' && isOwner && <SystemOperationsHealth onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'training' && <TrainingHelpHub onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'templates' && <DocumentTemplates onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'security' && isOwner && <SecurityMatrix onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
