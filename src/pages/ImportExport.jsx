import React, { useState } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

export default function ImportExport() {
  const { showToast } = useToast();
  const [selectedEntity, setSelectedEntity] = useState('workers');
  const [previewData, setPreviewData] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleSimulateImport = async () => {
    try {
      setIsImporting(true);
      let simulatedRows = [];
      if (selectedEntity === 'workers') {
        simulatedRows = [
          { name: 'Mahesh Jadhav', phone: '9822099999', skillCategory: 'Skilled Welder' },
          { name: 'Kailash Koli', phone: '9822088888', skillCategory: 'Semi-skilled Fitter' },
          { name: 'Invalid Worker Record', phone: '123', skillCategory: '' }, // Error!
        ];
      } else if (selectedEntity === 'clients') {
        simulatedRows = [
          { name: 'Mahindra & Mahindra Ltd', gstin: '27AABCM5678E1Z1' },
          { name: 'Incomplete Client', gstin: '' }, // Error!
        ];
      } else {
        simulatedRows = [
          { itemCode: 'OP-001', openingBalancePaise: 4500000, status: 'Active' },
        ];
      }

      const res = await api.post('/import/preview', {
        entity: selectedEntity,
        rows: simulatedRows,
      });
      setPreviewData(res.data);
      showToast({ title: 'Preview Processed', message: `Parsed ${res.data.validCount} valid rows.`, type: 'info' });
    } catch (err) {
      showToast({ title: 'Preview Failed', message: err.response?.data?.error || 'Failed to process preview', type: 'error' });
    } finally {
      setIsImporting(false);
    }
  };

  const handleExport = async (entity) => {
    try {
      const res = await api.get(`/export/${entity}`);
      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(res.data, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `${entity}_export_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      showToast({ title: 'Export Started', message: `Exporting ${entity} archive.`, type: 'success' });
    } catch (err) {
      showToast({ title: 'Export Failed', message: err.response?.data?.error || 'Export failed', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Data Backup & Excel Upload
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Import & Export Excel</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Upload Excel sheets for workers, client sites, and download full data backups anytime.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* IMPORT CARD */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100/80">
            <div className="w-8 h-8 rounded-full bg-[#012737]/10 text-[#012737] flex items-center justify-center font-black text-xs">
              📥
            </div>
            <div>
              <h2 className="text-sm font-black text-[#012737]">Upload Excel / CSV File</h2>
              <p className="text-[11px] text-slate-400">Add multiple workers or sites at once</p>
            </div>
          </div>
          
          <p className="text-slate-500 text-xs leading-relaxed">
            Upload Excel spreadsheets to quickly add worker lists or previous month data without typing one by one.
          </p>

          <div>
            <label className="block font-bold text-slate-700 mb-1.5">What do you want to import?</label>
            <select
              value={selectedEntity}
              onChange={(e) => { setSelectedEntity(e.target.value); setPreviewData(null); }}
              className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
            >
              <option value="workers">Worker List</option>
              <option value="clients">Client Companies & Sites</option>
              <option value="opening_advances">Worker Advance Balances</option>
              <option value="opening_attendance">Previous Month Attendance</option>
            </select>
          </div>

          <div className="p-5 border-2 border-dashed border-slate-200/80 bg-white/40 rounded-2xl text-center space-y-2">
            <div className="text-slate-400 font-mono text-[11px] font-medium">Choose File (.xlsx, .csv)</div>
            <input type="file" className="text-xs text-slate-500 mx-auto cursor-pointer" />
          </div>

          <button
            onClick={handleSimulateImport}
            disabled={isImporting}
            className="w-full py-3 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full text-xs shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isImporting ? 'Checking File...' : '⚡ Check File & Preview'}
          </button>
        </div>

        {/* EXPORT CARD */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100/80">
            <div className="w-8 h-8 rounded-full bg-[#012737]/10 text-[#012737] flex items-center justify-center font-black text-xs">
              📤
            </div>
            <div>
              <h2 className="text-sm font-black text-[#012737]">Enterprise Data Export & Backups</h2>
              <p className="text-[11px] text-slate-400">Download sanitized datasets for CA audits</p>
            </div>
          </div>
          
          <p className="text-slate-500 text-xs leading-relaxed">
            Download JSON and CSV datasets for external accounting audits, CA tax reviews, or offline archives.
          </p>

          <div className="space-y-2.5 pt-1">
            {[
              { key: 'workers', label: 'Export Workforce & Documents Master' },
              { key: 'quotations', label: 'Export Commercial Quotations History' },
              { key: 'purchase-orders', label: 'Export Purchase Orders & Amendments' },
              { key: 'attendance', label: 'Export Raw Daily Attendance Records' },
              { key: 'clients', label: 'Export Client & Rate Card Directory' },
            ].map(item => (
              <div key={item.key} className="flex justify-between items-center p-3 bg-white/70 hover:bg-white/90 rounded-2xl border border-white/80 shadow-xs transition-all">
                <span className="font-bold text-slate-800 text-xs">{item.label}</span>
                <button
                  onClick={() => handleExport(item.key)}
                  className="px-4 py-1.5 bg-white/80 hover:bg-white border border-slate-200/80 rounded-full font-bold text-[#012737] shadow-xs cursor-pointer text-[11px] transition-all"
                >
                  Download ↓
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Import Pre-flight Review */}
      {previewData && (
        <div className="glass-card p-6 space-y-4 border-emerald-500/20">
          <div className="flex justify-between items-center pb-3 border-b border-slate-100/80">
            <div>
              <h3 className="font-black text-sm text-[#012737]">Pre-Flight Import Results:</h3>
              <p className="text-slate-400 text-[11px]">Audit verification before committing rows to database</p>
            </div>
            <div className="flex gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/80">
                {previewData.validCount} Passed
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200/80">
                {previewData.invalidCount} Rejected
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 overflow-hidden bg-white/50">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#012737]/5 font-bold text-[#012737]">
                <tr>
                  <th className="p-3">Row #</th>
                  <th className="p-3">Data Content</th>
                  <th className="p-3">Validation Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewData.preview.map((p) => (
                  <tr key={p.rowNum} className={!p.isValid ? 'bg-rose-50/50' : 'hover:bg-white/70'}>
                    <td className="p-3 font-mono font-bold text-[#012737]">{p.rowNum}</td>
                    <td className="p-3 font-mono text-[11px] text-slate-700">{JSON.stringify(p.data)}</td>
                    <td className="p-3 font-bold">
                      {p.isValid ? (
                        <span className="text-emerald-700">Valid Record ✅</span>
                      ) : (
                        <span className="text-rose-700">❌ {p.errors.join('; ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setPreviewData(null)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <span className="max-w-xs rounded-full border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-bold text-amber-800">
              Import commit is not configured. This screen only validates the sample preview.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
