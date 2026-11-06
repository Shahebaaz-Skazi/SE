import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/UI/index.jsx';
import {
  Receipt,
  AlertCircle,
  MessageSquare,
  Mail,
  Calendar,
  DollarSign,
  Clock,
  User,
  Phone,
  RefreshCw,
  Plus,
  Send,
  Building2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function CollectionsCockpit({ onNavigate }) {
  const { showToast } = useToast();
  const [data, setData] = useState({
    totalOverdueRupees: 0,
    totalInvoicesPending: 0,
    lapsedPromisesCount: 0,
    clientSummaries: [],
    invoices: [],
  });
  const [loading, setLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [savingFollowUp, setSavingFollowUp] = useState(false);
  const [filterBucket, setFilterBucket] = useState('ALL'); // 'ALL' | 'OVERDUE' | 'LAPSED'

  // Follow-up form state
  const [followUpForm, setFollowUpForm] = useState({
    contactPerson: '',
    contactChannel: 'WHATSAPP',
    promisedDate: '',
    promisedAmount: '',
    notes: '',
  });

  const fetchCollections = async () => {
    try {
      setLoading(true);
      const res = await api.get('/collections/cockpit');
      setData(res.data);
    } catch (err) {
      console.error('Failed to load collections cockpit', err);
      showToast({ title: 'Fetch Error', message: 'Could not load collections cockpit data.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCollections();
  }, []);

  const openLogModal = (inv) => {
    setSelectedInvoice(inv);
    setFollowUpForm({
      contactPerson: 'Accounts Manager',
      contactChannel: 'WHATSAPP',
      promisedDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
      promisedAmount: inv.balanceDueRupees,
      notes: `Called accounts desk. Payment promised by ${new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0]}.`,
    });
    setFollowUpModalOpen(true);
  };

  const handleSaveFollowUp = async (e) => {
    e.preventDefault();
    if (!selectedInvoice) return;
    try {
      setSavingFollowUp(true);
      await api.post('/collections/follow-up', {
        invoiceId: selectedInvoice.invoiceId,
        clientId: selectedInvoice.clientId,
        contactPerson: followUpForm.contactPerson,
        contactChannel: followUpForm.contactChannel,
        promisedDate: followUpForm.promisedDate || null,
        promisedAmount: followUpForm.promisedAmount ? Number(followUpForm.promisedAmount) : null,
        notes: followUpForm.notes,
      });

      showToast({
        title: 'Follow-up Logged',
        message: 'Commitment date and reminder saved to client ledger.',
        type: 'success',
      });
      setFollowUpModalOpen(false);
      fetchCollections();
    } catch (err) {
      console.error('Failed to save follow-up', err);
      showToast({
        title: 'Save Failed',
        message: err.response?.data?.error || 'Could not save follow-up promise.',
        type: 'error',
      });
    } finally {
      setSavingFollowUp(false);
    }
  };

  // Filter invoices
  const filteredInvoices = data.invoices.filter((inv) => {
    if (filterBucket === 'OVERDUE') return inv.overdueDays > 0;
    if (filterBucket === 'LAPSED') return inv.hasLapsedPromise;
    return true;
  });

  return (
    <div className="space-y-6 pb-20 md:pb-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="glass-card p-6 rounded-[28px] border border-white/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-1">
            <Receipt className="w-3.5 h-3.5 text-amber-600" />
            Receivables & Cash Inflow Control
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Collections Cockpit & Payment Follow-ups
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            1-Tap WhatsApp reminders, aging-ordered unpaid bills, and promised date tracking
          </p>
        </div>

        <button
          onClick={fetchCollections}
          disabled={loading}
          className="p-2.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer self-start sm:self-auto"
          title="Refresh collections"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* KPI Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-2xl border border-rose-200 bg-rose-50/50">
          <div className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
            Total Overdue Receivables
          </div>
          <div className="text-2xl font-black font-mono text-rose-900 mt-1">
            ₹{data.totalOverdueRupees.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-rose-600 mt-0.5">Past client credit due dates</div>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-amber-200 bg-amber-50/50">
          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
            Lapsed Commitments
          </div>
          <div className="text-2xl font-black font-mono text-amber-900 mt-1">
            {data.lapsedPromisesCount} Overdue Promises
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">Promised settlement date expired</div>
        </div>

        <div className="glass-card p-4 rounded-2xl border border-slate-200 bg-white/70">
          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Pending Invoices
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 mt-1">
            {data.totalInvoicesPending} Bills Unsettled
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Across all client accounts</div>
        </div>
      </div>

      {/* Client Outstanding Summary Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
          <Building2 className="w-4 h-4 text-slate-500" />
          Outstanding Balances by Client
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {data.clientSummaries.map((c) => (
            <div
              key={c.clientId}
              className="glass-card p-4 rounded-2xl border border-slate-200 bg-white/80 hover:bg-white hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                <div className="font-extrabold text-sm text-slate-900">{c.clientName}</div>
                <div className="text-xl font-black font-mono text-[var(--color-primary)] mt-1.5">
                  ₹{c.totalOutstandingRupees.toLocaleString('en-IN')}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100 text-[11px]">
                <span className="text-slate-500">{c.overdueInvoiceCount} overdue bills</span>
                <span className={`font-bold font-mono ${c.maxOverdueDays > 30 ? 'text-rose-600' : 'text-slate-700'}`}>
                  Max: {c.maxOverdueDays}d
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Overdue Invoices Table with Filter Pills */}
      <div className="glass-card p-5 rounded-[24px] border border-white/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Unpaid Invoices Queue (Ordered by Age & Value)
          </h2>

          <div className="flex bg-slate-100 p-1 rounded-full text-xs font-bold border border-slate-200 self-start sm:self-auto">
            <button
              onClick={() => setFilterBucket('ALL')}
              className={`px-3 py-1 rounded-full transition-all ${filterBucket === 'ALL' ? 'bg-[var(--color-primary)] text-white shadow-xs' : 'text-slate-600'}`}
            >
              All Unpaid ({data.invoices.length})
            </button>
            <button
              onClick={() => setFilterBucket('OVERDUE')}
              className={`px-3 py-1 rounded-full transition-all ${filterBucket === 'OVERDUE' ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600'}`}
            >
              Overdue Only
            </button>
            <button
              onClick={() => setFilterBucket('LAPSED')}
              className={`px-3 py-1 rounded-full transition-all ${filterBucket === 'LAPSED' ? 'bg-amber-600 text-white shadow-xs' : 'text-slate-600'}`}
            >
              Lapsed Commitments ({data.lapsedPromisesCount})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-300" />
            Loading invoices and follow-up ledger...
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No invoices match the selected filter.
          </div>
        ) : (
          <div className="rounded-2xl overflow-hidden border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="p-3 pl-4">Invoice / Client</th>
                  <th className="p-3">Due Date / Aging</th>
                  <th className="p-3">Balance Due</th>
                  <th className="p-3">Latest Promise / Follow-up</th>
                  <th className="p-3 pr-4 text-right">Quick Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.invoiceId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="p-3 pl-4">
                      <div className="font-extrabold text-slate-900 font-mono">{inv.invoiceNo}</div>
                      <div className="text-slate-500 font-semibold mt-0.5">{inv.clientName}</div>
                      <div className="text-[10px] text-slate-400">Total: ₹{inv.totalRupees.toLocaleString('en-IN')}</div>
                    </td>

                    <td className="p-3">
                      <div className="font-mono text-slate-700">{inv.dueDate}</div>
                      {inv.overdueDays > 0 ? (
                        <span className="inline-block mt-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-mono">
                          {inv.overdueDays} DAYS OVERDUE
                        </span>
                      ) : (
                        <span className="inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                          Current (Not due)
                        </span>
                      )}
                    </td>

                    <td className="p-3">
                      <div className="text-sm font-black font-mono text-rose-700">
                        ₹{inv.balanceDueRupees.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Paid: ₹{inv.paidRupees.toLocaleString('en-IN')}
                      </div>
                    </td>

                    <td className="p-3">
                      {inv.latestFollowUp ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-800">
                              Promised: {inv.latestFollowUp.promisedDate || 'No date'}
                            </span>
                            {inv.hasLapsedPromise && (
                              <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-500 text-white animate-pulse">
                                LAPSED
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">
                            {inv.latestFollowUp.notes}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 text-[11px] italic">No follow-up logged yet</span>
                      )}
                    </td>

                    <td className="p-3 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <a
                          href={inv.whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 bg-emerald-600 text-white font-bold rounded-xl text-xs hover:bg-emerald-700 transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                          title="1-Tap WhatsApp Reminder"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">WhatsApp</span>
                        </a>

                        <a
                          href={inv.emailUrl}
                          className="p-1.5 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-all cursor-pointer"
                          title="Email Reminder"
                        >
                          <Mail className="w-3.5 h-3.5 text-slate-600" />
                        </a>

                        <button
                          onClick={() => openLogModal(inv)}
                          className="px-2.5 py-1.5 bg-[var(--color-primary)] text-white font-bold rounded-xl text-xs hover:bg-[#011e2a] transition-all flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>Log Call</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Follow-up Promise Logger Modal */}
      {followUpModalOpen && selectedInvoice && (
        <Modal
          title={`Log Payment Commitment: ${selectedInvoice.invoiceNo}`}
          onClose={() => setFollowUpModalOpen(false)}
        >
          <form onSubmit={handleSaveFollowUp} className="space-y-4 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="font-bold text-slate-900">{selectedInvoice.clientName}</div>
              <div className="text-slate-500 font-mono mt-0.5">
                Outstanding Balance: <strong className="text-rose-700">₹{selectedInvoice.balanceDueRupees.toLocaleString('en-IN')}</strong>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Contact Person</label>
                <input
                  type="text"
                  required
                  value={followUpForm.contactPerson}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, contactPerson: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium focus:outline-none"
                  placeholder="e.g. Ramesh Accounts"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Channel</label>
                <select
                  value={followUpForm.contactChannel}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, contactChannel: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium focus:outline-none"
                >
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="PHONE">Phone Call</option>
                  <option value="EMAIL">Email</option>
                  <option value="IN_PERSON">In-Person Meeting</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Promised Settlement Date</label>
                <input
                  type="date"
                  value={followUpForm.promisedDate}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, promisedDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Promised Amount (INR)</label>
                <input
                  type="number"
                  value={followUpForm.promisedAmount}
                  onChange={(e) => setFollowUpForm({ ...followUpForm, promisedAmount: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium focus:outline-none font-mono"
                  placeholder="Amount"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-600 block mb-1">Conversation Notes / Call Summary</label>
              <textarea
                required
                rows={3}
                value={followUpForm.notes}
                onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl font-medium focus:outline-none"
                placeholder="Details of conversation, reasons for delay, expected payment mode..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFollowUpModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-700 font-bold rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingFollowUp}
                className="px-5 py-2 bg-[var(--color-primary)] text-white font-bold rounded-xl hover:bg-[#011e2a] cursor-pointer shadow-xs disabled:opacity-50"
              >
                {savingFollowUp ? 'Saving...' : 'Save Commitment'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
