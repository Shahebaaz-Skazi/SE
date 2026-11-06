import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';
import { useToast } from '../context/ToastContext';

export default function ClientPenalties() {
  const { showToast } = useToast();
  const [penalties, setPenalties] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Penalty Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [clientName, setClientName] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [penaltyAmount, setPenaltyAmount] = useState('');
  const [recoveryPolicy, setRecoveryPolicy] = useState('ABSORBED_BY_COMPANY');
  const [debitNoteRef, setDebitNoteRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchPenalties();
  }, []);

  const fetchPenalties = async () => {
    try {
      setLoading(true);
      const res = await api.get('/penalties');
      setPenalties(res.data || []);
    } catch (err) {
      console.error('Failed to load penalties', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePenalty = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/penalties', {
        clientId: 'client-1',
        clientName,
        incidentDate,
        reason,
        penaltyAmountPaise: Math.round(Number(penaltyAmount) * 100),
        recoveryPolicy,
        debitNoteRef,
        actionTaken: 'Buffer deployment pool increased by 10% on night shift',
      });
      setIsModalOpen(false);
      showToast({ title: 'Penalty Registered', message: 'Client deduction recorded and applied to compliance audit.', type: 'success' });
      fetchPenalties();
    } catch (err) {
      showToast({ title: 'Registration Failed', message: err.response?.data?.error || 'Failed to register penalty', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const totalPenaltiesPaise = penalties.reduce((sum, p) => sum + (p.penaltyAmountPaise || p.amountPaise || 0), 0);
  const absorbedPaise = penalties
    .filter(p => {
      const pol = p.recoveryPolicy || p.policyTreatment || 'ABSORBED_BY_COMPANY';
      return pol === 'ABSORBED_BY_COMPANY' || pol === 'COMPANY_ABSORBED';
    })
    .reduce((sum, p) => sum + (p.penaltyAmountPaise || p.amountPaise || 0), 0);
  const recoveredPaise = penalties
    .filter(p => {
      const pol = p.recoveryPolicy || p.policyTreatment || 'ABSORBED_BY_COMPANY';
      return pol === 'RECOVERED_FROM_WORKERS';
    })
    .reduce((sum, p) => sum + (p.penaltyAmountPaise || p.amountPaise || 0), 0);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Client Cuts & Deductions
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Client Penalties & Cuts</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Track money cut by clients for worker shortage, late arrival, or quality issues, and see who bears the cost.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="plus" className="w-3.5 h-3.5" />
            <span>+ Record Client Cut</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="alert-triangle" className="w-5 h-5 text-rose-600" />}
          label="Total Penalties Cut"
          value={formatCurrency(totalPenaltiesPaise / 100)}
          sub="Current Quarter"
        />
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-amber-600" />}
          label="Paid by Our Company"
          value={formatCurrency(absorbedPaise / 100)}
          sub="Company absorbed cost"
        />
        <StatCard
          icon={<Icon name="users" className="w-5 h-5 text-sky-600" />}
          label="Cut from Worker Wages"
          value={formatCurrency(recoveredPaise / 100)}
          sub="Deducted from workers"
        />
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-purple-600" />}
          label="Total Penalty Notes"
          value={penalties.length}
          sub="Debit notes from clients"
        />
      </div>

      {/* Policy Card */}
      <div className="glass-card p-5 border-blue-500/20 bg-blue-50/40 backdrop-blur-md rounded-2xl flex items-start gap-3.5">
        <div className="w-9 h-9 rounded-full bg-blue-600/10 text-blue-700 flex items-center justify-center flex-shrink-0 font-black text-sm">
          <Icon name="shield" className="w-4.5 h-4.5 text-blue-700" />
        </div>
        <div className="space-y-1">
          <div className="font-black text-[#012737] text-xs">Client Penalty Absorption Policy</div>
          <p className="text-slate-600 text-[11px] leading-relaxed">
            Client debit notes arising from headcount shortages or operational delays are absorbed directly into contractor operating expenses by default. Where gross negligence is established by disciplinary enquiry, deductions are restricted to statutory limits under the Payment of Wages Act.
          </p>
        </div>
      </div>

      {/* Penalties Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
          <div>
            <span className="font-black text-slate-800 text-sm">Client Penalties & Debit Notes Register</span>
            <p className="text-slate-400 text-[11px] mt-0.5">Includes CAPA (Corrective Action / Preventive Action)</p>
          </div>
          <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
            {penalties.length} Incidents
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3.5">Penalty Ref & Date</th>
                <th className="p-3.5">Client Name</th>
                <th className="p-3.5">Client Debit Note Ref</th>
                <th className="p-3.5">Incident / Reason</th>
                <th className="p-3.5">Penalty Amount</th>
                <th className="p-3.5">Cost Recovery Policy</th>
                <th className="p-3.5">Preventive Action</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {penalties.map(p => {
                const policy = p.recoveryPolicy || p.policyTreatment || 'ABSORBED_BY_COMPANY';
                const isAbsorbed = policy === 'ABSORBED_BY_COMPANY' || policy === 'COMPANY_ABSORBED';
                const penaltyAmt = (p.penaltyAmountPaise || p.amountPaise || 0) / 100;
                return (
                  <tr key={p.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-mono">
                      <div className="font-black text-[#012737]">{p.penaltyNo || `PEN-${p.id?.slice(-4).toUpperCase() || '001'}`}</div>
                      <div className="text-[10px] text-slate-400">{formatDate(p.incidentDate)}</div>
                    </td>
                    <td className="p-3.5 font-bold text-slate-800">{p.clientName || p.clientId || 'Client Facility'}</td>
                    <td className="p-3.5 font-mono text-purple-700 font-bold">{p.debitNoteRef || '—'}</td>
                    <td className="p-3.5 text-slate-600 max-w-xs">{p.reason || p.description || 'Client shortage cut'}</td>
                    <td className="p-3.5 font-mono font-black text-rose-600 text-sm">
                      {formatCurrency(penaltyAmt)}
                    </td>
                    <td className="p-3.5">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide ${
                        isAbsorbed
                          ? 'bg-amber-50 text-amber-800 border border-amber-200/80'
                          : 'bg-rose-50 text-rose-800 border border-rose-200/80'
                      }`}>
                        {policy.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-500 text-[11px] max-w-xs truncate">{p.actionTaken || 'Buffer pool & roster review'}</td>
                    <td className="p-3.5 text-right">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                        {p.status || 'DEDUCTED'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Penalty Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Record Client Debit Note / Penalty"
        width="max-w-md"
      >
        <form onSubmit={handleCreatePenalty} className="space-y-4">
          <Select
            label="Client"
            value={clientName}
            onChange={e => setClientName(e.target.value)}
          >
            <option value="Tata Motors Ltd">Tata Motors Ltd (Pimpri Plant)</option>
            <option value="Bharat Forge Ltd">Bharat Forge Ltd (Mundhwa)</option>
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="date"
              label="Incident Date"
              value={incidentDate}
              onChange={e => setIncidentDate(e.target.value)}
              required
            />
            <Input
              type="number"
              label="Penalty Amount (₹)"
              value={penaltyAmount}
              onChange={e => setPenaltyAmount(e.target.value)}
              required
            />
          </div>

          <Input
            label="Client Debit Note Reference No"
            value={debitNoteRef}
            onChange={e => setDebitNoteRef(e.target.value)}
            placeholder="e.g. DN/2026/099"
            required
          />

          <Input
            label="Reason / Quality / Manpower Lapse"
            value={reason}
            onChange={e => setReason(e.target.value)}
            required
          />

          <Select
            label="Recovery Policy"
            value={recoveryPolicy}
            onChange={e => setRecoveryPolicy(e.target.value)}
          >
            <option value="ABSORBED_BY_COMPANY">Absorb in Company P&L (Direct Contractor Expense)</option>
            <option value="RECOVERED_FROM_WORKERS">Recover from Culpable Workers (Payment of Wages Limits)</option>
          </Select>

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full shadow-lg shadow-rose-600/20 hover:shadow-rose-600/30 transition-all cursor-pointer text-xs"
            >
              {submitting ? 'Recording...' : 'Book Penalty'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
