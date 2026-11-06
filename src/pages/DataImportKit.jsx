import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  RefreshCw,
  Layers,
  ArrowRight,
  Database,
  ShieldAlert,
} from 'lucide-react';

const IMPORT_TYPES = [
  { key: 'clients_and_sites', label: 'Clients & Sites', desc: 'Client master, GSTINs, billing addresses, and operational shopfloor sites.' },
  { key: 'workers', label: 'Workers Registry', desc: 'Worker code, full name, daily wage, skill category, phone, and Aadhaar.' },
  { key: 'rate_cards', label: 'Contract Rate Cards', desc: 'Client-wise skill billing rates, overtime multipliers, and effective dates.' },
  { key: 'purchase_orders', label: 'Purchase Orders', desc: 'Active client PO numbers, valid dates, headcount caps, and total sanctioned values.' },
  { key: 'opening_advances', label: 'Opening Advances', desc: 'Pre-existing salary advance balances carried forward for monthly recovery.' },
  { key: 'opening_invoices', label: 'Opening Invoices', desc: 'Unpaid and partially paid legacy invoices with remaining balances due.' },
  { key: 'opening_leave_balances', label: 'Opening Leave Balances', desc: 'Opening casual, sick, and earned leave balances per worker.' },
  { key: 'past_attendance', label: 'Past Attendance Muster', desc: 'Historical attendance records, overtime hours, and shift history.' },
];

