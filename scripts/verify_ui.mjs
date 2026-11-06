import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const pagesDir = path.join(rootDir, 'src', 'pages');

const HUB_MAPPING = {
  workforce: ['Workers.jsx', 'Onboarding.jsx', 'Deployments.jsx', 'Requirements.jsx', 'Offboarding.jsx', 'WorkforceCommandCenter.jsx'],
  attendance: ['Attendance.jsx', 'SupervisorAttendance.jsx', 'AbsentDesk.jsx', 'OvertimeRoster.jsx', 'LeaveManagement.jsx', 'GatePassTraining.jsx'],
  finance: ['Quotations.jsx', 'PurchaseOrders.jsx', 'Invoices.jsx', 'CollectionsCockpit.jsx', 'MarginGuard.jsx', 'BillingModels.jsx', 'ArrearsRevision.jsx', 'InvoiceSubmissions.jsx'],
  payroll: ['Payroll.jsx', 'MonthEndWizard.jsx', 'ProfitLoss.jsx', 'PayablesCashBook.jsx', 'AccountingTax.jsx', 'ClientPenalties.jsx'],
  operations: ['Approvals.jsx', 'StaffHR.jsx', 'StockInventory.jsx', 'WorkerWelfare.jsx', 'LeadsPipeline.jsx'],
  settings: ['UserManagement.jsx', 'ReportsHub.jsx', 'RulesConfirmationCenter.jsx', 'DataImportKit.jsx', 'ParallelReconciliation.jsx', 'SystemOperationsHealth.jsx', 'TrainingHelpHub.jsx', 'DocumentTemplates.jsx', 'SecurityMatrix.jsx']
};

function analyzeFile(filePath, fileName) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const violations = [];

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    // 1. Native alert() or confirm()
    if (/(?:window\.)?alert\s*\(/.test(line) && !line.includes('AlertCircle') && !line.includes('AlertTriangle') && !line.includes('//')) {
      violations.push({ line: lineNum, type: 'NATIVE_ALERT', message: 'Native window.alert() detected. Replace with Modal or useToast().' });
    }
    if (/(?:window\.)?confirm\s*\(/.test(line) && !line.includes('//') && !line.includes('confirmed')) {
      violations.push({ line: lineNum, type: 'NATIVE_CONFIRM', message: 'Native window.confirm() detected. Replace with Modal dialog.' });
    }

    // 2. Hardcoded inline hex or rgb color in style={{ ... }}
    if (/style\s*=\s*\{\{\s*[^}]*#[0-9a-fA-F]{3,8}/.test(line) && !line.includes('var(--color') && !line.includes('animationDelay')) {
      violations.push({ line: lineNum, type: 'INLINE_HEX_COLOR', message: 'Hardcoded inline hex color in style prop. Use CSS variable or Tailwind class.' });
    }

    // 3. Raw <table> tag instead of DataTable
    if (/<table(?:\s+[^>]*)?>/.test(line) && !line.includes('DataTable') && !line.includes('//')) {
      violations.push({ line: lineNum, type: 'RAW_TABLE', message: 'Raw <table> tag detected. Use shared DataTable component with mobile cards.' });
    }

    // 4. Truncated text without tooltip or title attribute
    if (/className="[^"]*truncate[^"]*"/.test(line) && !line.includes('title=') && !line.includes('Tooltip') && !line.includes('<img')) {
      violations.push({ line: lineNum, type: 'TRUNCATE_NO_TOOLTIP', message: 'Truncated text without title or Tooltip attribute.' });
    }
  });

  return violations;
}

export async function runUiVerification(targetHub = 'all') {
  console.log('\n=============================================================');
  console.log(`🔍 RUNNING UI-2 CONSISTENCY VERIFICATION — HUB: [${targetHub.toUpperCase()}]`);
  console.log('=============================================================\n');

  let totalViolations = 0;
  const resultsByHub = {};

  const hubsToScan = targetHub === 'all' ? Object.keys(HUB_MAPPING) : [targetHub.toLowerCase()];

  for (const hub of hubsToScan) {
    const files = HUB_MAPPING[hub] || [];
    resultsByHub[hub] = [];

    console.log(`📁 Scanning Hub: [${hub.toUpperCase()}] (${files.length} screens)`);

    for (const fileName of files) {
      const filePath = path.join(pagesDir, fileName);
      if (!fs.existsSync(filePath)) {
        console.warn(`  ⚠️  File missing: ${fileName}`);
        continue;
      }

      const violations = analyzeFile(filePath, fileName);
      totalViolations += violations.length;

      resultsByHub[hub].push({
        fileName,
        violationsCount: violations.length,
        violations
      });

      if (violations.length === 0) {
        console.log(`  ✅ ${fileName.padEnd(28)} : 0 violations (PASSED)`);
      } else {
        console.log(`  ❌ ${fileName.padEnd(28)} : ${violations.length} violation(s)`);
        violations.slice(0, 3).forEach(v => {
          console.log(`     └─ Line ${v.line}: [${v.type}] ${v.message}`);
        });
        if (violations.length > 3) {
          console.log(`     └─ ... and ${violations.length - 3} more violation(s)`);
        }
      }
    }
    console.log('');
  }

  console.log('-------------------------------------------------------------');
  console.log(`TOTAL VIOLATIONS: ${totalViolations}`);
  console.log('-------------------------------------------------------------\n');

  return { totalViolations, resultsByHub };
}

// Check if running directly via CLI
const args = process.argv.slice(2);
const target = args[0] || 'all';

runUiVerification(target).then(({ totalViolations }) => {
  if (totalViolations > 0) {
    console.log(`⚠️  Verification finished with ${totalViolations} violation(s).\n`);
    // Exit with 1 to indicate baseline violations
    process.exit(1);
  } else {
    console.log('🎉 100% UI CONSISTENCY CHECK PASSED! Zero violations found.\n');
    process.exit(0);
  }
}).catch(err => {
  console.error('Error running UI verification:', err);
  process.exit(1);
});
