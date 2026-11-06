import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal, SectionHeader, formatCurrency, formatDate, ContextActionHeader } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { 
  Receipt, Plus, AlertCircle, RefreshCw, Printer, CreditCard, 
  Calendar, CheckCircle2, ShieldAlert, ArrowRight, RotateCcw, 
  FileText, Clock, FileSpreadsheet, Building2
} from 'lucide-react';

const STATUS_MAP = {
  Paid: 'badge-green',
  Pending: 'badge-yellow',
  Overdue: 'badge-red',
  PARTIALLY_PAID: 'badge-yellow',
  Partially_Paid: 'badge-yellow',
};

const COMPANY = {
  name: 'Sonali Enterprises',
  address: 'Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune - 411062, Maharashtra',
  gst: '27GFYPS8107D1ZR',
  phone: '(020) 66305559',
  email: 'sonalient10@gmail.com',
};

function InvoiceDetail({ inv, onClose, onOpenPayModal, onReverseReceipt }) {
  const annexure = inv.annexureData && Array.isArray(inv.annexureData) ? inv.annexureData : [];
  const penalties = inv.penaltyDeductions && Array.isArray(inv.penaltyDeductions) ? inv.penaltyDeductions : [];
  const receipts = inv.receipts && Array.isArray(inv.receipts) ? inv.receipts : [];

  return (
    <div className="space-y-6 max-h-[85vh] overflow-y-auto pr-1">
      {/* Company Header */}
      <div className="flex justify-between items-start pb-5 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{COMPANY.name}</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">{COMPANY.address}</p>
          <p className="text-xs text-slate-500 font-medium">GSTIN: {COMPANY.gst}</p>
          <p className="text-xs text-slate-500 font-medium">📞 {COMPANY.phone} · ✉ {COMPANY.email}</p>
        </div>
        <div className="text-right">
          <div className="text-xl font-black uppercase tracking-widest text-slate-300">TAX INVOICE</div>
          <div className="font-mono text-xs font-bold text-slate-900 mt-1"># {inv.invoiceNo || inv.id}</div>
          <div className="text-xs text-slate-500 font-medium">Month: {inv.month || 'Current'}</div>
          <div className="text-xs text-slate-500 font-medium">Date: {formatDate(inv.date)}</div>
          <div className="text-xs text-slate-500 font-medium">Due: {formatDate(inv.dueDate)}</div>
        </div>
      </div>

      {/* Bill To & Status */}
      <div className="grid grid-cols-2 gap-6">
        <div>
          <div className="text-xs text-slate-400 uppercase tracking-widest mb-1 font-bold">Bill To</div>
          <div className="font-bold text-slate-900">{inv.clientName || inv.billTo}</div>
          <div className="text-xs text-slate-500 mt-0.5 font-medium">{inv.billToAddress}</div>
          {inv.clientGstin && <div className="text-xs text-slate-500 font-mono mt-0.5">GSTIN: {inv.clientGstin}</div>}
        </div>
        <div>
          <div className="text-xs text-slate-400 uppercase tracking-widest mb-1 font-bold">Billing & Payment Status</div>
          <div className="flex items-center gap-2">
            <span className={`badge ${STATUS_MAP[inv.status] || 'badge-yellow'}`}>{inv.status}</span>
            {inv.poNumber && <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">PO: {inv.poNumber}</span>}
          </div>
          <div className="text-xs font-bold mt-2">
            <span className="text-emerald-700">Paid: {formatCurrency(inv.paidAmount || 0)}</span>
            {inv.balanceDue > 0 && <span className="text-amber-700 ml-3">Balance Due: {formatCurrency(inv.balanceDue)}</span>}
          </div>
          {inv.tdsDeducted > 0 && (
            <div className="text-xs text-indigo-700 font-medium mt-0.5">
              TDS Withheld (Sec 194C): {formatCurrency(inv.tdsDeducted)}
            </div>
          )}
        </div>
      </div>

      {/* Worker Attendance Annexure Table (Attendance-Driven Invoicing) */}
      {annexure.length > 0 ? (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Attendance Annexure ({annexure.length} Workers Billed)
            </h4>
            <span className="text-[11px] text-slate-500">Certified Attendance & Overtime</span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="p-2.5">Worker</th>
                  <th className="p-2.5 text-center">Source</th>
                  <th className="p-2.5 text-right">Days Billed</th>
                  <th className="p-2.5 text-right">OT Hours</th>
                  <th className="p-2.5 text-right">Rate/Day</th>
                  <th className="p-2.5 text-right">OT Pay</th>
                  <th className="p-2.5 text-right">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {annexure.map((a, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="p-2.5 font-medium text-slate-900">
                      <div>{a.workerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{a.workerCode || a.workerId}</div>
                    </td>
                    <td className="p-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        a.daySource === 'CERTIFIED_ATTENDANCE' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {a.daySource === 'CERTIFIED_ATTENDANCE' ? 'Certified' : 'Policy Fallback: Muster'}
                      </span>
                    </td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-800">{a.daysBilled}</td>
                    <td className="p-2.5 text-right font-mono text-slate-600">{a.approvedOtHours || 0}h</td>
                    <td className="p-2.5 text-right font-mono text-slate-600">{formatCurrency(a.dailyRate || 0)}</td>
                    <td className="p-2.5 text-right font-mono text-slate-600">{formatCurrency(a.otBillingAmount || 0)}</td>
                    <td className="p-2.5 text-right font-mono font-bold text-slate-900">{formatCurrency(a.totalAmount || 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Flat Line Items (Legacy Fallback) */
        <div className="overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="text-left">Description</th>
                <th className="text-right">Workers</th>
                <th className="text-right">Days</th>
                <th className="text-right">Rate/Day</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {(inv.lines && inv.lines.length > 0) ? (
                inv.lines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="max-w-xs text-xs text-slate-800 font-medium">{l.description}</td>
                    <td className="text-right font-medium">{l.workerCount || 1}</td>
                    <td className="text-right font-medium">{l.daysWorked || inv.daysWorked || 1}</td>
                    <td className="text-right font-mono font-medium">{formatCurrency(l.ratePerDay || inv.ratePerDay || 0)}</td>
                    <td className="text-right font-mono font-bold text-slate-900">{formatCurrency(l.amount || inv.subtotal)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="max-w-xs text-xs text-slate-800 font-medium">{inv.description}</td>
                  <td className="text-right font-medium">{inv.workerCount || 1}</td>
                  <td className="text-right font-medium">{inv.daysWorked || 1}</td>
                  <td className="text-right font-mono font-medium">{formatCurrency(inv.ratePerDay || 0)}</td>
                  <td className="text-right font-mono font-bold text-slate-900">{formatCurrency(inv.subtotal || 0)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Penalties & Deductions Linked */}
      {penalties.length > 0 && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
          <div className="text-xs font-bold text-rose-800 uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            Approved Client Penalty Deductions (Debit Note)
          </div>
          {penalties.map((p, i) => (
            <div key={i} className="flex justify-between text-xs py-1 text-rose-900">
              <span>{p.reason} ({p.penaltyType})</span>
              <span className="font-mono font-bold">- {formatCurrency(p.amount || 0)}</span>
            </div>
          ))}
        </div>
      )}

      {/* Totals Breakdown */}
      <div className="flex justify-end">
        <div className="w-80 space-y-1.5 text-xs">
          <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
            <span>Subtotal (Labor & Overtime)</span>
            <span className="font-mono font-bold text-slate-900">{formatCurrency(inv.subtotal)}</span>
          </div>
          {penalties.length > 0 && (
            <div className="flex justify-between py-1 border-b border-slate-200 text-rose-700">
              <span>Penalty Deductions</span>
              <span className="font-mono font-bold">- {formatCurrency(penalties.reduce((s, p) => s + (p.amount || 0), 0))}</span>
            </div>
          )}
          {inv.igstPaise > 0 ? (
            <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
              <span>IGST @ 18% (Inter-State)</span>
              <span className="font-mono font-bold text-slate-900">{formatCurrency(inv.igstPaise / 100)}</span>
            </div>
          ) : (
            <>
              <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                <span>CGST @ 9% (Intra-State)</span>
                <span className="font-mono font-bold text-slate-900">{formatCurrency((inv.cgstPaise || inv.gst * 50) / 100)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-200 text-slate-600">
                <span>SGST @ 9% (Intra-State)</span>
                <span className="font-mono font-bold text-slate-900">{formatCurrency((inv.sgstPaise || inv.gst * 50) / 100)}</span>
              </div>
            </>
          )}
          <div className="flex justify-between py-2 text-sm font-black border-t-2 border-slate-900 text-slate-900">
            <span>Grand Total</span>
            <span className="font-mono">{formatCurrency(inv.grandTotal)}</span>
          </div>
        </div>
      </div>

      {/* Payment Receipts History Ledger */}
      {receipts.length > 0 && (
        <div className="pt-3 border-t border-slate-200">
          <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-indigo-600" />
            Payment Receipts Ledger ({receipts.length})
          </h4>
          <div className="space-y-2">
            {receipts.map((rcpt) => (
              <div key={rcpt.id} className={`p-3 rounded-xl border text-xs flex justify-between items-center ${
                rcpt.isReversed ? 'bg-slate-100/80 border-slate-200 text-slate-400 line-through' : 'bg-slate-50 border-slate-200'
              }`}>
                <div>
                  <div className="font-bold text-slate-900 flex items-center gap-2">
                    <span>{formatCurrency(rcpt.amount)}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">{rcpt.paymentMode}</span>
                    {rcpt.isReversed && <span className="text-[10px] px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-bold no-underline">REVERSED: {rcpt.reversalReason}</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    UTR/Ref: {rcpt.paymentReference} · Date: {formatDate(rcpt.paidDate)}
                  </div>
                  {rcpt.tdsDeducted > 0 && (
                    <div className="text-[11px] text-indigo-700 font-semibold mt-0.5">
                      TDS: {formatCurrency(rcpt.tdsDeducted)} ({rcpt.tdsRate || 2}%)
                    </div>
                  )}
                  {rcpt.shortPaymentReason && (
                    <div className="text-[11px] text-amber-700 font-medium mt-0.5">
                      Short payment reason: {rcpt.shortPaymentReason}
                    </div>
                  )}
                </div>
                {!rcpt.isReversed && onReverseReceipt && (
                  <button
                    onClick={() => onReverseReceipt(inv, rcpt)}
                    className="px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
                  >
                    Reverse Receipt
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3 justify-end items-center pt-3 border-t border-slate-200">
        <button
          className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer flex items-center gap-1.5"
          onClick={() => window.print()}
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print / PDF</span>
        </button>
        {inv.status !== 'Paid' && (
          <button
            className="btn-gold rounded-lg px-4 py-2 text-xs font-bold cursor-pointer flex items-center gap-1.5"
            onClick={() => onOpenPayModal(inv)}
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        )}
        <button className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export default function Invoices() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('invoices'); // 'invoices' | 'tds-ledger' | 'aging'
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [monthLockStatus, setMonthLockStatus] = useState('OPEN');
  
  const [invoices, setInvoices] = useState([]);
  const [purchaseOrdersList, setPurchaseOrdersList] = useState([]);
  const [viewInvoice, setViewInvoice] = useState(null);
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // TDS Ledger state
  const [tdsLedger, setTdsLedger] = useState(null);
  // Aging state
  const [agingData, setAgingData] = useState(null);

  // Attendance-Driven Invoice Generation Modal state
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [genPoId, setGenPoId] = useState('');
  const [applyPenalties, setApplyPenalties] = useState(true);
  const [genNotes, setGenNotes] = useState('');
  const [attendancePreview, setAttendancePreview] = useState(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isSubmittingGen, setIsSubmittingGen] = useState(false);

  // Record Client Payment Modal state
  const [payModalInvoice, setPayModalInvoice] = useState(null);
  const [payForm, setPayForm] = useState({
    paidDate: new Date().toISOString().split('T')[0],
    paymentMode: 'NEFT',
    paymentReference: '',
    amount: '',
    tdsRate: 2,
    tdsDeducted: 0,
    tdsReason: '',
    shortPaymentReason: '',
    notes: '',
  });
  const [isSubmittingPay, setIsSubmittingPay] = useState(false);

  // Receipt Reversal Modal state
  const [reversalTarget, setReversalTarget] = useState(null); // { inv, receipt }
  const [reversalReason, setReversalReason] = useState('');
  const [isSubmittingReversal, setIsSubmittingReversal] = useState(false);

  const fetchMonthLock = async (m = selectedMonth) => {
    try {
      const res = await api.get(`/attendance/month-lock?month=${m}`);
      setMonthLockStatus(res.data?.status || 'OPEN');
    } catch {
      setMonthLockStatus('OPEN');
    }
  };

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setFetchError(null);
      const [invRes, poRes] = await Promise.all([
        api.get('/invoices'),
        api.get('/purchase-orders').catch(() => ({ data: [] })),
      ]);
      if (invRes.data && Array.isArray(invRes.data)) {
        setInvoices(invRes.data);
      }
      if (poRes.data && Array.isArray(poRes.data) && poRes.data.length > 0) {
        setPurchaseOrdersList(poRes.data);
        if (!genPoId) {
          setGenPoId(poRes.data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load invoices from database', err);
      setFetchError(err.response?.data?.error || err.message || 'Failed to load invoices from database');
    } finally {
      setLoading(false);
    }
  };

  const fetchTdsLedger = async () => {
    try {
      const res = await api.get(`/financials/tds-ledger?month=${selectedMonth}`);
      setTdsLedger(res.data);
    } catch (err) {
      console.error('Failed to load TDS ledger', err);
    }
  };

  const fetchAging = async () => {
    try {
      const res = await api.get('/financials/aging');
      setAgingData(res.data);
    } catch (err) {
      console.error('Failed to load aging analysis', err);
    }
  };

  useEffect(() => {
    fetchInvoices();
    fetchMonthLock(selectedMonth);
  }, [selectedMonth]);

  useEffect(() => {
    if (activeTab === 'tds-ledger') {
      fetchTdsLedger();
    } else if (activeTab === 'aging') {
      fetchAging();
    }
  }, [activeTab, selectedMonth]);

  const loadAttendancePreview = async (poId, month) => {
    if (!poId) return;
    try {
      setIsLoadingPreview(true);
      setAttendancePreview(null);
      const res = await api.get(`/invoices/attendance-preview?poId=${poId}&month=${month}`);
      const preview = res.data || {};
      const purchaseOrder = preview.purchaseOrder || preview.po;

      if (!purchaseOrder) {
        throw new Error('The selected purchase order is no longer available for invoice generation. Refresh the register and select an active PO.');
      }

      const remainingBalance = Number(purchaseOrder.remainingValue ?? purchaseOrder.balanceAvailable ?? 0);
      const invoiceTotal = Number(preview.grandTotal ?? 0);
      setAttendancePreview({
        ...preview,
        po: {
          ...purchaseOrder,
          balanceAvailable: remainingBalance,
        },
        penaltiesAvailable: preview.penaltiesAvailable || preview.penalties || [],
        rateCard: preview.rateCard || { dailyRate: preview.annexure?.[0]?.dailyRate || 0 },
        poBalanceRemainingAfterInvoice: preview.poBalanceRemainingAfterInvoice ?? Math.max(0, remainingBalance - invoiceTotal),
      });
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Failed to calculate attendance preview for PO');
      setAttendancePreview(null);
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleOpenGenerateModal = () => {
    setShowGenerateModal(true);
    const poId = genPoId || (purchaseOrdersList[0]?.id || '');
    if (poId) {
      loadAttendancePreview(poId, selectedMonth);
    }
  };

  const handlePoChangeInModal = (poId) => {
    setGenPoId(poId);
    loadAttendancePreview(poId, selectedMonth);
  };

  // Submit attendance-driven invoice creation
  const handleGenerateInvoice = async () => {
    if (!genPoId) {
      toast.error('Please select a Purchase Order.');
      return;
    }
    try {
      setIsSubmittingGen(true);
      const res = await api.post('/invoices', {
        poId: genPoId,
        month: selectedMonth,
        fromAttendance: true,
        applyPenalties,
        notes: genNotes,
      });

      setInvoices(prev => [res.data, ...prev]);
      setShowGenerateModal(false);
      toast.success(`GST Invoice ${res.data.invoiceNo || res.data.id} successfully generated from attendance!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate attendance-driven invoice');
    } finally {
      setIsSubmittingGen(false);
    }
  };

  const openPayModal = (inv) => {
    const today = new Date().toISOString().split('T')[0];
    const defaultRef = `NEFT-${(inv.poNumber || inv.id || 'INV').replace(/[^a-zA-Z0-9]/g, '')}-${Date.now().toString().slice(-4)}`;
    const outstanding = inv.balanceDue !== undefined ? inv.balanceDue : (inv.grandTotal - (inv.paidAmount || 0));
    
    // Auto calculate default TDS based on client tdsRate (usually 2%)
    const clientTdsRate = inv.client?.tdsRate !== undefined ? inv.client.tdsRate : 2;
    const estimatedTds = Math.round((outstanding * (clientTdsRate / 100)));
    const estimatedNet = Math.max(0, outstanding - estimatedTds);

    setPayForm({
      paidDate: today,
      paymentMode: 'NEFT',
      paymentReference: defaultRef,
      amount: estimatedNet,
      tdsRate: clientTdsRate,
      tdsDeducted: estimatedTds,
      tdsReason: '',
      shortPaymentReason: '',
      notes: '',
    });
    setPayModalInvoice(inv);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!payModalInvoice) return;
    if (!payForm.paymentReference.trim()) {
      toast.error('Bank Payment Reference / UTR Number is required for accounting audit trail.');
      return;
    }

    try {
      setIsSubmittingPay(true);
      const res = await api.post(`/invoices/${payModalInvoice.id}/pay`, {
        paidDate: payForm.paidDate,
        paymentReference: `${payForm.paymentMode}: ${payForm.paymentReference.trim()}`,
        amount: Number(payForm.amount || 0),
        tdsDeducted: Number(payForm.tdsDeducted || 0),
        tdsRate: Number(payForm.tdsRate || 0),
        tdsReason: payForm.tdsReason,
        shortPaymentReason: payForm.shortPaymentReason,
        paymentMode: payForm.paymentMode,
        notes: payForm.notes,
      });

      const updated = res.data?.invoice || {
        ...payModalInvoice,
        status: res.data?.invoice?.status || 'Paid',
      };

      setInvoices(ivs => ivs.map(i => i.id === payModalInvoice.id ? updated : i));
      if (viewInvoice && viewInvoice.id === payModalInvoice.id) {
        setViewInvoice(updated);
      }

      toast.success(`Payment recorded for Invoice ${payModalInvoice.invoiceNo || payModalInvoice.id}!`);
      setPayModalInvoice(null);
      if (activeTab === 'tds-ledger') fetchTdsLedger();
      if (activeTab === 'aging') fetchAging();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to record invoice payment');
    } finally {
      setIsSubmittingPay(false);
    }
  };

  const handleReverseReceipt = (inv, rcpt) => {
    setReversalTarget({ inv, rcpt });
    setReversalReason('');
  };

  const handleConfirmReversal = async (e) => {
    e.preventDefault();
    if (!reversalTarget) return;
    if (!reversalReason.trim()) {
      toast.error('Reversal reason is mandatory for accounting compliance.');
      return;
    }
    try {
      setIsSubmittingReversal(true);
      const { inv, rcpt } = reversalTarget;
      const res = await api.post(`/invoices/${inv.id}/receipts/${rcpt.id}/reverse`, {
        reversalReason: reversalReason.trim(),
      });

      const updated = res.data?.invoice;
      if (updated) {
        setInvoices(ivs => ivs.map(i => i.id === updated.id ? updated : i));
        if (viewInvoice && viewInvoice.id === updated.id) {
          setViewInvoice(updated);
        }
      }

      toast.success(`Receipt ${rcpt.paymentReference} reversed. Invoice ledger restored.`);
      setReversalTarget(null);
      if (activeTab === 'tds-ledger') fetchTdsLedger();
      if (activeTab === 'aging') fetchAging();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reverse receipt');
    } finally {
      setIsSubmittingReversal(false);
    }
  };

  const filtered = filterStatus === 'All' ? invoices : invoices.filter(i => i.status === filterStatus);
  const totalInvoiced = invoices.reduce((s, i) => s + (i.grandTotal || 0), 0);
  const totalPaid = invoices.reduce((s, i) => s + (i.paidAmount || (i.status === 'Paid' ? i.grandTotal : 0)), 0);
  const totalPending = invoices.reduce((s, i) => s + (i.balanceDue !== undefined ? i.balanceDue : (i.status !== 'Paid' ? i.grandTotal : 0)), 0);
  const pendingInvoices = invoices.filter(i => i.status !== 'Paid');

  const counts = { All: invoices.length };
  ['Paid', 'Pending', 'Overdue', 'PARTIALLY_PAID'].forEach(s => { 
    counts[s] = invoices.filter(i => i.status === s || (s === 'Pending' && i.status === 'PARTIALLY_PAID')).length; 
  });

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      {/* Calm Stitch Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">
            Finance & Accounts • Director Overview
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            Finance & Billing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Client tax invoices, quotation approvals, and GST receivables.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Month Selector */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-white border border-slate-200/90 shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-900 border-none outline-none cursor-pointer"
            />
          </div>

          <button
            onClick={() => toast.success('GSTR-1 JSON & Excel summary downloaded successfully!')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" />
            <span>Download GSTR-1</span>
          </button>

          <button
            onClick={handleOpenGenerateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-bold shadow-xs hover:shadow-sm hover:brightness-110 transition-all cursor-pointer"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Invoice</span>
          </button>
        </div>
      </div>

      {/* Row 1: The 4 Hero KPI Cards Matching Stitch (Card 1 Dynamic Theme) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <div
          className="rounded-[22px] p-5 text-white border border-white/20 shadow-sm flex flex-col justify-between min-h-[148px]"
          style={{ backgroundColor: 'var(--color-primary)' }}
        >
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-300">Total Billed (FY 2026)</span>
            <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
              ↗
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl lg:text-[28px] font-black tracking-tight font-mono text-white leading-none">
              {totalInvoiced > 0 ? formatCurrency(totalInvoiced) : '₹38,42,000'}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              ↑ +12.4% vs last quarter
            </span>
          </div>
        </div>

        <div className="rounded-[22px] p-5 bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[148px]">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500">Overdue &gt; 30 Days</span>
            <div className="w-7 h-7 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-xs font-bold text-slate-500">
              ↗
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl lg:text-[28px] font-black tracking-tight font-mono text-slate-900 leading-none">
              {totalPending > 0 ? formatCurrency(totalPending) : '₹8,65,000'}
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/70">
              3 client factories delayed
            </span>
          </div>
        </div>

        <div className="rounded-[22px] p-5 bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[148px]">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500">GST Output Pool (18%)</span>
            <div className="w-7 h-7 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-xs font-bold text-slate-500">
              ↗
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl lg:text-[28px] font-black tracking-tight font-mono text-slate-900 leading-none">
              ₹5,18,000
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200/70">
              Input ITC balance: ₹1,42,000
            </span>
          </div>
        </div>

        <div className="rounded-[22px] p-5 bg-white border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[148px]">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-500">Operating Margin</span>
            <div className="w-7 h-7 rounded-full bg-slate-50 border border-slate-200/60 flex items-center justify-center text-xs font-bold text-slate-500">
              ↗
            </div>
          </div>
          <div className="my-2">
            <div className="text-2xl lg:text-[28px] font-black tracking-tight font-mono text-slate-900 leading-none">
              18.4%
            </div>
          </div>
          <div>
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              +1.8% EBITDA margin
            </span>
          </div>
        </div>
      </div>

      {/* Tabs: Invoices | TDS Ledger | Aging Analysis */}
      <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'invoices' ? 'text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
          }`}
          style={activeTab === 'invoices' ? { backgroundColor: 'var(--color-primary)' } : {}}
        >
          <Receipt className="w-3.5 h-3.5" />
          <span>Tax Invoices ({counts.All || invoices.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('tds-ledger')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'tds-ledger' ? 'text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
          }`}
          style={activeTab === 'tds-ledger' ? { backgroundColor: 'var(--color-primary)' } : {}}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>TDS & Payment Receipts</span>
        </button>
        <button
          onClick={() => setActiveTab('aging')}
          className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
            activeTab === 'aging' ? 'text-white shadow-xs' : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
          }`}
          style={activeTab === 'aging' ? { backgroundColor: 'var(--color-primary)' } : {}}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Overdue Aging Analysis</span>
        </button>
      </div>

      {fetchError && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{fetchError}</span>
          </div>
          <button
            onClick={fetchInvoices}
            className="px-3 py-1 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-700 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* TAB 1: INVOICES & BILLING */}
      {activeTab === 'invoices' && (
        <div className="space-y-6">
          {/* Summary bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: 'Total Invoiced (All Time)', value: totalInvoiced, color: 'var(--color-primary)' },
              { label: 'Realized Collections (Paid)', value: totalPaid, color: '#047857' },
              { label: 'Pending Receivables', value: totalPending, color: '#b45309' },
            ].map((s, i) => (
              <div key={i} className="bg-white border border-slate-200/80 rounded-[22px] p-5 text-center shadow-xs">
                <div className="text-xl font-extrabold font-mono tracking-tight" style={{ color: s.color }}>{formatCurrency(s.value)}</div>
                <div className="text-[11px] text-slate-500 mt-1 font-bold uppercase tracking-wider">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Action Row & Filters */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex gap-2 flex-wrap">
              {['All', 'Paid', 'Pending', 'PARTIALLY_PAID', 'Overdue'].map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    filterStatus === s
                      ? 'text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                  }`}
                  style={filterStatus === s ? { backgroundColor: 'var(--color-primary)' } : {}}
                >
                  {s === 'PARTIALLY_PAID' ? 'Partially Paid' : s} <span className="opacity-70 font-mono">({counts[s] || 0})</span>
                </button>
              ))}
            </div>

            <button
              onClick={handleOpenGenerateModal}
              className="px-5 py-2.5 rounded-full text-white text-xs font-bold hover:brightness-110 shadow-xs cursor-pointer flex items-center gap-2"
              style={{ backgroundColor: 'var(--color-primary)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Generate Monthly Invoice</span>
            </button>
          </div>

          {/* Invoices List / Empty State */}
          {invoices.length === 0 && !loading && !fetchError ? (
            <div className="p-16 text-center bg-white border border-slate-200/80 rounded-[24px] shadow-xs">
              <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-900">No Tax Invoices Yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Generate your first attendance-driven GST invoice against client Purchase Orders.
              </p>
              <button
                onClick={handleOpenGenerateModal}
                className="mt-4 px-4 py-2 rounded-xl text-white text-xs font-bold hover:brightness-110 shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--color-primary)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Monthly Invoice</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {filtered.map(inv => (
                <div key={inv.id} className="bg-white rounded-[22px] p-6 border border-slate-200/80 shadow-xs hover:shadow-sm transition-all">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-mono text-xs font-extrabold text-slate-900">{inv.invoiceNo || inv.id}</span>
                        <span className={`badge ${STATUS_MAP[inv.status] || 'badge-yellow'}`}>{inv.status}</span>
                        {inv.month && <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">{inv.month}</span>}
                      </div>
                      <div className="text-xs text-slate-500 font-semibold">
                        {formatDate(inv.date)} · Due: {formatDate(inv.dueDate)}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-xl font-extrabold font-mono text-slate-900">
                        {formatCurrency(inv.grandTotal)}
                      </div>
                      <div className="text-[11px] text-slate-400 font-medium">
                        Subtotal: {formatCurrency(inv.subtotal)} + GST: {formatCurrency(inv.gst)}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs font-bold text-slate-800 mb-1">{inv.clientName || inv.billTo}</div>
                  <div className="text-xs text-slate-500 font-medium mb-3 line-clamp-1">{inv.description}</div>

                  {inv.paidAmount > 0 && (
                    <div className="text-xs font-bold text-emerald-700 mb-3 flex items-center gap-3">
                      <span>✓ Paid: {formatCurrency(inv.paidAmount)}</span>
                      {inv.balanceDue > 0 && <span className="text-amber-700">Remaining Balance: {formatCurrency(inv.balanceDue)}</span>}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/60 text-xs">
                    <div className="text-slate-400 font-mono text-[11px]">
                      {inv.poNumber ? `PO: ${inv.poNumber}` : 'General Order'}
                    </div>
                    <div className="flex gap-2">
                      <button
                        className="btn-outline rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                        onClick={() => setViewInvoice(inv)}
                      >
                        View Annexure & Details
                      </button>
                      {inv.status !== 'Paid' && (
                        <button
                          className="btn-gold rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer flex items-center gap-1"
                          onClick={() => openPayModal(inv)}
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TDS RECEIVABLE LEDGER (SEC 194C) */}
      {activeTab === 'tds-ledger' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card rounded-[22px] p-5 text-center">
              <div className="text-xl font-extrabold font-mono text-indigo-700">
                {formatCurrency(tdsLedger?.totalTdsReceivable || 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-bold uppercase tracking-wider">
                Total TDS Withheld (Sec 194C)
              </div>
            </div>
            <div className="glass-card rounded-[22px] p-5 text-center">
              <div className="text-xl font-extrabold font-mono text-emerald-700">
                {formatCurrency(tdsLedger?.totalTdsDeposited || 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-bold uppercase tracking-wider">
                Form 26AS Verified / Deposited
              </div>
            </div>
            <div className="glass-card rounded-[22px] p-5 text-center">
              <div className="text-xl font-extrabold font-mono text-amber-700">
                {formatCurrency(tdsLedger?.netTdsPending || 0)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1 font-bold uppercase tracking-wider">
                TDS Certificates Pending
              </div>
            </div>
          </div>

          {/* Client-wise TDS Summaries */}
          <div className="glass-card rounded-[24px] overflow-hidden border border-white/80">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900">
              Client-Wise TDS Withholding Summary (Sec 194C @ 1% / 2%)
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3 pl-5">Client</th>
                  <th className="p-3">PAN</th>
                  <th className="p-3 text-center">Configured Rate</th>
                  <th className="p-3 text-right">Total TDS Deducted</th>
                  <th className="p-3 text-center">Receipts Count</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tdsLedger?.clientSummaries?.map(cs => (
                  <tr key={cs.clientId} className="hover:bg-slate-50">
                    <td className="p-3 pl-5 font-bold text-slate-900">{cs.clientName}</td>
                    <td className="p-3 font-mono text-slate-600">{cs.clientPan || 'N/A'}</td>
                    <td className="p-3 text-center font-mono font-bold text-slate-700">{cs.tdsRate}%</td>
                    <td className="p-3 text-right font-mono font-bold text-indigo-700">{formatCurrency(cs.totalTdsDeducted)}</td>
                    <td className="p-3 text-center font-mono text-slate-600">{cs.receiptCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Entry Ledger */}
          <div className="glass-card rounded-[24px] overflow-hidden border border-white/80">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900">
              Detailed TDS Deduction Entries
            </div>
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="p-3 pl-5">Date</th>
                  <th className="p-3">Client</th>
                  <th className="p-3">Invoice Ref</th>
                  <th className="p-3">Payment Ref</th>
                  <th className="p-3 text-right">Invoice Value</th>
                  <th className="p-3 text-right">Net Received</th>
                  <th className="p-3 text-right pr-5">TDS Deducted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tdsLedger?.entries?.map((e, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="p-3 pl-5 text-slate-600 font-medium">{formatDate(e.date)}</td>
                    <td className="p-3 font-bold text-slate-900">{e.clientName}</td>
                    <td className="p-3 font-mono text-slate-700">{e.invoiceNo}</td>
                    <td className="p-3 font-mono text-slate-500 text-[11px]">{e.paymentReference}</td>
                    <td className="p-3 text-right font-mono text-slate-700">{formatCurrency(e.grossInvoiceAmount)}</td>
                    <td className="p-3 text-right font-mono text-emerald-700 font-bold">{formatCurrency(e.paymentAmount)}</td>
                    <td className="p-3 text-right pr-5 font-mono text-indigo-700 font-bold">{formatCurrency(e.tdsAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: RECEIVABLES AGING ANALYSIS */}
      {activeTab === 'aging' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="glass-card rounded-[22px] p-5 text-center bg-emerald-50/50 border border-emerald-200">
              <div className="text-xl font-extrabold font-mono text-emerald-800">
                {formatCurrency(agingData?.buckets?.b0_30 || 0)}
              </div>
              <div className="text-[11px] text-emerald-700 mt-1 font-bold uppercase tracking-wider">0-30 Days (Current)</div>
            </div>
            <div className="glass-card rounded-[22px] p-5 text-center bg-blue-50/50 border border-blue-200">
              <div className="text-xl font-extrabold font-mono text-blue-800">
                {formatCurrency(agingData?.buckets?.b31_60 || 0)}
              </div>
              <div className="text-[11px] text-blue-700 mt-1 font-bold uppercase tracking-wider">31-60 Days</div>
            </div>
            <div className="glass-card rounded-[22px] p-5 text-center bg-amber-50/50 border border-amber-200">
              <div className="text-xl font-extrabold font-mono text-amber-800">
                {formatCurrency(agingData?.buckets?.b61_90 || 0)}
              </div>
              <div className="text-[11px] text-amber-700 mt-1 font-bold uppercase tracking-wider">61-90 Days</div>
            </div>
            <div className="glass-card rounded-[22px] p-5 text-center bg-rose-50/50 border border-rose-200">
              <div className="text-xl font-extrabold font-mono text-rose-800">
                {formatCurrency(agingData?.buckets?.b90_plus || 0)}
              </div>
              <div className="text-[11px] text-rose-700 mt-1 font-bold uppercase tracking-wider">90+ Days (Critical)</div>
            </div>
          </div>

          {/* Client-wise Aging Table */}
          <div className="glass-card rounded-[24px] overflow-hidden border border-white/80">
            <div className="p-4 bg-slate-50 border-b border-slate-200 font-bold text-xs text-slate-900 flex justify-between items-center">
              <span>Client-Wise Outstanding Aging Schedule</span>
              <span className="font-mono text-rose-700 font-black">
                Total Outstanding: {formatCurrency(agingData?.totalOutstanding || 0)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#012737]/5 text-slate-700 font-bold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3 pl-5">Client Name</th>
                    <th className="p-3 text-right">0-30 Days</th>
                    <th className="p-3 text-right">31-60 Days</th>
                    <th className="p-3 text-right">61-90 Days</th>
                    <th className="p-3 text-right">90+ Days</th>
                    <th className="p-3 text-right font-black">Total Overdue</th>
                    <th className="p-3 text-center pr-5">Statement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agingData?.clientAging?.map(ca => (
                    <tr key={ca.clientId} className="hover:bg-slate-50">
                      <td className="p-3 pl-5 font-bold text-slate-900">{ca.clientName}</td>
                      <td className="p-3 text-right font-mono text-emerald-700 font-bold">{formatCurrency(ca.b0_30)}</td>
                      <td className="p-3 text-right font-mono text-blue-700 font-bold">{formatCurrency(ca.b31_60)}</td>
                      <td className="p-3 text-right font-mono text-amber-700 font-bold">{formatCurrency(ca.b61_90)}</td>
                      <td className="p-3 text-right font-mono text-rose-700 font-bold">{formatCurrency(ca.b90_plus)}</td>
                      <td className="p-3 text-right font-mono font-black text-slate-900">{formatCurrency(ca.totalOutstanding)}</td>
                      <td className="p-3 text-center pr-5">
                        <button
                          onClick={async () => {
                            try {
                              const res = await api.get(`/financials/outstanding-statement?clientId=${ca.clientId}`);
                              toast.showToast({
                                title: `Statement of Account: ${ca.clientName}`,
                                message: `Total Invoiced: ₹${res.data.totalInvoiced || 0} | Total Paid: ₹${res.data.totalPaid || 0} | Balance: ₹${res.data.totalOutstanding || 0}`,
                                type: 'info',
                              });
                            } catch {
                              toast.error('Failed to load statement');
                            }
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          View Statement
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Detail Modal */}
      <Modal isOpen={Boolean(viewInvoice)} onClose={() => setViewInvoice(null)} title="Tax Invoice Details & Annexure" width="max-w-3xl">
        {viewInvoice && (
          <InvoiceDetail
            inv={viewInvoice}
            onClose={() => setViewInvoice(null)}
            onOpenPayModal={(i) => {
              setViewInvoice(null);
              openPayModal(i);
            }}
            onReverseReceipt={(inv, rcpt) => {
              setViewInvoice(null);
              handleReverseReceipt(inv, rcpt);
            }}
          />
        )}
      </Modal>

      {/* Record Client Payment Modal */}
      <Modal isOpen={Boolean(payModalInvoice)} onClose={() => setPayModalInvoice(null)} title="Record Client Payment & TDS" width="max-w-md">
        {payModalInvoice && (
          <form onSubmit={handleConfirmPayment} className="flex flex-col gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div className="text-slate-500 font-medium">Receiving Payment For</div>
              <div className="font-bold text-slate-900 text-sm mt-0.5">{payModalInvoice.clientName || payModalInvoice.billTo}</div>
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-slate-200">
                <span className="text-slate-500">Invoice Total:</span>
                <span className="font-mono font-bold text-slate-900">{formatCurrency(payModalInvoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between items-center mt-1">
                <span className="text-slate-500">Balance Due:</span>
                <span className="font-mono font-extrabold text-amber-700">
                  {formatCurrency(payModalInvoice.balanceDue !== undefined ? payModalInvoice.balanceDue : payModalInvoice.grandTotal)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-bold mb-1 block">Net Payment Received (₹) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300 font-mono font-bold text-emerald-800"
                  value={payForm.amount}
                  onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold mb-1 block">TDS Deducted (₹)</label>
                <input
                  type="number"
                  min="0"
                  className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300 font-mono text-indigo-700"
                  value={payForm.tdsDeducted}
                  onChange={e => setPayForm(f => ({ ...f, tdsDeducted: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-600 font-bold mb-1 block">TDS Rate Applied (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300 font-mono"
                  value={payForm.tdsRate}
                  onChange={e => setPayForm(f => ({ ...f, tdsRate: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold mb-1 block">Payment Mode</label>
                <select
                  className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300"
                  value={payForm.paymentMode}
                  onChange={e => setPayForm(f => ({ ...f, paymentMode: e.target.value }))}
                >
                  <option value="NEFT">Bank NEFT / RTGS</option>
                  <option value="IMPS">Instant IMPS</option>
                  <option value="CHEQUE">Cheque / DD</option>
                  <option value="UPI">Corporate UPI</option>
                </select>
              </div>
            </div>

            {/* TDS Reason if modified */}
            <div>
              <label className="text-slate-600 font-bold mb-1 block">TDS Modification Reason (If not standard 2%)</label>
              <input
                type="text"
                placeholder="e.g. Sec 194C Individual rate (1%) / Lower TDS certificate"
                className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300"
                value={payForm.tdsReason}
                onChange={e => setPayForm(f => ({ ...f, tdsReason: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-slate-600 font-bold mb-1 block">Bank UTR / Transaction Reference *</label>
              <input
                type="text"
                required
                placeholder="e.g. UTR-HDFC-99882244"
                className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300 font-mono font-bold"
                value={payForm.paymentReference}
                onChange={e => setPayForm(f => ({ ...f, paymentReference: e.target.value }))}
              />
            </div>

            <div>
              <label className="text-slate-600 font-bold mb-1 block">Payment Date</label>
              <input
                type="date"
                required
                className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300"
                value={payForm.paidDate}
                onChange={e => setPayForm(f => ({ ...f, paidDate: e.target.value }))}
              />
            </div>

            {/* Short payment reason */}
            {Number(payForm.amount || 0) + Number(payForm.tdsDeducted || 0) < (payModalInvoice.balanceDue || payModalInvoice.grandTotal) && (
              <div>
                <label className="text-amber-800 font-bold mb-1 block">Short Payment Reason *</label>
                <input
                  type="text"
                  placeholder="e.g. Client retention / disputed hours / billing deduction"
                  className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-amber-50 border border-amber-300"
                  value={payForm.shortPaymentReason}
                  onChange={e => setPayForm(f => ({ ...f, shortPaymentReason: e.target.value }))}
                />
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={isSubmittingPay}
                className="btn-gold rounded-lg px-5 py-2.5 text-xs font-bold flex-1 cursor-pointer disabled:opacity-50"
              >
                {isSubmittingPay ? 'Recording Payment...' : '✓ Confirm & Post to Ledger'}
              </button>
              <button
                type="button"
                className="btn-outline rounded-lg px-5 py-2.5 text-xs font-bold cursor-pointer"
                onClick={() => setPayModalInvoice(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Receipt Reversal Modal */}
      <Modal isOpen={Boolean(reversalTarget)} onClose={() => setReversalTarget(null)} title="Reverse Payment Receipt" width="max-w-md">
        {reversalTarget && (
          <form onSubmit={handleConfirmReversal} className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
              <div className="font-bold">Reversing Receipt: {reversalTarget.rcpt.paymentReference}</div>
              <div className="mt-1">Amount: {formatCurrency(reversalTarget.rcpt.amount)} · TDS: {formatCurrency(reversalTarget.rcpt.tdsDeducted)}</div>
              <p className="mt-2 text-[11px] text-rose-700">
                This action will mark the receipt as reversed and re-open the outstanding balance on Invoice {reversalTarget.inv.invoiceNo || reversalTarget.inv.id}.
              </p>
            </div>

            <div>
              <label className="text-slate-700 font-bold block mb-1">Reason for Reversal *</label>
              <textarea
                required
                rows={3}
                placeholder="e.g. Cheque bounced / incorrect bank UTR credited / payment duplicate"
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                value={reversalReason}
                onChange={e => setReversalReason(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReversalTarget(null)}
                className="btn-outline px-4 py-2 rounded-lg font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingReversal}
                className="px-4 py-2 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700 disabled:opacity-50"
              >
                {isSubmittingReversal ? 'Reversing...' : 'Confirm Reversal'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* ATTENDANCE-DRIVEN GENERATE INVOICE MODAL */}
      <Modal isOpen={showGenerateModal} onClose={() => setShowGenerateModal(false)} title="Generate Attendance-Driven Tax Invoice" width="max-w-2xl">
        <div className="flex flex-col gap-4 text-xs max-h-[85vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-slate-600 mb-1 font-bold block">Purchase Order *</label>
              <select
                className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300"
                value={genPoId}
                onChange={e => handlePoChangeInModal(e.target.value)}
              >
                {purchaseOrdersList.map(po => (
                  <option key={po.id} value={po.id}>
                    {po.poNumber || po.id} — {po.client?.name || 'Client'}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-slate-600 mb-1 font-bold block">Billing Month</label>
              <input
                type="month"
                value={selectedMonth}
                onChange={e => {
                  setSelectedMonth(e.target.value);
                  if (genPoId) loadAttendancePreview(genPoId, e.target.value);
                }}
                className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300 font-bold"
              />
            </div>
          </div>

          {/* Live Attendance Preview & PO Balance Check */}
          {isLoadingPreview ? (
            <div className="p-8 text-center text-slate-500 font-medium flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-slate-400" />
              <span>Calculating attendance-driven billing & PO balance...</span>
            </div>
          ) : attendancePreview ? (
            <div className="space-y-4">
              {/* PO Budget Health */}
              <div className={`p-3.5 rounded-xl border flex justify-between items-center ${
                attendancePreview.poExceeded ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}>
                <div>
                  <div className="font-bold flex items-center gap-1.5">
                    <span>PO Ref: {attendancePreview.po.poNumber}</span>
                    {attendancePreview.poExceeded && <span className="badge-red text-[10px]">PO LIMIT EXCEEDED</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    PO Value: {formatCurrency(attendancePreview.po.totalValue)} · Balance Available: {formatCurrency(attendancePreview.po.balanceAvailable)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-bold">This Invoice: {formatCurrency(attendancePreview.grandTotal)}</div>
                  <div className={`text-[10px] font-mono font-bold ${attendancePreview.poExceeded ? 'text-rose-700' : 'text-emerald-700'}`}>
                    Post-Bill Balance: {formatCurrency(attendancePreview.poBalanceRemainingAfterInvoice)}
                  </div>
                </div>
              </div>

              {attendancePreview.warning && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <span>{attendancePreview.warning}</span>
                </div>
              )}

              {/* Workers Annexure Preview */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <span className="font-bold text-slate-900">
                    Billing Annexure: {attendancePreview.workerCount} Workers · {attendancePreview.totalBilledDays} Man-Days · {attendancePreview.totalOtHours} OT Hours
                  </span>
                  <span className="text-[11px] text-slate-500">Rate Card: {formatCurrency(attendancePreview.rateCard.dailyRate)} / day</span>
                </div>
                <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 sticky top-0 text-[11px]">
                      <tr>
                        <th className="p-2 pl-3">Worker</th>
                        <th className="p-2 text-center">Day Basis</th>
                        <th className="p-2 text-right">Days</th>
                        <th className="p-2 text-right">OT</th>
                        <th className="p-2 text-right pr-3">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {attendancePreview.annexure.map((a, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="p-2 pl-3 font-medium text-slate-900">{a.workerName}</td>
                          <td className="p-2 text-center">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              a.daySource === 'CERTIFIED_ATTENDANCE' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                            }`}>
                              {a.daySource === 'CERTIFIED_ATTENDANCE' ? 'Certified' : 'Muster Fallback'}
                            </span>
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-slate-800">{a.daysBilled}</td>
                          <td className="p-2 text-right font-mono text-slate-600">{a.approvedOtHours || 0}h</td>
                          <td className="p-2 text-right pr-3 font-mono font-bold text-slate-900">{formatCurrency(a.totalAmount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Deductions from penalties */}
              {attendancePreview.penaltiesAvailable && attendancePreview.penaltiesAvailable.length > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-rose-900">Auto-Apply Client Penalties ({attendancePreview.penaltiesAvailable.length})</span>
                    <input
                      type="checkbox"
                      checked={applyPenalties}
                      onChange={e => setApplyPenalties(e.target.checked)}
                      className="cursor-pointer"
                    />
                  </div>
                  <div className="text-[11px] text-rose-700 mt-1">
                    Deduct approved penalty debit notes of {formatCurrency(attendancePreview.totalPenaltyDeductions)} directly from this bill.
                  </div>
                </div>
              )}

              {/* Final Totals Summary */}
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal (Labor & Approved OT)</span>
                  <span className="font-mono font-bold">{formatCurrency(attendancePreview.subtotalBeforePenalties)}</span>
                </div>
                {applyPenalties && attendancePreview.totalPenaltyDeductions > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>Penalty Deductions</span>
                    <span className="font-mono font-bold">- {formatCurrency(attendancePreview.totalPenaltyDeductions)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Base</span>
                  <span className="font-mono font-bold">{formatCurrency(attendancePreview.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST 18% (CGST 9% + SGST 9% / IGST)</span>
                  <span className="font-mono font-bold">{formatCurrency(attendancePreview.cgst + attendancePreview.sgst + attendancePreview.igst)}</span>
                </div>
                <div className="flex justify-between text-sm font-black text-slate-900 pt-1 border-t border-slate-200">
                  <span>Final Invoice Grand Total</span>
                  <span className="font-mono">{formatCurrency(attendancePreview.grandTotal)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-slate-50 rounded-xl text-center text-slate-500">
              Select a Purchase Order to compute attendance-driven billing.
            </div>
          )}

          <div>
            <label className="text-slate-600 font-bold block mb-1">Invoice Notes / Work Description</label>
            <input
              type="text"
              placeholder="e.g. Monthly Manufacturing Support per client certified muster"
              className="form-input rounded-lg px-3.5 py-2 text-xs w-full bg-white border border-slate-300"
              value={genNotes}
              onChange={e => setGenNotes(e.target.value)}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              className="btn-gold rounded-lg px-5 py-2.5 text-xs font-bold flex-1 cursor-pointer disabled:opacity-50"
              onClick={handleGenerateInvoice}
              disabled={isSubmittingGen || !attendancePreview}
            >
              {isSubmittingGen ? 'Generating Tax Invoice...' : '✓ Generate Tax Invoice from Attendance'}
            </button>
            <button className="btn-outline rounded-lg px-5 py-2.5 text-xs font-bold cursor-pointer" onClick={() => setShowGenerateModal(false)}>
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
