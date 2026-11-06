import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Quotations from '../Quotations.jsx';
import PurchaseOrders from '../PurchaseOrders.jsx';
import Invoices from '../Invoices.jsx';
import CollectionsCockpit from '../CollectionsCockpit.jsx';
import MarginGuard from '../MarginGuard.jsx';
import BillingModels from '../BillingModels.jsx';
import ArrearsRevision from '../ArrearsRevision.jsx';
import InvoiceSubmissions from '../InvoiceSubmissions.jsx';
import { SegmentedControl } from '../../components/ui';
import { isSubtabAllowed } from '../../lib/subtabAccess';
import WorkspaceNavigation from '../../components/UI/WorkspaceNavigation.jsx';
import WorkflowGuide from '../../components/UI/WorkflowGuide.jsx';

export default function FinanceHub({ onNavigate, language, initialTab = 'quotations' }) {
  const { user } = useAuth();
  const isOwner = user?.role === 'OWNER';

  const tabOptions = [
    { label: 'Quotations', value: 'quotations' },
    { label: 'Work Orders', value: 'orders' },
    { label: 'Invoices', value: 'invoices' },
    { label: 'Payments', value: 'collections' },
    ...(isOwner ? [{ label: 'Margin Check', value: 'margin-guard' }] : []),
    { label: 'Billing Rates', value: 'billing' },
    { label: 'Pay Revisions', value: 'arrears' },
    { label: 'Invoice Submissions', value: 'ses' },
  ].filter(tabOption => isSubtabAllowed(user, 'finance', tabOption.value));

  const fallbackTab = tabOptions[0]?.value || 'quotations';
  const defaultTab = (!isOwner && initialTab === 'margin-guard') ? fallbackTab : (tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab);
  const [tab, setTab] = useState(defaultTab);

  useEffect(() => {
    if (initialTab) {
      if (!isOwner && initialTab === 'margin-guard') {
        setTab(fallbackTab);
      } else {
        setTab(tabOptions.some(tabOption => tabOption.value === initialTab) ? initialTab : fallbackTab);
      }
    }
  }, [initialTab, isOwner, user]);

  const activeTabValue = tabOptions.some(t => t.value === tab) ? tab : fallbackTab;

  return (
    <div className="space-y-5">
      <WorkspaceNavigation title="Sales & Billing" description="Manage quotations, work orders, invoices, payments, and commercial rates." tabs={tabOptions} value={activeTabValue} onChange={setTab} />

      <WorkflowGuide
        title="Common billing tasks"
        description="Commercial work follows one order: client rate → approved quotation → work order → invoice → recorded receipt."
        onNavigate={onNavigate}
        allowedTabs={tabOptions.map((option) => option.value)}
        steps={[
          { label: 'Quote a client', detail: 'Enter the client charge and worker pay separately; the company charge is calculated from those amounts.', page: 'finance', tab: 'quotations' },
          { label: 'Record a work order', detail: 'Do this only after the quotation is approved or the client has given a valid PO.', page: 'finance', tab: 'orders' },
          { label: 'Collect an invoice payment', detail: 'Record the bank reference and amount against the invoice; partial and reversed receipts remain visible.', page: 'finance', tab: 'collections' },
        ]}
      />

      <div id={`workspace-panel-${activeTabValue}`} role="tabpanel" aria-live="polite">
        {activeTabValue === 'quotations' && <Quotations onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'orders' && <PurchaseOrders onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'invoices' && <Invoices onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'collections' && <CollectionsCockpit onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'margin-guard' && isOwner && <MarginGuard onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'billing' && <BillingModels onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'arrears' && <ArrearsRevision onNavigate={onNavigate} language={language} />}
        {activeTabValue === 'ses' && <InvoiceSubmissions onNavigate={onNavigate} language={language} />}
      </div>
    </div>
  );
}
