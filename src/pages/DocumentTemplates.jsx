import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext';

export default function DocumentTemplates() {
  const { showToast } = useToast();
  const [templates, setTemplates] = useState({});
  const [selectedKey, setSelectedKey] = useState('quotation');
  const [loading, setLoading] = useState(true);
  const [editingTemplate, setEditingTemplate] = useState(null);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/templates');
      setTemplates(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/templates/${selectedKey}`, editingTemplate);
      showToast({ title: 'Template Saved', message: 'Document layout and terms updated successfully.', type: 'success' });
      fetchTemplates();
      setEditingTemplate(null);
    } catch (err) {
      showToast({ title: 'Save Failed', message: err.response?.data?.error || 'Failed to update template', type: 'error' });
    }
  };

  const currentTemplate = templates[selectedKey] || {
    title: 'Loading...',
    header: '',
    terms: '',
    footer: '',
    signatory: '',
  };

  const docKeys = Object.keys(templates);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Company Letterhead & Forms
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Letters & Print Templates</h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Ready-to-print formats for worker offer letters, salary slips, experience letters, and client quotations.
          </p>
        </div>

        <div className="flex gap-2.5">
          <button
            onClick={() => setEditingTemplate({ ...currentTemplate })}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white rounded-full text-xs font-bold shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer flex items-center gap-2"
          >
            <span>✏️</span>
            <span>Edit Template Text</span>
          </button>
          <button
            onClick={() => window.print()}
            className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-700 border border-slate-200/80 rounded-full text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center gap-2"
          >
            <span>🖨</span>
            <span>Print / Export PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Template Selector List */}
        <div className="glass-card p-4 space-y-1.5 max-h-[75vh] overflow-y-auto">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 py-2 border-b border-slate-100/80 mb-1">
            16 Standard Documents
          </div>
          {docKeys.map(key => {
            const t = templates[key];
            const isSelected = selectedKey === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedKey(key)}
                className={`w-full text-left px-4 py-2.5 rounded-full text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                  isSelected 
                    ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20' 
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{t.title}</span>
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white ml-2 flex-shrink-0" />}
              </button>
            );
          })}
        </div>

        {/* Live Document Letterhead Preview */}
        <div className="lg:col-span-3 glass-card p-8 space-y-6 text-slate-900 print:border-none print:shadow-none min-h-[70vh] bg-white/90">
          {/* Company Letterhead Header */}
          <div className="border-b-2 border-[#012737] pb-5 flex justify-between items-start">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#012737] text-white font-mono font-black text-sm flex items-center justify-center shadow-md shadow-[#012737]/20">
                  SE
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-[#012737]">SONALI ENTERPRISES</h2>
                  <div className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Industrial Labour Contractors & Manpower Solutions</div>
                </div>
              </div>
              <div className="text-xs text-slate-600 mt-2 space-y-0.5">
                <div>Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune, Maharashtra 411062</div>
                <div>Client Supplier Code (Tata Motors): <strong className="text-slate-800">S39740</strong> · GSTIN: <strong className="text-slate-800">27GFYPS8107D1ZR</strong></div>
              </div>
            </div>

            <div className="text-right">
              <span className="px-3.5 py-1.5 rounded-full bg-[#012737]/10 text-[#012737] text-xs font-black font-mono uppercase tracking-wide">
                {currentTemplate.title}
              </span>
              <div className="text-xs text-slate-400 font-mono mt-2.5">Doc Ref: SE/2026-27/{selectedKey.toUpperCase().substring(0, 4)}-0104</div>
              <div className="text-xs text-slate-500 font-medium">Date: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</div>
            </div>
          </div>

          {/* Sample Document Body Content */}
          <div className="py-4 space-y-4 text-xs">
            <div className="font-black text-sm text-[#012737] uppercase tracking-wide border-b border-slate-100 pb-2">
              {currentTemplate.header}
            </div>

            <p className="text-slate-700 leading-relaxed">
              This official document is issued by Sonali Enterprises to certify personnel, contractual terms, commercial commitments, or regulatory compliance under the Contract Labour (Regulation and Abolition) Act, 1970 and respective Maharashtra state factories legislation.
            </p>

            {/* Specimen Box */}
            <div className="p-4 bg-slate-50/80 border border-slate-200/80 rounded-2xl space-y-2">
              <div className="font-bold text-[#012737]">Specimen Particulars:</div>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                <div>• Principal Employer: <strong className="text-slate-800">Tata Motors Passenger Vehicles Ltd, Pune</strong></div>
                <div>• Operational Plant: <strong className="text-slate-800">Pune Plant PCBU, Chikhali</strong></div>
                <div>• Operative Skill Category: <strong className="text-slate-800">Skilled / Semi-skilled Industrial Manpower</strong></div>
                <div>• Applicable SAC Code: <strong className="text-slate-800">998519 (Manpower Supply Services)</strong></div>
              </div>
            </div>

            {/* Terms and Conditions Block */}
            <div className="pt-2">
              <div className="font-bold text-[#012737] mb-1.5">Standard Terms & Legal Provisions:</div>
              <pre className="text-[11px] font-sans text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50/50 p-4 rounded-2xl border border-slate-200/60">
                {currentTemplate.terms}
              </pre>
            </div>
          </div>

          {/* Document Signatory & Footer */}
          <div className="pt-8 border-t border-slate-200 flex justify-between items-end text-xs">
            <div className="text-slate-500 text-[11px] max-w-sm leading-relaxed">
              {currentTemplate.footer}
            </div>

            <div className="text-center space-y-2">
              <div className="w-40 border-b border-slate-400 mx-auto" />
              <div className="font-black text-[#012737]">{currentTemplate.signatory}</div>
              <div className="text-[10px] text-slate-400 font-mono font-medium">Sonali Enterprises, Pune</div>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Terms Modal */}
      {editingTemplate && (
        <Modal title={`Customize: ${editingTemplate.title}`} onClose={() => setEditingTemplate(null)}>
          <form onSubmit={handleSaveTemplate} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Header Banner Text</label>
              <input
                type="text"
                value={editingTemplate.header}
                onChange={(e) => setEditingTemplate({ ...editingTemplate, header: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Terms & Conditions / Body Text</label>
              <textarea
                rows="5"
                value={editingTemplate.terms}
                onChange={(e) => setEditingTemplate({ ...editingTemplate, terms: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Footer Legal Note</label>
              <input
                type="text"
                value={editingTemplate.footer}
                onChange={(e) => setEditingTemplate({ ...editingTemplate, footer: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Authorized Signatory Title</label>
              <input
                type="text"
                value={editingTemplate.signatory}
                onChange={(e) => setEditingTemplate({ ...editingTemplate, signatory: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white/80 border border-slate-200/80 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                required
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => setEditingTemplate(null)}
                className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
              >
                Save Template
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
