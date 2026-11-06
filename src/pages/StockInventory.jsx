import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';

export default function StockInventory() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  // Issue PPE Modal
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('w-1');
  const [selectedItemId, setSelectedItemId] = useState('stock-1');
  const [quantity, setQuantity] = useState(1);
  const [policy, setPolicy] = useState('COMPANY_PROVIDED_FREE');
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    fetchStockData();
  }, []);

  const fetchStockData = async () => {
    try {
      setLoading(true);
      const [itemsRes, issuesRes] = await Promise.all([
        api.get('/stock/items'),
        api.get('/stock/issues'),
      ]);
      setItems(itemsRes.data || []);
      setIssues(issuesRes.data || []);
    } catch (err) {
      console.error('Failed to load stock data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleIssueItem = async (e) => {
    e.preventDefault();
    try {
      setIssuing(true);
      const res = await api.post('/stock/issue-worker', {
        workerId: selectedWorkerId,
        itemId: selectedItemId,
        quantity: Number(quantity),
        policy,
      });
      setIsIssueModalOpen(false);
      toast.success('PPE item issued to worker successfully');
      fetchStockData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to issue PPE item');
    } finally {
      setIssuing(false);
    }
  };

  const lowStockCount = items.filter(i => i.currentStock <= i.reorderThreshold).length;
  const totalValuePaise = items.reduce((sum, i) => sum + (i.currentStock * i.unitCostPaise), 0);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <SectionHeader
        title="Safety Gear (PPE) Store"
        subtitle="Track safety helmets, boots, jackets, gloves in store and see which worker has them"
        action={
          <div className="flex gap-2">
            <Button variant="gold" size="sm" onClick={() => setIsIssueModalOpen(true)}>
              <span className="flex items-center gap-1.5">
                <Icon name="plus" className="w-3.5 h-3.5" />
                + Give Gear to Worker
              </span>
            </Button>
          </div>
        }
      />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-amber-600" />}
          label="Total Store Stock Value"
          value={formatCurrency(totalValuePaise / 100)}
          sub="Value of items in store"
        />
        <StatCard
          icon={<Icon name="alert-triangle" className="w-5 h-5 text-rose-600" />}
          label="Items Running Low"
          value={lowStockCount}
          sub="Need to buy soon"
        />
        <StatCard
          icon={<Icon name="check-circle" className="w-5 h-5 text-emerald-600" />}
          label="Total Gear Given"
          value={issues.length}
          sub="Currently with workers"
        />
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-sky-600" />}
          label="Total Item Types"
          value={items.length}
          sub="Helmets, boots, vests"
        />
      </div>

      {/* Inventory Stock Grid */}
      <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
        <div className="p-4 pl-5 border-b border-white/80 flex items-center justify-between">
          <span className="font-bold text-slate-800 text-sm">Store Stock & Available Quantity</span>
          <span className="text-slate-500 font-semibold text-[11px] bg-slate-100 px-2.5 py-0.5 rounded-full">Live store count</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3.5 pl-5">SKU & Item Name</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Current Stock</th>
                <th className="p-3.5">Min Reorder Level</th>
                <th className="p-3.5">Unit Cost</th>
                <th className="p-3.5">Total Value</th>
                <th className="p-3.5 pr-5 text-right">Stock Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/70">
              {items.map(item => {
                const isLow = item.currentStock <= item.reorderThreshold;
                return (
                  <tr key={item.id} className="hover:bg-white/60 transition-colors">
                    <td className="p-3.5 pl-5 font-semibold text-slate-900">
                      <div>{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">SKU: {item.sku}</div>
                    </td>
                    <td className="p-3.5 text-slate-700">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-semibold border border-slate-200/50">
                        {(item.category || 'PPE').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-slate-900 text-sm">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="p-3.5 font-mono text-slate-500">{item.reorderThreshold} {item.unit}</td>
                    <td className="p-3.5 font-mono text-slate-700">{formatCurrency(item.unitCostPaise / 100)}</td>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {formatCurrency((item.currentStock * item.unitCostPaise) / 100)}
                    </td>
                    <td className="p-3.5 pr-5 text-right">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1.5 text-rose-700 font-bold bg-rose-50 border border-rose-200 px-2.5 py-0.5 rounded-full text-[10px]">
                          <Icon name="alert-triangle" className="w-3 h-3" />
                          Reorder Required
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full text-[10px]">
                          <Icon name="check" className="w-3 h-3" />
                          Sufficient Stock
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* PPE Issuance History */}
      <div className="glass-card rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_32px_rgba(15,23,42,0.05)] overflow-hidden">
        <div className="p-4 pl-5 border-b border-white/80 flex items-center justify-between">
          <span className="font-bold text-slate-800 text-sm">Worker Issuance History</span>
          <span className="text-slate-500 font-semibold text-[11px] bg-slate-100 px-2.5 py-0.5 rounded-full">Audit trail of safety gear distributed</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#012737]/5 border-b border-white/80 text-slate-700 font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3.5 pl-5">Issue No & Date</th>
                <th className="p-3.5">Worker ID</th>
                <th className="p-3.5">Item Issued</th>
                <th className="p-3.5">Quantity</th>
                <th className="p-3.5">Cost Recovery Policy</th>
                <th className="p-3.5 pr-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/70">
              {issues.map(iss => (
                <tr key={iss.id} className="hover:bg-white/60 transition-colors">
                  <td className="p-3.5 pl-5 font-mono">
                    <div className="font-semibold text-slate-900">{iss.issueNo}</div>
                    <div className="text-[10px] text-slate-400">{formatDate(iss.issueDate)}</div>
                  </td>
                  <td className="p-3.5 font-mono text-slate-700 font-semibold">{iss.workerId}</td>
                  <td className="p-3.5 font-semibold text-slate-800">
                    {items.find(i => i.id === iss.itemId)?.name || iss.itemId}
                  </td>
                  <td className="p-3.5 font-mono font-bold text-slate-900">{iss.quantity} pcs</td>
                  <td className="p-3.5 text-slate-700">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-semibold border border-slate-200/50">
                      {(iss.policy || 'FREE_COMPANY_PROVIDED').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3.5 pr-5 text-right">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-bold">
                      {iss.returnStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue PPE Modal */}
      <Modal
        isOpen={isIssueModalOpen}
        onClose={() => setIsIssueModalOpen(false)}
        title="Issue Safety Gear / PPE to Worker"
        width="max-w-md"
      >
        <form onSubmit={handleIssueItem} className="space-y-4">
          <Select
            label="Select Worker"
            value={selectedWorkerId}
            onChange={e => setSelectedWorkerId(e.target.value)}
          >
            <option value="w-1">Santosh Shinde (Welder - Tata Motors)</option>
            <option value="w-2">Ramesh Pawar (Fitter - Tata Motors)</option>
            <option value="w-3">Ganesh Jadhav (CNC Operator)</option>
          </Select>

          <Select
            label="Select PPE Item"
            value={selectedItemId}
            onChange={e => setSelectedItemId(e.target.value)}
          >
            {items.map(item => (
              <option key={item.id} value={item.id} disabled={item.currentStock <= 0}>
                {item.name} ({item.currentStock} in stock - ₹{item.unitCostPaise / 100})
              </option>
            ))}
          </Select>

          <Input
            type="number"
            min="1"
            max="10"
            label="Quantity to Issue"
            value={quantity}
            onChange={e => setQuantity(e.target.value)}
            required
          />

          <Select
            label="Cost Recovery Policy"
            value={policy}
            onChange={e => setPolicy(e.target.value)}
          >
            <option value="COMPANY_PROVIDED_FREE">Company Provided Free (Standard Safety Obligation)</option>
            <option value="PAYROLL_RECOVERABLE">Recoverable from Worker Monthly Wage</option>
            <option value="CLIENT_REIMBURSABLE">Client Reimbursable (Billed on Annexure)</option>
          </Select>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsIssueModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" type="submit" disabled={issuing}>
              {issuing ? 'Deducting Stock...' : 'Confirm Issuance'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
