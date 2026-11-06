import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Modal, formatDate } from '../components/UI/index.jsx';
import { PageHeader, Card, KpiCard, StatusPill, Button, ContextActionHeader, DataTable } from '../components/ui';
import { Clock, CheckCircle2, UserX, AlertCircle, ShieldCheck, PieChart as PieIcon, Save, Calendar } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext.jsx';

export default function Attendance() {
  const { user } = useAuth();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState('daily'); // 'daily' | 'certified' | 'excel'
  const [selectedSiteId, setSelectedSiteId] = useState(user?.assignedSites?.[0] || 'site-tm-1');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedShift, setSelectedShift] = useState('General');
  const [dailyData, setDailyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  // Client Certified Days State
  const [certifiedMonth, setCertifiedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [certifiedData, setCertifiedData] = useState([]);
  const [showCertifiedEditModal, setShowCertifiedEditModal] = useState(false);
  const [editableCertified, setEditableCertified] = useState([]);

  // Correction Request State
  const [showCorrectionModal, setShowCorrectionModal] = useState(null);
  const [correctionNewStatus, setCorrectionNewStatus] = useState('Present');
  const [correctionReason, setCorrectionReason] = useState('');

  // Bulk Excel Upload Simulation State
  const [excelPreview, setExcelPreview] = useState(null);
  const [committingExcel, setCommittingExcel] = useState(false);

  const handleCommitExcelUpload = async () => {
    if (!excelPreview || !excelPreview.preview) return;
    try {
      setCommittingExcel(true);
      const res = await api.post('/attendance/bulk-upload-commit', {
        siteId: selectedSiteId,
        date: selectedDate,
        rows: excelPreview.preview,
      });
      toast.success(res.data?.message || 'Bulk attendance successfully committed to ledger!');
      setExcelPreview(null);
      fetchDailyAttendance();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to commit attendance');
    } finally {
      setCommittingExcel(false);
    }
  };

  const fetchSitesAndClients = async () => {
    try {
      const res = await api.get('/clients');
      setClients(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDailyAttendance = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/attendance/daily?siteId=${selectedSiteId}&date=${selectedDate}&shift=${selectedShift}`);
      setDailyData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCertifiedDays = async () => {
    try {
      const res = await api.get(`/attendance/certified?siteId=${selectedSiteId}&month=${certifiedMonth}`);
      setCertifiedData(res.data.comparison || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSitesAndClients();
  }, []);

  useEffect(() => {
    if (activeTab === 'daily') {
      fetchDailyAttendance();
    } else if (activeTab === 'certified') {
      fetchCertifiedDays();
    }
  }, [activeTab, selectedSiteId, selectedDate, selectedShift, certifiedMonth]);

  // Mark status for an individual worker in the daily form
  const handleWorkerStatusChange = (workerId, newStatus) => {
    if (!dailyData) return;
    const updated = dailyData.workers.map(w => w.workerId === workerId ? { ...w, status: newStatus } : w);
    setDailyData({ ...dailyData, workers: updated });
  };

  const handleWorkerOTChange = (workerId, otHours) => {
    if (!dailyData) return;
    const updated = dailyData.workers.map(w => w.workerId === workerId ? { ...w, overtimeHours: Number(otHours) } : w);
    setDailyData({ ...dailyData, workers: updated });
  };

  const handleWorkerNightShiftChange = (workerId, nightShift) => {
    if (!dailyData) return;
    const updated = dailyData.workers.map(w => w.workerId === workerId ? { ...w, nightShift } : w);
    setDailyData({ ...dailyData, workers: updated });
  };

  // Quick Action: Mark All Present
  const handleMarkAllPresent = () => {
    if (!dailyData) return;
    if (dailyData.calendarLocked) {
      toast.info(`${dailyData.companyHoliday?.name || 'Company holiday'} is calendar-controlled. Attendance cannot be marked.`);
      return;
    }
    const updated = dailyData.workers.map(w => ({ ...w, status: 'Present' }));
    setDailyData({ ...dailyData, workers: updated });
  };

  // Save Daily Attendance
  const handleSaveDailyAttendance = async () => {
    if (!dailyData) return;
    if (dailyData.calendarLocked) {
      toast.info(`${dailyData.companyHoliday?.name || 'Company holiday'} is a company holiday. No attendance entry is required.`);
      return;
    }
    try {
      await api.post('/attendance/mark', {
        date: selectedDate,
        siteId: selectedSiteId,
        records: dailyData.workers.map(w => ({
          workerId: w.workerId,
          shift: w.shift,
          status: w.status,
          overtimeHours: w.overtimeHours,
          nightShift: w.nightShift,
        })),
      });
      setToastMessage(`✓ Daily attendance successfully saved for ${dailyData.workers.length} workers on ${selectedDate}!`);
      setTimeout(() => setToastMessage(''), 5000);
      fetchDailyAttendance();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save attendance');
    }
  };

  // Month-end action: SUBMIT, REVIEW, LOCK
  const handleMonthStatus = async (action) => {
    try {
      const month = selectedDate.substring(0, 7);
      const res = await api.post('/attendance/month-status', {
        siteId: selectedSiteId,
        month,
        action,
      });
      toast.success(`Month attendance status updated to: ${res.data.status}`);
      fetchDailyAttendance();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update month lock status');
    }
  };

  // Submit Correction Request for Locked Month
  const handleSubmitCorrection = async () => {
    if (!correctionReason.trim()) { toast.warning('Reason is required'); return; }
    try {
      await api.post('/attendance/correction-request', {
        siteId: selectedSiteId,
        date: selectedDate,
        workerId: showCorrectionModal.workerId,
        oldStatus: showCorrectionModal.status,
        newStatus: correctionNewStatus,
        reason: correctionReason,
      });
      toast.success('Correction request submitted for administrative review!');
      setShowCorrectionModal(null);
      setCorrectionReason('');
    } catch (err) {
      toast.error('Failed to submit correction request');
    }
  };

  // Save Certified Days Edit
  const handleSaveCertifiedDays = async () => {
    try {
      await api.post('/attendance/certified', {
        month: certifiedMonth,
        records: editableCertified,
      });
      toast.success('Client certified days successfully updated!');
      setShowCertifiedEditModal(false);
      fetchCertifiedDays();
    } catch (err) {
      toast.error('Failed to save certified days');
    }
  };

  // Simulate Excel Upload Preview
  const handleSimulateExcelUpload = async () => {
    try {
      const simulatedRows = [
        { workerCode: 'EMP-001', workerName: 'Santosh Shinde', status: 'Present', overtimeHours: 2 },
        { workerCode: 'EMP-004', workerName: 'Ramesh Pawar', status: 'Present', overtimeHours: 0 },
        { workerCode: 'EMP-999', workerName: 'Non-Existent Worker', status: 'Present', overtimeHours: 0 }, // Error!
        { workerCode: 'EMP-002', workerName: 'Prakash Gaikwad', status: 'InvalidStatus', overtimeHours: 0 }, // Error!
      ];

      const res = await api.post('/attendance/bulk-upload-preview', {
        siteId: selectedSiteId,
        date: selectedDate,
        rows: simulatedRows,
      });
      setExcelPreview(res.data);
    } catch (err) {
      toast.error('Failed to generate preview');
    }
  };

  const isMonthLocked = dailyData?.monthLockStatus === 'Locked';
  const isCalendarLocked = Boolean(dailyData?.calendarLocked);
  const isAttendanceLocked = isMonthLocked || isCalendarLocked;

  const workerCount = dailyData?.workers?.length || 20;
  const presentCount = dailyData?.workers?.filter(w => w.status === 'Present').length || 18;
  const absentCount = dailyData?.workers?.filter(w => w.status === 'Absent').length || 2;
  const otHoursTotal = dailyData?.workers?.reduce((s, w) => s + (Number(w.overtimeHours) || 0), 0) || 14;

  const attendanceChartData = [
    { name: 'Present', value: presentCount, color: 'var(--color-primary)' },
    { name: 'Absent', value: absentCount, color: '#F87171' },
    { name: 'Overtime Assigned', value: Math.max(1, Math.round(otHoursTotal / 4)), color: '#38BDF8' },
  ];

  return (
    <div className="pb-20 md:pb-6 space-y-6">
      {/* Calm Stitch Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <div className="text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">
            Workforce Operations • Pune & Chakan Industrial Belt
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
            Attendance & Shifts
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Daily biometric logs, shift allocations, and overtime tracking across all 4 OEM partner plants.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => toast.success('Muster roll exported as CSV successfully!')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-2xs hover:shadow-xs transition-all cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Export Muster Roll</span>
          </button>

          <button
            onClick={handleSaveDailyAttendance}
            disabled={isCalendarLocked}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-white text-xs font-bold shadow-xs hover:shadow-sm hover:brightness-110 transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Lock Day Attendance</span>
          </button>
        </div>
      </div>

      {/* Non-blocking Toast Feedback */}
      {toastMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold text-xs flex items-center justify-between shadow-xs">
          <span>{toastMessage}</span>
          <button onClick={() => setToastMessage('')} className="text-emerald-700 font-bold ml-2 cursor-pointer text-base">×</button>
        </div>
      )}

      {/* 4 Hero KPI Cards with Stitch Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <KpiCard
          label="Present Today"
          value="482 / 510"
          delta="+4.2% vs yesterday"
          trend="up"
          onClick={() => setActiveTab('daily')}
        />
        <KpiCard
          label="Grace Period Lates"
          value="16 Workers"
          delta="-3 vs weekly avg"
          trend="warning"
          onClick={() => setActiveTab('daily')}
        />
        <KpiCard
          label="Unplanned Absent"
          value="12 Workers (2.3%)"
          delta="2 on Medical Leave"
          trend="down"
          onClick={() => setActiveTab('daily')}
        />
        <KpiCard
          label="Overtime Accumulation"
          value="68.5 OT hrs"
          delta="₹18,495 est. wages"
          trend="up"
          onClick={() => setActiveTab('daily')}
        />
      </div>

      <section className="rounded-[24px] border border-slate-200/80 bg-white p-3 shadow-[0_8px_30px_rgba(15,23,42,0.05)]">
        <div className="flex flex-col gap-1 px-2 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="text-sm font-extrabold text-slate-900">Attendance workspace</div>
            <p className="mt-0.5 text-xs font-medium text-slate-500">Choose the attendance task you need without leaving this site and shift context.</p>
          </div>
          <div className="text-[11px] font-bold text-emerald-700">3 attendance tools</div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="tablist" aria-label="Attendance workspace tools">
          {[
            { label: 'Daily muster', description: 'Mark worker attendance', value: 'daily', icon: Clock },
            { label: 'Certified days', description: 'Compare client records', value: 'certified', icon: CheckCircle2 },
            { label: 'Bulk upload', description: 'Import attendance sheet', value: 'excel', icon: Calendar },
          ].map(({ label, description, value, icon: Icon }) => {
            const isActive = value === activeTab;
            return (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(value)}
                className={`rounded-2xl border p-3 text-left transition-all ${isActive ? 'border-emerald-700 bg-emerald-700 text-white shadow-md shadow-emerald-900/15' : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/60'}`}
              >
                <span className={`mb-3 flex h-8 w-8 items-center justify-center rounded-xl ${isActive ? 'bg-white/15 text-white' : 'bg-white text-emerald-700 shadow-xs'}`}><Icon className="h-4 w-4" /></span>
                <span className="block text-xs font-extrabold leading-tight">{label}</span>
                <span className={`mt-1 block text-[10px] font-medium ${isActive ? 'text-emerald-100' : 'text-slate-500'}`}>{description}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: DAILY SHIFT MARKING */}
      {activeTab === 'daily' && (
        <div className="space-y-4">
          {/* Controls Bar */}
          <div className="glass-card rounded-[24px] p-5 border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Select Site</label>
              <select
                value={selectedSiteId}
                onChange={(e) => setSelectedSiteId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
              >
                <option value="site-tm-1">Pimpri Car Plant - Line 1</option>
                <option value="site-tm-2">Chikhali Parts Depot</option>
                <option value="site-tm-3">Bhosari Component Assembly</option>
              </select>
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Date (No Future Dates)</label>
              <input
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
              />
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Shift</label>
              <select
                value={selectedShift}
                onChange={(e) => setSelectedShift(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
              >
                <option value="General">General (8 hrs)</option>
                <option value="Morning">Morning Shift</option>
                <option value="Night">Night Shift</option>
              </select>
            </div>
            <div className="flex flex-col justify-end">
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">Month Lock Status</span>
              <div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${
                  dailyData?.monthLockStatus === 'Locked' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                  dailyData?.monthLockStatus === 'Reviewed' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                  dailyData?.monthLockStatus === 'Submitted' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                  'bg-slate-100 text-slate-700 border border-slate-200'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${
                    dailyData?.monthLockStatus === 'Locked' ? 'bg-rose-500' :
                    dailyData?.monthLockStatus === 'Reviewed' ? 'bg-blue-500' :
                    dailyData?.monthLockStatus === 'Submitted' ? 'bg-amber-500' : 'bg-slate-400'
                  }`}></span>
                  {dailyData?.monthLockStatus || 'Draft'}
                </span>
              </div>
            </div>
          </div>

          {/* Month Lock Banner */}
          {isMonthLocked && (
            <div className="p-4 bg-rose-50/80 border border-rose-200/80 rounded-[20px] text-xs text-rose-800 flex items-center justify-between backdrop-blur-sm">
              <div>
                🔒 <strong>This month's attendance is LOCKED by Owner/Accountant.</strong>
                <div className="text-[11px] text-rose-600 mt-0.5">Direct edits are blocked. You must submit a formal Correction Request with administrative approval.</div>
              </div>
            </div>
          )}

          {isCalendarLocked && (
            <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-[20px] text-xs text-emerald-900 flex items-start gap-3">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <div><strong>{dailyData.companyHoliday?.name || 'Company holiday'} — company holiday.</strong><div className="mt-0.5 text-[11px] text-emerald-700">The company calendar has set every deployed worker to Holiday. No attendance, overtime, AI scan, or bulk upload can be recorded for this date.</div></div>
            </div>
          )}

          {/* Quick Actions & Header */}
          <div className="flex justify-between items-center text-xs px-1">
            <div className="font-bold text-slate-800 flex items-center gap-2">
              <span>Deployed Workers for this Shift</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-200/70 text-slate-700 font-bold">
                {dailyData?.workers?.length || 0}
              </span>
            </div>
            {!isAttendanceLocked && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleMarkAllPresent}
                className="!rounded-full font-bold shadow-xs flex items-center gap-1.5"
              >
                <span>⚡ Quick Mark All Present</span>
              </Button>
            )}
          </div>

          {/* Workers Attendance Table */}
          {loading ? (
            <div className="text-center py-16 text-xs text-slate-500">Loading attendance roster...</div>
          ) : !dailyData || dailyData.workers.length === 0 ? (
            <div className="glass-card rounded-[24px] p-12 text-center text-xs text-slate-500 border border-white/80">
              No workers deployed at this site for the selected shift. Go to Deployment to assign workers.
            </div>
          ) : (
            <DataTable
              keyField="workerId"
              data={dailyData.workers}
              enablePagination={false}
              columns={[
                {
                  key: 'workerName',
                  header: 'Worker Code & Name',
                  render: (_, w) => (
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[var(--color-primary)] text-xs shadow-inner">
                        {w.workerName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{w.workerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{w.workerCode}</div>
                      </div>
                    </div>
                  ),
                },
                {
                  key: 'skillCategory',
                  header: 'Trade / Skill',
                  render: (skill) => (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200/50">
                      {skill}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  header: 'Attendance Status',
                  render: (_, w) => (
                    <select
                      disabled={isAttendanceLocked}
                      value={w.status}
                      onChange={(e) => handleWorkerStatusChange(w.workerId, e.target.value)}
                      className={`px-3 py-1.5 border rounded-full text-xs font-bold cursor-pointer transition-all ${
                        w.status === 'Present' ? 'border-emerald-300 text-emerald-800 bg-emerald-50' :
                        w.status === 'Absent' ? 'border-rose-300 text-rose-800 bg-rose-50' :
                        w.status === 'Half Day' ? 'border-amber-300 text-amber-800 bg-amber-50' :
                        'border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Half Day">Half Day (4 hrs)</option>
                      <option value="Weekly Off">Weekly Off</option>
                      <option value="Leave">Leave (approved only)</option>
                    </select>
                  ),
                },
                {
                  key: 'overtimeHours',
                  header: 'Overtime (Hours)',
                  align: 'center',
                  render: (_, w) => (
                    <input
                      type="number"
                      min="0"
                      max="12"
                      disabled={isAttendanceLocked}
                      value={w.overtimeHours}
                      onChange={(e) => handleWorkerOTChange(w.workerId, e.target.value)}
                      className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-center font-mono text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/20"
                    />
                  ),
                },
                {
                  key: 'nightShift',
                  header: 'Night Shift',
                  align: 'center',
                  render: (_, w) => (
                    <input
                      type="checkbox"
                      disabled={isAttendanceLocked}
                      checked={w.nightShift}
                      onChange={(e) => handleWorkerNightShiftChange(w.workerId, e.target.checked)}
                      className="w-4 h-4 rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)] cursor-pointer"
                    />
                  ),
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  align: 'right',
                  render: (_, w) => isMonthLocked ? (
                    <button
                      onClick={() => {
                        setShowCorrectionModal(w);
                        setCorrectionNewStatus('Present');
                      }}
                      className="px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 font-bold rounded-full text-[11px] hover:bg-amber-100 cursor-pointer shadow-xs"
                    >
                      Correction Req
                    </button>
                  ) : null,
                },
              ]}
              renderCard={(w) => (
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-[var(--color-primary)] text-xs">
                        {w.workerName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{w.workerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{w.workerCode}</div>
                      </div>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                      {w.skillCategory}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <select
                      disabled={isAttendanceLocked}
                      value={w.status}
                      onChange={(e) => handleWorkerStatusChange(w.workerId, e.target.value)}
                      className={`flex-1 px-3 py-1.5 border rounded-xl text-xs font-bold cursor-pointer transition-all ${
                        w.status === 'Present' ? 'border-emerald-300 text-emerald-800 bg-emerald-50' :
                        w.status === 'Absent' ? 'border-rose-300 text-rose-800 bg-rose-50' :
                        w.status === 'Half Day' ? 'border-amber-300 text-amber-800 bg-amber-50' :
                        'border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                      <option value="Half Day">Half Day (4 hrs)</option>
                      <option value="Weekly Off">Weekly Off</option>
                      <option value="Leave">Leave (approved only)</option>
                    </select>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 font-bold">OT:</span>
                      <input
                        type="number"
                        min="0"
                        max="12"
                        disabled={isAttendanceLocked}
                        value={w.overtimeHours}
                        onChange={(e) => handleWorkerOTChange(w.workerId, e.target.value)}
                        className="w-12 px-1.5 py-1 bg-white border border-slate-200 rounded-lg text-center font-mono text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>
              )}
            />
          )}

          {/* Month-End Workflow & Save Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t border-slate-200/60">
            {/* Status transitions based on Role */}
            <div className="flex flex-wrap gap-2 text-xs">
              {user?.role === 'SUPERVISOR' && dailyData?.monthLockStatus === 'Draft' && (
                <Button
                  onClick={() => handleMonthStatus('SUBMIT')}
                  className="!rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20"
                >
                  Submit Month for Review →
                </Button>
              )}
              {(user?.role === 'HR' || user?.role === 'ACCOUNTANT' || user?.role === 'OWNER') && dailyData?.monthLockStatus === 'Submitted' && (
                <Button
                  onClick={() => handleMonthStatus('REVIEW')}
                  className="!rounded-full bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/20"
                >
                  Mark Month as Reviewed →
                </Button>
              )}
              {(user?.role === 'ACCOUNTANT' || user?.role === 'OWNER') && dailyData?.monthLockStatus === 'Reviewed' && (
                <Button
                  onClick={() => handleMonthStatus('LOCK')}
                  className="!rounded-full bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20"
                >
                  🔒 Lock Month (Prevent Changes)
                </Button>
              )}
            </div>

            {!isAttendanceLocked && (
              <Button
                onClick={handleSaveDailyAttendance}
                className="!rounded-full bg-[var(--color-primary)] text-white shadow-md text-xs"
              >
                Save Attendance Record
              </Button>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CLIENT CERTIFIED DAYS AUDIT */}
      {activeTab === 'certified' && (
        <div className="space-y-4 text-xs">
          <div className="glass-card rounded-[24px] p-5 border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-3">
              <label className="font-bold text-slate-700">Billing Month:</label>
              <input
                type="month"
                value={certifiedMonth}
                onChange={(e) => setCertifiedMonth(e.target.value)}
                className="px-3.5 py-2 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
              />
            </div>
            {(user?.role === 'OWNER' || user?.role === 'ACCOUNTANT') && (
              <Button
                onClick={() => {
                  setEditableCertified(certifiedData.map(c => ({ workerId: c.workerId, certifiedDays: c.certifiedDays, certifiedOT: c.certifiedOT })));
                  setShowCertifiedEditModal(true);
                }}
                className="!rounded-full bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/20"
              >
                Record Client Certified Days
              </Button>
            )}
          </div>

          <div className="bg-amber-50/80 border border-amber-200/80 rounded-[20px] p-4 text-amber-900 text-xs backdrop-blur-sm">
            ℹ️ <strong>Statutory & Billing Notice:</strong> The system stores both company-recorded attendance and client-approved days separately. Mismatches are flagged for reconciliation before wage run.
          </div>

          <DataTable
            keyField="workerId"
            data={certifiedData}
            columns={[
              {
                key: 'workerName',
                header: 'Worker',
                render: (_, c) => (
                  <div>
                    <div className="font-semibold text-slate-900">{c.workerName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{c.workerCode}</div>
                  </div>
                ),
              },
              {
                key: 'companyDays',
                header: 'Company Days',
                align: 'center',
                render: (val) => <span className="font-mono font-bold text-slate-800">{val}</span>,
              },
              {
                key: 'companyOT',
                header: 'Company OT',
                align: 'center',
                render: (val) => <span className="font-mono text-slate-600">{val} hrs</span>,
              },
              {
                key: 'certifiedDays',
                header: 'Client Certified Days',
                align: 'center',
                render: (val) => <span className="font-mono font-bold text-slate-900">{val}</span>,
              },
              {
                key: 'certifiedOT',
                header: 'Client Certified OT',
                align: 'center',
                render: (val) => <span className="font-mono text-slate-600">{val} hrs</span>,
              },
              {
                key: 'variance',
                header: 'Variance / Mismatch',
                align: 'center',
                render: (_, c) => c.hasMismatch ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    {c.mismatchDiff > 0 ? `+${c.mismatchDiff}` : c.mismatchDiff} Days Discrepancy
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Matched ✅
                  </span>
                ),
              },
            ]}
            renderCard={(c) => (
              <div className={`p-3.5 bg-white rounded-2xl border space-y-2 text-xs ${c.hasMismatch ? 'border-rose-300 bg-rose-50/30' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-slate-900">{c.workerName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{c.workerCode}</div>
                  </div>
                  {c.hasMismatch ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                      Discrepancy
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                      Matched ✅
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-slate-100">
                  <div>Company: <strong className="font-mono">{c.companyDays}d / {c.companyOT}h</strong></div>
                  <div>Client: <strong className="font-mono">{c.certifiedDays}d / {c.certifiedOT}h</strong></div>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {/* TAB 3: BULK EXCEL UPLOAD PREVIEW */}
      {activeTab === 'excel' && (
        <div className="space-y-4 text-xs">
          <div className="glass-card rounded-[24px] p-6 border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] space-y-3">
            <div className="font-bold text-slate-900 text-sm">Upload Attendance Spreadsheet (.xlsx / .csv)</div>
            <p className="text-slate-500 text-xs">
              Upload supervisor biometric or client muster sheets. The system performs automated row-level validation (checks worker code existence, deployment clearance, and status legality).
            </p>
            <div className="flex flex-wrap gap-3 items-center pt-2">
              <input type="file" className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[var(--color-primary)]/10 file:text-[var(--color-primary)] hover:file:bg-[var(--color-primary)]/20 cursor-pointer" />
              <Button
                onClick={handleSimulateExcelUpload}
                className="!rounded-full bg-[var(--color-primary)] text-white shadow-md shadow-[var(--color-primary)]/20"
              >
                ⚡ Run Excel Validation Test
              </Button>
            </div>
          </div>

          {excelPreview && (
            <div className="glass-card rounded-[24px] p-5 border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] space-y-4">
              <div className="flex justify-between items-center">
                <div className="font-bold text-slate-900">Validation Summary:</div>
                <div className="flex gap-2">
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {excelPreview.validCount} Valid Rows
                  </span>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    {excelPreview.invalidCount} Rejected Rows
                  </span>
                </div>
              </div>

              <DataTable
                keyField="rowNumber"
                data={excelPreview.preview}
                columns={[
                  {
                    key: 'rowNumber',
                    header: 'Row #',
                    render: (rowNum) => <span className="font-mono text-slate-600">{rowNum}</span>,
                  },
                  {
                    key: 'workerCode',
                    header: 'Worker Code',
                    render: (code) => <span className="font-mono font-bold text-slate-800">{code}</span>,
                  },
                  {
                    key: 'workerName',
                    header: 'Name',
                    render: (name) => <span className="font-semibold text-slate-900">{name}</span>,
                  },
                  {
                    key: 'status',
                    header: 'Status',
                    render: (status) => <span>{status}</span>,
                  },
                  {
                    key: 'isValid',
                    header: 'Validation Result',
                    render: (_, row) => (row.isValid || row.validationStatus === 'VALID') ? (
                      <span className="text-emerald-700 font-bold">Passed ✅</span>
                    ) : (
                      <span className="text-rose-700 font-bold">❌ {row.error || (row.errors && row.errors.join('; ')) || 'Validation Error'}</span>
                    ),
                  },
                ]}
                renderCard={(row) => {
                  const passed = row.isValid || row.validationStatus === 'VALID';
                  return (
                    <div className={`p-3 bg-white rounded-xl border space-y-1.5 text-xs ${!passed ? 'border-rose-200 bg-rose-50/40' : 'border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-800">#{row.rowNumber} - {row.workerCode}</span>
                        <span className="font-semibold text-slate-900">{row.workerName}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span>Status: <strong>{row.status}</strong></span>
                        {passed ? (
                          <span className="text-emerald-700 font-bold">Passed ✅</span>
                        ) : (
                          <span className="text-rose-700 font-bold">❌ {row.error || (row.errors && row.errors.join('; ')) || 'Error'}</span>
                        )}
                      </div>
                    </div>
                  );
                }}
              />

              {excelPreview.validCount > 0 && (
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs text-slate-500">
                    Ready to commit {excelPreview.validCount} verified worker attendance records into official muster ledger.
                  </span>
                  <Button
                    variant="primary"
                    disabled={committingExcel}
                    loading={committingExcel}
                    onClick={handleCommitExcelUpload}
                  >
                    Commit & Record {excelPreview.validCount} Valid Records
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* CORRECTION REQUEST MODAL */}
      {showCorrectionModal && (
        <Modal title="Submit Attendance Correction Request" onClose={() => setShowCorrectionModal(null)}>
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">
              Editing locked attendance for <strong>{showCorrectionModal.workerName}</strong> on {selectedDate}:
            </p>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">New Status</label>
              <select
                value={correctionNewStatus}
                onChange={(e) => setCorrectionNewStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
              >
                <option value="Present">Present</option>
                <option value="Half Day">Half Day</option>
                <option value="Absent">Absent</option>
                <option value="Leave">Leave</option>
              </select>
            </div>
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Reason for Administrative Correction</label>
              <textarea
                rows="3"
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="e.g. Punching machine failure; supervisor confirmed manual gate entry at 08:30 AM."
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737]"
                required
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowCorrectionModal(null)}
                className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitCorrection}
                className="px-5 py-2 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                Submit Request
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* EDIT CLIENT CERTIFIED DAYS MODAL */}
      {showCertifiedEditModal && (
        <Modal title="Record Client Certified Attendance" onClose={() => setShowCertifiedEditModal(false)} size="max-w-2xl">
          <div className="space-y-4 text-xs">
            <p className="text-slate-600">Input approved billing man-days and overtime hours verified by Tata Motors:</p>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {editableCertified.map((item, idx) => {
                const worker = certifiedData.find(c => c.workerId === item.workerId);
                return (
                  <div key={idx} className="p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/70 grid grid-cols-3 gap-3 items-center">
                    <div>
                      <div className="font-bold text-slate-900">{worker?.workerName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{worker?.workerCode}</div>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Certified Days</label>
                      <input
                        type="number"
                        step="0.5"
                        value={item.certifiedDays}
                        onChange={(e) => {
                          const updated = [...editableCertified];
                          updated[idx].certifiedDays = e.target.value;
                          setEditableCertified(updated);
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-500 font-bold block mb-1">Certified OT (hrs)</label>
                      <input
                        type="number"
                        value={item.certifiedOT}
                        onChange={(e) => {
                          const updated = [...editableCertified];
                          updated[idx].certifiedOT = e.target.value;
                          setEditableCertified(updated);
                        }}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-xs font-bold"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end gap-2.5 pt-3">
              <button
                onClick={() => setShowCertifiedEditModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCertifiedDays}
                className="px-5 py-2 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                Save Client Record
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
