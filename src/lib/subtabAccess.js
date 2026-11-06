export const SUBTAB_DEFINITIONS = {
  workforce: [
    { key: 'command-center', label: 'Overview' },
    { key: 'workers', label: 'All Workers' },
    { key: 'projects', label: 'Project 360' },
    { key: 'worker-history', label: 'Worker History' },
    { key: 'ppe', label: 'PPE' },
    { key: 'onboarding', label: 'Add Worker' },
    { key: 'deployments', label: 'Assign Workers' },
    { key: 'requirements', label: 'Client Requirements' },
    { key: 'offboarding', label: 'Worker Exit' },
  ],
  attendance: [
    { key: 'attendance', label: 'Daily Attendance' },
    { key: 'calendar', label: 'Holiday Calendar' },
    { key: 'mobile', label: 'Supervisor Attendance' },
    { key: 'absent-desk', label: 'Absent Today' },
    { key: 'overtime', label: 'Shifts & Overtime' },
    { key: 'leaves', label: 'Leave Requests' },
    { key: 'gatepass', label: 'Gate Pass & Safety' },
  ],
  finance: [
    { key: 'quotations', label: 'Quotations' },
    { key: 'orders', label: 'Work Orders' },
    { key: 'invoices', label: 'Invoices' },
    { key: 'collections', label: 'Payments' },
    { key: 'margin-guard', label: 'Margin Check' },
    { key: 'billing', label: 'Billing Rates' },
    { key: 'arrears', label: 'Pay Revisions' },
    { key: 'ses', label: 'Invoice Submissions' },
  ],
  payroll: [
    { key: 'payroll', label: 'Monthly Payroll' },
    { key: 'wizard', label: 'Month-End Checklist' },
    { key: 'pl', label: 'Profit & Loss' },
    { key: 'cashbook', label: 'Expenses & Cash Book' },
    { key: 'tax', label: 'Tax & GST' },
    { key: 'penalties', label: 'Client Penalties' },
  ],
  operations: [
    { key: 'approvals', label: 'Pending Approvals' },
    { key: 'staff', label: 'Team' },
    { key: 'inventory', label: 'Safety Stock & PPE' },
    { key: 'safety', label: 'Safety Register' },
    { key: 'welfare', label: 'Worker Welfare' },
    { key: 'leads', label: 'Client Leads' },
  ],
  settings: [
    { key: 'users', label: 'Users & Roles' },
    { key: 'reports', label: 'Reports' },
    { key: 'rules', label: 'Confirm Rules' },
    { key: 'import-kit', label: 'Import Data' },
    { key: 'reconciliation', label: 'Check Imported Data' },
    { key: 'health', label: 'System Health' },
    { key: 'training', label: 'Help & Training' },
    { key: 'templates', label: 'Templates' },
    { key: 'security', label: 'Security & Roles' },
  ],
};

export const createDefaultSubtabAccess = (modules = []) => Object.fromEntries(
  modules
    .filter(moduleKey => SUBTAB_DEFINITIONS[moduleKey])
    .map(moduleKey => [moduleKey, SUBTAB_DEFINITIONS[moduleKey].map(subtab => subtab.key)]),
);

export const isSubtabAllowed = (user, moduleKey, subtabKey) => {
  if (!subtabKey) return true;
  if (user?.role === 'OWNER') return true;
  const access = user?.allowedSubtabs;
  if (!access || typeof access !== 'object' || !Object.prototype.hasOwnProperty.call(access, moduleKey)) return true;
  return Array.isArray(access[moduleKey]) && access[moduleKey].includes(subtabKey);
};
