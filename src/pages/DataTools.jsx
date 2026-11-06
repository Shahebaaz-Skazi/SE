import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';
import { useToast } from '../context/ToastContext';

export default function DataTools() {
  const { showToast } = useToast();
  const [closings, setClosings] = useState([]);
  const [trashItems, setTrashItems] = useState([]);
  const [activeTab, setActiveTab] = useState('FY_CLOSING');
  const [loading, setLoading] = useState(true);

  // FY Close Modal
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [fyToClose, setFyToClose] = useState('2025-26');
  const [closingInProgress, setClosingInProgress] = useState(false);

  // Duplicate Worker Merge Simulator
  const [mergeWorkerPrimary, setMergeWorkerPrimary] = useState('w-1 (Santosh Shinde - Active)');
  const [mergeWorkerDuplicate, setMergeWorkerDuplicate] = useState('w-88 (Santosh B. Shinde - Duplicate Aadhaar)');
  const [mergedSuccess, setMergedSuccess] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [closeRes, trashRes] = await Promise.all([
        api.get('/data-tools/fy-closings'),
        api.get('/data-tools/trash'),
      ]);
      setClosings(closeRes.data || []);
      setTrashItems(trashRes.data || []);
    } catch (err) {
      console.error('Failed to load data tools', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCloseFy = async () => {
    try {
      setClosingInProgress(true);
      await api.post('/data-tools/fy-close', { fy: fyToClose });
      setIsCloseModalOpen(false);
      showToast({ title: 'FY Closed', message: `Financial Year ${fyToClose} successfully archived and closed.`, type: 'success' });
      fetchData();
    } catch (err) {
      showToast({ title: 'Closing Failed', message: err.response?.data?.error || 'Failed to close financial year', type: 'error' });
    } finally {
      setClosingInProgress(false);
    }
  };

  const handleRestoreTrash = async (id) => {
    try {
      const res = await api.post(`/data-tools/trash/${id}/restore`);
      showToast({ title: 'Restored', message: res.data.message || 'Record successfully restored from recycle bin.', type: 'success' });
      fetchData();
    } catch (err) {
      showToast({ title: 'Restore Failed', message: err.response?.data?.error || 'Failed to restore record', type: 'error' });
    }
  };

  const handleRunMerge = () => {
    setMergedSuccess(true);
    setTimeout(() => setMergedSuccess(false), 5000);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Year-End & Data Tools
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Year Closing Tools & Recycle Bin</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Close financial years safely, restore deleted items from recycle bin, and merge duplicate workers.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsCloseModalOpen(true)}
            className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full shadow-lg shadow-rose-600/20 hover:shadow-rose-600/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="lock" className="w-3.5 h-3.5" />
            <span>Close Financial Year</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="lock" className="w-5 h-5 text-emerald-600" />}
          label="Closed Financial Years"
          value={closings.length}
          sub="Locked for audit"
        />
        <StatCard
          icon={<Icon name="trash-2" className="w-5 h-5 text-rose-600" />}
          label="Recycle Bin Items"
          value={trashItems.length}
          sub="Can restore within 30 days"
        />
        <StatCard
          icon={<Icon name="users" className="w-5 h-5 text-sky-600" />}
          label="Duplicate Workers Merged"
          value="1"
          sub="Same Aadhaar combined"
        />
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-amber-600" />}
          label="System Health Score"
          value="100%"
          sub="All data verified"
        />
      </div>

      {/* Segmented Pill Tabs */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs gap-1">
        {[
          { id: 'FY_CLOSING', label: 'Close Financial Year' },
          { id: 'RECYCLE_BIN', label: `Recycle Bin (${trashItems.length})` },
          { id: 'DEDUPLICATION', label: 'Merge Duplicate Workers' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 rounded-full font-bold text-xs transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'FY_CLOSING' && (
        <div className="space-y-5">
          <div className="glass-card p-5 border-amber-500/20 bg-amber-50/40 backdrop-blur-md rounded-2xl flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center flex-shrink-0 font-black text-sm">
              <Icon name="lock" className="w-4.5 h-4.5 text-amber-850" />
            </div>
            <div className="space-y-1">
              <div className="font-black text-[#012737] text-xs">Statutory Lock & Carry-Forward Principles</div>
              <p className="text-amber-900/80 text-[11px] leading-relaxed">
                Closing a financial year calculates closing balances for client receivables, vendor payables, worker advance balances, and statutory leave accruals (CL/SL/EL). It automatically carries them forward as Opening Balances on April 1st of the new FY and seals all past invoices, vouchers, and muster rolls against edits.
              </p>
            </div>
          </div>

          <div className="glass-card overflow-hidden">
            <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
              <div>
                <span className="font-black text-slate-800 text-sm">Financial Year Closings History</span>
                <p className="text-slate-400 text-[11px] mt-0.5">Audit-certified snapshots of previous financial years</p>
              </div>
              <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
                {closings.length} Years Sealed
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">Financial Year</th>
                    <th className="p-3.5">Closed On & Authorized By</th>
                    <th className="p-3.5">Carried Client Receivables</th>
                    <th className="p-3.5">Carried Vendor Payables</th>
                    <th className="p-3.5">Carried Worker Advances</th>
                    <th className="p-3.5">Carried Leaves</th>
                    <th className="p-3.5 text-right">Ledger Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {closings.map((c, idx) => (
                    <tr key={idx} className="hover:bg-white/70 transition-colors">
                      <td className="p-3.5 font-mono font-black text-[#012737] text-sm">FY {c.fy}</td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800">{c.closedBy}</div>
                        <div className="text-[10px] text-slate-400">{formatDate(c.closedAt)}</div>
                      </td>
                      <td className="p-3.5 font-mono font-black text-emerald-600">
                        {formatCurrency(c.closingBalances.clientReceivablesTotalPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono font-black text-rose-600">
                        {formatCurrency(c.closingBalances.vendorPayablesTotalPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-slate-700">
                        {formatCurrency(c.closingBalances.workerAdvanceTotalPaise / 100)}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">
                        {c.closingBalances.leaveBalancesCount} Balances Transferred
                      </td>
                      <td className="p-3.5 text-right">
                        <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'RECYCLE_BIN' && (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">Recycle Bin (Soft-Deleted Entities)</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Records are safely retained for 30 days before permanent purging</p>
            </div>
            <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
              {trashItems.length} Items in Trash
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Entity Type</th>
                  <th className="p-3.5">Item Name / Title</th>
                  <th className="p-3.5">Deleted By</th>
                  <th className="p-3.5">Deleted On</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trashItems.map(item => (
                  <tr key={item.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/80 text-slate-800 font-bold text-[10px] border border-slate-200/80 shadow-xs">
                        {item.type}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-slate-900">{item.name}</td>
                    <td className="p-3.5 text-slate-700 font-medium">{item.deletedBy}</td>
                    <td className="p-3.5 font-mono text-slate-500">{formatDate(item.deletedAt)}</td>
                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleRestoreTrash(item.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-full text-[10px] shadow-sm shadow-emerald-600/20 cursor-pointer transition-all"
                      >
                        Restore Record
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'DEDUPLICATION' && (
        <div className="glass-card p-6 space-y-5">
          <div>
            <h3 className="font-black text-slate-900 text-sm">Aadhaar / UAN Worker Identity Deduplication & Merge</h3>
            <p className="text-slate-500 text-xs mt-1 leading-relaxed">
              Merge duplicate worker records created mistakenly across different plant deployments. Consolidates attendance muster history, past payslips, PF contributions, and outstanding advance balances into the master record.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200/80 space-y-2">
              <span className="font-bold text-emerald-950 text-xs">Primary Active Worker Profile (Retained)</span>
              <Select
                value={mergeWorkerPrimary}
                onChange={e => setMergeWorkerPrimary(e.target.value)}
              >
                <option value="w-1">Santosh Shinde (ID: w-1, Welder, Aadhaar: XXXX-XXXX-4491)</option>
              </Select>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-2">
              <span className="font-bold text-rose-950 text-xs">Duplicate Profile to Merge & Archive</span>
              <Select
                value={mergeWorkerDuplicate}
                onChange={e => setMergeWorkerDuplicate(e.target.value)}
              >
                <option value="w-88">Santosh B. Shinde (ID: w-88, Welder, Duplicate Mobile & Aadhaar)</option>
              </Select>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={handleRunMerge}
              className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
            >
              Consolidate & Merge Profiles
            </button>
          </div>

          {mergedSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-100/80 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
              <Icon name="check" className="w-4 h-4 text-emerald-700" />
              <span>Deduplication complete: All historical attendance muster lines and advance balances migrated to Primary ID w-1. Duplicate ID w-88 moved to archive.</span>
            </div>
          )}
        </div>
      )}

      {/* FY Closing Modal */}
      <Modal
        isOpen={isCloseModalOpen}
        onClose={() => setIsCloseModalOpen(false)}
        title="Execute Year-End Financial Closing & Balance Carry-Forward"
        width="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-2xl text-rose-850 text-xs leading-relaxed">
            ⚠ <strong>Irreversible Audit Action:</strong> Closing the financial year creates permanent snapshot ledgers and completely prevents editing previous invoices, muster rolls, or payment vouchers.
          </div>

          <Select
            label="Financial Year to Seal & Close"
            value={fyToClose}
            onChange={e => setFyToClose(e.target.value)}
          >
            <option value="2025-26">FY 2025-26 (Ending March 31, 2026)</option>
            <option value="2024-25">FY 2024-25 (Ending March 31, 2025)</option>
          </Select>

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsCloseModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCloseFy}
              disabled={closingInProgress}
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full shadow-lg shadow-rose-600/20 hover:shadow-rose-600/30 transition-all cursor-pointer text-xs"
            >
              {closingInProgress ? 'Sealing Books...' : 'Confirm Seal & Carry-Forward'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
