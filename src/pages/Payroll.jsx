import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { PageHeader, Card, KpiCard, StatusPill, Button } from '../components/ui';
import { Modal, ContextActionHeader } from '../components/UI/index.jsx';
import { formatCurrency } from '../lib/utils';
import { useToast } from '../context/ToastContext.jsx';
import { 
  Wallet, DollarSign, TrendingUp, ShieldAlert, CheckCircle2, 
  Download, BarChart2, Check, ArrowRight, Building2, AlertCircle, 
  RefreshCw, Calendar, RotateCcw, AlertTriangle, XCircle, CreditCard,
  Upload, FileCheck2, MessageCircle
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

function WorkerInitials({ name }) {
  const initials = (name || 'W').split(' ').slice(0, 2).map(n => n[0]).join('');
  return (
    <div className="w-8 h-8 rounded-2xl flex items-center justify-center text-xs font-extrabold flex-shrink-0 bg-[var(--color-primary)] text-white shadow-xs font-mono uppercase">
      {initials}
    </div>
  );
}

export default function Payroll() {
  const toast = useToast();
  const [payrollData, setPayrollData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [monthLockStatus, setMonthLockStatus] = useState('OPEN');
  const [financialSummary, setFinancialSummary] = useState({ revenue: 0, otherExpenses: 0 });

  // Prepare payroll loading state
  const [isPreparing, setIsPreparing] = useState(false);

  // Individual Pay modal state
  const [individualPayRecord, setIndividualPayRecord] = useState(null);
  const [indivPayForm, setIndivPayForm] = useState({
    paidDate: new Date().toISOString().split('T')[0],
    paymentReference: '',
    paymentMode: 'NEFT',
  });
  const [isSubmittingIndiv, setIsSubmittingIndiv] = useState(false);

  // Bulk Pay modal state
  const [showBulkPayModal, setShowBulkPayModal] = useState(false);
  const [bulkPayForm, setBulkPayForm] = useState({
    paidDate: new Date().toISOString().split('T')[0],
    paymentBatchReference: '',
  });
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);

  // Bank Bounce Modal state
  const [bounceRecord, setBounceRecord] = useState(null);
  const [bounceReason, setBounceReason] = useState('');
  const [isSubmittingBounce, setIsSubmittingBounce] = useState(false);

  // Retry Pay Modal state
  const [retryRecord, setRetryRecord] = useState(null);
  const [retryRef, setRetryRef] = useState('');
  const [isSubmittingRetry, setIsSubmittingRetry] = useState(false);

  // Revert Bank File Modal state
  const [showRevertModal, setShowRevertModal] = useState(false);
  const [revertReason, setRevertReason] = useState('');
  const [isSubmittingRevert, setIsSubmittingRevert] = useState(false);

  const [statementImports, setStatementImports] = useState([]);
  const [showStatementModal, setShowStatementModal] = useState(false);
  const [statementFile, setStatementFile] = useState(null);
  const [isReconcilingStatement, setIsReconcilingStatement] = useState(false);
  const [applyingMatchId, setApplyingMatchId] = useState(null);

  const fetchMonthLock = async (m = selectedMonth) => {
    try {
      const res = await api.get(`/attendance/month-lock?month=${m}`);
      setMonthLockStatus(res.data?.status || 'OPEN');
    } catch {
      setMonthLockStatus('OPEN');
    }
  };

  const fetchPayroll = async (month = selectedMonth) => {
    try {
      setLoading(true);
      setFetchError(null);
      const [res, pnlRes, statementRes] = await Promise.all([
        api.get(`/payroll?month=${month}`),
        api.get(`/financials/pnl?month=${month}`).catch(() => ({ data: null })),
        api.get(`/payroll/statement-imports?month=${month}`).catch(() => ({ data: [] })),
      ]);
      if (res.data && Array.isArray(res.data)) {
        setPayrollData(res.data);
      } else {
        setPayrollData([]);
      }
      if (pnlRes?.data?.current) {
        setFinancialSummary({
          revenue: pnlRes.data.current.revenue || 0,
          otherExpenses: pnlRes.data.current.otherExpenses || 0,
        });
      }
      setStatementImports(statementRes.data || []);
    } catch (err) {
      console.error('Failed to load payroll data', err);
      setFetchError(err.response?.data?.error || err.message || 'Failed to load payroll from database');
      setPayrollData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayroll(selectedMonth);
    fetchMonthLock(selectedMonth);
  }, [selectedMonth]);

  const handlePreparePayroll = async () => {
    try {
      setIsPreparing(true);
      const res = await api.post('/payroll/prepare', { month: selectedMonth });
      toast.success(res.data?.message || `Payroll run prepared for ${res.data?.lineCount || 0} workers!`);
      fetchPayroll(selectedMonth);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to prepare payroll run');
    } finally {
      setIsPreparing(false);
    }
  };

  const payrollWithWorkers = payrollData.map(p => ({
    ...p,
    worker: {
      id: p.workerId,
      name: p.workerName,
      department: p.department || 'Assembly',
      skill: p.skillCategory || 'General',
    },
  }));

  const totalGross = payrollData.reduce((s, p) => s + (p.grossPay || 0), 0);
  const totalDeductions = payrollData.reduce((s, p) => s + ((p.pf || 0) + (p.esic || 0) + (p.pt || 0)), 0);
  const totalNet = payrollData.reduce((s, p) => s + (p.netPay || 0), 0);
  const totalEmployerPf = payrollData.reduce((s, p) => s + (p.employerPf || 0), 0);
  const totalEmployerEsi = payrollData.reduce((s, p) => s + (p.employerEsi || 0), 0);
  const totalBonusProvision = payrollData.reduce((s, p) => s + (p.bonusProvision || 0), 0);
  const totalEmployerCost = payrollData.reduce((s, p) => s + (p.employerCost || ((p.grossPay || 0) + (p.employerPf || 0) + (p.employerEsi || 0) + (p.bonusProvision || 0))), 0);

  const pendingSalaries = payrollData.filter(p => p.status === 'Pending' || p.status === 'Prepared for Payment');
  const preparedCount = payrollData.filter(p => p.status === 'Prepared for Payment').length;
  const paidCount = payrollData.filter(p => p.status === 'Paid').length;
  const bouncedCount = payrollData.filter(p => p.status === 'FAILED' || p.status === 'Bounced').length;

  const revenue = financialSummary.revenue;
  const otherExpenses = financialSummary.otherExpenses;
  const netProfit = Math.max(0, revenue - totalEmployerCost - otherExpenses);
  const profitMargin = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

  const openIndividualPayModal = (record) => {
    const today = new Date().toISOString().split('T')[0];
    const defaultRef = `NEFT-${(record.workerCode || record.workerId || 'W').toUpperCase()}-${Date.now().toString().slice(-4)}`;
    setIndivPayForm({
      paidDate: today,
      paymentReference: defaultRef,
      paymentMode: 'NEFT',
    });
    setIndividualPayRecord(record);
  };

  const handleConfirmIndividualPay = async (e) => {
    e.preventDefault();
    if (!individualPayRecord) return;
    if (!indivPayForm.paymentReference.trim()) {
      toast.error('Payment Reference / Bank UTR is required.');
      return;
    }

    const idOrWorkerId = individualPayRecord.id || individualPayRecord.workerId;
    const fullRef = `${indivPayForm.paymentMode}: ${indivPayForm.paymentReference.trim()}`;

    try {
      setIsSubmittingIndiv(true);
      await api.post(`/payroll/${idOrWorkerId}/pay`, {
        paymentReference: fullRef,
        paidDate: indivPayForm.paidDate,
      });

      setPayrollData(pd => pd.map(p =>
        (p.id === idOrWorkerId || p.workerId === idOrWorkerId)
          ? { ...p, status: 'Paid', paymentReference: fullRef, paidAt: indivPayForm.paidDate }
          : p
      ));

      toast.success(`Salary of ${formatCurrency(Math.round(individualPayRecord.netPay))} for ${individualPayRecord.workerName} marked as Paid!`);
      setIndividualPayRecord(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update salary status');
    } finally {
      setIsSubmittingIndiv(false);
    }
  };

  const openBulkPayModal = () => {
    if (pendingSalaries.length === 0) {
      toast.info('All salaries for this month are already marked as Paid.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const defaultBatchRef = `NEFT-AXIS-${today.replace(/-/g, '')}-BATCH01`;
    setBulkPayForm({
      paidDate: today,
      paymentBatchReference: defaultBatchRef,
    });
    setShowBulkPayModal(true);
  };

  const handleConfirmBulkPay = async (e) => {
    e.preventDefault();
    if (!bulkPayForm.paymentBatchReference.trim()) {
      toast.error('Payment batch reference is mandatory for corporate audit trail.');
      return;
    }

    try {
      setIsSubmittingBulk(true);
      const batchRef = bulkPayForm.paymentBatchReference.trim();
      await api.post('/payroll/pay-all', {
        month: selectedMonth,
        paymentBatchReference: batchRef,
        paidDate: bulkPayForm.paidDate,
      });

      setPayrollData(pd => pd.map(p =>
        (p.status === 'Pending' || p.status === 'Prepared for Payment')
          ? { ...p, status: 'Paid', paymentReference: batchRef, paidAt: bulkPayForm.paidDate }
          : p
      ));

      toast.success(`All ${pendingSalaries.length} monthly salaries successfully disbursed under UTR: ${batchRef}!`);
      setShowBulkPayModal(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to disburse salaries');
    } finally {
      setIsSubmittingBulk(false);
    }
  };

  const handleDownloadBankFile = async () => {
    toast.info('Use the completed bank statement to confirm salary payments. Bank-file export stays unavailable until verified beneficiary bank details are recorded.');
  };

  const handleStatementUpload = async (event) => {
    event.preventDefault();
    if (!statementFile) {
      toast.error('Choose the bank statement file first.');
      return;
    }
    try {
      setIsReconcilingStatement(true);
      const payload = new FormData();
      payload.append('month', selectedMonth);
      payload.append('statement', statementFile);
      const response = await api.post('/payroll/statement-imports', payload);
      toast.success(`${response.data?.suggestedMatches || 0} payment match(es) found. Review and confirm each matched transaction below.`);
      setShowStatementModal(false);
      setStatementFile(null);
      fetchPayroll(selectedMonth);
    } catch (error) {
      const message = error.response?.data?.error || 'Unable to reconcile this statement.';
      toast.error(message);
    } finally {
      setIsReconcilingStatement(false);
    }
  };

  const handleApplyStatementMatch = async (statementImportId, matchId) => {
    try {
      setApplyingMatchId(matchId);
      await api.post(`/payroll/statement-imports/${statementImportId}/apply`, { matchIds: [matchId] });
      toast.success('Salary marked paid, proof and payslip saved, and WhatsApp delivery queued.');
      fetchPayroll(selectedMonth);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to apply this transaction.');
    } finally {
      setApplyingMatchId(null);
    }
  };

  const handleOpenProtectedFile = async (fileUrl) => {
    try {
      const response = await api.get(fileUrl, { responseType: 'blob' });
      const url = URL.createObjectURL(response.data);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      toast.error('Unable to open the protected payroll file.');
    }
  };

  // Bank bounce handling
  const handleConfirmBounce = async (e) => {
    e.preventDefault();
    if (!bounceRecord) return;
    if (!bounceReason.trim()) {
      toast.error('Bounce reason is required (e.g. Account Closed, Invalid IFSC).');
      return;
    }
    try {
      setIsSubmittingBounce(true);
      const res = await api.post(`/payroll/lines/${bounceRecord.id}/bounce`, {
        failureReason: bounceReason.trim(),
      });
      toast.success(`Salary marked as Bounced for ${bounceRecord.workerName}. Ready for re-payout.`);
      setPayrollData(pd => pd.map(p => p.id === bounceRecord.id ? { ...p, status: 'FAILED', failureReason: bounceReason.trim() } : p));
      setBounceRecord(null);
      setBounceReason('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to mark salary as bounced');
    } finally {
      setIsSubmittingBounce(false);
    }
  };

  // Retry pay handling
  const handleConfirmRetryPay = async (e) => {
    e.preventDefault();
    if (!retryRecord) return;
    if (!retryRef.trim()) {
      toast.error('New bank payment reference / UTR is required.');
      return;
    }
    try {
      setIsSubmittingRetry(true);
      await api.post(`/payroll/lines/${retryRecord.id}/retry-pay`, {
        paymentReference: retryRef.trim(),
      });
      toast.success(`Salary re-disbursed for ${retryRecord.workerName} with UTR: ${retryRef}!`);
      setPayrollData(pd => pd.map(p => p.id === retryRecord.id ? { ...p, status: 'Paid', paymentReference: retryRef.trim(), failureReason: null } : p));
      setRetryRecord(null);
      setRetryRef('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to retry salary payment');
    } finally {
      setIsSubmittingRetry(false);
    }
  };

  // Revert Bank File handling
  const handleConfirmRevert = async (e) => {
    e.preventDefault();
    if (!revertReason.trim()) {
      toast.error('Revert reason is mandatory for accounting compliance.');
      return;
    }
    try {
      setIsSubmittingRevert(true);
      const res = await api.post('/payroll/revert', {
        month: selectedMonth,
        revertReason: revertReason.trim(),
      });
      toast.success(res.data?.message || 'Payroll run reverted. Attendance adjustments unlocked.');
      setShowRevertModal(false);
      setRevertReason('');
      fetchPayroll(selectedMonth);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to revert payroll run');
    } finally {
      setIsSubmittingRevert(false);
    }
  };

  // Department-wise breakdown
  const deptMap = {};
  payrollWithWorkers.forEach(p => {
    const dept = p.worker?.department || 'General';
    if (!deptMap[dept]) deptMap[dept] = { dept, gross: 0, deductions: 0, net: 0, ctc: 0 };
    deptMap[dept].gross += (p.grossPay || 0);
    deptMap[dept].deductions += ((p.pf || 0) + (p.esic || 0) + (p.pt || 0));
    deptMap[dept].net += (p.netPay || 0);
    deptMap[dept].ctc += (p.employerCost || 0);
  });
  const deptChartData = Object.values(deptMap);

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      {/* Page Header with Selectable Month and Month Lock Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Monthly Worker Salary (Payroll)</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Attendance-driven wage calculation · Statutory PF (12%), ESIC (3.25%), PT & Employer CTC
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Month Selector */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-white/70 border border-slate-200/80 shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-900 border-none outline-none cursor-pointer"
            />
          </div>

          {/* Month Lock Pill */}
          <div className="flex items-center">
            {monthLockStatus === 'LOCKED' ? (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1 shadow-xs">
                🔒 Attendance Locked
              </span>
            ) : monthLockStatus === 'REVIEWED' ? (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300 flex items-center gap-1">
                👁️ Reviewed
              </span>
            ) : monthLockStatus === 'SUBMITTED' ? (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                ⏳ Submitted
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 flex items-center gap-1">
                🔓 Open
              </span>
            )}
          </div>

          <button
            onClick={() => fetchPayroll(selectedMonth)}
            disabled={loading}
            className="p-2 rounded-2xl bg-white/70 border border-slate-200/80 hover:bg-white text-slate-600 hover:text-slate-900 transition-colors shadow-xs"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Warning if Attendance is Not Locked */}
      {monthLockStatus !== 'LOCKED' && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <span>
              <strong>Notice:</strong> Attendance muster for <strong>{selectedMonth}</strong> is currently <strong>{monthLockStatus}</strong>.
              Statutory payroll lines must be verified and finalized from Locked attendance.
            </span>
          </div>
          <button
            onClick={handlePreparePayroll}
            disabled={isPreparing}
            className="px-3 py-1 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 transition-colors cursor-pointer flex-shrink-0"
          >
            {isPreparing ? 'Calculating...' : 'Preview Calculation'}
          </button>
        </div>
      )}

      {fetchError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={() => fetchPayroll(selectedMonth)}
            className="px-3 py-1 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex gap-2 items-center flex-wrap">
          <button
            onClick={handlePreparePayroll}
            disabled={isPreparing}
            className="px-4 py-2 rounded-full bg-[#012737] text-white text-xs font-bold hover:bg-[#011E2A] shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isPreparing ? 'animate-spin' : ''}`} />
            <span>Prepare / Run Payroll ({selectedMonth})</span>
          </button>

          <button
            onClick={() => setShowStatementModal(true)}
            className="px-4 py-2 rounded-full bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Reconcile Bank Statement</span>
          </button>

          {payrollData.length > 0 && (
            <button
              onClick={() => setShowRevertModal(true)}
              className="px-3 py-2 rounded-full text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer flex items-center gap-1.5 border border-rose-200"
              title="Revert prepared bank file"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Revert Bank Run</span>
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-mono">
          {paidCount} Paid · {preparedCount} Prepared · {bouncedCount > 0 ? <span className="text-rose-600 font-bold">{bouncedCount} Bounced</span> : '0 Bounced'}
        </div>
      </div>

      {statementImports.length > 0 && (
        <Card className="overflow-hidden" padding="none">
          <div className="p-4 border-b border-slate-200 bg-indigo-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-sm font-black text-slate-900">Salary payment reconciliation</div>
              <div className="text-xs text-slate-500">Every suggested transaction requires an authorised review before it changes salary status or sends a worker notification.</div>
            </div>
            <span className="text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 px-2.5 py-1 rounded-full">
              {statementImports.length} statement{statementImports.length === 1 ? '' : 's'} imported
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {statementImports.flatMap(statementImport => statementImport.matches.map(match => ({ ...match, statementImportId: statementImport.id, sourceFileName: statementImport.sourceFileName }))).map(match => (
              <div key={match.id} className="p-4 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900">{match.workerName || 'Unmatched transaction'} <span className="font-mono text-[11px] text-slate-400">{match.workerCode || ''}</span></div>
                  <div className="text-[11px] text-slate-500 mt-0.5 truncate">{match.transactionReference || 'No UTR/reference'} · {match.transactionDate || 'No date'} · {match.narration || 'No narration'}</div>
                  <div className="text-[11px] mt-1 text-slate-600">Statement: {match.sourceFileName} · Paid {formatCurrency(match.paidAmount)} · Expected {match.expectedAmount === null ? '—' : formatCurrency(match.expectedAmount)}</div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${match.status === 'APPLIED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : match.status === 'REVIEW_REQUIRED' ? 'bg-amber-50 text-amber-700 border-amber-200' : match.status === 'UNMATCHED' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-sky-50 text-sky-700 border-sky-200'}`}>{match.status.replace(/_/g, ' ')}</span>
                  {match.status === 'APPLIED' && <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {match.whatsappStatus}</span>}
                  {['REVIEW_REQUIRED', 'AUTO_CONFIRMED'].includes(match.status) && match.payrollLineId && (
                    <button onClick={() => handleApplyStatementMatch(match.statementImportId, match.id)} disabled={applyingMatchId === match.id} className="px-3 py-1.5 rounded-full bg-[#012737] text-white text-[11px] font-bold hover:bg-[#011E2A] disabled:opacity-50">
                      {applyingMatchId === match.id ? 'Applying...' : 'Confirm & Apply'}
                    </button>
                  )}
                  {match.proofFileUrl && <button onClick={() => handleOpenProtectedFile(match.proofFileUrl)} className="text-[11px] font-bold text-indigo-700 hover:underline">Proof</button>}
                  {match.payslipFileUrl && <button onClick={() => handleOpenProtectedFile(match.payslipFileUrl)} className="text-[11px] font-bold text-indigo-700 hover:underline">Payslip</button>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4 Primary KPI Cards + Employer CTC Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          variant="hero"
          label="Gross Wages (Direct Labor)"
          value={formatCurrency(Math.round(totalGross))}
          delta="Total wages earned by workers"
          trend="neutral"
          icon={<DollarSign className="w-4 h-4 text-white" />}
        />
        <KpiCard
          label="Worker Statutory Deductions"
          value={formatCurrency(Math.round(totalDeductions))}
          delta="PF (12%) + ESIC (0.75%) + PT"
          trend="neutral"
          icon={<ShieldAlert className="w-4 h-4 text-rose-600" />}
        />
        <KpiCard
          label="Net In-Hand (Paid to Workers)"
          value={formatCurrency(Math.round(totalNet))}
          delta={`${paidCount} of ${payrollData.length} workers paid`}
          trend="up"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        />
        <KpiCard
          label="Total Employer CTC Cost"
          value={formatCurrency(Math.round(totalEmployerCost))}
          delta={`Wages + PF (12%) + ESI (3.25%) + Bonus (8.33%)`}
          trend="neutral"
          icon={<Building2 className="w-4 h-4 text-indigo-600" />}
        />
      </div>

      {/* Employer Cost Breakdown Ribbon */}
      <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="text-indigo-900 font-medium block">Employer PF (12%):</span>
          <span className="font-mono font-bold text-slate-900 text-sm">{formatCurrency(Math.round(totalEmployerPf))}</span>
        </div>
        <div>
          <span className="text-indigo-900 font-medium block">Employer ESIC (3.25%):</span>
          <span className="font-mono font-bold text-slate-900 text-sm">{formatCurrency(Math.round(totalEmployerEsi))}</span>
        </div>
        <div>
          <span className="text-indigo-900 font-medium block">Bonus Provision (8.33%):</span>
          <span className="font-mono font-bold text-slate-900 text-sm">{formatCurrency(Math.round(totalBonusProvision))}</span>
        </div>
        <div>
          <span className="text-indigo-900 font-medium block">Total Statutory Burden:</span>
          <span className="font-mono font-black text-indigo-800 text-sm">
            {formatCurrency(Math.round(totalEmployerPf + totalEmployerEsi + totalBonusProvision))}
          </span>
        </div>
      </div>

      {/* Payroll Table */}
      <Card padding="none" className="overflow-hidden">
        {payrollWithWorkers.length === 0 ? (
          <div className="p-12 text-center">
            <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-900">No Payroll Records for {selectedMonth}</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              Click below to generate salary calculations from attendance for this month.
            </p>
            <button
              onClick={handlePreparePayroll}
              disabled={isPreparing}
              className="mt-4 px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold hover:brightness-110 cursor-pointer shadow-xs inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Generate Payroll Run</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th className="text-right">Days Worked</th>
                  <th className="text-right">OT (hrs)</th>
                  <th className="text-right">Gross Wages</th>
                  <th className="text-right">PF (12%)</th>
                  <th className="text-right">ESIC (0.75%)</th>
                  <th className="text-right font-black">Net Pay</th>
                  <th className="text-right text-indigo-700">Employer CTC</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {payrollWithWorkers.map(p => (
                  <tr key={p.id || p.workerId} className={p.status === 'FAILED' ? 'bg-rose-50/50' : ''}>
                    <td>
                      <div className="flex items-center gap-3">
                        <WorkerInitials name={p.worker.name} />
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{p.worker.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{p.workerCode || p.workerId} · {p.worker.skill}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-right font-mono font-bold text-xs text-slate-800">
                      <span>{p.daysWorked}</span>
                      <span className="text-[11px] text-slate-400 font-normal"> d</span>
                    </td>
                    <td className="text-right font-mono text-xs text-slate-600">
                      {p.overtimeHours ? `${p.overtimeHours}h` : '0h'}
                    </td>
                    <td className="text-right text-xs font-mono font-bold text-slate-900">
                      {formatCurrency(Math.round(p.grossPay))}
                    </td>
                    <td className="text-right text-xs text-rose-600 font-mono font-bold">
                      {formatCurrency(Math.round(p.pf))}
                    </td>
                    <td className="text-right text-xs text-rose-600 font-mono font-bold">
                      {formatCurrency(Math.round(p.esic))}
                    </td>
                    <td className="text-right text-xs text-emerald-700 font-mono font-black">
                      {formatCurrency(Math.round(p.netPay))}
                    </td>
                    <td className="text-right text-xs text-indigo-700 font-mono font-bold">
                      {formatCurrency(Math.round(p.employerCost || ((p.grossPay || 0) + (p.employerPf || 0) + (p.employerEsi || 0) + (p.bonusProvision || 0))))}
                    </td>
                    <td className="text-center">
                      {p.status === 'FAILED' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300" title={p.failureReason}>
                          Bounced
                        </span>
                      ) : (
                        <StatusPill
                          status={p.status === 'Paid' ? 'success' : p.status === 'Prepared for Payment' ? 'info' : 'warning'}
                          size="sm"
                        >
                          {p.status}
                        </StatusPill>
                      )}
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {p.status === 'Paid' ? (
                          <>
                            <span className="text-[11px] text-emerald-700 font-bold px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 font-mono" title={p.paymentReference}>
                              ✓ Paid
                            </span>
                            <button
                              onClick={() => {
                                setBounceRecord(p);
                                setBounceReason('');
                              }}
                              className="px-2 py-0.5 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded hover:bg-rose-100 cursor-pointer"
                              title="Mark as Bank Bounce"
                            >
                              Bounce
                            </button>
                          </>
                        ) : p.status === 'FAILED' ? (
                          <button
                            className="px-3 py-1 rounded-full text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-xs cursor-pointer flex items-center gap-1"
                            onClick={() => {
                              setRetryRecord(p);
                              setRetryRef(`NEFT-RETRY-${Date.now().toString().slice(-4)}`);
                            }}
                          >
                            Retry for Reconciliation
                          </button>
                        ) : (
                          <button
                            className="px-3 py-1 rounded-full text-xs font-bold text-white bg-[var(--color-primary)] hover:brightness-110 shadow-xs cursor-pointer flex items-center gap-1"
                            onClick={() => setShowStatementModal(true)}
                          >
                            <span>💳</span> Mark Paid
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="font-black text-slate-900 text-xs py-4 border-t border-slate-200">
                    TOTAL ({payrollWithWorkers.length} WORKERS)
                  </td>
                  <td className="border-t border-slate-200" colSpan={2} />
                  <td className="text-right font-black font-mono text-slate-900 py-4 border-t border-slate-200">
                    {formatCurrency(Math.round(totalGross))}
                  </td>
                  <td className="text-right font-black font-mono text-rose-600 py-4 border-t border-slate-200">
                    {formatCurrency(Math.round(totalDeductions * 0.94))}
                  </td>
                  <td className="text-right font-black font-mono text-rose-600 py-4 border-t border-slate-200">
                    {formatCurrency(Math.round(totalDeductions * 0.06))}
                  </td>
                  <td className="text-right font-black font-mono text-emerald-700 py-4 border-t border-slate-200">
                    {formatCurrency(Math.round(totalNet))}
                  </td>
                  <td className="text-right font-black font-mono text-indigo-700 py-4 border-t border-slate-200">
                    {formatCurrency(Math.round(totalEmployerCost))}
                  </td>
                  <td className="border-t border-slate-200" colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Card>

      {/* Modal: Individual Salary Payment */}
      <Modal
        isOpen={Boolean(individualPayRecord)}
        onClose={() => setIndividualPayRecord(null)}
        title="Record Salary Disbursement"
      >
        {individualPayRecord && (
          <form onSubmit={handleConfirmIndividualPay} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-slate-900">{individualPayRecord.workerName}</span>
                <span className="font-mono font-bold text-slate-600">{individualPayRecord.workerCode || individualPayRecord.workerId}</span>
              </div>
              <div className="text-slate-500 flex justify-between">
                <span>Net Salary Payable:</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">
                  {formatCurrency(Math.round(individualPayRecord.netPay))}
                </span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Payment Method</label>
              <select
                className="w-full font-medium rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
                value={indivPayForm.paymentMode}
                onChange={e => setIndivPayForm(f => ({ ...f, paymentMode: e.target.value }))}
              >
                <option value="NEFT">Bank NEFT / RTGS (Corporate Payout)</option>
                <option value="IMPS">Instant IMPS</option>
                <option value="UPI">Corporate UPI / Beneficiary Pay</option>
                <option value="CHEQUE">Bank Cheque</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Bank Payment Reference / UTR Number *</label>
              <input
                type="text"
                required
                placeholder="e.g. UTR-AXIS-20260407-12345"
                className="w-full font-mono font-bold rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
                value={indivPayForm.paymentReference}
                onChange={e => setIndivPayForm(f => ({ ...f, paymentReference: e.target.value }))}
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Disbursement Date</label>
              <input
                type="date"
                required
                className="w-full font-medium rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
                value={indivPayForm.paidDate}
                onChange={e => setIndivPayForm(f => ({ ...f, paidDate: e.target.value }))}
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
              <Button type="button" variant="secondary" onClick={() => setIndividualPayRecord(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={isSubmittingIndiv}>
                {isSubmittingIndiv ? 'Saving...' : 'Confirm Paid'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Bulk NEFT Disbursement */}
      <Modal
        isOpen={showBulkPayModal}
        onClose={() => setShowBulkPayModal(false)}
        title="Confirm Corporate NEFT Batch Disbursement"
      >
        <form onSubmit={handleConfirmBulkPay} className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-slate-500 font-medium mb-1">Total Salaries in Batch</div>
            <div className="text-xl font-bold font-mono text-emerald-700">
              {formatCurrency(Math.round(pendingSalaries.reduce((s, p) => s + (p.netPay || 0), 0)))}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {pendingSalaries.length} workers will be marked as Paid in PostgreSQL
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Bank Batch UTR / Payment Reference *</label>
            <input
              type="text"
              required
              placeholder="e.g. NEFT-AXIS-BATCH-00123"
              className="w-full font-mono font-bold rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
              value={bulkPayForm.paymentBatchReference}
              onChange={e => setBulkPayForm(f => ({ ...f, paymentBatchReference: e.target.value }))}
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Disbursement Date</label>
            <input
              type="date"
              required
              className="w-full font-medium rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
              value={bulkPayForm.paidDate}
              onChange={e => setBulkPayForm(f => ({ ...f, paidDate: e.target.value }))}
            />
          </div>

          <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
            <Button type="button" variant="secondary" onClick={() => setShowBulkPayModal(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={isSubmittingBulk}>
              {isSubmittingBulk ? 'Disbursing...' : 'Confirm Corporate Disbursement'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal: Bank Bounce */}
      <Modal
        isOpen={Boolean(bounceRecord)}
        onClose={() => setBounceRecord(null)}
        title="Record Bank Bounce / Transfer Failure"
      >
        {bounceRecord && (
          <form onSubmit={handleConfirmBounce} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
              <div className="font-bold">{bounceRecord.workerName} ({bounceRecord.workerCode || bounceRecord.workerId})</div>
              <div>Net Salary: {formatCurrency(Math.round(bounceRecord.netPay))}</div>
              <p className="mt-1 text-[11px] text-rose-700">
                Marking as bounced will flag this line as FAILED and allow re-attempting disbursement under a new UTR.
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Failure Reason *</label>
              <input
                type="text"
                required
                placeholder="e.g. Account Number Invalid / IFSC Mismatch / Beneficiary Deceased"
                className="w-full rounded-xl border border-slate-300 p-2.5 bg-white text-xs font-medium"
                value={bounceReason}
                onChange={e => setBounceReason(e.target.value)}
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
              <Button type="button" variant="secondary" onClick={() => setBounceRecord(null)}>Cancel</Button>
              <Button type="submit" variant="danger" disabled={isSubmittingBounce}>
                {isSubmittingBounce ? 'Saving...' : 'Confirm Bounce'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Retry Pay */}
      <Modal
        isOpen={Boolean(retryRecord)}
        onClose={() => setRetryRecord(null)}
        title="Re-disburse Bounced Salary"
      >
        {retryRecord && (
          <form onSubmit={handleConfirmRetryPay} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-900">{retryRecord.workerName}</div>
              <div className="text-rose-700 font-medium">Previous Failure: {retryRecord.failureReason}</div>
              <div className="font-mono font-bold text-emerald-700 mt-1">Amount to Re-pay: {formatCurrency(Math.round(retryRecord.netPay))}</div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">New Bank Reference / UTR *</label>
              <input
                type="text"
                required
                placeholder="e.g. UTR-AXIS-RETRY-998877"
                className="w-full rounded-xl border border-slate-300 p-2.5 bg-white text-xs font-mono font-bold"
                value={retryRef}
                onChange={e => setRetryRef(e.target.value)}
              />
            </div>

            <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
              <Button type="button" variant="secondary" onClick={() => setRetryRecord(null)}>Cancel</Button>
              <Button type="submit" variant="primary" disabled={isSubmittingRetry}>
                {isSubmittingRetry ? 'Saving...' : 'Confirm Re-Disbursement'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal: Revert Bank Run */}
      <Modal
        isOpen={showRevertModal}
        onClose={() => setShowRevertModal(false)}
        title="Revert Prepared Bank Run"
      >
        <form onSubmit={handleConfirmRevert} className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
            <p className="font-medium">
              Reverting the bank run will reset prepared salaries back to editable state so attendance corrections can be made.
            </p>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Revert Reason *</label>
            <textarea
              required
              rows={3}
              placeholder="e.g. Muster discrepancy reported by site supervisor; attendance unlocked for recalculation."
              className="w-full rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
              value={revertReason}
              onChange={e => setRevertReason(e.target.value)}
            />
          </div>

          <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
            <Button type="button" variant="secondary" onClick={() => setShowRevertModal(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={isSubmittingRevert}>
              {isSubmittingRevert ? 'Reverting...' : 'Confirm Revert'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showStatementModal}
        onClose={() => { if (!isReconcilingStatement) setShowStatementModal(false); }}
        title="Reconcile Completed Salary Payments"
      >
        <form onSubmit={handleStatementUpload} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-950">
            <div className="font-bold flex items-center gap-2"><FileCheck2 className="w-4 h-4" /> Statement-to-payroll reconciliation</div>
            <p className="mt-1 text-[11px] leading-relaxed">Upload the company bank statement for {selectedMonth}. Exact amount plus worker identity and UTR/reference are required for automatic payment confirmation. Every match saves the source statement, payment proof, and payslip.</p>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Bank statement *</label>
            <input
              type="file"
              required
              accept=".csv,.json,.txt,.pdf,.jpg,.jpeg,.png,text/csv,application/json,text/plain,application/pdf,image/jpeg,image/png"
              className="w-full rounded-xl border border-slate-300 p-2.5 bg-white text-xs"
              onChange={event => setStatementFile(event.target.files?.[0] || null)}
            />
            <p className="mt-1.5 text-[11px] text-slate-500">CSV, JSON, and text exports reconcile locally. PDF or image statements require the configured local document-extraction service.</p>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <Button type="button" variant="secondary" onClick={() => setShowStatementModal(false)} disabled={isReconcilingStatement}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={isReconcilingStatement}>{isReconcilingStatement ? 'Analyzing statement...' : 'Analyze & Reconcile'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
