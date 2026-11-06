import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Payroll from '../Payroll.jsx';
import MonthEndWizard from '../MonthEndWizard.jsx';
import ProfitLoss from '../ProfitLoss.jsx';
import PayablesCashBook from '../PayablesCashBook.jsx';
import AccountingTax from '../AccountingTax.jsx';
import ClientPenalties from '../ClientPenalties.jsx';
import { SegmentedControl } from '../../components/ui';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';

export default function PayrollHub({ onNavigate, language, initialTab = 'payroll' }) {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const tabOptions = [
    { label: 'Monthly Payroll', value: 'payroll' },
    { label: 'Month-End Checklist', value: 'wizard' },
    ...(isOwner ? [{ label: 'Profit & Loss', value: 'pl' }] : []),
    { label: 'Expenses & Cash Book', value: 'cashbook' },
    { label: 'Tax & GST', value: 'tax' },
    { label: 'Client Penalties', value: 'penalties' },
  ].filter(tabOption => isSubtabAllowed(user, 'payroll', tabOption.value));

  const fallbackTab = tabOptions[0]?.value || 'payroll';
  const defaultTab = (!isOwner && initialTab === 'pl') ? fallbackTab : (tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab);
  const [tab, setTab] = useState(defaultTab);

  useEffect(() => {
    if (initialTab) {
      if (!isOwner && initialTab === 'pl') {
        setTab(fallbackTab);
      } else {
        setTab(tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab);
      }
    }
  }, [initialTab, isOwner, user]);

  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation title="Payroll & Accounts" description="Prepare payroll, record expenses, review tax, and close monthly accounts." tabs={tabOptions} value={activeTabValue} onChange={setTab} />

      <WorkflowGuide
        title="Common payroll tasks"
        description="Payroll should only follow posted attendance and an approved period. If anything is missing, resolve it before marking a payment complete."
        onNavigate={onNavigate}
        allowedTabs={tabOptions.map((option) => option.value)}
        steps={[
          { label: 'Prepare this month’s payroll', detail: 'Review attendance and wage inputs before creating or approving a run.', page: 'payroll', tab: 'payroll' },
          { label: 'Close the month safely', detail: 'Follow the checklist for attendance lock, payroll review, payment evidence, and accounts close.', page: 'payroll', tab: 'wizard' },
          { label: 'Check deductions and tax', detail: 'Use tax and penalties to review recorded adjustments before finalising reports.', page: 'payroll', tab: 'tax' },
        ]}
      />

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'payroll' && <Payroll onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'wizard' && <MonthEndWizard onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'pl' && isOwner && <ProfitLoss onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'cashbook' && <PayablesCashBook onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'tax' && <AccountingTax onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'penalties' && <ClientPenalties onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
