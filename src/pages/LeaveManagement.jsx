import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, Button, Modal, formatDate, formatCurrency } from '../components/UI/index.jsx';
import { DataTable, FormField } from '../components/ui';
import { useToast } from '../context/ToastContext.jsx';
import { Calendar, Plus, Calculator, CheckCircle2, XCircle, Clock, ShieldCheck, UserCheck } from 'lucide-react';

export default function LeaveManagement() {
  const { showToast } = useToast();
  const [balances, setBalances] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Apply Leave Modal
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [entityType, setEntityType] = useState('WORKER');
  const [entityId, setEntityId] = useState('w-1');
  const [leaveType, setLeaveType] = useState('CASUAL');
  const [fromDate, setFromDate] = useState(new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');

  // Encashment Calculator
  const [showEncashmentModal, setShowEncashmentModal] = useState(false);
  const [encashDays, setEncashDays] = useState(15);
  const [dailyRate, setDailyRate] = useState(650);

  useEffect(() => {
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [bRes, aRes] = await Promise.all([
        api.get('/leaves/balances'),
        api.get('/leaves/applications'),
      ]);
      setBalances(bRes.data || []);
      setApplications(aRes.data || []);
    } catch (err) {
      console.error('Failed to load leave records', err);
      setError('Failed to load leave records. Please check your network and retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    try {
      const d1 = new Date(fromDate);
      const d2 = new Date(toDate);
      const totalDays = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24)) + 1);

      await api.post('/leaves/apply', {
        entityType,
        entityId,
        leaveType,
        fromDate,
        toDate,
        totalDays,
        reason,
      });
      showToast('Leave application submitted for approval successfully. Sundays and company holidays were excluded automatically.', 'success');
      setShowApplyModal(false);
      setReason('');
      fetchLeaveData();
    } catch (err) {
      showToast(err.response?.data?.error || 'Failed to apply leave', 'error');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.post(`/leaves/${id}/status`, { status });
      showToast(`Leave application marked as ${status}.`, 'success');
      fetchLeaveData();
    } catch (err) {
      showToast('Failed to update leave status', 'error');
    }
  };

  const columns = [
    {
      key: 'entityId',
      header: 'Personnel',
      render: (id, app) => (
        <div>
          <div className="font-bold text-slate-900 truncate" title={id}>{id}</div>
          <div className="text-[10px] text-slate-500 font-semibold">{app.entityType}</div>
        </div>
      )
    },
    {
      key: 'leaveType',
      header: 'Leave Type',
      render: (type) => (
        <span className="font-semibold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-md text-xs">
          {type}
        </span>
      )
    },
    {
      key: 'dateRange',
      header: 'Date Range',
      render: (_, app) => (
        <span className="font-mono text-slate-700 text-xs">
          {formatDate(app.fromDate)} → {formatDate(app.toDate)}
        </span>
      )
    },
    {
      key: 'totalDays',
      header: 'Days',
      align: 'center',
      render: (days) => (
        <span className="font-bold font-mono text-slate-900 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
          {days}d
        </span>
      )
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (r) => <span className="text-slate-600 truncate block max-w-xs" title={r}>{r}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (status) => (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
          status === 'APPROVED' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
          status === 'REJECTED' ? 'bg-rose-50 text-rose-800 border border-rose-200' :
          'bg-amber-50 text-amber-800 border border-amber-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${
            status === 'APPROVED' ? 'bg-emerald-500' :
            status === 'REJECTED' ? 'bg-rose-500' : 'bg-amber-500'
          }`} />
          {status}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, app) => app.status === 'PENDING' ? (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            onClick={() => handleUpdateStatus(app.id, 'APPROVED')}
            className="!h-7 !px-2.5 !text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleUpdateStatus(app.id, 'REJECT')}
            className="!h-7 !px-2.5 !text-[11px] text-rose-700 border-rose-200 hover:bg-rose-50"
          >
            Reject
          </Button>
        </div>
      ) : (
        <span className="text-slate-400 text-xs">Processed</span>
      )
    }
  ];

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 text-[var(--color-primary)] text-xs font-semibold mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] animate-pulse" />
            Leave request register
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Leave Requests & Approvals
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Every Sunday and the national holiday calendar are company holidays. Personal leave requires approval and does not include company holiday dates.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowEncashmentModal(true)}
            className="flex items-center gap-2"
          >
            <Calculator className="w-4 h-4 text-slate-600" />
            Encashment Calculator
          </Button>
          <Button
            variant="gold"
            size="sm"
            onClick={() => setShowApplyModal(true)}
            className="flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Apply Leave
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
        <strong>Calendar rule:</strong> Every Sunday, Republic Day, Independence Day, Gandhi Jayanti, and any owner-confirmed national holiday are company holidays. Normal dates remain working dates.
      </div>

      {/* Quota Balances Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {balances.map((b) => (
          <div key={b.id} className="backdrop-blur-xl bg-white/70 rounded-[24px] border border-white/80 p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-slate-900 text-sm truncate" title={b.entityId}>{b.entityId}</div>
                <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider mt-0.5">
                  {b.entityType === 'WORKER' ? 'Field Workforce' : 'Office Staff'}
                </div>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">FY {b.year}</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-100/80">
              <div className="p-2.5 bg-white/60 rounded-xl border border-white/90 shadow-2xs">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Casual</div>
                <div className="text-base font-bold font-mono text-slate-900 mt-0.5">{b.casualBalance}d</div>
              </div>
              <div className="p-2.5 bg-white/60 rounded-xl border border-white/90 shadow-2xs">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Sick</div>
                <div className="text-base font-bold font-mono text-slate-900 mt-0.5">{b.sickBalance}d</div>
              </div>
              <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100/60 shadow-2xs">
                <div className="text-[10px] text-emerald-600 font-bold uppercase">Earned</div>
                <div className="text-base font-bold font-mono text-emerald-700 mt-0.5">{b.earnedBalance}d</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Leave Applications Table */}
      <DataTable
        columns={columns}
        data={applications}
        keyField="id"
        loading={loading}
        error={error}
        onRetry={fetchLeaveData}
        searchPlaceholder="Search leave applications..."
        searchKeys={['entityId', 'leaveType', 'reason', 'status']}
        emptyTitle="No Leave Applications"
        emptySubtext="There are no active leave applications queued for approval."
        emptyAction={
          <Button variant="gold" size="sm" onClick={() => setShowApplyModal(true)}>
            + Submit Leave Request
          </Button>
        }
      />

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <Modal title="Submit Formal Leave Application" isOpen={showApplyModal} onClose={() => setShowApplyModal(false)}>
          <form onSubmit={handleApplyLeave} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Personnel Type" required>
                <select
                  value={entityType}
                  onChange={(e) => setEntityType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                >
                  <option value="WORKER">Field Worker</option>
                  <option value="STAFF">Internal Staff</option>
                </select>
              </FormField>
              <FormField label="Leave Type" required>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                >
                  <option value="CASUAL">Casual Leave (CL)</option>
                  <option value="SICK">Sick Leave (SL)</option>
                  <option value="EARNED">Earned / Privilege Leave (EL)</option>
                </select>
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="From Date" required>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  required
                />
              </FormField>
              <FormField label="To Date" required>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  required
                />
              </FormField>
            </div>

            <FormField label="Reason for Leave" required helper="Sundays and company holidays inside the date range are excluded automatically.">
              <textarea
                rows="3"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Medical illness or urgent family travel"
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                required
              />
            </FormField>

            <div className="flex justify-end gap-2.5 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowApplyModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="gold"
                size="sm"
                type="submit"
              >
                Submit Application
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Exit Encashment Calculator Modal */}
      {showEncashmentModal && (
        <Modal title="Separation Earned Leave Encashment Calculator" isOpen={showEncashmentModal} onClose={() => setShowEncashmentModal(false)}>
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              Calculate statutory leave encashment payable during full and final settlement (Payment of Wages Act compliance):
            </p>

            <div className="grid grid-cols-2 gap-3 bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/70">
              <FormField label="Accumulated Earned Leave (Days)">
                <input
                  type="number"
                  value={encashDays}
                  onChange={(e) => setEncashDays(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-center font-bold"
                />
              </FormField>
              <FormField label="Daily Wage Rate (₹)">
                <input
                  type="number"
                  value={dailyRate}
                  onChange={(e) => setDailyRate(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-center font-bold"
                />
              </FormField>
            </div>

            <div className="p-4 bg-[var(--color-primary)] text-white rounded-2xl flex justify-between items-center shadow-md">
              <div>
                <div className="text-[10px] font-bold text-slate-300 uppercase">Gross Leave Encashment Payable</div>
                <div className="text-xl font-bold font-mono mt-0.5">{formatCurrency(encashDays * dailyRate)}</div>
              </div>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                Tax Exempt
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="gold"
                size="sm"
                onClick={() => setShowEncashmentModal(false)}
              >
                Close Calculator
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
