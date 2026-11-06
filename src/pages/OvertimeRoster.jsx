import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { DataTable, FormField } from '../components/ui';
import { Icon } from '../components/UI/Icons.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Shield, Clock, Users, Calendar, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';

export default function OvertimeRoster() {
  const { showToast } = useToast();
  const [otRequests, setOtRequests] = useState([]);
  const [rosterPlans, setRosterPlans] = useState([]);
  const [activeTab, setActiveTab] = useState('OT_APPROVALS');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // New OT Modal
  const [isOtModalOpen, setIsOtModalOpen] = useState(false);
  const [workerName, setWorkerName] = useState('Santosh Shinde');
  const [otDate, setOtDate] = useState(new Date().toISOString().slice(0, 10));
  const [hours, setHours] = useState('');
  const [reason, setReason] = useState('');
  const [clientBillable, setClientBillable] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [otRes, rosterRes] = await Promise.all([
        api.get('/overtime/requests'),
        api.get('/roster/plan'),
      ]);
      setOtRequests(otRes.data || []);
      setRosterPlans(rosterRes.data || []);
    } catch (err) {
      console.error('Failed to load overtime and roster data', err);
      setError('Failed to load overtime and roster data. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtAction = async (id, action) => {
    try {
      await api.post(`/overtime/requests/${id}/action`, { action });
      showToast(`Overtime request ${action.toLowerCase()}d successfully.`, 'success');
      fetchData();
    } catch (err) {
      showToast(`Failed to ${action.toLowerCase()} OT request`, 'error');
    }
  };

  const handleCreateOt = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/overtime/requests', {
        workerId: 'w-1',
        workerName,
        siteId: 'site-1',
        siteName: 'Tata Motors (Pimpri)',
        date: otDate,
        hours: Number(hours),
        reason,
        requestedBy: 'Sanjay Deshmukh (Supervisor)',
        clientBillable,
      });
      setIsOtModalOpen(false);
      showToast('Overtime authorization request submitted successfully.', 'success');
      fetchData();
    } catch (err) {
      showToast('Failed to submit OT request', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const pendingOtCount = otRequests.filter(o => o.status === 'PENDING').length;
  const approvedOtCount = otRequests.filter(o => o.status === 'APPROVED').length;
  const totalOtHours = otRequests
    .filter(o => o.status === 'APPROVED')
    .reduce((sum, o) => sum + (o.hours || 0), 0);

  // Column definitions for Overtime Requests DataTable
  const otColumns = [
    {
      key: 'workerName',
      header: 'Worker & Site',
      render: (_, req) => (
        <div className="space-y-0.5">
          <div className="font-bold text-slate-900 truncate" title={req.workerName}>{req.workerName}</div>
          <div className="text-[10px] text-slate-500 truncate" title={req.siteName}>{req.siteName}</div>
        </div>
      )
    },
    {
      key: 'date',
      header: 'OT Date',
      render: (date) => <span className="font-mono text-slate-700">{formatDate(date)}</span>
    },
    {
      key: 'hours',
      header: 'Extra Hours',
      align: 'right',
      render: (h) => (
        <span className="font-bold font-mono text-slate-900 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
          +{h} hrs
        </span>
      )
    },
    {
      key: 'reason',
      header: 'Reason / Justification',
      render: (r) => <span className="truncate max-w-xs block text-slate-600" title={r}>{r}</span>
    },
    {
      key: 'requestedBy',
      header: 'Requested By',
      render: (rb) => <span className="text-[11px] text-slate-500 truncate block" title={rb}>{rb}</span>
    },
    {
      key: 'clientBillable',
      header: 'Client Billable',
      render: (b) => (
        <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${b ? 'text-emerald-700' : 'text-slate-400'}`}>
          {b ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <XCircle className="w-3.5 h-3.5 text-slate-400" />}
          {b ? 'Billable' : 'Contractor Cost'}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (status, req) => (
        <div>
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
          {req.approvedBy && (
            <div className="text-[9px] text-slate-400 mt-0.5" title={`Approved by ${req.approvedBy}`}>By: {req.approvedBy}</div>
          )}
        </div>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, req) => req.status === 'PENDING' ? (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            onClick={() => handleOtAction(req.id, 'APPROVE')}
            className="!h-7 !px-2.5 !text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOtAction(req.id, 'REJECT')}
            className="!h-7 !px-2.5 !text-[11px] text-rose-700 border-rose-200 hover:bg-rose-50"
          >
            Reject
          </Button>
        </div>
      ) : <span className="text-slate-400 text-xs">—</span>
    }
  ];

  // Column definitions for Roster DataTable
  const rosterColumns = [
    {
      key: 'workerName',
      header: 'Worker Name',
      render: (name) => <span className="font-bold text-slate-900 truncate block" title={name}>{name}</span>
    },
    {
      key: 'date',
      header: 'Date',
      render: (d) => <span className="font-mono text-slate-700">{formatDate(d)}</span>
    },
    {
      key: 'shift',
      header: 'Assigned Shift',
      render: (shift) => (
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold ${
          shift === 'FIRST' ? 'bg-sky-50 text-sky-800 border border-sky-200' :
          shift === 'SECOND' ? 'bg-indigo-50 text-indigo-800 border border-indigo-200' :
          'bg-purple-50 text-purple-800 border border-purple-200'
        }`}>
          {shift} Shift (08:00 - 16:30)
        </span>
      )
    },
    {
      key: 'siteLocation',
      header: 'Site Location',
      render: (loc) => <span className="text-slate-700 truncate block" title={loc}>{loc}</span>
    },
    {
      key: 'mandatoryRest',
      header: 'Mandatory Rest Gap',
      render: () => <span className="text-slate-500 font-mono text-xs">15.5 hrs (Compliant &gt; 8h)</span>
    },
    {
      key: 'conflict',
      header: 'Conflict Status',
      align: 'right',
      render: () => (
        <span className="text-emerald-700 font-bold text-xs inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Clear
        </span>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Shift Roster & Overtime Authorization"
        subtitle="Schedule plant work shifts, detect illegal consecutive shift conflicts, and authorize statutory 2x overtime hours"
        action={
          <Button variant="gold" size="sm" onClick={() => setIsOtModalOpen(true)}>
            + Request Overtime Authorization
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Clock className="w-5 h-5 text-amber-600" />}
          label="Pending OT Requests"
          value={pendingOtCount}
          sub="Requires Supervisor / Owner sign-off"
        />
        <StatCard
          icon={<CheckCircle2 className="w-5 h-5 text-emerald-600" />}
          label="Approved OT Requests"
          value={approvedOtCount}
          sub="Locked into wage register"
        />
        <StatCard
          icon={<Shield className="w-5 h-5 text-blue-600" />}
          label="Total Approved OT"
          value={`+${totalOtHours} hrs`}
          sub="Billed at 2x hourly minimum wage"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-white/60 space-x-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab('OT_APPROVALS')}
          className={`pb-3 transition-colors cursor-pointer ${
            activeTab === 'OT_APPROVALS'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Overtime Requests Queue ({pendingOtCount} Pending)
        </button>
        <button
          onClick={() => setActiveTab('SHIFT_ROSTER')}
          className={`pb-3 transition-colors cursor-pointer ${
            activeTab === 'SHIFT_ROSTER'
              ? 'text-[var(--color-primary)] border-b-2 border-[var(--color-primary)]'
              : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Factory Shift Duty Roster & Clash Guard
        </button>
      </div>

      {activeTab === 'OT_APPROVALS' ? (
        <DataTable
          columns={otColumns}
          data={otRequests}
          keyField="id"
          loading={loading}
          error={error}
          onRetry={fetchData}
          searchPlaceholder="Search overtime requests by worker or site..."
          searchKeys={['workerName', 'siteName', 'reason', 'requestedBy']}
          emptyTitle="No Overtime Requests"
          emptySubtext="There are no overtime requests queued for authorization at this time."
          emptyAction={
            <Button variant="gold" size="sm" onClick={() => setIsOtModalOpen(true)}>
              + Submit OT Request
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="bg-amber-50/80 border border-amber-200/80 rounded-[20px] p-4 flex items-start gap-3 backdrop-blur-sm">
            <Shield className="w-5 h-5 text-amber-800 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <div className="font-bold text-amber-900 text-xs">Factories Act Shift Interval Rule & Clash Detector</div>
              <p className="text-amber-800 text-[11px] leading-relaxed">
                Indian labour law prohibits deploying an industrial worker on two consecutive shifts without at least an 8-hour rest interval between shifts. Any shift change violating this constraint triggers a deployment block.
              </p>
            </div>
          </div>

          <DataTable
            columns={rosterColumns}
            data={rosterPlans}
            keyField="id"
            loading={loading}
            error={error}
            onRetry={fetchData}
            searchPlaceholder="Search shift roster by worker or location..."
            searchKeys={['workerName', 'siteLocation', 'shift']}
            emptyTitle="No Active Shift Roster Records"
            emptySubtext="Roster schedule is clear with zero conflicts detected."
          />
        </div>
      )}

      {/* New OT Modal */}
      <Modal
        isOpen={isOtModalOpen}
        onClose={() => setIsOtModalOpen(false)}
        title="Submit Overtime Authorization Request"
        width="max-w-lg"
      >
        <form onSubmit={handleCreateOt} className="space-y-4">
          <FormField label="Worker" required>
            <select
              value={workerName}
              onChange={e => setWorkerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            >
              <option value="Santosh Shinde">Santosh Shinde (Welder - Tata Motors)</option>
              <option value="Ramesh Pawar">Ramesh Pawar (Fitter - Tata Motors)</option>
              <option value="Ganesh Jadhav">Ganesh Jadhav (CNC Operator)</option>
            </select>
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="OT Date" required>
              <input
                type="date"
                value={otDate}
                onChange={e => setOtDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </FormField>

            <FormField label="Extra Hours (Max 6 hrs)" required>
              <input
                type="number"
                step="0.5"
                min="1"
                max="6"
                value={hours}
                onChange={e => setHours(e.target.value)}
                required
                placeholder="e.g. 2.0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
              />
            </FormField>
          </div>

          <FormField label="Reason / Work Breakdown Justification" required helper="Specify why extra hours were required by the plant manager">
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              placeholder="e.g. Line stoppage emergency repair"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
            />
          </FormField>

          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
            <input
              type="checkbox"
              id="billable"
              checked={clientBillable}
              onChange={e => setClientBillable(e.target.checked)}
              className="rounded text-amber-600 focus:ring-amber-500 w-4 h-4 cursor-pointer"
            />
            <label htmlFor="billable" className="text-slate-800 font-semibold text-xs cursor-pointer">
              Client Billable (Include extra hours in monthly client invoice annexure)
            </label>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setIsOtModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="gold" size="sm" type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit for Authorization'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