export default function DataImportKit({ onNavigate }) {
  const { showToast } = useToast();
  const [selectedType, setSelectedType] = useState('workers');
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [preview, setPreview] = useState(null);
  const [validating, setValidating] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [rollingBackId, setRollingBackId] = useState(null);
  const [pastBatches, setPastBatches] = useState([]);

  const downloadTemplate = (typeKey) => {
    const base = api.defaults.baseURL || '/api';
    window.open(`${base}/import/templates/${typeKey}`, '_blank');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      setFileContent(String(text));
      setPreview(null);
    };
    reader.readAsText(file);
  };

  const handleDryRunPreview = async () => {
    if (!fileContent.trim()) {
      showToast({ title: 'Validation', message: 'Please select or paste a CSV file to validate.', type: 'error' });
      return;
    }
    try {
      setValidating(true);
      const res = await api.post('/import/preview', {
        entityType: selectedType.toUpperCase(),
        fileContent,
      });
      setPreview(res.data);
      if (res.data.errorCount === 0) {
        showToast({ title: 'Dry-Run Valid', message: `All ${res.data.validCount} rows passed validation. Ready to commit.`, type: 'success' });
      } else {
        showToast({ title: 'Validation Errors', message: `Found ${res.data.errorCount} row-level issues. Please correct before committing.`, type: 'warning' });
      }
    } catch (err) {
      console.error('Validation preview failed', err);
      showToast({ title: 'Preview Error', message: err.response?.data?.error || 'Failed to parse file.', type: 'error' });
    } finally {
      setValidating(false);
    }
  };

  const handleCommit = async () => {
    if (!preview || !preview.canCommit) return;
    try {
      setCommitting(true);
      const res = await api.post('/import/execute', {
        entityType: selectedType.toUpperCase(),
        rows: preview.previewRows,
        fileName: fileName || `${selectedType}_import.csv`,
      });
      showToast({ title: 'Import Succeeded', message: res.data.message || 'Records committed to database.', type: 'success' });
      setPreview(null);
      setFileContent('');
      setFileName('');
    } catch (err) {
      console.error('Commit failed', err);
      showToast({ title: 'Import Failed', message: err.response?.data?.error || 'Failed to insert records.', type: 'error' });
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold mb-1">
            <Database className="w-3.5 h-3.5 text-emerald-600" />
            Go-Live Data Migration Suite
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Real Data Import Kit & Batch Rollback
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Bulk migrate clients, workers, rate cards, POs, and opening balances with dry-run validation
          </p>
        </div>
      </div>

      {/* Select Migration Dataset */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
          Step 1: Choose Dataset & Download Verified Template
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {IMPORT_TYPES.map((t) => {
            const isSelected = selectedType === t.key;
            return (
              <div
                key={t.key}
                onClick={() => { setSelectedType(t.key); setPreview(null); }}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#012737] text-white border-[#012737] shadow-sm'
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <div>
                  <div className="font-extrabold text-xs">{t.label}</div>
                  <div className={`text-[11px] mt-1 line-clamp-2 ${isSelected ? 'text-white/70' : 'text-slate-400'}`}>
                    {t.desc}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); downloadTemplate(t.key); }}
                  className={`mt-3 py-1 px-2.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition-all ${
                    isSelected
                      ? 'bg-white/20 hover:bg-white/30 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <Download className="w-3 h-3" />
                  <span>Get Template CSV</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload and Dry-Run Validation */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
          Step 2: Upload CSV & Execute Dry-Run Validation
        </h2>

        <div className="flex flex-col sm:flex-row items-center gap-4">
          <label className="flex-1 w-full p-6 border-2 border-dashed border-slate-300 rounded-2xl hover:border-[var(--color-primary)] hover:bg-slate-50/50 transition-all flex flex-col items-center justify-center cursor-pointer text-center">
            <Upload className="w-8 h-8 text-slate-400 mb-2" />
            <span className="text-xs font-bold text-slate-800">
              {fileName ? `Selected: ${fileName}` : 'Click to Browse or Drag CSV File Here'}
            </span>
            <span className="text-[10px] text-slate-400 mt-0.5">Supports standard UTF-8 CSV exports from Excel</span>
            <input type="file" accept=".csv" onChange={handleFileUpload} className="hidden" />
          </label>

          <div className="w-full sm:w-auto flex sm:flex-col gap-2">
            <button
              onClick={handleDryRunPreview}
              disabled={validating || !fileContent}
              className="flex-1 sm:flex-none px-5 py-3 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold hover:bg-[#011e2a] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${validating ? 'animate-spin' : ''}`} />
              <span>{validating ? 'Validating...' : 'Dry-Run Test'}</span>
            </button>
          </div>
        </div>

        {/* Or Paste Raw CSV text */}
        <div>
          <button
            onClick={() => setFileContent(fileContent ? '' : 'WorkerCode,FullName,DailyWage,SkillCategory,Phone\nEMP-801,Sanjay Kadam,650,SKILLED,9822123456\nEMP-802,Sunita More,550,SEMI_SKILLED,9822987654')}
            className="text-[11px] text-[var(--color-primary)] font-bold hover:underline mb-1 cursor-pointer"
          >
            {fileContent ? 'Clear text box' : '+ Or paste sample CSV rows directly'}
          </button>
          {fileContent && (
            <textarea
              rows={4}
              value={fileContent}
              onChange={(e) => { setFileContent(e.target.value); setPreview(null); }}
              placeholder="Paste comma-separated rows here..."
              className="w-full p-3 rounded-xl border border-slate-200 text-xs font-mono bg-slate-50 focus:outline-none focus:border-[var(--color-primary)]"
            />
          )}
        </div>
      </div>

      {/* Validation Results & Preview */}
      {preview && (
        <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                {preview.canCommit ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                )}
                Dry-Run Validation Report: {preview.totalRows} Rows Evaluated
              </h2>
              <div className="text-xs text-slate-500 mt-0.5">
                <span className="text-emerald-700 font-bold">{preview.validCount} valid</span> •{' '}
                <span className="text-rose-700 font-bold">{preview.errorCount} errors</span>
              </div>
            </div>

            <button
              onClick={handleCommit}
              disabled={!preview.canCommit || committing}
              className={`px-5 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-xs cursor-pointer ${
                preview.canCommit
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{committing ? 'Committing...' : 'Commit Validated Batch'}</span>
            </button>
          </div>

          {/* Error List if any */}
          {preview.errors && preview.errors.length > 0 && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2">
              <div className="text-xs font-bold text-rose-800 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                Row-Level Validation Errors Detected:
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {preview.errors.map((e, idx) => (
                  <div key={idx} className="text-[11px] text-rose-700 font-mono">
                    Row {e.row}: [{e.field}] {e.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sample Valid Rows Preview Table */}
          {preview.previewRows && preview.previewRows.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                  <tr>
                    <th className="p-2.5">Row Preview</th>
                    <th className="p-2.5">Key Field</th>
                    <th className="p-2.5">Details</th>
                    <th className="p-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.previewRows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/50">
                      <td className="p-2.5 font-mono text-slate-400">#{i + 1}</td>
                      <td className="p-2.5 font-bold text-slate-900">{r.workerCode || r.clientName || 'Item'}</td>
                      <td className="p-2.5 text-slate-600">{r.name || r.siteName || JSON.stringify(r)}</td>
                      <td className="p-2.5 text-right font-bold text-emerald-700">✓ Valid</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
