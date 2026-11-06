import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';
import { useToast } from '../context/ToastContext';

export default function InvoiceSubmissions() {
  const { showToast } = useToast();
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Track Submission Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [invoiceId, setInvoiceId] = useState('');
  const [submissionDate, setSubmissionDate] = useState(new Date().toISOString().slice(0, 10));
  const [submissionMode, setSubmissionMode] = useState('Client Procurement Portal (Ariba / SAP)');
  const [sesGrnNumber, setSesGrnNumber] = useState('');
  const [clientBillRef, setClientBillRef] = useState('');
  const [creditDays, setCreditDays] = useState(30);
  const [dueDateTrigger, setDueDateTrigger] = useState('SUBMISSION_DATE');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/invoices/submissions');
      setSubmissions(res.data || []);
    } catch (err) {
      console.error('Failed to load invoice submissions', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTrackSubmission = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post(`/invoices/${invoiceId}/track-submission`, {
        submissionDate,
        submissionMode,
        sesGrnNumber,
        clientBillRef,
        creditDays: Number(creditDays),
        dueDateTrigger,
      });
      setIsModalOpen(false);
      showToast({ title: 'Submission Tracked', message: 'SES / GRN reference registered and payment countdown started.', type: 'success' });
      fetchSubmissions();
    } catch (err) {
      showToast({ title: 'Tracking Failed', message: err.response?.data?.error || 'Failed to update submission details', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Billing Logistics & Acknowledgment
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Invoice Submissions & SES / GRN Tracking</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Manage factory physical gate submissions, client procurement portals, Service Entry Sheets (SES), and trigger-based payment due dates.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="check-circle" className="w-3.5 h-3.5" />
            <span>Record Invoice Submission / SES</span>
          </button>
        </div>
      </div>

      {/* Industrial Explainer Card */}
      <div className="glass-card p-5 border-amber-500/20 bg-amber-50/40 backdrop-blur-md rounded-2xl flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center flex-shrink-0 font-black text-sm">
          <Icon name="shield" className="w-4.5 h-4.5 text-amber-800" />
        </div>
        <div className="space-y-1">
          <div className="font-black text-[#012737] text-xs">Industrial Rule: Credit Period Trigger Point</div>
          <p className="text-amber-900/80 text-[11px] leading-relaxed">
            In industrial automotive contracting, the client's credit period (e.g., 30 or 45 days) does <strong>not</strong> begin on the invoice generation date. It begins strictly on the date the physical bill is acknowledged at the plant gate or when the client certifies the Service Entry Sheet (SES) in SAP / ERP.
          </p>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-sky-600" />}
          label="Tracked Submissions"
          value={submissions.length}
          sub="Gate Acknowledged"
        />
        <StatCard
          icon={<Icon name="check" className="w-5 h-5 text-emerald-600" />}
          label="SES / GRN Approved"
          value={submissions.filter(s => !!s.sesGrnNumber).length}
          sub="Client SAP Certified"
        />
        <StatCard
          icon={<Icon name="clock" className="w-5 h-5 text-amber-600" />}
          label="Average Credit Term"
          value="30 Days"
          sub="From Submission Date"
        />
        <StatCard
          icon={<Icon name="alert-triangle" className="w-5 h-5 text-rose-600" />}
          label="Overdue Invoices"
          value="0"
          sub="Within Due Window"
        />
      </div>

      {/* Submissions Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
          <div>
            <span className="font-black text-slate-800 text-sm">Invoice Submission & SES Register</span>
            <p className="text-slate-400 text-[11px] mt-0.5">Due dates calculated from actual acknowledgment timestamp</p>
          </div>
          <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
            {submissions.length} Logged
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3.5">Invoice Number</th>
                <th className="p-3.5">Client</th>
                <th className="p-3.5">Invoice Date</th>
                <th className="p-3.5">Physical / Portal Submission</th>
                <th className="p-3.5">Submission Mode</th>
                <th className="p-3.5">Client SES / GRN Ref</th>
                <th className="p-3.5">Trigger Rule</th>
                <th className="p-3.5 font-bold text-rose-700">Computed Due Date</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {submissions.map(sub => (
                <tr key={sub.invoiceId} className="hover:bg-white/70 transition-colors">
                  <td className="p-3.5 font-mono font-black text-[#012737]">{sub.invoiceNo}</td>
                  <td className="p-3.5 font-bold text-slate-800">{sub.clientName || 'Client not linked'}</td>
                  <td className="p-3.5 font-mono text-slate-500">{formatDate(sub.invoiceDate)}</td>
                  <td className="p-3.5 font-mono font-bold text-sky-700">
                    {formatDate(sub.submissionDate)}
                  </td>
                  <td className="p-3.5 text-slate-700">
                    <span className="px-2.5 py-1 rounded-full bg-white/80 text-slate-700 text-[10px] font-semibold border border-slate-200/80 shadow-xs">
                      {sub.submissionMode}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-mono font-bold text-slate-800">{sub.sesGrnNumber || '—'}</div>
                    {sub.clientBillRef && <div className="text-[10px] text-slate-400">Ref: {sub.clientBillRef}</div>}
                  </td>
                  <td className="p-3.5 text-[10px] text-slate-500 font-medium">
                    {sub.creditDays} Days from {sub.dueDateTrigger === 'SUBMISSION_DATE' ? 'Submission' : 'SES Approval'}
                  </td>
                  <td className="p-3.5 font-mono font-black text-rose-600 bg-rose-50/30">
                    {formatDate(sub.computedDueDate)}
                  </td>
                  <td className="p-3.5 text-right">
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                      {sub.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Track Submission Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Invoice Physical / Portal Submission & SES"
        width="max-w-lg"
      >
        <form onSubmit={handleTrackSubmission} className="space-y-4">
          <Select
            label="Invoice to Track"
            value={invoiceId}
            onChange={e => setInvoiceId(e.target.value)}
          >
            <option value="inv-1">INV/2026-27/0001 (Tata Motors - ₹8,73,200)</option>
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Actual Submission Date"
              value={submissionDate}
              onChange={e => setSubmissionDate(e.target.value)}
              required
            />
            <Input
              type="number"
              label="Agreed Credit Days"
              value={creditDays}
              onChange={e => setCreditDays(e.target.value)}
              required
            />
          </div>

          <Select
            label="Submission Channel / Mode"
            value={submissionMode}
            onChange={e => setSubmissionMode(e.target.value)}
          >
            <option value="Client Procurement Portal (Ariba / SAP)">Client Procurement Portal (Ariba / SAP)</option>
            <option value="Plant Inward Gate Office (Physical Stamped Copy)">Plant Inward Gate Office (Physical Stamped Copy)</option>
            <option value="Registered Speed Post / Courier with POD">Registered Speed Post / Courier with POD</option>
            <option value="Accounts Payable Email Acknowledgment">Accounts Payable Email Acknowledgment</option>
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Client SES / GRN Number"
              value={sesGrnNumber}
              onChange={e => setSesGrnNumber(e.target.value)}
              placeholder="e.g. SES/2026/0991"
            />
            <Input
              label="Client Inward Reference No"
              value={clientBillRef}
              onChange={e => setClientBillRef(e.target.value)}
              placeholder="e.g. INW-PIMPRI-44"
            />
          </div>

          <Select
            label="Credit Period Due Date Trigger Rule"
            value={dueDateTrigger}
            onChange={e => setDueDateTrigger(e.target.value)}
          >
            <option value="SUBMISSION_DATE">Submission Date (Gate Inward Stamp)</option>
            <option value="SES_APPROVAL_DATE">Client SES / GRN Certification Date</option>
            <option value="INVOICE_DATE">Standard Invoice Generation Date</option>
          </Select>

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
            >
              {submitting ? 'Updating...' : 'Save Submission Tracking'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
