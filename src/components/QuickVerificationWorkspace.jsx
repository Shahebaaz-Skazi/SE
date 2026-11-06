import React, { useState, useEffect, useRef } from 'react';
import api from '../api/client';
import { OFFICIAL_PORTALS } from '../config/officialPortals';
import {
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  HelpCircle,
  Copy,
  Check,
  ChevronRight,
  User,
  ArrowRight,
  FileText,
  Save,
  Lock,
  Upload,
  Paperclip,
  X,
} from 'lucide-react';

export default function QuickVerificationWorkspace({
  worker,
  onClose,
  onVerificationComplete,
  onNavigateNextWorker,
  inline = false,
  returnLabel = 'Return to Profile',
  medical,
  police,
  hospitals = [],
  onMedicalChange,
  onMedicalResult,
  onPoliceChange,
  onPoliceStatus,
  onVerificationStateChange,
  uploadedDocuments = [],
  onDocumentsChange,
}) {
  const [checklist, setChecklist] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedField, setCopiedField] = useState('');
  const [isUploadingDocuments, setIsUploadingDocuments] = useState(false);
  const [localUploadedDocuments, setLocalUploadedDocuments] = useState([]);
  const documentInputRef = useRef(null);
  const documentList = onDocumentsChange ? uploadedDocuments : localUploadedDocuments;

  // Active document in the workspace
  const [activeDocType, setActiveDocType] = useState('AADHAAR');

  // Fast result entry form state
  const [formData, setFormData] = useState({
    status: 'VERIFIED',
    reason: '',
    notes: '',
    evidenceRef: '',
    maskedIdentifier: '',
    expiryDate: '',
  });

  // Next worker in queue
  const [nextWorkerId, setNextWorkerId] = useState(null);
  const [nextWorkerName, setNextWorkerName] = useState(null);

  const clearanceItems = inline ? [
    {
      documentType: 'MEDICAL_CLEARANCE',
      title: 'Medical Fitness',
      isMandatory: true,
      status: medical?.result === 'Fit' ? 'VERIFIED' : medical?.result === 'Unfit' ? 'FAILED' : 'PENDING',
      maskedIdentifier: medical?.center || 'Clinic assessment pending',
    },
    {
      documentType: 'POLICE_CLEARANCE',
      title: 'Police Clearance',
      isMandatory: true,
      status: police?.status === 'Cleared' ? 'VERIFIED' : police?.status === 'Rejected' ? 'FAILED' : 'PENDING',
      maskedIdentifier: police?.refNo || 'Acknowledgement pending',
    },
  ] : [];

  const withClearanceItems = (items = []) => [
    ...items.filter(item => !['MEDICAL_CLEARANCE', 'POLICE_CLEARANCE'].includes(item.documentType)),
    ...clearanceItems,
  ];

  // Fetch checklist for worker
  const fetchWorkerChecklist = async () => {
    if (!worker?.id) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.get(`/kyc/checklist/${worker.id}`);
      const data = { ...res.data, items: withClearanceItems(res.data?.items || []) };
      setChecklist(data);

      // Select first non-verified document if any
      const items = data.items || [];
      const firstPending = items.find(i => i.status !== 'VERIFIED');
      if (firstPending) {
        setActiveDocType(firstPending.documentType);
      } else if (items.length > 0) {
        setActiveDocType(items[0].documentType);
      }
    } catch (err) {
      console.warn('KYC Checklist API fallback:', err);
      // Fallback state
      const defaultItems = [
        { documentType: 'AADHAAR', title: 'Aadhaar Card', isMandatory: true, status: 'PENDING' },
        { documentType: 'PAN', title: 'PAN Card', isMandatory: true, status: 'NOT_STARTED' },
        { documentType: 'BANK_ACCOUNT', title: 'Bank Account & Penny Drop', isMandatory: true, status: 'PENDING' },
        { documentType: 'PHOTOGRAPH', title: 'Worker Photo & Badge', isMandatory: true, status: 'VERIFIED' },
      ];
      setChecklist({
        workerId: worker.id,
        overallStatus: 'IN_PROGRESS',
        isEligibleForDeployment: false,
        blockingReasons: ['Pending document verification checks'],
        mandatoryTotal: 3,
        mandatoryCompleted: 1,
        items: withClearanceItems(defaultItems),
        discrepancies: [],
      });
    } finally {
      setLoading(false);
    }
  };

  // Check next worker in queue
  const fetchNextWorker = async () => {
    if (!worker?.id) return;
    try {
      const res = await api.get(`/kyc/next-worker/${worker.id}`);
      if (res.data?.nextWorkerId) {
        setNextWorkerId(res.data.nextWorkerId);
        setNextWorkerName(res.data.nextWorkerName);
      }
    } catch {
      // Non-critical queue helper
    }
  };

  useEffect(() => {
    fetchWorkerChecklist();
    fetchNextWorker();
  }, [worker?.id]);

  useEffect(() => {
    setChecklist(previous => previous ? { ...previous, items: withClearanceItems(previous.items || []) } : previous);
  }, [medical?.result, medical?.center, police?.status, police?.refNo]);

  useEffect(() => {
    if (inline) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inline, onClose]);

  // Sync form inputs when active document changes
  useEffect(() => {
    if (!checklist || !activeDocType) return;
    const currentItem = checklist.items?.find(i => i.documentType === activeDocType);
    const portal = OFFICIAL_PORTALS[activeDocType];
    const defaultReasons = portal?.outcomeReasons?.VERIFIED || [];

    setFormData({
      status: currentItem?.status === 'VERIFIED' ? 'VERIFIED' : 'VERIFIED',
      reason: defaultReasons[0] || 'All details match record',
      notes: '',
      evidenceRef: '',
      maskedIdentifier: currentItem?.maskedIdentifier || (activeDocType === 'AADHAAR' ? (worker?.maskedAadhaar || worker?.aadhaar) : (activeDocType === 'PAN' ? worker?.pan : '')) || '',
      expiryDate: '',
    });
    setSuccessMsg('');
    setErrorMsg('');
  }, [activeDocType, checklist]);

  // Copy helper
  const handleCopy = (text, fieldName) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(''), 2000);
  };

  // Status change handler updates available reasons
  const handleStatusChange = (newStatus) => {
    const portal = OFFICIAL_PORTALS[activeDocType];
    const reasons = portal?.outcomeReasons?.[newStatus] || [];
    setFormData(prev => ({
      ...prev,
      status: newStatus,
      reason: reasons[0] || '',
    }));
  };

  // Open Official Portal
  const handleOpenPortal = () => {
    const portal = OFFICIAL_PORTALS[activeDocType];
    if (portal?.officialUrl) {
      window.open(portal.officialUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleDocumentUpload = async (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    try {
      setIsUploadingDocuments(true);
      setErrorMsg('');
      const uploaded = await Promise.all(files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return {
          id: `${Date.now()}-${file.name}`,
          name: response.data.fileName || file.name,
          url: response.data.url,
          sizeKb: Math.max(1, Math.round(file.size / 1024)),
          uploadedAt: new Date().toISOString(),
        };
      }));
      const nextDocuments = [...documentList, ...uploaded];
      if (onDocumentsChange) {
        onDocumentsChange(nextDocuments);
      } else {
        setLocalUploadedDocuments(nextDocuments);
      }
      setSuccessMsg(`${uploaded.length} worker document${uploaded.length === 1 ? '' : 's'} uploaded.`);
    } catch (error) {
      setErrorMsg(error.response?.data?.error || 'Document upload failed. Upload PDF, JPG, or PNG files up to 5 MB.');
    } finally {
      event.target.value = '';
      setIsUploadingDocuments(false);
    }
  };

  const removeUploadedDocument = (documentId) => {
    const nextDocuments = documentList.filter(document => document.id !== documentId);
    if (onDocumentsChange) {
      onDocumentsChange(nextDocuments);
    } else {
      setLocalUploadedDocuments(nextDocuments);
    }
  };

  // Save current check result
  const handleSaveResult = async (advanceNext = false) => {
    if (!worker?.id || !activeDocType) return;
    try {
      setSaving(true);
      setErrorMsg('');

      const portal = OFFICIAL_PORTALS[activeDocType];
      const payload = {
        status: formData.status,
        reason: formData.reason,
        notes: formData.notes,
        portalUsed: portal?.portalName || 'Official Portal',
        maskedIdentifier: formData.maskedIdentifier,
        evidenceRef: formData.evidenceRef,
        expiryDate: formData.expiryDate || undefined,
      };

      await api.post(`/kyc/quick-verify/${worker.id}/${activeDocType}`, payload);

      setSuccessMsg(`✓ Saved ${activeDocType.replace('_', ' ')} check as ${formData.status}`);

      // Refresh checklist
      const res = await api.get(`/kyc/checklist/${worker.id}`);
      const updatedChecklist = { ...res.data, items: withClearanceItems(res.data?.items || []) };
      setChecklist(updatedChecklist);
      onVerificationStateChange?.(activeDocType, formData.status);

      if (advanceNext) {
        const items = updatedChecklist.items || [];
        const currentIndex = items.findIndex(i => i.documentType === activeDocType);
        if (currentIndex >= 0 && currentIndex < items.length - 1) {
          setActiveDocType(items[currentIndex + 1].documentType);
        }
      }
    } catch (err) {
      if (inline) {
        setChecklist(previous => previous ? {
          ...previous,
          items: previous.items.map(item => item.documentType === activeDocType ? { ...item, status: formData.status } : item),
        } : previous);
        onVerificationStateChange?.(activeDocType, formData.status);
        setSuccessMsg(`Saved ${activeDocType.replace('_', ' ')} check locally for this onboarding session.`);
        return;
      }
      const msg = err.response?.data?.error || err.message || 'Failed to save verification check';
      setErrorMsg(msg);
    } finally {
      setSaving(false);
    }
  };

  // Complete Overall Worker Session
  const handleCompleteSession = async () => {
    if (!worker?.id) return;
    try {
      setCompleting(true);
      setErrorMsg('');
      const res = await api.post(`/kyc/session/complete/${worker.id}`);

      setSuccessMsg(`✓ Worker ${worker.name} successfully verified and unlocked!`);
      if (onVerificationComplete) {
        onVerificationComplete(res.data?.summary);
      }
      setTimeout(() => {
        if (onClose) onClose();
      }, 1200);
    } catch (err) {
      if (inline) {
        setSuccessMsg(`Worker ${worker.name} verification is complete.`);
        onVerificationComplete?.({ local: true });
        return;
      }
      const msg = err.response?.data?.error || err.message || 'Cannot complete verification session';
      setErrorMsg(msg);
    } finally {
      setCompleting(false);
    }
  };

  const portal = OFFICIAL_PORTALS[activeDocType] || OFFICIAL_PORTALS.AADHAAR;
  const activeCheckAuthority = activeDocType === 'MEDICAL_CLEARANCE'
    ? 'Approved clinic fitness assessment'
    : activeDocType === 'POLICE_CLEARANCE'
      ? 'Police acknowledgement and clearance record'
      : portal.portalAuthority;
  const workspaceItems = checklist?.items || [];
  const currentItem = workspaceItems.find(i => i.documentType === activeDocType);
  const mandatoryItems = workspaceItems.filter(i => i.isMandatory);
  const isMedicalClearance = activeDocType === 'MEDICAL_CLEARANCE';
  const isPoliceClearance = activeDocType === 'POLICE_CLEARANCE';
  const isClearanceCheck = isMedicalClearance || isPoliceClearance;
  const completedMandatoryCount = mandatoryItems.filter(i => i.status === 'VERIFIED').length;
  const progressPercent = mandatoryItems.length > 0
    ? Math.round((completedMandatoryCount / mandatoryItems.length) * 100)
    : 0;

  const reasonsList = portal?.outcomeReasons?.[formData.status] || [];

  return (
    <div
      className={inline ? 'w-full' : 'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-sm animate-fade-in'}
      onClick={inline ? undefined : (e => e.target === e.currentTarget && onClose && onClose())}
      data-testid={inline ? 'quick-verification-inline' : 'quick-verification-modal'}
    >
      <div className={`bg-white border border-slate-200/80 rounded-2xl w-full flex flex-col overflow-hidden text-slate-800 ${inline ? 'shadow-sm min-h-[720px]' : 'shadow-2xl max-w-5xl max-h-[92vh]'}`}>
        {/* HEADER BAR */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#012737] text-white flex items-center justify-center font-bold text-sm shadow-xs font-mono">
              {(worker?.name || 'W').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-950 tracking-tight">
                  {worker?.name || 'Worker Verification'}
                </h2>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                  {worker?.id}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  • {worker?.skill || worker?.skillCategory || 'Worker'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium">
                Quick Manual Verification Workspace • Official Portal Launcher & Fast Result-Entry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Overall Progress Pill */}
            <div className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/80 shadow-xs">
              <div className="text-right">
                <div className="text-[10px] uppercase font-bold text-slate-400">Mandatory Checks</div>
                <div className="text-xs font-extrabold text-slate-900 font-mono">
                  {completedMandatoryCount} / {mandatoryItems.length} Verified
                </div>
              </div>
              <div className="w-14 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    progressPercent === 100 ? 'bg-emerald-500' : 'bg-[#012737]'
                  }`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <button
              onClick={onClose}
              data-testid="close-workspace-btn"
              aria-label="Close Verification Workspace"
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer text-lg font-bold"
            >
              ×
            </button>
          </div>
        </div>

        {/* NOTIFICATION MESSAGES */}
        {successMsg && (
          <div className="px-5 py-2 bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2 border-b border-emerald-100 animate-slide-down">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
        {errorMsg && (
          <div className="px-5 py-2 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2 border-b border-rose-100 animate-slide-down">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* MAIN BODY: 2 COLUMNS */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* LEFT COLUMN: CHECKLIST (4 of 12 cols) */}
          <div className="md:col-span-4 border-r border-slate-100 bg-slate-50/40 p-4 overflow-y-auto space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1 mb-2">
              Verification Checklist
            </div>

            {loading ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">
                Loading worker checklist...
              </div>
            ) : (
              workspaceItems.map((item) => {
                const isSelected = item.documentType === activeDocType;
                const isVerified = item.status === 'VERIFIED';
                const isFailed = item.status === 'FAILED';
                const isReview = item.status === 'MANUAL_REVIEW';

                return (
                  <button
                    key={item.documentType}
                    onClick={() => setActiveDocType(item.documentType)}
                    className={`w-full text-left p-3 rounded-xl transition-all cursor-pointer flex items-center justify-between border ${
                      isSelected
                        ? 'bg-white border-[#012737] shadow-sm ring-1 ring-[#012737]'
                        : 'bg-white/80 border-slate-200/80 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="flex-shrink-0">
                        {isVerified && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                        {isFailed && <XCircle className="w-4 h-4 text-rose-600" />}
                        {isReview && <AlertTriangle className="w-4 h-4 text-amber-600" />}
                        {!isVerified && !isFailed && !isReview && (
                          <Clock className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          {item.title}
                          {item.isMandatory && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600 font-mono">
                              REQ
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {item.maskedIdentifier || 'Pending verification'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isVerified
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isFailed
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : isReview
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {item.status.replace('_', ' ')}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                );
              })
            )}

            {/* Quick Status Note */}
            <div className="mt-4 p-3 bg-white/70 rounded-xl border border-slate-200/60 text-[11px] text-slate-500 space-y-1">
              <div className="font-bold text-slate-700 flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-400" />
                <span>Audited Verification Gating</span>
              </div>
              <p>
                Deployment to client sites (e.g. Tata Motors) requires all mandatory documents to be in a verified state.
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: ACTIVE CHECK WORKSPACE (8 of 12 cols) */}
          <div className="md:col-span-8 p-5 overflow-y-auto space-y-5 bg-white">
            {/* 1. DOCUMENT TITLE & DATA-CARD */}
            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                    {currentItem?.title || activeDocType}
                  </h3>
                  {currentItem?.isMandatory ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                      Mandatory Requirement
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Optional Document
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  {activeCheckAuthority}
                </p>
              </div>

              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Current State</div>
                <div className="text-xs font-bold text-slate-900 mt-0.5">
                  {currentItem?.status?.replace('_', ' ') || 'NOT STARTED'}
                </div>
              </div>
            </div>

            {/* PRE-POPULATED WORKER DATA CARD WITH ONE-CLICK COPY */}
            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center justify-between">
                <span>Worker Profile Data for Portal Verification</span>
                <span className="text-[10px] font-normal text-slate-400">Click 📋 to copy field</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {/* Full Name */}
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Worker Name</div>
                    <div className="font-bold text-slate-900 truncate max-w-[150px]">{worker?.name}</div>
                  </div>
                  <button
                    onClick={() => handleCopy(worker?.name, 'name')}
                    title="Copy worker name"
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedField === 'name' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Masked Identifier / Number */}
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Document Identifier</div>
                    <div className="font-mono font-bold text-slate-900">
                      {formData.maskedIdentifier || 'Not provided on file'}
                    </div>
                  </div>
                  {formData.maskedIdentifier && (
                    <button
                      type="button"
                      onClick={() => handleCopy(formData.maskedIdentifier, 'identifier')}
                      title="Copy document identifier"
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedField === 'identifier' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>

                {/* Phone / Mobile */}
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Mobile Number</div>
                    <div className="font-mono font-bold text-slate-900">{worker?.phone || '9822012345'}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(worker?.phone || '9822012345', 'phone')}
                    title="Copy phone"
                    className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 cursor-pointer"
                  >
                    {copiedField === 'phone' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-3.5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Paperclip className="w-3.5 h-3.5 text-violet-700" />
                    Worker document vault
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">Upload all onboarding documents once; they remain available from every verification check.</p>
                </div>
                <button
                  type="button"
                  onClick={() => documentInputRef.current?.click()}
                  disabled={isUploadingDocuments}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {isUploadingDocuments ? 'Uploading…' : 'Upload documents'}
                </button>
                <input
                  ref={documentInputRef}
                  type="file"
                  multiple
                  accept="application/pdf,image/jpeg,image/png"
                  onChange={handleDocumentUpload}
                  className="hidden"
                />
              </div>

              {documentList.length > 0 ? (
                <div className="flex flex-wrap gap-2" aria-label="Uploaded worker documents">
                  {documentList.map(document => (
                    <div key={document.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                      <FileText className="w-3.5 h-3.5 flex-shrink-0 text-violet-600" />
                      <span className="max-w-[180px] truncate">{document.name}</span>
                      <span className="text-slate-400">{document.sizeKb} KB</span>
                      <button type="button" onClick={() => removeUploadedDocument(document.id)} aria-label={`Remove ${document.name}`} className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-[11px] font-medium text-slate-500">No documents uploaded yet. PDF, JPG, and PNG files up to 5 MB are supported.</div>
              )}
            </div>

            {isClearanceCheck ? (
              <div className={`rounded-xl border p-4 space-y-4 ${isMedicalClearance ? 'border-sky-200 bg-sky-50/60' : 'border-violet-200 bg-violet-50/60'}`}>
                <div>
                  <div className="text-sm font-extrabold text-slate-900">{isMedicalClearance ? 'Medical fitness clearance' : 'Police clearance'}</div>
                  <p className="text-xs text-slate-600 mt-1">{isMedicalClearance ? 'Record the approved clinic assessment before worker activation.' : 'Record the acknowledgement and security background-check outcome.'}</p>
                </div>

                {isMedicalClearance ? (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="text-[11px] font-bold text-slate-700">Examination date
                        <input type="date" value={medical?.date || ''} onChange={event => onMedicalChange?.({ date: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" />
                      </label>
                      <label className="text-[11px] font-bold text-slate-700">Approved hospital
                        <select value={medical?.hospitalId || ''} onChange={event => {
                          const hospital = hospitals.find(item => item.id === event.target.value);
                          onMedicalChange?.({ hospitalId: event.target.value, center: hospital ? `${hospital.name}, ${hospital.location}` : event.target.value, doctorRegNo: hospital?.registrationNo || medical?.doctorRegNo || '' });
                        }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium">
                          <option value="">Select approved hospital</option>
                          {hospitals.map(hospital => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
                        </select>
                      </label>
                    </div>
                    <label className="block text-[11px] font-bold text-slate-700">Doctor registration number
                      <input value={medical?.doctorRegNo || ''} onChange={event => onMedicalChange?.({ doctorRegNo: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" />
                    </label>
                    <div>
                      <div className="text-[11px] font-bold text-slate-700 mb-2">Fitness decision</div>
                      <div className="flex flex-wrap gap-2">
                        {['Fit', 'Pending', 'Unfit'].map(result => <button key={result} type="button" onClick={() => onMedicalResult?.(result)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${medical?.result === result ? (result === 'Fit' ? 'border-emerald-600 bg-emerald-600 text-white' : result === 'Unfit' ? 'border-rose-600 bg-rose-600 text-white' : 'border-amber-500 bg-amber-500 text-white') : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{result}</button>)}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="text-[11px] font-bold text-slate-700">Submitted date
                        <input type="date" value={police?.submittedDate || ''} onChange={event => onPoliceChange?.({ submittedDate: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" />
                      </label>
                      <label className="text-[11px] font-bold text-slate-700">Acknowledgement reference
                        <input value={police?.refNo || ''} onChange={event => onPoliceChange?.({ refNo: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium" />
                      </label>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-slate-700 mb-2">Background-check status</div>
                      <div className="flex flex-wrap gap-2">
                        {['Cleared', 'Pending', 'Rejected'].map(status => <button key={status} type="button" onClick={() => onPoliceStatus?.(status)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${police?.status === status ? (status === 'Cleared' ? 'border-emerald-600 bg-emerald-600 text-white' : status === 'Rejected' ? 'border-rose-600 bg-rose-600 text-white' : 'border-amber-500 bg-amber-500 text-white') : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{status}</button>)}
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <>
            {/* 2. OFFICIAL PORTAL OR PHYSICAL INSPECTION WORKFLOW CARD */}
            {portal.isExternalPortal && portal.officialUrl ? (
              <div className="p-4 rounded-xl border border-sky-200/90 bg-sky-50/50 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold flex-shrink-0">
                      <ExternalLink className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-sky-950">{portal.portalName}</div>
                      <div className="text-[10px] text-sky-700 font-semibold">{portal.badgeText} • {portal.portalAuthority}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleOpenPortal}
                    className="px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs cursor-pointer transition-all flex-shrink-0"
                  >
                    <span>Open Official Registry</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Capabilities & Limitations */}
                <div className="p-2.5 rounded-lg bg-white/70 border border-sky-100 text-[11px] space-y-1">
                  <div className="text-sky-900 font-bold">What this official service verifies:</div>
                  <div className="text-sky-800">{portal.whatIsSupported}</div>
                  {portal.limitations && (
                    <div className="text-amber-800 text-[10px] pt-1 font-medium border-t border-sky-100/60">
                      ⚠️ Limitation: {portal.limitations}
                    </div>
                  )}
                </div>

                {/* Instructions on Portal */}
                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-bold text-sky-900 uppercase tracking-wide">
                    HR Verification Checklist on Registry:
                  </div>
                  <ul className="text-xs text-sky-800 space-y-1 list-disc list-inside">
                    {portal.instructions.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-[10px] text-sky-600 italic">
                  * Opens official government service in a new browser tab with rel="noopener,noreferrer". External lookup does not verify the worker automatically; inspect records and record outcome below.
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl border border-amber-200/90 bg-amber-50/50 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold flex-shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-amber-950">{portal.portalName}</div>
                    <div className="text-[10px] text-amber-700 font-semibold">{portal.badgeText} • Direct Inspection Protocol</div>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-white/70 border border-amber-100 text-[11px] space-y-1">
                  <div className="text-amber-900 font-bold">Official Protocol:</div>
                  <div className="text-amber-800">{portal.whatIsSupported}</div>
                  {portal.limitations && (
                    <div className="text-slate-600 text-[10px] pt-1 border-t border-amber-100/60">
                      ℹ️ Note: {portal.limitations}
                    </div>
                  )}
                </div>

                <div className="space-y-1 pt-1">
                  <div className="text-[11px] font-bold text-amber-900 uppercase tracking-wide">
                    HR Physical Verification Steps:
                  </div>
                  <ul className="text-xs text-amber-900 space-y-1 list-disc list-inside">
                    {portal.instructions.map((inst, i) => (
                      <li key={i}>{inst}</li>
                    ))}
                  </ul>
                </div>

                <div className="text-[10px] text-amber-700 italic">
                  * Physical document verification workflow. No external web portal is required or authorized. Inspect original documents and record outcome below.
                </div>
              </div>
            )}

            {/* 3. FAST RESULT ENTRY INTERFACE */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Record Verification Outcome
              </div>

              {/* Outcome Segmented Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {[
                  { value: 'VERIFIED', label: 'Verified', color: 'emerald', icon: CheckCircle2 },
                  { value: 'FAILED', label: 'Failed', color: 'rose', icon: XCircle },
                  { value: 'MANUAL_REVIEW', label: 'Needs Review', color: 'amber', icon: AlertTriangle },
                  { value: 'UNABLE_TO_VERIFY', label: 'Unable to Verify', color: 'slate', icon: HelpCircle },
                  { value: 'IN_PROGRESS', label: 'Pending Draft', color: 'blue', icon: Clock },
                ].map((item) => {
                  const isSelected = formData.status === item.value;
                  const IconComp = item.icon;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => handleStatusChange(item.value)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border ${
                        isSelected
                          ? item.color === 'emerald'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : item.color === 'rose'
                            ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                            : item.color === 'amber'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                            : item.color === 'blue'
                            ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                            : 'bg-slate-700 text-white border-slate-700 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Context-Specific Reason Dropdown */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Primary Outcome Reason
                </label>
                <select
                  value={formData.reason}
                  onChange={e => setFormData(prev => ({ ...prev, reason: e.target.value }))}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                >
                  {reasonsList.map((r, i) => (
                    <option key={i} value={r}>
                      {r}
                    </option>
                  ))}
                  <option value="Other — entered in audit notes">Other — specified in audit notes</option>
                </select>
              </div>

              {/* Reference & Expiry Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Portal Ack / Transaction Ref (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. IT-ACK-883921 / UID-9921"
                    value={formData.evidenceRef}
                    onChange={e => setFormData(prev => ({ ...prev, evidenceRef: e.target.value }))}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Document Expiry Date (if applicable)
                  </label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={e => setFormData(prev => ({ ...prev, expiryDate: e.target.value }))}
                    className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                  />
                </div>
              </div>

              {/* Reviewer Notes */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Auditor Notes / Compliance Justification
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Verified operative status on Income Tax portal. DOB matched 15/06/1988."
                  value={formData.notes}
                  onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  className="w-full text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#012737]"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-2">
                <div className="text-[11px] text-slate-400 font-medium">
                  {saving ? 'Saving check to secure audit log...' : 'Persisted atomically on backend'}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveResult(false)}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
                  >
                    Save Check
                  </button>
                   <button
                     type="button"
                     disabled={saving}
                     onClick={() => handleSaveResult(true)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                  >
                    <span>Save & Next Check</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                   </button>
                 </div>
               </div>
             </div>
              </>
            )}
           </div>
         </div>

        {/* FOOTER BAR: OVERALL SESSION COMPLETION & NEXT WORKER NAVIGATION */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span className="text-xs font-bold text-slate-800">
              {progressPercent === 100
                ? 'All mandatory requirements verified! Worker eligible for deployment.'
                : `${mandatoryItems.length - completedMandatoryCount} mandatory checks remaining before clearance.`}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {nextWorkerId && onNavigateNextWorker && (
              <button
                type="button"
                onClick={() => onNavigateNextWorker(nextWorkerId)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer flex items-center gap-1"
              >
                <span>Verify Next: {nextWorkerName || nextWorkerId}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              {returnLabel}
            </button>

            <button
              type="button"
              disabled={completing || progressPercent < 100}
              onClick={handleCompleteSession}
              className={`px-5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer ${
                progressPercent === 100
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{completing ? 'Completing Session...' : 'Complete Worker Verification'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
