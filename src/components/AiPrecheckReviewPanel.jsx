import React, { useState, useEffect } from 'react';
import api from '../api/client';
import {
  Bot,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Upload,
  Building2,
  ShieldAlert,
  FileCheck2,
  FileText,
  Edit2,
  ChevronDown,
  ChevronUp,
  AlertOctagon,
  ArrowRight,
  ShieldCheck,
  Check,
  X
} from 'lucide-react';

export default function AiPrecheckReviewPanel({
  worker,
  docType,
  onAcceptPrecheck,
  onEscalate
}) {
  const [precheck, setPrecheck] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);

  // Field editing state
  const [editingFieldKey, setEditingFieldKey] = useState(null);
  const [editingFieldValue, setEditingFieldValue] = useState('');

  // Upload modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [pasteOcrText, setPasteOcrText] = useState('');

  // Normalize document type for precheck API
  const normalizedDocType =
    docType === 'MEDICAL_FITNESS' ? 'MEDICAL' :
    docType === 'POLICE_VERIFICATION_CERT' ? 'POLICE_VERIFICATION' :
    docType;

  const fetchPrecheck = async () => {
    if (!worker?.id || !normalizedDocType) return;
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await api.get(`/ai/precheck/${worker.id}/${normalizedDocType}`);
      if (res.data) {
        setPrecheck(res.data);
      } else {
        setPrecheck(null);
      }
    } catch (err) {
      // 404 is normal if no pre-check uploaded yet
      if (err.response?.status !== 404) {
        console.warn('Pre-check fetch error:', err);
      }
      setPrecheck(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrecheck();
  }, [worker?.id, normalizedDocType]);

  // Handle uploading document for AI pre-check
  const handleUploadPrecheck = async (e) => {
    e?.preventDefault();
    if (!selectedFile && !pasteOcrText.trim()) {
      setErrorMsg('Please select a file or paste text to run AI pre-check.');
      return;
    }

    try {
      setActionLoading(true);
      setErrorMsg('');

      let res;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('document', selectedFile);
        if (pasteOcrText.trim()) {
          formData.append('textContent', pasteOcrText);
        }
        res = await api.post(`/ai/precheck/upload/${worker.id}/${normalizedDocType}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post(`/ai/precheck/upload/${worker.id}/${normalizedDocType}`, {
          textContent: pasteOcrText,
        });
      }

      setPrecheck(res.data.record);
      setSuccessMsg('AI Pre-Check analysis completed successfully!');
      setShowUploadModal(false);
      setSelectedFile(null);
      setPasteOcrText('');
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error('Upload precheck failed:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to process document through AI pre-check.');
    } finally {
      setActionLoading(false);
    }
  };

  // Re-run precheck
  const handleRerun = async () => {
    if (!precheck?.id) return;
    try {
      setActionLoading(true);
      setErrorMsg('');
      const res = await api.post(`/ai/precheck/${precheck.id}/re-run`);
      setPrecheck(res.data.record);
      setSuccessMsg('Re-analyzed document successfully.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Re-run error:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to re-run pre-check.');
    } finally {
      setActionLoading(false);
    }
  };

  // Human review decision
  const handleRecordReview = async (decision, notes = '', correctedFields = null) => {
    if (!precheck?.id) return;
    try {
      setActionLoading(true);
      const res = await api.post(`/ai/precheck/${precheck.id}/review`, {
        decision,
        notes,
        correctedFields,
      });
      setPrecheck(res.data.record);
      setSuccessMsg(`Pre-check marked as: ${decision}`);
      setTimeout(() => setSuccessMsg(''), 3000);

      if (decision === 'ACCEPTED' && onAcceptPrecheck) {
        const extracted = precheck.extractedFields?.fields || {};
        onAcceptPrecheck({
          identifier:
            extracted.certificateNumber?.value ||
            extracted.applicationTokenNumber?.value ||
            extracted.doctorRegistrationNo?.value || '',
          notes: `[AI Pre-Check Verified] Center: ${extracted.issuingHospitalName?.value || extracted.issuingAuthority?.value || 'N/A'}. Worker match: ${Math.round((precheck.profileMatchScore || 0) * 100)}%. ${notes}`,
          evidenceRef: precheck.fileName || `AI-Precheck-${precheck.id}`,
          expiryDate: extracted.validityDate?.value || extracted.expiryDate?.value || '',
        });
      }

      if (decision === 'ESCALATED' && onEscalate) {
        onEscalate('Escalated from AI pre-check finding');
      }
    } catch (err) {
      console.error('Review record error:', err);
      setErrorMsg(err.response?.data?.error || 'Failed to save review decision.');
    } finally {
      setActionLoading(false);
    }
  };

  // Save corrected field
  const handleSaveFieldCorrection = () => {
    if (!editingFieldKey || !precheck) return;
    const currentFields = { ...(precheck.extractedFields?.fields || {}) };
    currentFields[editingFieldKey] = {
      ...(currentFields[editingFieldKey] || {}),
      value: editingFieldValue,
      isCorrectedByHuman: true,
    };

    handleRecordReview('CORRECTED', `Field ${editingFieldKey} corrected by operator`, {
      [editingFieldKey]: editingFieldValue,
    });
    setEditingFieldKey(null);
    setEditingFieldValue('');
  };

  const extractedFields = precheck?.extractedFields?.fields || {};
  const findings = precheck?.findings || [];
  const criticalFindings = findings.filter(f => f.severity === 'CRITICAL');
  const warningFindings = findings.filter(f => f.severity === 'WARNING');
  const isAckNotClearance = findings.some(f => f.code === 'ACKNOWLEDGEMENT_NOT_CLEARANCE');
  const isUnapprovedHospital = findings.some(f => f.code === 'UNAPPROVED_HOSPITAL_FACILITY');
  const isDuplicate = precheck?.isDuplicateUpload;

  return (
    <div className="rounded-xl border border-indigo-200/90 bg-indigo-50/30 overflow-hidden shadow-xs transition-all">
      {/* HEADER BAR */}
      <div className="p-3.5 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold tracking-tight">AI Operations Pre-Check</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                Advisory Assistant
              </span>
            </div>
            <p className="text-[10px] text-indigo-300">
              Deterministic OCR Extraction & Compliance Cross-Check • Human Verification Gated
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {precheck && (
            <button
              type="button"
              onClick={handleRerun}
              disabled={actionLoading}
              title="Re-run AI extraction"
              className="p-1.5 text-indigo-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer text-xs flex items-center gap-1"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${actionLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline text-[11px]">Re-run</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{precheck ? 'Upload New File' : 'Run Pre-Check'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 text-indigo-300 hover:text-white rounded-lg hover:bg-white/10"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* FEEDBACK MESSAGES */}
      {successMsg && (
        <div className="px-4 py-2 bg-emerald-50 text-emerald-800 text-xs font-semibold flex items-center gap-2 border-b border-emerald-100">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="px-4 py-2 bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-2 border-b border-rose-100">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* EXPANDED CONTENT BODY */}
      {isExpanded && (
        <div className="p-4 space-y-3.5">
          {loading ? (
            <div className="py-8 text-center text-xs text-indigo-700/70 flex items-center justify-center gap-2">
              <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Scanning document database for pre-check extractions...</span>
            </div>
          ) : !precheck ? (
            /* EMPTY STATE: NO PRE-CHECK YET */
            <div className="p-4 rounded-xl border border-dashed border-indigo-200 bg-white/70 text-center space-y-2.5">
              <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 mx-auto flex items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-800">
                  No AI Pre-Check Record for {docType.replace(/_/g, ' ')}
                </div>
                <p className="text-[11px] text-slate-500 max-w-md mx-auto mt-0.5">
                  Upload a scanned copy (Form 33 Medical, Police PCC, etc.) or paste document text to automatically extract fields, verify accredited hospitals, and check for duplicate files.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="px-3.5 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Document for AI Pre-Check</span>
              </button>
            </div>
          ) : (
            /* ACTIVE PRE-CHECK ANALYSIS CARD */
            <div className="space-y-3.5">
              {/* TOP SUMMARY STRIP: Status & Scores */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 bg-white rounded-xl border border-indigo-100 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Analysis Status:</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                      precheck.processingStatus === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : precheck.processingStatus === 'NEEDS_ATTENTION'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    {precheck.processingStatus.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    • {precheck.fileName}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  {/* Confidence */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Confidence:</span>
                    <span className="font-extrabold text-indigo-900 font-mono">
                      {Math.round((precheck.overallConfidenceScore || 0) * 100)}%
                    </span>
                  </div>

                  {/* Profile Match */}
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Name Match:</span>
                    <span
                      className={`font-extrabold font-mono ${
                        (precheck.nameMatchConfidence || 0) >= 0.8
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {Math.round((precheck.nameMatchConfidence || 0) * 100)}%
                    </span>
                  </div>

                  {/* Human Decision Badge */}
                  {precheck.humanReviewDecision && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-900 text-white">
                      Review: {precheck.humanReviewDecision.decision}
                    </span>
                  )}
                </div>
              </div>

              {/* CRITICAL WARNING BANNERS */}
              {isAckNotClearance && (
                <div className="p-3 bg-rose-50 border-l-4 border-rose-600 rounded-r-xl text-rose-900 text-xs space-y-1 animate-pulse">
                  <div className="font-bold flex items-center gap-1.5 text-rose-800">
                    <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>CRITICAL: Application Token Slip Detected (Not Clearance)</span>
                  </div>
                  <p className="text-[11px] text-rose-700">
                    This document is an application token or inquiry acknowledgement slip, NOT an official Police Clearance Certificate. Factory gate passes cannot be authorized on token receipts.
                  </p>
                </div>
              )}

              {isDuplicate && (
                <div className="p-3 bg-rose-50 border-l-4 border-rose-600 rounded-r-xl text-rose-900 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-rose-800">
                    <AlertOctagon className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>DUPLICATE DOCUMENT DETECTED: File Hash Matches Other Worker</span>
                  </div>
                  <p className="text-[11px] text-rose-700">
                    This exact file was previously submitted for candidate {precheck.duplicateWorkerId || 'another worker'}. Verify physical originals to prevent credential recycling.
                  </p>
                </div>
              )}

              {isUnapprovedHospital && (
                <div className="p-3 bg-amber-50 border-l-4 border-amber-600 rounded-r-xl text-amber-900 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-amber-800">
                    <Building2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Unapproved Clinic / Medical Center</span>
                  </div>
                  <p className="text-[11px] text-amber-700">
                    This medical certificate was issued by an unlisted medical facility. Company policy requires Form 33 examination at accredited panel hospitals (e.g. ABMH Pune, Lokmanya, ESIC).
                  </p>
                </div>
              )}

              {precheck.isHospitalApproved && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold">
                    Accredited Industrial Medical Center Verified in Sonali Approved Hospital Registry
                  </span>
                </div>
              )}

              {/* EXTRACTED FIELDS MATRIX */}
              <div className="bg-white rounded-xl border border-indigo-100 p-3 space-y-2">
                <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                  Extracted Document Fields (Click to Edit)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  {/* Worker Name */}
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Worker Name</div>
                    <div className="font-bold text-slate-900 truncate">
                      {extractedFields.workerName?.value || '—'}
                    </div>
                    {extractedFields.workerName?.confidence && (
                      <span className="text-[9px] text-slate-400 font-mono">
                        Conf: {Math.round(extractedFields.workerName.confidence * 100)}%
                      </span>
                    )}
                  </div>

                  {/* Certificate / Token Number */}
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">
                      {extractedFields.applicationTokenNumber ? 'Token Number' : 'Certificate Number'}
                    </div>
                    <div className="font-mono font-bold text-slate-900 truncate">
                      {extractedFields.certificateNumber?.value ||
                        extractedFields.applicationTokenNumber?.value ||
                        '—'}
                    </div>
                  </div>

                  {/* Hospital / Authority */}
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Issuing Authority / Center</div>
                    <div className="font-bold text-slate-900 truncate">
                      {extractedFields.issuingHospitalName?.value ||
                        extractedFields.issuingAuthority?.value ||
                        '—'}
                    </div>
                  </div>

                  {/* Doctor Name & Registration */}
                  {extractedFields.doctorRegistrationNo && (
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                      <div className="text-[9px] font-bold text-slate-400 uppercase">Surgeon Reg No</div>
                      <div className="font-mono font-bold text-slate-900 truncate">
                        {extractedFields.doctorRegistrationNo.value}
                      </div>
                    </div>
                  )}

                  {/* Examination / Issue Date */}
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Issue / Exam Date</div>
                    <div className="font-mono font-bold text-slate-900">
                      {extractedFields.examinationDate?.value ||
                        extractedFields.issueDate?.value ||
                        '—'}
                    </div>
                  </div>

                  {/* Validity / Expiry Date */}
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/80">
                    <div className="text-[9px] font-bold text-slate-400 uppercase">Valid Until</div>
                    <div className="font-mono font-bold text-slate-900">
                      {extractedFields.expiryDate?.value ||
                        extractedFields.validityDate?.value ||
                        'Not Specified (Default 12m)'}
                    </div>
                  </div>
                </div>

                {/* Text excerpt preview */}
                {precheck.ocrExtractedTextPreview && (
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200/60 text-[10px] text-slate-600 font-mono space-y-0.5">
                    <div className="text-[9px] text-slate-400 font-bold uppercase">OCR Text Snippet</div>
                    <p className="line-clamp-2">{precheck.ocrExtractedTextPreview}</p>
                  </div>
                )}
              </div>

              {/* HUMAN OPERATOR ACTION BAR */}
              <div className="p-3 bg-white rounded-xl border border-indigo-100 flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-xs text-slate-500 font-medium">
                  Reviewer Decision Required:
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* 1. Accept Pre-Check Data */}
                  <button
                    type="button"
                    onClick={() => handleRecordReview('ACCEPTED', 'Accepted extracted data for manual verification')}
                    disabled={actionLoading || isAckNotClearance || isDuplicate}
                    title={
                      isAckNotClearance
                        ? 'Cannot accept token receipt as clearance'
                        : isDuplicate
                        ? 'Cannot accept duplicate document'
                        : 'Populate manual form with pre-check data'
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                      isAckNotClearance || isDuplicate
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept Pre-Check Data</span>
                  </button>

                  {/* 2. Request Replacement */}
                  <button
                    type="button"
                    onClick={() => handleRecordReview('REPLACEMENT_REQUESTED', 'Supervisor requested to submit fresh document')}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Request Replacement</span>
                  </button>

                  {/* 3. Escalate */}
                  <button
                    type="button"
                    onClick={() => handleRecordReview('ESCALATED', 'Escalated to Senior HR / Compliance Officer')}
                    disabled={actionLoading}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Escalate</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* UPLOAD / OCR TEXT MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden animate-scale-up">
            <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-4 h-4 text-indigo-400" />
                <span className="text-sm font-bold">Run AI Document Pre-Check</span>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUploadPrecheck} className="p-5 space-y-4">
              <div className="text-xs text-slate-600 font-medium">
                Upload a document file (PDF, PNG, JPG) or paste OCR text for{' '}
                <strong className="text-slate-900">{worker?.name}</strong> (
                {docType.replace(/_/g, ' ')}).
              </div>

              {/* File upload input */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 uppercase">
                  Select Document File (Max 10MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer border border-slate-200 rounded-xl p-1"
                />
              </div>

              {/* Paste OCR text textarea */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700 uppercase">
                  Or Paste Document Text Directly
                </label>
                <textarea
                  rows={4}
                  value={pasteOcrText}
                  onChange={(e) => setPasteOcrText(e.target.value)}
                  placeholder="Paste OCR text, Form 33 lines, or police certificate details here..."
                  className="w-full text-xs font-mono p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || (!selectedFile && !pasteOcrText.trim())}
                  className="px-4 py-2 bg-indigo-700 hover:bg-indigo-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {actionLoading ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>Run Pre-Check</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
