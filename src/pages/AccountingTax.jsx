import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';

export default function AccountingTax() {
  const [activeTab, setActiveTab] = useState('TALLY');
  const [tdsRecords, setTdsRecords] = useState([]);
  const [gstrData, setGstrData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [tdsRes, gstrRes] = await Promise.all([
        api.get('/accounting/tds-matching'),
        api.get('/accounting/gstr1-export'),
      ]);
      setTdsRecords(tdsRes.data || []);
      setGstrData(gstrRes.data || null);
    } catch (err) {
      console.error('Failed to load accounting tax data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTallyXml = async () => {
    try {
      const response = await api.get('/accounting/tally-export', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'application/xml' }));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'Tally_Sales_Vouchers.xml';
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to download Tally export', err);
    }
  };

  const matchedTdsPaise = tdsRecords.filter(r => r.status === 'MATCHED').reduce((sum, r) => sum + r.booksTdsPaise, 0);
  const varianceTdsPaise = tdsRecords.filter(r => r.status === 'VARIANCE').reduce((sum, r) => sum + Math.abs(r.booksTdsPaise - r.portal26asTdsPaise), 0);
  const gstrRows = (gstrData?.b2b || []).flatMap(entry => entry.inv.map(invoice => ({
    ...invoice,
    clientGstin: entry.ctin,
    clientName: entry.cname,
    item: invoice.itms?.[0]?.itm_det || {},
  })));
  const gstTaxableValue = gstrRows.reduce((sum, row) => sum + (row.item.txval || 0), 0);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <SectionHeader
        title="Tax & GST Reports (Tally, GST & TDS)"
        subtitle="Export data for Tally, view GST filing numbers, and match client TDS certificates"
        action={
          <div className="flex gap-2">
            <Button variant="gold" size="sm" onClick={handleDownloadTallyXml}>
              <span className="flex items-center gap-1.5">
                <Icon name="download" className="w-3.5 h-3.5" />
                Download for Tally (XML)
              </span>
            </Button>
          </div>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-amber-600" />}
          label="Entries Ready for Tally"
          value={gstrRows.length}
          sub="Non-draft invoices"
        />
        <StatCard
          icon={<Icon name="check-circle" className="w-5 h-5 text-emerald-600" />}
          label="Client TDS Matched"
          value={formatCurrency(matchedTdsPaise / 100)}
          sub="Matched in 26AS"
        />
        <StatCard
          icon={<Icon name="alert-triangle" className="w-5 h-5 text-rose-600" />}
          label="TDS Difference"
          value={formatCurrency(varianceTdsPaise / 100)}
          sub="Pending from client"
        />
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-sky-600" />}
          label="Monthly GST Billing"
          value={formatCurrency(gstTaxableValue)}
          sub="Live taxable value"
        />
      </div>

      {/* Tab Navigation */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('TALLY')}
          className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'TALLY'
              ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          Export to Tally
        </button>
        <button
          onClick={() => setActiveTab('GST')}
          className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'GST'
              ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          GST Returns (GSTR-1 & 3B)
        </button>
        <button
          onClick={() => setActiveTab('TDS')}
          className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'TDS'
              ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          Match Client TDS (26AS)
        </button>
      </div>

      {activeTab === 'TALLY' && (
        <div className="space-y-4">
          <div className="glass-card p-6 rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Direct Tally Prime XML Export (Gateway of Tally)</h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Import seamlessly into Tally Prime under "Import Data &gt; Vouchers". Generates complete double-entry records with SAC code 998519 and Output GST ledgers.
                </p>
              </div>
              <Button variant="gold" size="sm" onClick={handleDownloadTallyXml}>
                Download .XML
              </Button>
            </div>

            <div className="bg-[#011E2A] text-emerald-400 p-5 rounded-2xl text-[11px] leading-relaxed border border-[#012737] shadow-inner">
              <div className="font-mono font-bold">Live export summary</div>
              <div className="mt-1">{gstrRows.length} non-draft invoice(s) will be exported using the current company profile and client masters.</div>
              <div className="mt-1">Company GSTIN: {gstrData?.gstin || 'Not configured'} · Taxable value: {formatCurrency(gstTaxableValue)}</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'GST' && (
        <div className="space-y-4">
          <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
            <div className="p-4 pl-5 border-b border-white/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-800 text-sm">GSTR-1 B2B Outward Supplies ({gstrData?.fp || 'Current period'})</span>
                <p className="text-slate-500 text-[11px] mt-0.5">GSTIN: {gstrData?.gstin || 'Not configured'} · State: Maharashtra (27)</p>
              </div>
              <span className="text-xs bg-emerald-50 text-emerald-800 font-bold px-3 py-1 rounded-full border border-emerald-200">
                Ready for GST Offline Tool / JSON Upload
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5 pl-5">Client GSTIN</th>
                    <th className="p-3.5">Trade Name</th>
                    <th className="p-3.5">Invoice No & Date</th>
                    <th className="p-3.5">Invoice Value</th>
                    <th className="p-3.5">Taxable Value</th>
                    <th className="p-3.5">GST Rate</th>
                    <th className="p-3.5">CGST (9%)</th>
                    <th className="p-3.5">SGST (9%)</th>
                    <th className="p-3.5 pr-5 text-right">Place of Supply</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100/70 font-mono">
                  {gstrRows.length ? gstrRows.map(row => (
                    <tr key={`${row.clientGstin}-${row.inum}`} className="hover:bg-white/60 transition-colors">
                      <td className="p-3.5 pl-5 font-semibold text-slate-900">{row.clientGstin}</td>
                      <td className="p-3.5 font-sans text-slate-800 font-bold">{row.clientName}</td>
                      <td className="p-3.5 text-slate-700">{row.inum} ({row.idt})</td>
                      <td className="p-3.5 font-bold text-slate-900">{formatCurrency(row.val)}</td>
                      <td className="p-3.5 font-bold text-slate-700">{formatCurrency(row.item.txval || 0)}</td>
                      <td className="p-3.5">{row.item.rt || 0}%</td>
                      <td className="p-3.5 text-emerald-700 font-bold">{formatCurrency(row.item.camt || 0)}</td>
                      <td className="p-3.5 text-emerald-700 font-bold">{formatCurrency(row.item.samt || 0)}</td>
                      <td className="p-3.5 pr-5 text-right font-sans text-slate-600">{row.pos === '27' ? '27-Maharashtra (Intra-State)' : `${row.pos}-Inter-State`}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="9" className="p-8 text-center text-slate-400 font-sans">No non-draft invoices are available for GSTR-1 export.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'TDS' && (
        <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
          <div className="p-4 pl-5 border-b border-white/80 flex items-center justify-between">
            <div>
              <span className="font-bold text-slate-800 text-sm">Form 26AS Client TDS Reconciliation Ledger</span>
              <p className="text-slate-500 text-[11px] mt-0.5">Section 194C Contractor TDS (1% / 2%) certificate matching</p>
            </div>
            <span className="text-slate-500 font-bold text-[11px] bg-slate-100 px-2.5 py-1 rounded-md">Quarter 4 (FY 2025-26)</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5 pl-5">Client Name & TAN</th>
                  <th className="p-3.5">Financial Quarter</th>
                  <th className="p-3.5">Gross Billed (Books)</th>
                  <th className="p-3.5">TDS Deducted (Books)</th>
                  <th className="p-3.5">TDS in TRACES 26AS</th>
                  <th className="p-3.5">Variance</th>
                  <th className="p-3.5">Certificate (Form 16A)</th>
                  <th className="p-3.5 pr-5 text-right">Reconciliation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/70">
                {tdsRecords.map(r => {
                  const varPaise = r.booksTdsPaise - r.portal26asTdsPaise;
                  return (
                    <tr key={r.id} className="hover:bg-white/60 transition-colors">
                      <td className="p-3.5 pl-5">
                        <div className="font-semibold text-slate-900">{r.clientName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">TAN: {r.clientTan}</div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-700">{r.quarter}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-900">
                        {formatCurrency(r.grossBilledPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono text-slate-700">
                        {formatCurrency(r.booksTdsPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-emerald-800">
                        {formatCurrency(r.portal26asTdsPaise / 100)}
                      </td>
                      <td className={`p-3.5 font-mono font-bold ${varPaise !== 0 ? 'text-rose-700' : 'text-slate-400'}`}>
                        {varPaise !== 0 ? formatCurrency(varPaise / 100) : '₹0'}
                      </td>
                      <td className="p-3.5">
                        {r.form16aReceived ? (
                          <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-emerald-200">
                            Received
                          </span>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-amber-200">
                            Awaiting Form 16A
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 pr-5 text-right">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          r.status === 'MATCHED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
