import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Badge, Modal, Input, Select, SectionHeader, formatCurrency, formatDate, ContextActionHeader, WorkspaceTabs } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { BadgeCheck, FileCheck2, LogOut, WalletCards } from 'lucide-react';

const COMPANY = {
  name: 'Sonali Enterprises',
  address: 'Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune - 411062, Maharashtra',
  gst: '27GFYPS8107D1ZR',
  pan: 'GFYPS8107D',
  phone: '(020) 66305559',
  email: 'sonalient10@gmail.com',
};

const EXIT_TYPES = ['Resignation', 'Contract End', 'Termination', 'Absconding'];

const STEP_TITLES = [
  { id: 1, title: 'Exit Initiation', icon: '📝' },
  { id: 2, title: 'Settlement', icon: '💰' },
  { id: 3, title: 'Clearance', icon: '📋' },
  { id: 4, title: 'Experience Letter', icon: '📜' },
];

export default function Offboarding() {
  const toast = useToast();
  const [offboardingList, setOffboardingList] = useState([]);
  const [workersList, setWorkersList] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals & Slips
  const [showSettlementSlip, setShowSettlementSlip] = useState(false);
  const [showExpLetter, setShowExpLetter] = useState(false);
  const [offboardSuccess, setOffboardSuccess] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/workforce/offboarding').catch(() => ({ data: [] })),
      api.get('/workers').catch(() => ({ data: [] })),
    ]).then(([offRes, wRes]) => {
      if (offRes.data && Array.isArray(offRes.data) && offRes.data.length > 0) {
        setOffboardingList(offRes.data);
      }
      if (wRes.data && Array.isArray(wRes.data) && wRes.data.length > 0) {
        setWorkersList(wRes.data);
      }
    });
  }, []);

  const activeWorkersList = workersList.filter(w => w.status === 'Active' || w.status === 'ACTIVE');

  const filtered = offboardingList.filter(item => {
    const matchSearch = item.workerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.workerId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.exitType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'All' || item.completionStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  const calculateSettlement = async (wId, lastDate) => {
    try {
      const res = await api.get(`/workforce/offboarding/calculate-settlement?workerId=${wId}&lastDate=${lastDate}`);
      return res.data;
    } catch (err) {
      console.warn('Settlement calculation error:', err);
      return null;
    }
  };

  const handleInitiateNew = async () => {
    const defaultWorker = activeWorkersList[0] || workersList[0];
    if (!defaultWorker) {
      toast.warning('No active workers available in the roster to offboard.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const calc = await calculateSettlement(defaultWorker.id, today);

    const days = calc?.daysWorked !== undefined ? calc.daysWorked : 0;
    const wage = calc?.dailyWage || defaultWorker.dailyWage || 600;
    const pending = calc?.pendingWages !== undefined ? calc.pendingWages : (days * wage);
    const adv = calc?.advanceDeduction || 0;
    const asset = calc?.assetDeduction || 0;
    const net = calc?.netSettlement !== undefined ? calc.netSettlement : (pending - adv - asset);

    const newRec = {
      workerId: defaultWorker.id,
      workerName: defaultWorker.name,
      skill: defaultWorker.skill || defaultWorker.skillCategory || 'General',
      department: defaultWorker.department || 'Assembly',
      joiningDate: defaultWorker.joiningDate || '2023-01-01',
      exitType: 'Resignation',
      lastDate: today,
      reason: 'Personal reasons / Contract end',
      daysWorked: days,
      dailyWage: wage,
      pendingWages: pending,
      advanceDeductions: adv,
      assetDeductions: asset,
      netSettlement: net,
      computedNetSettlement: net,
      manualOverrideReason: '',
      settlementStatus: 'Pending',
      completionStatus: 'In Progress',
      clearance: {
        idCard: false,
        uniform: false,
        noDues: false,
        exitInterview: false,
      }
    };
    try {
      const res = await api.post('/workforce/offboarding', newRec);
      setOffboardingList(prev => [res.data, ...prev]);
      setSelectedRecord({ ...newRec, ...res.data, computedNetSettlement: net });
    } catch {
      setSelectedRecord(newRec);
    }
    setCurrentStep(1);
  };

  const handleSelectRecord = (rec) => {
    setSelectedRecord({
      ...rec,
      computedNetSettlement: rec.computedNetSettlement !== undefined ? rec.computedNetSettlement : rec.netSettlement,
    });
    setCurrentStep(1);
  };

  const updateRecordField = (updater) => {
    setSelectedRecord(prev => {
      const updated = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      setOffboardingList(list => list.map(item => item.id === updated.id ? updated : item));
      return updated;
    });
  };

  const handleWorkerSelect = async (wId) => {
    const worker = workersList.find(w => w.id === wId);
    if (!worker) return;
    const lastDate = selectedRecord?.lastDate || new Date().toISOString().split('T')[0];
    const calc = await calculateSettlement(worker.id, lastDate);

    const days = calc?.daysWorked !== undefined ? calc.daysWorked : 0;
    const wage = calc?.dailyWage || worker.dailyWage || 600;
    const pending = calc?.pendingWages !== undefined ? calc.pendingWages : (days * wage);
    const adv = calc?.advanceDeduction || 0;
    const asset = calc?.assetDeduction || 0;
    const net = calc?.netSettlement !== undefined ? calc.netSettlement : (pending - adv - asset);

    updateRecordField({
      workerId: worker.id,
      workerName: worker.name,
      skill: worker.skill || worker.skillCategory,
      department: worker.department,
      dailyWage: wage,
      joiningDate: worker.joiningDate,
      daysWorked: days,
      pendingWages: pending,
      advanceDeductions: adv,
      assetDeductions: asset,
      netSettlement: net,
      computedNetSettlement: net,
      manualOverrideReason: '',
    });
  };

  const handleClearanceToggle = (key) => {
    updateRecordField(prev => ({
      ...prev,
      clearance: {
        ...prev.clearance,
        [key]: !prev.clearance?.[key]
      }
    }));
  };

  const handleCompleteOffboarding = async () => {
    if (!selectedRecord) return;

    try {
      await api.post(`/workforce/offboarding/${selectedRecord.id}/complete`);

      // Set worker to Inactive in workersList
      setWorkersList(ws => ws.map(w => w.id === selectedRecord.workerId ? { ...w, status: 'Inactive' } : w));

      updateRecordField({
        completionStatus: 'Completed',
        settlementStatus: 'Paid',
        clearance: { idCard: true, uniform: true, noDues: true, exitInterview: true }
      });

      setOffboardSuccess(`✓ Offboarding completed for ${selectedRecord.workerName}. Worker marked as Inactive in company records.`);
      setTimeout(() => setOffboardSuccess(''), 5000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to complete offboarding');
    }
  };

  const handleCancelOffboarding = async () => {
    if (!selectedRecord) return;

    try {
      await api.post(`/workforce/offboarding/${selectedRecord.id}/cancel`);

      // Restore worker to Active in workersList
      setWorkersList(ws => ws.map(w => w.id === selectedRecord.workerId ? { ...w, status: 'Active' } : w));

      updateRecordField({
        completionStatus: 'Cancelled',
      });

      setOffboardSuccess(`✓ Offboarding cancelled for ${selectedRecord.workerName}. Worker returned to Active roster.`);
      setTimeout(() => setOffboardSuccess(''), 5000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel offboarding');
    }
  };

  const isAllClearanceDone = selectedRecord && selectedRecord.clearance?.idCard && selectedRecord.clearance?.uniform && selectedRecord.clearance?.noDues;

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      {/* Context Action Header: Where am I? What needs attention? What should I do next? */}
      <ContextActionHeader
        title="Worker Exit & Final Pay (Settlement)"
        where="Track worker separations, calculate pending wages and deductions, complete equipment clearances, and issue experience certificates."
        needsAttention={
          offboardingList.filter(o => o.completionStatus !== 'Completed').length > 0
            ? `${offboardingList.filter(o => o.completionStatus !== 'Completed').length} exit case${offboardingList.filter(o => o.completionStatus !== 'Completed').length > 1 ? 's' : ''} currently undergoing settlement or asset clearance.`
            : 'All worker exit settlements and asset clearances are complete.'
        }
        nextAction={
          offboardingList.filter(o => o.settlementStatus === 'Pending').length > 0
            ? "Complete pending wage settlement and clearance checklist for active exit cases."
            : "Initiate new worker exit case or print experience letters for completed exits."
        }
        severity={offboardingList.filter(o => o.completionStatus !== 'Completed').length > 0 ? "warning" : "info"}
        primaryActionLabel="+ Record Worker Exit"
        onPrimaryAction={handleInitiateNew}
        secondaryActionLabel={offboardingList.filter(o => o.completionStatus !== 'Completed').length > 0 ? `Show In-Progress (${offboardingList.filter(o => o.completionStatus !== 'Completed').length})` : undefined}
        onSecondaryAction={offboardingList.filter(o => o.completionStatus !== 'Completed').length > 0 ? () => setFilterStatus('In Progress') : undefined}
      />

      {offboardSuccess && (
        <div className="glass-card rounded-2xl p-4 border border-emerald-300 bg-emerald-50/95 text-emerald-900 font-bold text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 text-sm">✓</span>
            <span>{offboardSuccess}</span>
          </div>
          <button onClick={() => setOffboardSuccess('')} className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 cursor-pointer text-base">×</button>
        </div>
      )}

      {/* Main Container: List view or Active Stepper */}
      {!selectedRecord ? (
        <div className="space-y-5">
          {/* Filters & Search */}
          <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <div className="w-full sm:max-w-md">
              <input
                className="w-full px-4 py-2.5 bg-white/80 border border-slate-200/80 rounded-full text-xs font-medium text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all shadow-xs"
                placeholder="🔍 Search by worker name, ID, or reason..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs gap-1 flex-wrap">
              {['All', 'In Progress', 'Completed'].map(s => (
                <button
                  key={s}
                  onClick={() => setFilterStatus(s)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    filterStatus === s 
                      ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Offboarding List Table */}
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">Worker</th>
                    <th className="p-3.5">Reason for Exit</th>
                    <th className="p-3.5 text-right">Last Working Day</th>
                    <th className="p-3.5 text-right">Final Pay Amount</th>
                    <th className="p-3.5 text-center">Payment Status</th>
                    <th className="p-3.5 text-center">Exit Complete</th>
                    <th className="p-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400 text-xs font-medium">
                        No offboarding records found
                      </td>
                    </tr>
                  ) : filtered.map(rec => (
                    <tr key={rec.id} className="hover:bg-white/70 transition-colors cursor-pointer" onClick={() => handleSelectRecord(rec)}>
                      <td className="p-3.5">
                        <div className="font-black text-[#012737] text-xs">{rec.workerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{rec.workerId} · {rec.skill}</div>
                      </td>
                      <td className="p-3.5 text-slate-700 font-semibold">
                        {rec.exitType}
                      </td>
                      <td className="p-3.5 text-right text-xs font-medium text-slate-600">
                        {formatDate(rec.lastDate)}
                      </td>
                      <td className="p-3.5 text-right font-mono font-black text-[#012737] text-sm">
                        {formatCurrency(rec.netSettlement)}
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          rec.settlementStatus === 'Paid' 
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' 
                            : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                        }`}>
                          {rec.settlementStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          rec.completionStatus === 'Completed' 
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' 
                            : 'bg-slate-100 text-slate-700 border border-slate-200/80'
                        }`}>
                          {rec.completionStatus}
                        </span>
                      </td>
                      <td className="p-3.5 text-center" onClick={e => e.stopPropagation()}>
                        <button
                          className="px-4 py-1.5 bg-[#012737] hover:bg-[#011E2A] text-white rounded-full text-xs font-bold shadow-sm shadow-[#012737]/20 cursor-pointer transition-all"
                          onClick={() => handleSelectRecord(rec)}
                        >
                          View / Process →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* STEPPER VIEW FOR SELECTED RECORD */
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedRecord(null)}
              className="text-xs text-slate-700 hover:text-slate-900 font-bold flex items-center gap-2 cursor-pointer bg-white/80 hover:bg-white border border-slate-200 px-4 py-2 rounded-full shadow-xs transition-all"
            >
              <span>←</span>
              <span>Back to Offboarding List</span>
            </button>
            <div className="flex items-center gap-2.5">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                selectedRecord.completionStatus === 'Completed' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' : 'bg-amber-50 text-amber-800 border border-amber-200/80'
              }`}>
                {selectedRecord.completionStatus}
              </span>
              <span className="font-mono text-xs text-[#012737] font-black bg-white/80 px-3 py-1 rounded-full border border-slate-200/80">{selectedRecord.id}</span>
            </div>
          </div>

          <WorkspaceTabs
            title="Exit workflow"
            description="Close each worker exit in order so settlement, clearance and documentation remain complete."
            value={currentStep}
            onChange={setCurrentStep}
            items={STEP_TITLES.map((step) => ({
              value: step.id,
              label: step.title,
              description: currentStep > step.id ? 'Completed' : step.id === 1 ? 'Reason and last working day' : step.id === 2 ? 'Final salary and deductions' : step.id === 3 ? 'Asset and department clearance' : 'Issue the exit document',
              icon: step.id === 1 ? LogOut : step.id === 2 ? WalletCards : step.id === 3 ? FileCheck2 : BadgeCheck,
              badge: currentStep > step.id ? 'Done' : currentStep === step.id ? 'In progress' : undefined,
            }))}
          />

          {/* STEP 1 CONTENT: EXIT INITIATION */}
          {currentStep === 1 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Step 1 — Exit Initiation & Reason</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Select
                  label="Select Active Worker *"
                  value={selectedRecord.workerId}
                  onChange={e => handleWorkerSelect(e.target.value)}
                >
                  {(activeWorkersList.length > 0 ? activeWorkersList : workersList).map(w => (
                    <option key={w.id} value={w.id}>{w.name} ({w.id || w.workerId}) — {w.skill || w.skillCategory}</option>
                  ))}
                </Select>
                <Select
                  label="Exit Type *"
                  value={selectedRecord.exitType}
                  onChange={e => updateRecordField({ exitType: e.target.value })}
                >
                  {EXIT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Input
                  label="Last Working Date *"
                  type="date"
                  value={selectedRecord.lastDate}
                  onChange={e => updateRecordField({ lastDate: e.target.value })}
                />
                <Input
                  label="Days Worked in Final Month"
                  type="number"
                  value={selectedRecord.daysWorked}
                  onChange={e => {
                    const days = Number(e.target.value);
                    const pending = days * selectedRecord.dailyWage;
                    updateRecordField({
                      daysWorked: days,
                      pendingWages: pending,
                      netSettlement: pending - selectedRecord.advanceDeductions,
                    });
                  }}
                />
              </div>

              <div className="mb-6">
                <Input
                  label="Exit Reason / Remarks"
                  placeholder="State reason for resignation, contract expiry details..."
                  value={selectedRecord.reason}
                  onChange={e => updateRecordField({ reason: e.target.value })}
                />
              </div>

              <div className="flex justify-end">
                <button
                  className="btn-gold rounded-lg px-6 py-2.5 text-sm font-bold cursor-pointer shadow-sm"
                  onClick={() => {
                    updateRecordField({ currentStep: 2 });
                    setCurrentStep(2);
                  }}
                >
                  Proceed to Final Settlement →
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 CONTENT: FINAL SETTLEMENT */}
          {currentStep === 2 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Step 2 — Final Salary Settlement & Deductions</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Automatic wage calculation for pending working days minus advances</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="glass-card rounded-xl p-4 bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium mb-1">Gross Pending Wages</div>
                  <div className="text-lg font-bold text-slate-900">
                    {formatCurrency(selectedRecord.pendingWages)}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{selectedRecord.daysWorked} days × {formatCurrency(selectedRecord.dailyWage)}</div>
                </div>

                <div className="glass-card rounded-xl p-4 bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium mb-1">Advance Deductions (₹)</div>
                  <input
                    type="number"
                    className="form-input rounded-lg px-3 py-1 text-sm w-full font-bold text-rose-600 bg-white"
                    value={selectedRecord.advanceDeductions}
                    onChange={e => {
                      const adv = Number(e.target.value);
                      updateRecordField({
                        advanceDeductions: adv,
                        netSettlement: selectedRecord.pendingWages - adv - (selectedRecord.assetDeductions || 0),
                      });
                    }}
                  />
                  <div className="text-xs text-slate-500 mt-1">Unrecovered advances</div>
                </div>

                <div className="glass-card rounded-xl p-4 bg-slate-50 border border-slate-200">
                  <div className="text-xs text-slate-500 font-medium mb-1">Asset Deductions (₹)</div>
                  <input
                    type="number"
                    className="form-input rounded-lg px-3 py-1 text-sm w-full font-bold text-rose-600 bg-white"
                    value={selectedRecord.assetDeductions || 0}
                    onChange={e => {
                      const asset = Number(e.target.value);
                      updateRecordField({
                        assetDeductions: asset,
                        netSettlement: selectedRecord.pendingWages - (selectedRecord.advanceDeductions || 0) - asset,
                      });
                    }}
                  />
                  <div className="text-xs text-slate-500 mt-1">Damages / unreturned assets</div>
                </div>

                <div className="glass-card rounded-xl p-4 bg-emerald-50/60 border border-emerald-200 border-l-4 border-l-emerald-600">
                  <div className="text-xs text-emerald-800 font-medium mb-1">Net Final Settlement</div>
                  <div className="text-xl font-bold text-emerald-700">
                    {formatCurrency(selectedRecord.netSettlement)}
                  </div>
                  <div className="text-xs text-emerald-700/80 mt-1">
                    Auto-computed: {formatCurrency(selectedRecord.computedNetSettlement !== undefined ? selectedRecord.computedNetSettlement : selectedRecord.netSettlement)}
                  </div>
                </div>
              </div>

              {/* Manual Override Reason Guard */}
              {selectedRecord.computedNetSettlement !== undefined && 
               Number(selectedRecord.netSettlement) !== Number(selectedRecord.computedNetSettlement) && (
                <div className="p-4 mb-6 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs text-amber-900">
                    <span>⚠️</span>
                    <span>Manual Settlement Override Detected (Computed: {formatCurrency(selectedRecord.computedNetSettlement)} vs Actual: {formatCurrency(selectedRecord.netSettlement)})</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Statutory accounting requires a documented justification for modifying auto-calculated final settlement amounts.
                  </p>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Override Reason / Justification * (Mandatory for audit trail)
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Director approved special ex-gratia bonus / asset damage waiver"
                      className="form-input rounded-lg px-3 py-2 text-xs w-full bg-white border border-amber-300 font-medium"
                      value={selectedRecord.manualOverrideReason || ''}
                      onChange={e => updateRecordField({ manualOverrideReason: e.target.value })}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200 gap-3 mb-6">
                <div>
                  <div className="text-sm font-bold text-slate-900">Settlement Status</div>
                  <div className="text-xs text-slate-500 font-medium">Mark whether payment has been released to bank</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => updateRecordField({ settlementStatus: 'Paid' })}
                    className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                      selectedRecord.settlementStatus === 'Paid' ? 'bg-emerald-600 text-white shadow-sm' : 'btn-outline'
                    }`}
                  >
                    ✓ Mark as Paid
                  </button>
                  <button
                    onClick={() => setShowSettlementSlip(true)}
                    className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    🧾 Generate Settlement Slip
                  </button>
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  onClick={() => setCurrentStep(1)}
                >
                  ← Back to Step 1
                </button>
                <button
                  className="btn-gold rounded-lg px-6 py-2.5 text-sm font-bold cursor-pointer shadow-sm"
                  onClick={async () => {
                    const isOverridden = selectedRecord.computedNetSettlement !== undefined && 
                                         Number(selectedRecord.netSettlement) !== Number(selectedRecord.computedNetSettlement);
                    if (isOverridden && !selectedRecord.manualOverrideReason?.trim()) {
                      toast.error('Audit compliance requires a reason when overriding calculated settlement amount.');
                      return;
                    }
                    try {
                      await api.post('/workforce/offboarding', {
                        id: selectedRecord.id,
                        workerId: selectedRecord.workerId,
                        exitType: selectedRecord.exitType,
                        lastDate: selectedRecord.lastDate,
                        reason: selectedRecord.reason,
                        daysWorked: selectedRecord.daysWorked,
                        dailyWage: selectedRecord.dailyWage,
                        pendingWages: selectedRecord.pendingWages,
                        advanceDeductions: selectedRecord.advanceDeductions,
                        assetDeductions: selectedRecord.assetDeductions || 0,
                        netSettlement: selectedRecord.netSettlement,
                        manualOverrideReason: selectedRecord.manualOverrideReason,
                        clearance: selectedRecord.clearance,
                      });
                      toast.success('Settlement record synchronized with database!');
                    } catch (err) {
                      console.warn('Backend sync warning:', err);
                    }
                    updateRecordField({ currentStep: 3 });
                    setCurrentStep(3);
                  }}
                >
                  Proceed to Clearance →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 CONTENT: CLEARANCE */}
          {currentStep === 3 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Step 3 — Document Return & Department Clearance</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Toggle return status of issued tools, IDs, and company property</p>

              <div className="flex flex-col gap-3 mb-6">
                {[
                  { key: 'idCard', label: 'Company ID Card & Gate Pass Returned' },
                  { key: 'uniform', label: 'Uniform, Safety Helmet & PPE Returned' },
                  { key: 'noDues', label: 'No Dues Certificate Signed by Plant Supervisor' },
                  { key: 'exitInterview', label: 'Exit Interview Conducted (Optional)' },
                ].map(item => {
                  const done = selectedRecord.clearance?.[item.key] || false;
                  return (
                    <div key={item.key} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-sm font-semibold text-slate-900">{item.label}</div>
                      <button
                        onClick={() => handleClearanceToggle(item.key)}
                        className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                          done ? 'bg-emerald-600 text-white shadow-sm' : 'btn-outline'
                        }`}
                      >
                        {done ? '✓ Done' : '⏳ Pending'}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-between">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  onClick={() => setCurrentStep(2)}
                >
                  ← Back to Step 2
                </button>
                <button
                  className="btn-gold rounded-lg px-6 py-2.5 text-sm font-bold cursor-pointer shadow-sm"
                  onClick={() => {
                    updateRecordField({ currentStep: 4 });
                    setCurrentStep(4);
                  }}
                >
                  Proceed to Experience Letter →
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 CONTENT: EXPERIENCE LETTER & FINALIZATION */}
          {currentStep === 4 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-2">Step 4 — Final Status & Experience Certificate</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Issue formal service letter and set worker to Inactive in system</p>

              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 mb-6">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Offboarding Checklist Summary</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {isAllClearanceDone ? '✓ All mandatory clearances verified.' : '⚠ Some clearance items remain pending.'}
                    </div>
                  </div>
                  <button
                    onClick={() => setShowExpLetter(true)}
                    className="btn-gold px-4 py-2 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 shadow-sm"
                  >
                    <span>📜</span> View Experience Letter
                  </button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-medium">
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Worker:</span>
                    <strong className="text-slate-900">{selectedRecord.workerName}</strong>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Exit Type:</span>
                    <strong className="text-slate-900">{selectedRecord.exitType}</strong>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Settlement:</span>
                    <strong className={selectedRecord.settlementStatus === 'Paid' ? 'text-emerald-700' : 'text-amber-600'}>
                      {selectedRecord.settlementStatus} ({formatCurrency(selectedRecord.netSettlement)})
                    </strong>
                  </div>
                  <div className="bg-white p-3 rounded-lg border border-slate-200">
                    <span className="text-slate-500 block">Completion:</span>
                    <strong className={selectedRecord.completionStatus === 'Completed' ? 'text-emerald-700' : 'text-slate-700'}>
                      {selectedRecord.completionStatus}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center flex-wrap gap-3">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
                  onClick={() => setCurrentStep(3)}
                >
                  ← Back to Step 3
                </button>
                <div className="flex items-center gap-3">
                  {selectedRecord.completionStatus !== 'Cancelled' && (
                    <button
                      onClick={handleCancelOffboarding}
                      className="px-4 py-2 rounded-lg text-xs font-bold border border-rose-300 text-rose-700 hover:bg-rose-50 cursor-pointer transition-colors"
                      title="Cancel offboarding and restore worker to active roster"
                    >
                      Cancel Exit (Restore Worker)
                    </button>
                  )}
                  {selectedRecord.completionStatus === 'Completed' ? (
                    <span className="text-emerald-700 font-bold text-sm bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-lg">
                      ✓ Offboarding Completed & Deactivated
                    </span>
                  ) : selectedRecord.completionStatus === 'Cancelled' ? (
                    <span className="text-slate-600 font-bold text-sm bg-slate-100 border border-slate-300 px-4 py-2 rounded-lg">
                      ✖ Exit Cancelled / Worker Active
                    </span>
                  ) : (
                    <button
                      onClick={handleCompleteOffboarding}
                      className="btn-gold rounded-lg px-6 py-3 text-sm font-bold cursor-pointer shadow-sm"
                    >
                      Complete Offboarding & Deactivate Worker
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FINAL SETTLEMENT SLIP MODAL */}
      <Modal isOpen={showSettlementSlip} onClose={() => setShowSettlementSlip(false)} title="Final Salary Settlement Slip" width="max-w-xl">
        {selectedRecord && (
          <div className="bg-white p-6 rounded-xl border border-slate-200 text-slate-800 shadow-md">
            {/* Header */}
            <div className="flex justify-between items-start mb-6 pb-4 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{COMPANY.name}</h2>
                <p className="text-xs text-slate-500 mt-1">{COMPANY.address}</p>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Settlement Voucher</div>
                <div className="font-mono text-xs text-slate-800 font-bold mt-1">{selectedRecord.id}</div>
                <div className="text-[0.65rem] text-slate-500">Date: {formatDate(selectedRecord.lastDate)}</div>
              </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-2 gap-4 mb-4 text-xs font-medium">
              <div>
                <span className="text-slate-500 block">Worker Name:</span>
                <span className="font-bold text-slate-900">{selectedRecord.workerName} ({selectedRecord.workerId})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Skill / Trade:</span>
                <span className="text-slate-700">{selectedRecord.skill} ({selectedRecord.department})</span>
              </div>
            </div>

            {/* Table */}
            <table className="data-table w-full mb-6">
              <thead>
                <tr>
                  <th className="text-left">Component</th>
                  <th className="text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-slate-700">Earned Wages ({selectedRecord.daysWorked} days @ {formatCurrency(selectedRecord.dailyWage)}/day)</td>
                  <td className="text-right font-bold text-slate-900">{formatCurrency(selectedRecord.pendingWages)}</td>
                </tr>
                <tr>
                  <td className="text-rose-600 font-medium">Less: Salary Advance Deductions</td>
                  <td className="text-right font-bold text-rose-600">- {formatCurrency(selectedRecord.advanceDeductions)}</td>
                </tr>
                <tr className="border-t border-slate-300 font-bold text-sm">
                  <td className="text-emerald-700 py-3">Net Payable Amount</td>
                  <td className="text-right text-emerald-700 py-3 text-base">{formatCurrency(selectedRecord.netSettlement)}</td>
                </tr>
              </tbody>
            </table>

            <div className="flex justify-end gap-3 pt-2">
              <button className="btn-outline px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer" onClick={() => setShowSettlementSlip(false)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* EXPERIENCE / SERVICE LETTER MODAL */}
      <Modal isOpen={showExpLetter} onClose={() => setShowExpLetter(false)} title="Experience & Service Certificate" width="max-w-2xl">
        {selectedRecord && (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-slate-800 shadow-md">
            {/* Letterhead */}
            <div className="text-center pb-6 border-b-2 border-slate-900 mb-6">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white font-bold mx-auto flex items-center justify-center text-sm mb-2">SE</div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">{COMPANY.name}</h2>
              <p className="text-xs text-slate-600 font-medium mt-1">{COMPANY.address} · Phone: {COMPANY.phone}</p>
              <p className="text-[0.65rem] text-slate-500 font-medium">GSTIN: {COMPANY.gst}</p>
            </div>

            {/* Date */}
            <div className="text-right text-xs font-medium text-slate-500 mb-6">
              Date: {formatDate(selectedRecord.lastDate)}
            </div>

            {/* Title */}
            <div className="text-center text-lg font-bold text-slate-900 uppercase tracking-widest mb-6 underline underline-offset-4">
              TO WHOMSOEVER IT MAY CONCERN
            </div>

            {/* Content */}
            <div className="text-sm leading-relaxed text-slate-700 mb-8 space-y-3 font-medium">
              <p>
                This is to certify that <strong>{selectedRecord.workerName}</strong> (Worker ID: <strong>{selectedRecord.workerId}</strong>) has been employed with <strong>{COMPANY.name}</strong> as a <strong>{selectedRecord.skill}</strong> in the {selectedRecord.department} Department for our Tata Motors Ltd. contracts.
              </p>
              <p>
                He/She worked with us from <strong>{formatDate(selectedRecord.joiningDate)}</strong> to <strong>{formatDate(selectedRecord.lastDate)}</strong>.
              </p>
              <p>
                During his/her tenure with Sonali Enterprises, we found him/her to be hardworking, punctual, and dedicated to work activities. His/Her conduct and character were satisfactory.
              </p>
              <p>
                We wish him/her all the best for all future endeavors.
              </p>
            </div>

            {/* Signature */}
            <div className="flex justify-between items-end pt-8 border-t border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                <div>Place: Pune, Maharashtra</div>
                <div>Status: Exit Formalities Complete</div>
              </div>
              <div className="text-right">
                <div className="font-bold text-slate-900 text-sm">For Sonali Enterprises</div>
                <div className="text-xs text-slate-500 font-medium mt-6">Authorized Signatory / Management</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-6">
              <button className="btn-outline px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer" onClick={() => setShowExpLetter(false)}>
                Close Preview
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
