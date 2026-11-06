import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import StockInventory from '../StockInventory.jsx';
import SafetyRegister from '../SafetyRegister.jsx';
import { HardHat, ShieldCheck } from 'lucide-react';

const TABS = [
  { label: 'Equipment inventory', value: 'inventory', icon: HardHat, roles: ['OWNER', 'HR', 'SUPERVISOR'] },
  { label: 'Safety register', value: 'safety', icon: ShieldCheck, roles: ['OWNER', 'HR', 'SUPERVISOR', 'VIEWER'] },
];

export default function SafetyEquipmentHub({ onNavigate, language, initialTab = 'inventory' }) {
  const { user } = useAuth();
  const role = user?.role || 'VIEWER';
  const tabOptions = TABS.filter((tab) => tab.roles.includes(role) && isSubtabAllowed(user, 'operations', tab.value));
  const fallbackTab = tabOptions[0]?.value || 'safety';
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setTab(tabOptions.some((option) => option.value === initialTab) ? initialTab : fallbackTab), [initialTab, role, fallbackTab]);
  const activeTab = tabOptions.some((option) => option.value === tab) ? tab : fallbackTab;
  return <div className="space-y-5"><WorkspaceNavigation title="Safety & Equipment" description="Manage equipment inventory and recorded safety matters. Worker PPE custody remains visible from the worker record." tabs={tabOptions} value={activeTab} onChange={setTab} /><div id={`workspace-panel-${activeTab}`} role="tabpanel" aria-live="polite">{activeTab === 'inventory' && <StockInventory onNavigate={onNavigate} language={language} />}{activeTab === 'safety' && <SafetyRegister />}</div></div>;
}
