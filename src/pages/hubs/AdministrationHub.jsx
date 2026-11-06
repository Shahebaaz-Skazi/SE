import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import StaffHR from '../StaffHR.jsx';
import UserManagement from '../UserManagement.jsx';
import RulesConfirmationCenter from '../RulesConfirmationCenter.jsx';
import DataImportKit from '../DataImportKit.jsx';
import ParallelReconciliation from '../ParallelReconciliation.jsx';
import SystemOperationsHealth from '../SystemOperationsHealth.jsx';
import DocumentTemplates from '../DocumentTemplates.jsx';
import SecurityMatrix from '../SecurityMatrix.jsx';

const OWNER_TABS = [
  { label: 'Internal staff', value: 'staff', source: 'operations', sourceTab: 'staff' },
  { label: 'Users & roles', value: 'users', source: 'settings', sourceTab: 'users' },
  { label: 'Rules', value: 'rules', source: 'settings', sourceTab: 'rules' },
  { label: 'Import data', value: 'import', source: 'settings', sourceTab: 'import-kit' },
  { label: 'Reconciliation', value: 'reconciliation', source: 'settings', sourceTab: 'reconciliation' },
  { label: 'System health', value: 'health', source: 'settings', sourceTab: 'health' },
  { label: 'Templates', value: 'templates', source: 'settings', sourceTab: 'templates' },
  { label: 'Security', value: 'security', source: 'settings', sourceTab: 'security' },
];

export default function AdministrationHub({ onNavigate, language, initialTab = 'staff' }) {
  const { user } = useAuth();
  const role = user?.role || 'VIEWER';
  const tabOptions = OWNER_TABS.filter((tab) => (role === 'OWNER' || (role === 'HR' && tab.value === 'staff')) && isSubtabAllowed(user, tab.source, tab.sourceTab));
  const fallbackTab = tabOptions[0]?.value || 'staff';
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setTab(tabOptions.some((option) => option.value === initialTab) ? initialTab : fallbackTab), [initialTab, role, fallbackTab]);
  const activeTab = tabOptions.some((option) => option.value === tab) ? tab : fallbackTab;
  return <div className="space-y-5"><WorkspaceNavigation title="Administration" description="Manage internal staff and authorised system administration records. Help remains available separately." tabs={tabOptions} value={activeTab} onChange={setTab} /><div id={`workspace-panel-${activeTab}`} role="tabpanel" aria-live="polite">{activeTab === 'staff' && <StaffHR onNavigate={onNavigate} language={language} />}{activeTab === 'users' && <UserManagement onNavigate={onNavigate} language={language} />}{activeTab === 'rules' && <RulesConfirmationCenter onNavigate={onNavigate} language={language} />}{activeTab === 'import' && <DataImportKit onNavigate={onNavigate} language={language} />}{activeTab === 'reconciliation' && <ParallelReconciliation onNavigate={onNavigate} language={language} />}{activeTab === 'health' && <SystemOperationsHealth onNavigate={onNavigate} language={language} />}{activeTab === 'templates' && <DocumentTemplates onNavigate={onNavigate} language={language} />}{activeTab === 'security' && <SecurityMatrix onNavigate={onNavigate} language={language} />}</div></div>;
}
