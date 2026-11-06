import React, { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { Modal, Input, SectionHeader, formatCurrency, formatDate, ContextActionHeader } from '../components/UI/index.jsx';
import { PageHeader, Card, KpiCard, StatusPill, Button } from '../components/ui';
import {
  FileText,
  Send,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  DollarSign,
  TrendingUp,
  Upload,
  Paperclip,
  Eye,
  ExternalLink,
  X,
  Building,
  MapPin,
  Sparkles,
  FileCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext.jsx';

const STATUS_COLORS = {
  Draft: 'badge-gray',
  'Pending Approval': 'badge-yellow',
  Sent: 'badge-blue',
  Approved: 'badge-green',
  Rejected: 'badge-red',
  Expired: 'badge-gray',
};

const getCompanyChargePerDay = (line) => Math.max(0, Number(line.ratePerDay || 0) - Number(line.workerRatePerDay || 0));

export default function Quotations() {
  const { user } = useAuth();
  const toast = useToast();
  const docInputRef = useRef(null);

  const [quotations, setQuotations] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');
  const [viewQuotation, setViewQuotation] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showFollowUpModal, setShowFollowUpModal] = useState(null);
  const [followUpDate, setFollowUpDate] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const openProtectedDocument = async (url) => {
    const previewWindow = window.open('about:blank', '_blank', 'noopener,noreferrer');
    if (!previewWindow) {
      toast.error('Allow pop-ups to view the attached document');
      return;
    }
    try {
      const response = await api.get(url, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(response.data);
      previewWindow.location.href = objectUrl;
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      previewWindow.close();
      toast.error('Unable to open the attached document');
    }
  };

  // Create Form State
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [validUntil, setValidUntil] = useState('2026-12-31');
  const [termsTemplate, setTermsTemplate] = useState('Standard Automobile OEM Terms');
  const [lines, setLines] = useState([
    { trade: 'Skilled Welder', headcount: 2, ratePerDay: 930, workerRatePerDay: 800, durationDays: 60, otTerms: 'Double OT', conveyanceTerms: 'Included' },
  ]);

  // New Client & Plant Site On-The-Fly State
  const [isNewClient, setIsNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientState, setNewClientState] = useState('Maharashtra');
  const [newClientGstin, setNewClientGstin] = useState('');
  const [isNewSite, setIsNewSite] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');

  // Quotation Document Attachment State
  const [uploadedDocument, setUploadedDocument] = useState(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);

  const fetchQuotations = async () => {
    try {
      setLoading(true);
      const res = await api.get('/quotations');
      setQuotations(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const res = await api.get('/clients');
      setClients(res.data);
      if (res.data.length > 0 && !selectedClientId) {
        setSelectedClientId(res.data[0].id);
        setSelectedSiteId(res.data[0].sites[0]?.id || '');
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchQuotations();
    fetchClients();
  }, []);

  const handleClientChange = (cId) => {
    if (cId === '__NEW_CLIENT__') {
      setIsNewClient(true);
      setIsNewSite(true);
      return;
    }
    setIsNewClient(false);
    setSelectedClientId(cId);
    const client = clients.find(c => c.id === cId);
    if (client && client.sites.length > 0) {
      setSelectedSiteId(client.sites[0].id);
    } else {
      setSelectedSiteId('');
    }
  };

  const handleSiteChange = (sId) => {
    if (sId === '__NEW_SITE__') {
      setIsNewSite(true);
      return;
    }
    setIsNewSite(false);
    setSelectedSiteId(sId);
  };

  const handleDocumentUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingDoc(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUploadedDocument({
        url: res.data.url,
        fileName: res.data.fileName || file.name,
        sizeKb: Math.round(file.size / 1024),
      });
      toast.success(`✓ Uploaded: ${file.name}`);
    } catch (err) {
      console.error('File upload failed:', err);
      toast.error('Failed to upload quotation document');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleSampleDoc = () => {
    setUploadedDocument({
      url: '/uploads/Tata_Motors_RFQ_Tender_2026.pdf',
      fileName: 'Tata_Motors_RFQ_Tender_2026.pdf',
      sizeKb: 1420,
    });
    toast.info('Attached sample commercial enquiry document.');
  };

  const handleRemoveDoc = () => {
    setUploadedDocument(null);
    if (docInputRef.current) docInputRef.current.value = '';
  };

  const addLine = () => {
    setLines([...lines, { trade: 'Unskilled Helper', headcount: 1, ratePerDay: 650, workerRatePerDay: 550, durationDays: 30, otTerms: 'Standard', conveyanceTerms: 'Self' }]);
  };

  const removeLine = (idx) => {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== idx));
    }
  };

  const updateLine = (idx, field, val) => {
    const updated = [...lines];
    updated[idx][field] = val;
    setLines(updated);
  };

  const handleCreateQuotation = async (e) => {
    e.preventDefault();
    try {
      if (isNewClient && !newClientName.trim()) {
        toast.error('Please enter the new client company name');
        return;
      }
      if ((isNewClient || isNewSite) && !newSiteName.trim()) {
        toast.error('Please enter the plant site name');
        return;
      }

      const payloadLines = lines.map(l => ({
        trade: l.trade,
        headcount: Number(l.headcount),
        ratePerDayPaise: Math.round(Number(l.ratePerDay) * 100),
        workerRatePerDayPaise: Math.round(Number(l.workerRatePerDay) * 100),
        durationDays: Number(l.durationDays),
        otTerms: l.otTerms,
        conveyanceTerms: l.conveyanceTerms,
      }));

      const res = await api.post('/quotations', {
        clientId: isNewClient ? undefined : selectedClientId,
        siteId: isNewSite || isNewClient ? undefined : selectedSiteId,
        isNewClient,
        newClientName,
        newClientState,
        newClientGstin,
        isNewSite,
        newSiteName,
        validUntil,
        termsTemplate,
        lines: payloadLines,
        documentUrl: uploadedDocument?.url,
        documentName: uploadedDocument?.fileName,
        documentSizeKb: uploadedDocument?.sizeKb,
      });

      setShowCreateModal(false);
      // Reset form states
      setIsNewClient(false);
      setNewClientName('');
      setIsNewSite(false);
      setNewSiteName('');
      setUploadedDocument(null);

      fetchQuotations();
      fetchClients();
      toast.success(`✓ Quotation ${res.data.quotation?.quotationNo || res.data.quotationNo} successfully created!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create quotation');
    }
  };

  const handleStatusChange = async (id, status, reason = '') => {
    try {
      await api.post(`/quotations/${id}/status`, { status, reason });
      fetchQuotations();
      if (viewQuotation && viewQuotation.id === id) {
        setViewQuotation(prev => ({ ...prev, status, rejectionReason: reason }));
      }
      toast.success(`✓ Quotation marked as ${status}!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    }
  };

  const handleSend = async (id) => {
    try {
      await api.post(`/quotations/${id}/send`, { medium: 'Official Handover / Email' });
      fetchQuotations();
      toast.success('✓ Quotation marked as Sent and recorded in Audit Dispatch Log!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to mark as sent');
    }
  };

  const handleRevise = async (id) => {
    try {
      const res = await api.post(`/quotations/${id}/revise`);
      toast.success(`✓ Created Revision: ${res.data.quotationNo}`);
      fetchQuotations();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to revise quotation');
    }
  };

  const handleDuplicate = async (id) => {
    try {
      const res = await api.post(`/quotations/${id}/duplicate`);
      toast.success(`✓ Created Copy: ${res.data.quotationNo}`);
      fetchQuotations();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to duplicate');
    }
  };

  const handleConvertToPO = async (id) => {
    try {
      const res = await api.post(`/quotations/${id}/convert-to-po`);
      toast.success(`🎉 Generated Purchase Order: ${res.data.poNumber}! Workers can now be deployed.`);
      fetchQuotations();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to convert to PO');
    }
  };

  const handleScheduleFollowUp = async () => {
    if (!followUpDate) return;
    try {
      await api.post(`/quotations/${showFollowUpModal}/follow-up`, { date: followUpDate });
      toast.info('⏰ Follow-up reminder set for ' + followUpDate);
      setShowFollowUpModal(null);
      setFollowUpDate('');
      fetchQuotations();
    } catch (err) {
      toast.error('Failed to set follow up');
    }
  };

  const filtered = filterStatus === 'All' ? quotations : quotations.filter(q => q.status === filterStatus);
  const getClientName = (cId) => clients.find(c => c.id === cId)?.name || 'Client';

  const totalValue = quotations.reduce((acc, q) => acc + (q.grandTotalPaise || 0), 0);
  const approvedCount = quotations.filter(q => q.status === 'Approved').length;
  const pendingCount = quotations.filter(q => q.status === 'Pending Approval' || q.status === 'Sent').length;
  const winRate = quotations.length > 0 ? Math.round((approvedCount / quotations.length) * 100) : 0;
  const draftCommercialTotals = lines.reduce((totals, line) => {
    const workerDays = Number(line.headcount || 0) * Number(line.durationDays || 0);
    const clientBill = Number(line.ratePerDay || 0) * workerDays;
    const workerPay = Number(line.workerRatePerDay || 0) * workerDays;
    return { clientBill: totals.clientBill + clientBill, workerPay: totals.workerPay + workerPay, companyCharge: totals.companyCharge + clientBill - workerPay };
  }, { clientBill: 0, workerPay: 0, companyCharge: 0 });

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      {/* Contextual Action Header */}
      <ContextActionHeader
        category="Commercials & Quotations"
        title="Price Quotations & Client Rates"
        subtitle="Manage client labour rate quotations, multi-trade margins, attached bid documents, and formal PO conversions."
        roleBadge={user?.role || 'STAFF'}
        attentionCount={pendingCount}
        attentionText={
          pendingCount > 0
            ? `${pendingCount} quotation${pendingCount > 1 ? 's' : ''} awaiting client decision or formal approval.`
            : approvedCount > 0
              ? `${approvedCount} accepted quotation${approvedCount > 1 ? 's' : ''} ready to convert to binding work orders (POs).`
              : 'All client quotations are processed.'
        }
        attentionSeverity={pendingCount > 0 ? 'warning' : 'info'}
        primaryActionLabel={(user?.role === 'OWNER' || user?.role === 'ACCOUNTANT') ? '+ Create New Quotation' : undefined}
        primaryActionIcon={<Plus className="w-4 h-4" />}
        onPrimaryAction={() => {
          setIsNewClient(false);
          setIsNewSite(false);
          setUploadedDocument(null);
          setShowCreateModal(true);
        }}
      />

      {/* KPI Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <KpiCard
          variant="hero"
          label="Total Quotations"
          value={quotations.length}
          delta="Commercial bids submitted"
          trend="up"
          icon={<FileText className="w-4 h-4 text-white" />}
        />
        <KpiCard
          label="Active Pipeline"
          value={formatCurrency(totalValue / 100)}
          delta="Total quotation pipeline value"
          trend="neutral"
          icon={<DollarSign className="w-4 h-4 text-sky-600" />}
        />
        <KpiCard
          label="Accepted Quotations"
          value={approvedCount}
          delta="Quotations accepted by clients"
          trend="up"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-600" />}
        />
        <KpiCard
          label="Win / Acceptance Rate"
          value={`${winRate}%`}
          delta="Accepted vs total submitted"
          trend={winRate >= 50 ? 'up' : 'down'}
          icon={<TrendingUp className="w-4 h-4 text-indigo-600" />}
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-white/60 pb-2 overflow-x-auto">
        {['All', 'Draft', 'Sent', 'Approved', 'Rejected'].map(st => {
          const count = st === 'All' ? quotations.length : quotations.filter(q => q.status === st).length;
          return (
            <button
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                filterStatus === st
                  ? 'bg-[#012737] text-white shadow-xs'
                  : 'bg-white/60 text-slate-600 hover:bg-white hover:text-slate-900 border border-white/80'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {/* Quotations List */}
      {loading ? (
        <div className="text-center py-12 text-xs text-slate-500">Loading quotations...</div>
      ) : filtered.length === 0 ? (
        <div className="glass-card rounded-[24px] p-12 text-center text-xs text-slate-500 border border-white/80">
          No quotations found for status: {filterStatus}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(q => (
            <div
              key={q.id}
              className="glass-card rounded-[24px] p-5 border border-white/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3.5">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-extrabold text-slate-900">{q.quotationNo}</span>
                      <span className="text-[10px] bg-white/60 border border-white/80 text-slate-700 px-2 py-0.5 rounded-full font-mono font-bold shadow-xs">v{q.version}</span>
                      <span className={`badge ${STATUS_COLORS[q.status]}`}>{q.status}</span>
                      {q.document && (
                        <button
                          type="button"
                          onClick={() => openProtectedDocument(q.document.url)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-800 border border-sky-200 hover:bg-sky-100 transition-colors"
                          title="Click to view attached client document"
                        >
                          <Paperclip className="w-3 h-3 text-sky-600" />
                          <span>PDF Attached</span>
                        </button>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 mt-1.5 font-semibold">
                      {getClientName(q.clientId)} · Valid till: {formatDate(q.validUntil)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-extrabold font-mono text-slate-900">
                      {formatCurrency(q.grandTotalPaise / 100)}
                    </div>
                    <div className="text-[11px] text-slate-400 font-semibold">
                      {q.igstPaise > 0 ? 'incl. 18% IGST' : 'incl. 18% CGST+SGST'}
                    </div>
                  </div>
                </div>

                <div className="backdrop-blur-md bg-white/60 border border-white/80 rounded-[18px] p-3.5 mb-3.5 text-xs text-slate-700 shadow-xs">
                  <div className="font-extrabold text-slate-900 mb-1.5 text-[11px] uppercase tracking-wider">Worker Rates & Details</div>
                  {q.lines.map((l, i) => (
                    <div key={i} className="flex justify-between py-0.5 text-[11px]">
                      <span className="font-medium">{l.trade} ({l.headcount} workers × {l.durationDays}d)</span>
                      <span className="font-mono font-bold text-slate-900">Client {formatCurrency(l.ratePerDayPaise / 100)} / Worker {l.workerRatePerDayPaise ? formatCurrency(l.workerRatePerDayPaise / 100) : 'Not recorded'} / Charge {l.workerRatePerDayPaise ? formatCurrency(l.companyChargePerDayPaise / 100) : 'Not recorded'}</span>
                    </div>
                  ))}
                </div>

                {q.rejectionReason && (
                  <div className="mb-3 p-3 bg-rose-50/80 border border-rose-200/80 rounded-[16px] text-[11px] text-rose-800 font-medium">
                    <strong>Reason for Rejection:</strong> {q.rejectionReason}
                  </div>
                )}
                {q.followUpDate && (
                  <div className="mb-3 p-3 bg-amber-50/80 border border-amber-200/80 rounded-[16px] text-[11px] text-amber-900 font-medium">
                    ⏰ <strong>Call / Follow-up date:</strong> {formatDate(q.followUpDate)}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-3.5 border-t border-white/60 text-xs">
                <button
                  onClick={() => setViewQuotation(q)}
                  className="btn-outline rounded-full px-3.5 py-1.5 font-bold text-slate-800 flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5 text-slate-600" />
                  <span>Review & Inspect</span>
                </button>

                {q.status === 'Draft' && (
                  <>
                    <button
                      onClick={() => handleSend(q.id)}
                      className="px-3.5 py-1.5 rounded-full bg-[#012737] text-white font-bold hover:brightness-110 shadow-xs cursor-pointer"
                    >
                      Mark as Sent
                    </button>
                    <button
                      onClick={() => handleStatusChange(q.id, 'Approved')}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-900 border border-emerald-300/60 font-bold hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Mark Accepted
                    </button>
                  </>
                )}

                {q.status === 'Sent' && (
                  <>
                    <button
                      onClick={() => handleStatusChange(q.id, 'Approved')}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-900 border border-emerald-300/60 font-bold hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Mark Accepted
                    </button>
                    <button
                      onClick={() => { setShowRejectModal(q.id); setRejectReason(''); }}
                      className="px-3.5 py-1.5 rounded-full bg-rose-500/15 text-rose-800 border border-rose-300/60 font-bold hover:bg-rose-500/25 cursor-pointer"
                    >
                      Client Rejected
                    </button>
                    <button
                      onClick={() => setShowFollowUpModal(q.id)}
                      className="btn-outline rounded-full px-3.5 py-1.5 font-bold text-slate-700"
                    >
                      Set Reminder
                    </button>
                  </>
                )}

                {q.status === 'Approved' && (
                  <button
                    onClick={() => handleConvertToPO(q.id)}
                    className="px-4 py-1.5 rounded-full bg-emerald-600 text-white font-bold hover:bg-emerald-700 shadow-xs cursor-pointer"
                  >
                    Create Work Order (PO) →
                  </button>
                )}

                <button
                  onClick={() => handleRevise(q.id)}
                  className="btn-outline rounded-full px-3 py-1.5 text-slate-600 font-bold"
                  title="Create new revision (v2, v3)"
                >
                  Revise
                </button>

                <button
                  onClick={() => handleDuplicate(q.id)}
                  className="btn-outline rounded-full px-3 py-1.5 text-slate-600 font-bold"
                  title="Duplicate to new draft"
                >
                  Duplicate
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ============================================================== */}
      {/* CREATE QUOTATION MODAL WITH DOCUMENT UPLOAD & NEW CLIENT/SITE   */}
      {/* ============================================================== */}
      {showCreateModal && (
        <Modal title="Create New Quotation & Commercial Bid" onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCreateQuotation} className="space-y-4 text-xs">
            {/* CLIENT SELECTION / ON-THE-FLY CREATION */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold uppercase tracking-wider text-slate-700 text-[11px] flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-500" />
                  <span>Client / Manufacturing OEM</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewClient(!isNewClient);
                    if (!isNewClient) setIsNewSite(true);
                  }}
                  className="text-[11px] font-bold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
                >
                  {isNewClient ? '← Select Existing Client' : '+ Add New Client'}
                </button>
              </div>

              {!isNewClient ? (
                <div>
                  <select
                    value={selectedClientId}
                    onChange={(e) => handleClientChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.state || 'Maharashtra'})</option>
                    ))}
                    <option value="__NEW_CLIENT__">+ Add New Client Company...</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-2.5 pt-1 border-t border-slate-200">
                  <div className="p-2 rounded-xl bg-sky-50 text-sky-900 font-bold text-[11px] flex items-center justify-between">
                    <span>New Client Registration (Will be saved in system)</span>
                    <span className="text-[10px] bg-sky-200 px-2 py-0.5 rounded-full">New OEM</span>
                  </div>
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Client / Company Name *</label>
                    <input
                      type="text"
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      placeholder="e.g. Endurance Technologies Ltd / Kirloskar Pneumatic"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 text-[11px]">State / Place of Supply</label>
                      <input
                        type="text"
                        value={newClientState}
                        onChange={(e) => setNewClientState(e.target.value)}
                        placeholder="Maharashtra"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-500 font-semibold mb-1 text-[11px]">Client GSTIN (Optional)</label>
                      <input
                        type="text"
                        value={newClientGstin}
                        onChange={(e) => setNewClientGstin(e.target.value)}
                        placeholder="e.g. 27AAACE1234F1Z5"
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* PLANT / SITE SELECTION / ON-THE-FLY CREATION */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold uppercase tracking-wider text-slate-700 text-[11px] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  <span>Manufacturing Plant / Factory Site</span>
                </label>
                {!isNewClient && (
                  <button
                    type="button"
                    onClick={() => setIsNewSite(!isNewSite)}
                    className="text-[11px] font-bold text-sky-700 hover:text-sky-900 transition-colors cursor-pointer"
                  >
                    {isNewSite ? '← Select Existing Site' : '+ Add New Plant Site'}
                  </button>
                )}
              </div>

              {!isNewSite && !isNewClient ? (
                <div>
                  <select
                    value={selectedSiteId}
                    onChange={(e) => handleSiteChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                  >
                    {clients.find(c => c.id === selectedClientId)?.sites.map(s => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                    <option value="__NEW_SITE__">+ Add New Plant / Site Location...</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-2 pt-1 border-t border-slate-200">
                  <label className="block text-slate-500 font-semibold mb-1 text-[11px]">New Plant / Site Location Name *</label>
                  <input
                    type="text"
                    value={newSiteName}
                    onChange={(e) => setNewSiteName(e.target.value)}
                    placeholder="e.g. Chakan Plant 3 — Die Casting & Assembly Unit"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                    required
                  />
                </div>
              )}
            </div>

            {/* DATES & TERMS */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Validity Date</label>
                <input
                  type="date"
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Terms Template</label>
                <input
                  type="text"
                  value={termsTemplate}
                  onChange={(e) => setTermsTemplate(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                  required
                />
              </div>
            </div>

            {/* QUOTATION DOCUMENT UPLOAD (CLIENT RFQ / TENDER ENQUIRY) */}
            <div className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-sky-950 text-xs flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-sky-700" />
                    <span>Attach Quotation Document / Client Tender RFQ (PDF / Scan)</span>
                  </div>
                  <div className="text-[10px] text-sky-800">
                    Upload official bid document so reviewers and Owner can inspect it before approving.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSampleDoc}
                  className="text-[10px] font-bold text-sky-700 hover:text-sky-900 underline cursor-pointer"
                >
                  ⚡ Attach Sample RFQ
                </button>
              </div>

              {uploadedDocument ? (
                <div className="p-3 bg-white rounded-xl border border-sky-200 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center font-bold text-xs">
                      PDF
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{uploadedDocument.fileName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{uploadedDocument.sizeKb || 450} KB · Ready for review</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openProtectedDocument(uploadedDocument.url)}
                      className="px-2.5 py-1 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 rounded-lg text-[11px] font-bold flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveDoc}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                      title="Remove document"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={docInputRef}
                    onChange={handleDocumentUpload}
                    accept="application/pdf,image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => docInputRef.current?.click()}
                    disabled={isUploadingDoc}
                    className="w-full py-2.5 bg-white hover:bg-sky-50 border border-dashed border-sky-300 rounded-xl text-sky-800 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
                  >
                    <Upload className="w-4 h-4 text-sky-600" />
                    <span>{isUploadingDoc ? 'Uploading...' : 'Choose PDF or Scanned Quotation File'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Line Items */}
            <div className="border border-slate-200 rounded-2xl p-3.5 bg-slate-50 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-900">Worker Costing & Headcount Lines</span>
                <button type="button" onClick={addLine} className="text-xs text-[var(--color-primary)] font-bold hover:underline cursor-pointer">
                  + Add Line
                </button>
              </div>

              {lines.map((line, idx) => (
                <div key={idx} className="p-3 bg-white border border-slate-200 rounded-xl space-y-2 text-xs shadow-2xs">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-slate-700 text-[11px]">Line #{idx + 1}</span>
                    {lines.length > 1 && (
                      <button type="button" onClick={() => removeLine(idx)} className="text-rose-600 font-bold hover:underline cursor-pointer text-[11px]">
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Trade / Skill</label>
                      <input
                        type="text"
                        value={line.trade}
                        onChange={(e) => updateLine(idx, 'trade', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Worker Pay / Day</label>
                      <input
                        type="number"
                        min="0"
                        value={line.workerRatePerDay}
                        onChange={(e) => updateLine(idx, 'workerRatePerDay', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        required
                      />
                    </div>
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5">
                      <div className="text-[10px] font-semibold text-emerald-700">Company Charge / Day</div>
                      <div className="mt-1 text-xs font-extrabold text-emerald-900">₹{getCompanyChargePerDay(line).toLocaleString('en-IN')}</div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Headcount</label>
                      <input
                        type="number"
                        min="1"
                        value={line.headcount}
                        onChange={(e) => updateLine(idx, 'headcount', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Daily Rate (₹)</label>
                      <input
                        type="number"
                        min="100"
                        value={line.ratePerDay}
                        onChange={(e) => updateLine(idx, 'ratePerDay', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold block mb-0.5">Duration (Days)</label>
                      <input
                        type="number"
                        min="1"
                        value={line.durationDays}
                        onChange={(e) => updateLine(idx, 'durationDays', e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold"
                        required
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs sm:grid-cols-3">
              <div><span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-700">Client billing total</span><strong className="mt-1 block text-emerald-950">₹{draftCommercialTotals.clientBill.toLocaleString('en-IN')}</strong></div>
              <div><span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-700">Worker pay total</span><strong className="mt-1 block text-emerald-950">₹{draftCommercialTotals.workerPay.toLocaleString('en-IN')}</strong></div>
              <div><span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-700">Company charge total</span><strong className="mt-1 block text-emerald-950">₹{draftCommercialTotals.companyCharge.toLocaleString('en-IN')}</strong></div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-slate-300 rounded-full text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[var(--color-primary)] text-white rounded-full text-xs font-bold hover:bg-[#011e2a] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                Create Quotation
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* REJECT MODAL */}
      {showRejectModal && (
        <Modal title="Reject Quotation" onClose={() => setShowRejectModal(null)}>
          <div className="space-y-4">
            <p className="text-xs text-slate-600">Please provide a reason for rejecting this quotation:</p>
            <textarea
              rows="3"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Commercial rates exceeded client budget or line requirements changed."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              required
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowRejectModal(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs">Cancel</button>
              <button
                onClick={() => {
                  handleStatusChange(showRejectModal, 'Rejected', rejectReason);
                  setShowRejectModal(null);
                }}
                disabled={!rejectReason.trim()}
                className="px-3 py-1.5 bg-rose-600 text-white font-bold rounded text-xs hover:bg-rose-700 disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* FOLLOW UP MODAL */}
      {showFollowUpModal && (
        <Modal title="Set Follow-up Reminder" onClose={() => setShowFollowUpModal(null)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reminder Date</label>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowFollowUpModal(null)} className="px-3 py-1.5 border border-slate-300 rounded text-xs cursor-pointer">Cancel</button>
              <button onClick={handleScheduleFollowUp} style={{ backgroundColor: 'var(--color-primary)' }} className="px-3.5 py-1.5 text-white font-bold rounded text-xs hover:brightness-110 shadow-xs cursor-pointer">
                Save Reminder
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ============================================================== */}
      {/* DETAIL VIEW / REVIEW FOR APPROVAL MODAL                        */}
      {/* ============================================================== */}
      {viewQuotation && (
        <Modal title={`Review Quotation ${viewQuotation.quotationNo} (v${viewQuotation.version})`} onClose={() => setViewQuotation(null)}>
          <div className="space-y-4 text-xs text-slate-700">
            {/* ATTACHED QUOTATION DOCUMENT BANNER */}
            {viewQuotation.document ? (
              <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    PDF
                  </div>
                  <div>
                    <div className="font-bold text-sky-950 text-xs">Attached Client Quotation / RFQ Document</div>
                    <div className="text-[11px] text-sky-700 font-mono">{viewQuotation.document.fileName}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openProtectedDocument(viewQuotation.document.url)}
                  className="px-3.5 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Open Attached Document</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-between">
                <span>Standard quotation generated from system costing lines.</span>
                <span className="text-[10px] font-bold text-slate-400">No external RFQ file attached</span>
              </div>
            )}

            {/* Letterhead */}
            <div className="border-b border-slate-200 pb-3">
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-base font-bold text-slate-900">SONALI ENTERPRISES</h2>
                  <p className="text-[11px] text-slate-500">Gat No. 1323, Yashwant Colony, Morewasti, Chikhali, Pune, Maharashtra 411062</p>
                  <p className="text-[11px] text-slate-500">GSTIN: 27GFYPS8107D1ZR</p>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-slate-900">{viewQuotation.quotationNo}</div>
                  <div className="text-[11px] text-slate-500">Date: {formatDate(viewQuotation.createdAt)}</div>
                  <div className="text-[11px] text-slate-500">Valid Until: {formatDate(viewQuotation.validUntil)}</div>
                </div>
              </div>
            </div>

            {/* Bill To */}
            <div>
              <div className="font-semibold text-slate-900">Quotation For:</div>
              <div className="font-bold text-slate-800 text-sm">{getClientName(viewQuotation.clientId)}</div>
              <div className="text-slate-500 mt-0.5">
                Status: <span className={`badge ${STATUS_COLORS[viewQuotation.status]}`}>{viewQuotation.status}</span>
              </div>
            </div>

            {/* Table */}
            <table className="w-full text-left border-collapse border border-slate-200 text-xs">
              <thead className="bg-slate-100 text-slate-700 font-semibold">
                <tr>
                  <th className="p-2 border border-slate-200">Trade</th>
                  <th className="p-2 border border-slate-200 text-center">Headcount</th>
                  <th className="p-2 border border-slate-200 text-center">Duration</th>
                  <th className="p-2 border border-slate-200 text-right">Daily Rate</th>
                  <th className="p-2 border border-slate-200 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {viewQuotation.lines.map((l, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <td className="p-2 border border-slate-200 font-medium">{l.trade}</td>
                    <td className="p-2 border border-slate-200 text-center">{l.headcount}</td>
                    <td className="p-2 border border-slate-200 text-center">{l.durationDays} days</td>
                    <td className="p-2 border border-slate-200 text-right font-mono">{formatCurrency(l.ratePerDayPaise / 100)}</td>
                    <td className="p-2 border border-slate-200 text-right font-mono font-semibold">{formatCurrency(l.amountPaise / 100)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 font-semibold">
                <tr>
                  <td colSpan="4" className="p-2 text-right border border-slate-200">Subtotal:</td>
                  <td className="p-2 text-right border border-slate-200 font-mono">{formatCurrency(viewQuotation.subtotalPaise / 100)}</td>
                </tr>
                {viewQuotation.cgstPaise > 0 ? (
                  <>
                    <tr>
                      <td colSpan="4" className="p-2 text-right border border-slate-200">CGST (9%):</td>
                      <td className="p-2 text-right border border-slate-200 font-mono">{formatCurrency(viewQuotation.cgstPaise / 100)}</td>
                    </tr>
                    <tr>
                      <td colSpan="4" className="p-2 text-right border border-slate-200">SGST (9%):</td>
                      <td className="p-2 text-right border border-slate-200 font-mono">{formatCurrency(viewQuotation.sgstPaise / 100)}</td>
                    </tr>
                  </>
                ) : (
                  <tr>
                    <td colSpan="4" className="p-2 text-right border border-slate-200">IGST (18%):</td>
                    <td className="p-2 text-right border border-slate-200 font-mono">{formatCurrency(viewQuotation.igstPaise / 100)}</td>
                  </tr>
                )}
                <tr className="text-slate-900 font-bold bg-slate-100">
                  <td colSpan="4" className="p-2 text-right border border-slate-200">Grand Total:</td>
                  <td className="p-2 text-right border border-slate-200 font-mono text-sm">{formatCurrency(viewQuotation.grandTotalPaise / 100)}</td>
                </tr>
              </tfoot>
            </table>

            {/* Terms */}
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px]">
              <strong>Commercial Terms:</strong> {viewQuotation.termsTemplate}
            </div>

            {/* Approver Action Bar inside Review Modal */}
            {viewQuotation.status === 'Draft' || viewQuotation.status === 'Sent' ? (
              <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-emerald-900">
                  Approve this quotation to permit Work Order (PO) creation?
                </span>
                <button
                  type="button"
                  onClick={() => handleStatusChange(viewQuotation.id, 'Approved')}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-xs cursor-pointer"
                >
                  ✓ Approve Quotation
                </button>
              </div>
            ) : null}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => window.print()}
                className="px-4 py-2 bg-slate-900 text-white font-semibold rounded-full text-xs hover:bg-slate-800 cursor-pointer"
              >
                🖨 Print / Export PDF
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
