import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from '../components/UI/index.jsx';

export default function ReportsHub() {
  const toast = useToast();
  const [catalog, setCatalog] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [selectedClient, setSelectedClient] = useState('All');
  const [generatedReport, setGeneratedReport] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const [repRes, clientRes] = await Promise.all([
          api.get('/reports'),
          api.get('/clients'),
        ]);
        setCatalog(repRes.data);
        setClients(clientRes.data);
      } catch (err) {
        console.error(err);
      }
    };
    fetchCatalog();
  }, []);

  const handleGenerate = async (report) => {
    try {
      setLoading(true);
      const res = await api.post('/reports/generate', {
        reportId: report.id,
        month: selectedMonth,
        clientId: selectedClient,
      });
      setGeneratedReport({ report, ...res.data });
      toast.success('Report generated successfully');
    } catch (err) {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  };

  const handleExportCsv = () => {
    if (!generatedReport || !generatedReport.sampleRows) return;
    const headers = ['Site / Plant', 'Trade', 'Recorded Days', 'Overtime', 'Estimated Billed'];
    const rows = generatedReport.sampleRows.map(r => [
      `"${r.col1 || ''}"`,
      `"${r.col2 || ''}"`,
      `"${r.col3 || ''}"`,
      `"${r.col4 || ''}"`,
      `"${r.col5 || ''}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${generatedReport.report.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_${generatedReport.filter?.month || 'Report'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const categories = ['All', 'Workforce', 'Attendance', 'Payroll', 'Billing', 'Aging', 'Margin', 'Compliance', 'Expenses', 'Assets'];

  const filteredCatalog = selectedCategory === 'All' ? catalog : catalog.filter(c => c.category === selectedCategory);

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      {/* Header & Global Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-xs font-semibold mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#012737] animate-pulse"></span>
            Business & Government Reports
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">All Business Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Download ready-made reports for PF/ESIC, GST, monthly salary, and client billing
          </p>
        </div>

        {/* Global Filter Bar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 border border-white/90 bg-white/80 rounded-full text-xs font-semibold text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
          />
          <select
            value={selectedClient}
            onChange={(e) => setSelectedClient(e.target.value)}
            className="px-4 py-2 border border-white/90 bg-white/80 rounded-full text-xs font-semibold text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#012737]/20 cursor-pointer"
          >
            <option value="All">All Clients</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <button
            onClick={async () => {
              if (selectedClient === 'All') {
                toast.error('Select one client before downloading a compliance audit pack.');
                return;
              }
              try {
                const targetClientId = selectedClient;
                const targetClientName = clients.find(c => c.id === targetClientId)?.name || 'Client';
                const res = await api.get(`/compliance/audit-pack?clientId=${targetClientId}&month=${selectedMonth}`, {
                  responseType: 'blob',
                });
                const blob = new Blob([res.data], { type: 'application/zip' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `AuditPack_${targetClientName.replace(/[^a-zA-Z0-9]/g, '_')}_${selectedMonth}.zip`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                document.body.removeChild(a);
              } catch (err) {
                console.error('Audit pack export error:', err);
                toast.error(err.response?.data?.error || 'Unable to download the compliance audit pack.');
              }
            }}
            className="px-4 py-2 bg-[var(--color-primary)] text-white font-bold rounded-full text-xs hover:brightness-110 transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>📦 Download Audit Pack (ZIP)</span>
          </button>
        </div>
      </div>

      {/* Category Pills */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs overflow-x-auto max-w-full">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredCatalog.map(report => (
          <div
            key={report.id}
            className="glass-card p-6 rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] hover:shadow-lg hover:scale-[1.01] transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-[#012737]/8 text-[#012737] px-2.5 py-1 rounded-full border border-[#012737]/10">
                  {report.category}
                </span>
                <span className="text-[10px] text-slate-400 font-bold font-mono px-2 py-0.5 rounded-md bg-slate-100">
                  PDF · XLSX
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 leading-snug">{report.name}</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{report.description}</p>
            </div>

            <div className="pt-5 mt-5 border-t border-slate-100/80">
              <button
                onClick={() => handleGenerate(report)}
                className="w-full py-2.5 bg-[#012737] text-white text-xs font-bold rounded-full hover:bg-[#011E2A] transition-all shadow-md shadow-[#012737]/20 flex items-center justify-center gap-1.5 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
              >
                <span>⚡ Generate & Export</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Report Preview Modal */}
      {generatedReport && (
        <Modal title={generatedReport.report.name} onClose={() => setGeneratedReport(null)} size="max-w-3xl">
          <div className="space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-slate-50/90 p-4 rounded-2xl border border-slate-200/70">
              <div>
                <span className="font-bold text-slate-600 text-xs">Filter Applied:</span>
                <span className="ml-2 font-mono text-[#012737] font-bold">{generatedReport.filter.month} · {generatedReport.filter.clientId}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleExportCsv}
                  className="px-4 py-2 bg-emerald-600 text-white font-bold rounded-full text-xs hover:bg-emerald-700 shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <span>📥 Export CSV / Excel</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-[#012737] text-white font-bold rounded-full text-xs hover:bg-[#011E2A] shadow-sm transition-all cursor-pointer"
                >
                  🖨 Print / PDF
                </button>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#012737]/5 font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="p-3 pl-4">Site / Plant</th>
                    <th className="p-3">Trade</th>
                    <th className="p-3">Recorded Days</th>
                    <th className="p-3">Overtime</th>
                    <th className="p-3 pr-4 text-right">Estimated Billed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {generatedReport.sampleRows.map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 pl-4 font-bold text-slate-900">{r.col1}</td>
                      <td className="p-3">{r.col2}</td>
                      <td className="p-3 font-mono font-bold text-slate-800">{r.col3}</td>
                      <td className="p-3 font-mono">{r.col4}</td>
                      <td className="p-3 pr-4 text-right font-mono font-bold text-emerald-700">{r.col5}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="text-[11px] text-slate-400 text-center pt-2">
              Generated automatically by Sonali Enterprises ERP on {new Date().toLocaleString()}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
