import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Badge, Modal, Input, Select, SectionHeader, formatCurrency, formatDate, ContextActionHeader, WorkspaceTabs } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext.jsx';
import QuickVerificationWorkspace from '../components/QuickVerificationWorkspace.jsx';
import { BadgeCheck, FileCheck2, UserRound } from 'lucide-react';

const COMPANY = {
  name: 'Sonali Enterprises',
  address: 'Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune - 411062, Maharashtra',
  gst: '27GFYPS8107D1ZR',
  phone: '(020) 66305559',
  email: 'sonalient10@gmail.com',
};

const SKILLS = ['Welding', 'Fitter', 'Electrician', 'Helper', 'Painter', 'CNC Operator', 'Turner', 'Forklift Operator', 'Quality Inspector'];
const DEPARTMENTS = ['Assembly', 'Fabrication', 'Electrical', 'General', 'Finishing', 'Machining', 'Logistics', 'Quality'];

const STEP_TITLES = [
  { id: 1, title: 'Basic Info', icon: '👤' },
  { id: 2, title: 'Verification', icon: '📄' },
  { id: 5, title: 'Final Review', icon: '✅' },
];

export default function Onboarding() {
  const toast = useToast();
  const [onboardingList, setOnboardingList] = useState([]);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [quickVerifyCandidate, setQuickVerifyCandidate] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [supervisors, setSupervisors] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  
  // Modals
  const [showSendModal, setShowSendModal] = useState(false);
  const [showPreviewForm, setShowPreviewForm] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [activationSuccess, setActivationSuccess] = useState('');

  // Digital Form Share Link
  const [shareUrl, setShareUrl] = useState(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
    return `${origin}/self-service?token=TKN-DEMO-2847`;
  });

  const handleGenerateShareLink = async (targetCandidate) => {
    try {
      const res = await api.post('/self-service/generate-link', {
        targetType: 'WORKER',
        targetId: targetCandidate?.id || 'candidate-1',
        label: `Onboarding: ${targetCandidate?.name || 'Worker Candidate'}`,
      });
      if (res.data?.token) {
        const origin = window.location.origin;
        setShareUrl(`${origin}/self-service?token=${res.data.token}`);
      }
    } catch {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5000';
      setShareUrl(`${origin}/self-service?token=TKN-DEMO-2847`);
    }
    setShowSendModal(true);
  };

  useEffect(() => {
    Promise.all([
      api.get('/workforce/onboarding/candidates').catch(() => ({ data: [] })),
      api.get('/workforce/supervisors').catch(() => ({ data: [] })),
      api.get('/workforce/hospitals').catch(() => ({ data: [] })),
    ]).then(([candRes, supRes, hospRes]) => {
      if (candRes.data && Array.isArray(candRes.data) && candRes.data.length > 0) {
        setOnboardingList(candRes.data);
      }
      setSupervisors(supRes.data || []);
      setHospitals(hospRes.data || []);
    });
  }, []);

  const filtered = onboardingList.filter(item => {
    const matchSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.phone.includes(searchQuery) || item.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus = filterStatus === 'All' || item.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const handleStartNew = () => {
    const newId = `ONB-2025-${String(onboardingList.length + 1).padStart(3, '0')}`;
    const newRecord = {
      id: newId,
      name: '',
      phone: '',
      address: '',
      dob: '',
      gender: 'Male',
      emergencyName: '',
      emergencyPhone: '',
      emergencyRelationship: 'Father',
      emergencySecondaryPhone: '',
      responsibleSupervisorId: supervisors[0]?.id || 'usr-4',
      responsibleSupervisorName: supervisors[0]?.name || 'Kiran Supervisor',
      skill: 'Welding',
      expectedWage: 750,
      department: 'Assembly',
      currentStep: 1,
      status: 'In Progress',
      daysStarted: 1,
      startDate: new Date().toISOString().split('T')[0],
      documents: {
        aadhaar: 'Pending',
        pan: 'Pending',
        photo: 'Pending',
        passbook: 'Pending',
        leavingCertificate: 'Pending',
        noc: 'Pending',
        experience: 'Pending',
      },
      uploadedDocuments: [],
      medical: {
        date: new Date().toISOString().split('T')[0],
        center: 'Aditya Birla Memorial Hospital, Chinchwad',
        hospitalId: 'hosp-abmh-1',
        doctorRegNo: 'MMC/REG/ABMH-9941',
        result: 'Pending',
        remarks: '',
      },
      police: {
        submittedDate: new Date().toISOString().split('T')[0],
        refNo: `PUN-POL-2025-${Math.floor(1000 + Math.random() * 9000)}`,
        status: 'Pending',
      }
    };
    setSelectedRecord(newRecord);
    setCurrentStep(1);
  };


  const handleSelectRecord = (rec) => {
    setSelectedRecord(rec);
    setCurrentStep([3, 4].includes(rec.currentStep) ? 2 : rec.currentStep || 1);
  };

  const updateRecordField = (updater) => {
    setSelectedRecord(prev => {
      const updated = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      setOnboardingList(list => list.map(item => item.id === updated.id ? updated : item));
      return updated;
    });
  };

  const handleDocToggle = (docKey) => {
    const docStates = ['Pending', 'Uploaded', 'Verified'];
    const current = selectedRecord.documents[docKey] || 'Pending';
    const next = docStates[(docStates.indexOf(current) + 1) % docStates.length];
    updateRecordField(prev => ({
      ...prev,
      documents: { ...prev.documents, [docKey]: next }
    }));
  };

  const handleMedicalResult = (result) => {
    updateRecordField(prev => {
      const newStatus = result === 'Unfit' ? 'Blocked' : prev.police?.status === 'Rejected' ? 'Blocked' : 'In Progress';
      return {
        ...prev,
        status: newStatus,
        medical: { ...prev.medical, result }
      };
    });
  };

  const handlePoliceStatus = (status) => {
    updateRecordField(prev => {
      const newStatus = status === 'Rejected' ? 'Blocked' : prev.medical?.result === 'Unfit' ? 'Blocked' : 'In Progress';
      return {
        ...prev,
        status: newStatus,
        police: { ...prev.police, status }
      };
    });
  };

  const handleActivateWorker = async () => {
    if (!selectedRecord) return;

    try {
      const directRes = await api.post('/workers', {
        name: selectedRecord.name,
        phone: selectedRecord.phone,
        skill: selectedRecord.skill,
        skillCategory: selectedRecord.skill,
        dailyWage: selectedRecord.expectedWage,
        dailyWagePaise: Number(selectedRecord.expectedWage) * 100,
        department: selectedRecord.department,
        responsibleSupervisorId: selectedRecord.responsibleSupervisorId,
        responsibleSupervisorName: selectedRecord.responsibleSupervisorName,
        uploadedDocuments: selectedRecord.uploadedDocuments || [],
      });
      const worker = directRes.data;

      const assignedId = worker?.workerId || worker?.id || `SE-${String(Date.now()).slice(-3)}`;

      updateRecordField(prev => ({
        ...prev,
        status: 'Activated',
        currentStep: 5,
        activatedWorkerId: assignedId,
      }));

      setActivationSuccess(`Worker ${selectedRecord.name} was added as ${assignedId} and is awaiting recorded verification before deployment.`);
      setTimeout(() => setActivationSuccess(''), 5000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to activate worker');
    }
  };

  const isMedicalUnfit = selectedRecord?.medical?.result === 'Unfit';
  const isPoliceRejected = selectedRecord?.police?.status === 'Rejected';
  const isBlocked = isMedicalUnfit || isPoliceRejected;

  const requiredVerificationDocuments = ['aadhaar', 'pan', 'photo', 'passbook'];
  const allDocsReady = selectedRecord && requiredVerificationDocuments
    .every(documentKey => ['Verified', 'Uploaded'].includes(selectedRecord.documents?.[documentKey]));

  const medicalReady = selectedRecord?.medical?.result === 'Fit';
  const policeReady = selectedRecord?.police?.status === 'Cleared';
  const canActivate = selectedRecord && selectedRecord.name && allDocsReady && medicalReady && policeReady && selectedRecord.status !== 'Activated';

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Context Action Header: Where am I? What needs attention? What should I do next? */}
      <ContextActionHeader
        title="Worker Onboarding & Joining Pipeline"
        where="Collect recruit identity (Aadhaar QR, bank passbook), hospital fitness certificates, and police verification to activate workers onto the shop floor."
        needsAttention={
          onboardingList.filter(c => c.status !== 'Activated').length > 0
            ? `${onboardingList.filter(c => c.status !== 'Activated').length} candidate${onboardingList.filter(c => c.status !== 'Activated').length > 1 ? 's' : ''} currently undergoing onboarding and KYC clearance.`
            : 'All recruited workers have been fully verified and activated.'
        }
        nextAction={
          onboardingList.filter(c => c.status === 'In Progress').length > 0
            ? "Review pending documents and hospital fitness results to approve candidate activation."
            : "Add a new candidate or share digital joining link via WhatsApp."
        }
        severity={onboardingList.filter(c => c.status === 'Blocked').length > 0 ? "danger" : onboardingList.filter(c => c.status !== 'Activated').length > 0 ? "warning" : "info"}
        primaryActionLabel="+ Add New Worker"
        onPrimaryAction={handleStartNew}
        secondaryActionLabel="📲 Share WhatsApp Form Link"
        onSecondaryAction={() => handleGenerateShareLink(selectedRecord)}
      />

      {activationSuccess && (
        <div className="glass-card rounded-2xl p-4 border border-emerald-300 bg-emerald-50/95 text-emerald-900 font-bold text-xs flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2">
            <span className="text-emerald-600 text-sm">✓</span>
            <span>{activationSuccess}</span>
          </div>
          <button onClick={() => setActivationSuccess('')} className="text-emerald-700 hover:text-emerald-900 font-bold ml-2 cursor-pointer text-base">×</button>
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
                placeholder="🔍 Search worker by name, phone, or ID..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs gap-1 flex-wrap">
              {['All', 'In Progress', 'Blocked', 'Completed', 'Activated'].map(s => (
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

          {/* Onboarding List Table */}
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5">Candidate Name</th>
                    <th className="p-3.5">Phone & Role</th>
                    <th className="p-3.5 text-center">Current Step</th>
                    <th className="p-3.5 text-center">Overall Status</th>
                    <th className="p-3.5 text-right">Started</th>
                    <th className="p-3.5 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400 text-xs font-medium">
                        No onboarding records found
                      </td>
                    </tr>
                  ) : filtered.map(rec => (
                    <tr key={rec.id} className="hover:bg-white/70 transition-colors cursor-pointer" onClick={() => handleSelectRecord(rec)}>
                      <td className="p-3.5">
                        <div className="font-black text-[#012737] text-xs">{rec.name || 'Unnamed Candidate'}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{rec.id}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="text-xs text-slate-800 font-bold">{rec.skill}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{rec.phone}</div>
                      </td>
                      <td className="p-3.5 text-center font-medium text-xs">
                        <span className="bg-white/80 border border-slate-200/80 px-3 py-1 rounded-full text-slate-700 text-[11px] font-bold shadow-xs">
                          Step {Math.max(0, STEP_TITLES.findIndex(step => step.id === ([3, 4].includes(rec.currentStep) ? 2 : rec.currentStep || 1)) + 1)}/3: {STEP_TITLES.find(step => step.id === ([3, 4].includes(rec.currentStep) ? 2 : rec.currentStep || 1))?.title}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          rec.status === 'Activated' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' :
                          rec.status === 'Completed' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' :
                          rec.status === 'Blocked' ? 'bg-rose-50 text-rose-800 border border-rose-200/80' : 
                          'bg-amber-50 text-amber-800 border border-amber-200/80'
                        }`}>
                          {rec.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right text-xs font-medium text-slate-500">
                        {rec.daysStarted} days ago
                      </td>
                      <td className="p-3.5 text-center" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-full text-xs font-bold shadow-xs cursor-pointer transition-all flex items-center gap-1"
                            onClick={(e) => { e.stopPropagation(); setQuickVerifyCandidate(rec); }}
                            title="Open Quick Manual Verification Workspace"
                          >
                            <span>⚡ Verify</span>
                          </button>
                          <button
                            className="px-4 py-1.5 bg-[#012737] hover:bg-[#011E2A] text-white rounded-full text-xs font-bold shadow-sm shadow-[#012737]/20 cursor-pointer transition-all"
                            onClick={() => handleSelectRecord(rec)}
                          >
                            {rec.status === 'Activated' ? 'View Summary' : 'Continue Stepper →'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* STEPPER VIEW FOR SELECTED CANDIDATE */
        <div className="space-y-5">
          {/* Header Action Bar */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedRecord(null)}
              className="text-xs text-slate-700 hover:text-slate-900 font-bold flex items-center gap-2 cursor-pointer bg-white/80 hover:bg-white border border-slate-200 px-4 py-2 rounded-full shadow-xs transition-all"
            >
              <span>←</span>
              <span>Back to Onboarding List</span>
            </button>
            <div className="flex items-center gap-2.5">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                selectedRecord.status === 'Activated' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' :
                selectedRecord.status === 'Completed' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' :
                selectedRecord.status === 'Blocked' ? 'bg-rose-50 text-rose-800 border border-rose-200/80' : 
                'bg-amber-50 text-amber-800 border border-amber-200/80'
              }`}>
                {selectedRecord.status}
              </span>
              <span className="font-mono text-xs text-[#012737] font-black bg-white/80 px-3 py-1 rounded-full border border-slate-200/80">{selectedRecord.id}</span>
            </div>
          </div>

          <WorkspaceTabs
            title="Onboarding workflow"
            description="Complete each stage in sequence; final activation opens only after the required checks are cleared."
            value={currentStep}
            onChange={setCurrentStep}
            items={STEP_TITLES.map((step) => {
              const activeStepIndex = STEP_TITLES.findIndex(item => item.id === currentStep);
              const stepIndex = STEP_TITLES.findIndex(item => item.id === step.id);
              const isDone = activeStepIndex > stepIndex;
              const canOpenStep = step.id === 1 || step.id === 2 || (step.id === 5 && canActivate);
              return {
                value: step.id,
                label: step.title,
                description: isDone ? 'Completed' : step.id === 5 ? 'Approval and worker ID' : step.id === 2 ? 'Documents, medical and police' : 'Candidate profile and role',
                icon: step.id === 1 ? UserRound : step.id === 2 ? FileCheck2 : BadgeCheck,
                badge: isDone ? 'Done' : step.id === currentStep ? 'In progress' : undefined,
                disabled: !canOpenStep,
              };
            })}
          />

          {/* Blocked Alert Banner */}
          {isBlocked && (
            <div className="glass-card rounded-xl p-4 mb-5 border-l-4 border-l-rose-600 bg-rose-50 text-rose-800 font-medium text-xs fade-in">
              <div className="font-bold text-rose-900 text-sm mb-1">⚠ Onboarding Blocked</div>
              {isMedicalUnfit && <div>• Medical verification result is marked as <strong>UNFIT</strong>.</div>}
              {isPoliceRejected && <div>• Police verification result is marked as <strong>REJECTED</strong>.</div>}
              <div className="text-xs text-rose-700 mt-2 font-medium">Clear doctor/police remarks or resolve discrepancies before proceeding to activation.</div>
            </div>
          )}

          {/* STEP 1 CONTENT: BASIC INFO */}
          {currentStep === 1 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 bg-white">
              <h3 className="text-base font-bold text-slate-900 mb-4">Step 1 — Basic Candidate Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Input
                  label="Worker Full Name *"
                  placeholder="e.g., Vikram Ramesh More"
                  value={selectedRecord.name}
                  onChange={e => updateRecordField({ name: e.target.value })}
                />
                <Input
                  label="Phone Number *"
                  placeholder="10-digit mobile"
                  value={selectedRecord.phone}
                  onChange={e => updateRecordField({ phone: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <Input
                  label="Date of Birth"
                  type="date"
                  value={selectedRecord.dob}
                  onChange={e => updateRecordField({ dob: e.target.value })}
                />
                <Select
                  label="Gender"
                  value={selectedRecord.gender}
                  onChange={e => updateRecordField({ gender: e.target.value })}
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </Select>
                <Input
                  label="Address in Pune / Native"
                  placeholder="Full residential address"
                  value={selectedRecord.address}
                  onChange={e => updateRecordField({ address: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
                <Input
                  label="Emergency Contact Person *"
                  placeholder="e.g. Ramesh More"
                  value={selectedRecord.emergencyName}
                  onChange={e => updateRecordField({ emergencyName: e.target.value })}
                />
                <Select
                  label="Relationship *"
                  value={selectedRecord.emergencyRelationship || 'Father'}
                  onChange={e => updateRecordField({ emergencyRelationship: e.target.value })}
                >
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Brother">Brother</option>
                  <option value="Sister">Sister</option>
                  <option value="Relative">Relative</option>
                  <option value="Friend">Neighbor / Friend</option>
                </Select>
                <Input
                  label="Primary Emergency Phone *"
                  placeholder="10-digit mobile"
                  value={selectedRecord.emergencyPhone}
                  onChange={e => updateRecordField({ emergencyPhone: e.target.value })}
                />
                <Input
                  label="Secondary Phone (Optional)"
                  placeholder="Alternate phone"
                  value={selectedRecord.emergencySecondaryPhone || ''}
                  onChange={e => updateRecordField({ emergencySecondaryPhone: e.target.value })}
                />
              </div>

              {/* Supervisor & Recruiter Attribution Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">
                    Responsible Operational Supervisor *
                  </label>
                  <select
                    value={selectedRecord.responsibleSupervisorId || ''}
                    onChange={e => {
                      const sup = supervisors.find(s => s.id === e.target.value);
                      updateRecordField({
                        responsibleSupervisorId: e.target.value,
                        responsibleSupervisorName: sup?.name || 'Supervisor',
                      });
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none"
                  >
                    {supervisors.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.email})</option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Supervisor responsible for daily attendance, safety and site deployment.
                  </span>
                </div>

                <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">
                    Permanent Recruiter Attribution
                  </span>
                  <span className="font-bold text-indigo-700 block mt-0.5">
                    Logged-in User Session (Server Attributed)
                  </span>
                  <span className="text-[10px] text-slate-500 block mt-0.5">
                    Recruiter credit is permanently locked to your authenticated session on submission.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Select
                  label="Skill / Role Applied"
                  value={selectedRecord.skill}
                  onChange={e => updateRecordField({ skill: e.target.value })}
                >
                  {SKILLS.map(s => <option key={s} value={s}>{s}</option>)}
                </Select>
                <Select
                  label="Department"
                  value={selectedRecord.department}
                  onChange={e => updateRecordField({ department: e.target.value })}
                >
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </Select>
                <Input
                  label="Expected Daily Wage (₹)"
                  type="number"
                  value={selectedRecord.expectedWage}
                  onChange={e => updateRecordField({ expectedWage: Number(e.target.value) })}
                />
              </div>

              <div className="flex justify-end">
                <button
                  className="btn-gold rounded-lg px-6 py-2.5 text-xs font-bold cursor-pointer"
                  onClick={() => {
                    updateRecordField({ currentStep: 2 });
                    setCurrentStep(2);
                  }}
                >
                  Save & Proceed to Documents →
                </button>
              </div>

            </div>
          )}

          {/* STEP 2 CONTENT: DOCUMENTS & AUTOMATED KYC VERIFICATION */}
          {currentStep === 2 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 bg-white">
              <div className="mb-6">
                <h3 className="text-base font-bold text-slate-900 mb-1">Step 2 — Worker KYC & Credential Verification</h3>
                <p className="text-xs text-slate-500 font-medium">
                  Complete document KYC, medical fitness, and police clearance in one compliance workspace before final review.
                </p>
              </div>
              {/* Quick Verification Launcher Card */}
              <div className="hidden" aria-hidden="true">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-base flex-shrink-0 shadow-xs">
                    ⚡
                  </div>
                  <div>
                    <div className="text-xs font-bold flex items-center gap-2">
                      <span>Quick Manual Verification Workspace</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-mono">1-Click Portal Flow</span>
                    </div>
                    <div className="text-[11px] text-slate-300">
                      Directly launch UIDAI, Income Tax & Parivahan official portals and record verified checks in seconds.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickVerifyCandidate(selectedRecord)}
                  className="px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                >
                  <span>Launch Quick Workspace →</span>
                </button>
              </div>

              <QuickVerificationWorkspace
                worker={selectedRecord}
                inline
                returnLabel="Back to Basic Info"
                onClose={() => setCurrentStep(1)}
                medical={selectedRecord.medical}
                police={selectedRecord.police}
                hospitals={hospitals}
                onMedicalChange={(changes) => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, ...changes } }))}
                onMedicalResult={handleMedicalResult}
                onPoliceChange={(changes) => updateRecordField(prev => ({ ...prev, police: { ...prev.police, ...changes } }))}
                onPoliceStatus={handlePoliceStatus}
                onVerificationStateChange={(documentType, status) => {
                  const documentKeyByType = {
                    AADHAAR: 'aadhaar',
                    PAN: 'pan',
                    BANK_ACCOUNT: 'passbook',
                    PHOTOGRAPH: 'photo',
                  };
                  const documentKey = documentKeyByType[documentType];
                  if (!documentKey) return;
                  updateRecordField(prev => ({
                    ...prev,
                    documents: {
                      ...prev.documents,
                      [documentKey]: status === 'VERIFIED' ? 'Verified' : status === 'FAILED' ? 'Rejected' : 'Pending',
                    },
                  }));
                }}
                uploadedDocuments={selectedRecord.uploadedDocuments || []}
                onDocumentsChange={(uploadedDocuments) => updateRecordField({ uploadedDocuments })}
                onVerificationComplete={() => {
                  updateRecordField(prev => ({
                    ...prev,
                    documents: {
                      ...prev.documents,
                      aadhaar: 'Verified',
                      pan: 'Verified',
                      bank: 'Verified',
                      passbook: 'Verified',
                      photo: 'Verified',
                    },
                  }));
                  updateRecordField(prev => ({ ...prev, currentStep: 5 }));
                  setCurrentStep(5);
                }}
              />

              <div className="hidden" aria-hidden="true">
                <section className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5 space-y-4" aria-labelledby="medical-clearance-title">
                  <div>
                    <h4 id="medical-clearance-title" className="text-sm font-extrabold text-slate-900">Medical fitness clearance</h4>
                    <p className="text-[11px] text-slate-600 mt-1">Record the approved clinic assessment before worker activation.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Examination date" type="date" value={selectedRecord.medical?.date || ''} onChange={e => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, date: e.target.value } }))} />
                    <Select
                      label="Approved hospital"
                      value={selectedRecord.medical?.hospitalId || ''}
                      onChange={e => {
                        const hospital = hospitals.find(item => item.id === e.target.value);
                        updateRecordField(prev => ({
                          ...prev,
                          medical: {
                            ...prev.medical,
                            hospitalId: e.target.value,
                            center: hospital ? `${hospital.name}, ${hospital.location}` : e.target.value,
                            doctorRegNo: hospital?.registrationNo || prev.medical?.doctorRegNo || '',
                          },
                        }));
                      }}
                    >
                      <option value="">Select approved hospital</option>
                      {hospitals.map(hospital => <option key={hospital.id} value={hospital.id}>{hospital.name}</option>)}
                    </Select>
                  </div>
                  <Input label="Doctor registration number" value={selectedRecord.medical?.doctorRegNo || ''} onChange={e => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, doctorRegNo: e.target.value } }))} />
                  <div>
                    <div className="text-[11px] font-bold text-slate-700 mb-2">Fitness decision</div>
                    <div className="flex flex-wrap gap-2">
                      {['Fit', 'Pending', 'Unfit'].map(result => (
                        <button key={result} type="button" onClick={() => handleMedicalResult(result)} className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${selectedRecord.medical?.result === result ? (result === 'Fit' ? 'bg-emerald-600 border-emerald-600 text-white' : result === 'Unfit' ? 'bg-rose-600 border-rose-600 text-white' : 'bg-amber-500 border-amber-500 text-white') : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                          {result}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-violet-200 bg-violet-50/60 p-5 space-y-4" aria-labelledby="police-clearance-title">
                  <div>
                    <h4 id="police-clearance-title" className="text-sm font-extrabold text-slate-900">Police clearance</h4>
                    <p className="text-[11px] text-slate-600 mt-1">Record acknowledgement and security background-check outcome.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input label="Submitted date" type="date" value={selectedRecord.police?.submittedDate || ''} onChange={e => updateRecordField(prev => ({ ...prev, police: { ...prev.police, submittedDate: e.target.value } }))} />
                    <Input label="Acknowledgement reference" value={selectedRecord.police?.refNo || ''} onChange={e => updateRecordField(prev => ({ ...prev, police: { ...prev.police, refNo: e.target.value } }))} />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-700 mb-2">Background-check status</div>
                    <div className="flex flex-wrap gap-2">
                      {['Cleared', 'Pending', 'Rejected'].map(status => (
                        <button key={status} type="button" onClick={() => handlePoliceStatus(status)} className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${selectedRecord.police?.status === status ? (status === 'Cleared' ? 'bg-emerald-600 border-emerald-600 text-white' : status === 'Rejected' ? 'bg-rose-600 border-rose-600 text-white' : 'bg-amber-500 border-amber-500 text-white') : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              <div className="flex justify-between pt-6 mt-6 border-t border-slate-100">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
                  onClick={() => setCurrentStep(1)}
                >
                  ← Back to Step 1
                </button>
                <button
                  aria-label="Continue to Final Review"
                  disabled={!canActivate}
                  className="btn-gold step2-final-review rounded-lg px-6 py-2.5 text-xs font-bold cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => {
                    updateRecordField({ currentStep: 5 });
                    setCurrentStep(5);
                  }}
                >
                  Proceed to Medical Check →
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 CONTENT: MEDICAL VERIFICATION */}
          {currentStep === 3 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 bg-white">
              <h3 className="text-base font-bold text-slate-900 mb-1">Step 3 — Occupational Medical Verification</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Industrial health assessment for workshop deployment</p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <Input
                  label="Medical Examination Date *"
                  type="date"
                  value={selectedRecord.medical?.date || ''}
                  onChange={e => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, date: e.target.value } }))}
                />
                <div>
                  <label className="block text-slate-700 font-bold mb-1 text-xs">
                    Approved Hospital / Clinic *
                  </label>
                  <select
                    value={selectedRecord.medical?.hospitalId || ''}
                    onChange={e => {
                      const hosp = hospitals.find(h => h.id === e.target.value);
                      updateRecordField(prev => ({
                        ...prev,
                        medical: {
                          ...prev.medical,
                          hospitalId: e.target.value,
                          center: hosp ? `${hosp.name}, ${hosp.location}` : e.target.value,
                          doctorRegNo: hosp?.registrationNo || prev.medical?.doctorRegNo || '',
                        }
                      }));
                    }}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none"
                  >
                    <option value="">Select Company-Approved Hospital</option>
                    {hospitals.map(h => (
                      <option key={h.id} value={h.id}>{h.name} ({h.location})</option>
                    ))}
                  </select>
                </div>
                <Input
                  label="Doctor MMC / MCI Reg. No."
                  placeholder="e.g. MMC/REG/ABMH-9941"
                  value={selectedRecord.medical?.doctorRegNo || ''}
                  onChange={e => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, doctorRegNo: e.target.value } }))}
                />
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl mb-4 text-[11px] text-slate-600 flex items-center justify-between">
                <span>
                  🏥 <strong>Hospital Registry Check:</strong> Only medical fitness reports (Form 33) issued by accredited industrial clinics are accepted for client factory deployment.
                </span>
                <span className="font-mono text-emerald-700 font-bold">
                  Accredited Registry
                </span>
              </div>


              <div className="mb-4">
                <div className="text-xs text-slate-500 font-semibold tracking-wide mb-2">Medical Fitness Result *</div>
                <div className="flex gap-3">
                  {['Fit', 'Unfit', 'Pending'].map(res => (
                    <button
                      key={res}
                      onClick={() => handleMedicalResult(res)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        selectedRecord.medical?.result === res
                          ? res === 'Fit' ? 'bg-emerald-600 text-white'
                            : res === 'Unfit' ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                          : 'btn-outline'
                      }`}
                    >
                      {res === 'Fit' ? '✓ Fit' : res === 'Unfit' ? '⚠ Unfit' : '⏳ Pending'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-6">
                <Input
                  label="Doctor Remarks / Medical Notes"
                  placeholder="Enter medical observations, BP levels, vision test status..."
                  value={selectedRecord.medical?.remarks || ''}
                  onChange={e => updateRecordField(prev => ({ ...prev, medical: { ...prev.medical, remarks: e.target.value } }))}
                />
              </div>

              <div className="flex justify-between">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
                  onClick={() => setCurrentStep(2)}
                >
                  ← Back to Step 2
                </button>
                <button
                  disabled={isMedicalUnfit}
                  className="btn-gold rounded-lg px-6 py-2.5 text-xs font-bold cursor-pointer"
                  onClick={() => {
                    updateRecordField({ currentStep: 4 });
                    setCurrentStep(4);
                  }}
                >
                  Proceed to Police Verification →
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 CONTENT: POLICE VERIFICATION */}
          {currentStep === 4 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 bg-white">
              <h3 className="text-base font-bold text-slate-900 mb-1">Step 4 — Police Verification & Clearance</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Background check for security clearance at Tata Motors MIDC site</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <Input
                  label="Verification Form Submitted Date"
                  type="date"
                  value={selectedRecord.police?.submittedDate || ''}
                  onChange={e => updateRecordField(prev => ({ ...prev, police: { ...prev.police, submittedDate: e.target.value } }))}
                />
                <Input
                  label="Police Acknowledgement / Reference No."
                  value={selectedRecord.police?.refNo || ''}
                  onChange={e => updateRecordField(prev => ({ ...prev, police: { ...prev.police, refNo: e.target.value } }))}
                />
              </div>

              <div className="mb-6">
                <div className="text-xs text-slate-500 font-semibold tracking-wide mb-2">Police Background Check Status *</div>
                <div className="flex gap-3">
                  {['Cleared', 'Pending', 'Rejected'].map(st => (
                    <button
                      key={st}
                      onClick={() => handlePoliceStatus(st)}
                      className={`px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                        selectedRecord.police?.status === st
                          ? st === 'Cleared' ? 'bg-emerald-600 text-white'
                            : st === 'Rejected' ? 'bg-rose-600 text-white' : 'bg-amber-600 text-white'
                          : 'btn-outline'
                      }`}
                    >
                      {st === 'Cleared' ? '✓ Cleared' : st === 'Rejected' ? '⚠ Rejected' : '⏳ Pending'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between">
                <button
                  className="btn-outline rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
                  onClick={() => setCurrentStep(3)}
                >
                  ← Back to Step 3
                </button>
                <button
                  disabled={isBlocked}
                  className="btn-gold rounded-lg px-6 py-2.5 text-xs font-bold cursor-pointer"
                  onClick={() => {
                    updateRecordField({ currentStep: 5 });
                    setCurrentStep(5);
                  }}
                >
                  Proceed to Final Review →
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 CONTENT: FINAL REVIEW & ACTIVATION */}
          {currentStep === 5 && (
            <div className="glass-card rounded-xl p-6 fade-in border-t-2 border-t-slate-900 bg-white">
              <h3 className="text-base font-bold text-slate-900 mb-1">Step 5 — Final Review & Worker Activation</h3>
              <p className="text-xs text-slate-500 mb-6 font-medium">Verify overall onboarding checklist before releasing worker ID</p>

              {/* Summary Breakdown Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="glass-card rounded-xl p-4 bg-slate-50 border-slate-200">
                  <div className="text-[11px] text-slate-500 font-bold uppercase mb-2">Candidate Details</div>
                  <div className="text-xs font-bold text-slate-900">{selectedRecord.name || 'N/A'}</div>
                  <div className="text-xs text-slate-600 font-medium mt-1">Role: {selectedRecord.skill} · {selectedRecord.department}</div>
                  <div className="text-xs text-slate-600 font-medium font-mono">Wage: {formatCurrency(selectedRecord.expectedWage)} / day</div>
                </div>

                <div className="glass-card rounded-xl p-4 bg-slate-50 border-slate-200">
                  <div className="text-[11px] text-slate-500 font-bold uppercase mb-2">Clearance Audit</div>
                  <div className="flex flex-col gap-1.5 text-xs font-medium">
                    <div className="flex justify-between">
                      <span>KYC Documents:</span>
                      <span className={allDocsReady ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                        {allDocsReady ? '✓ Complete' : '⚠ Incomplete'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Medical Verification:</span>
                      <span className={selectedRecord.medical?.result === 'Fit' ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                        {selectedRecord.medical?.result || 'Pending'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Police Check:</span>
                      <span className={selectedRecord.police?.status === 'Cleared' ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
                        {selectedRecord.police?.status || 'Pending'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-900">System Status</div>
                  <div className="text-xs text-slate-500 font-medium mt-0.5">
                    {canActivate ? 'All compliance requirements passed. Worker is ready for deployment.' : 'Complete pending items above to activate worker.'}
                  </div>
                </div>
                {selectedRecord.status === 'Activated' ? (
                  <span className="text-emerald-800 font-bold text-xs bg-emerald-100 border border-emerald-300 px-4 py-2 rounded-lg">
                    ✓ Worker Activated & Added to System
                  </span>
                ) : (
                  <button
                    disabled={!canActivate}
                    onClick={handleActivateWorker}
                    className="btn-gold rounded-lg px-6 py-2.5 text-xs font-bold cursor-pointer"
                  >
                    🚀 Activate Worker Now
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SHARE / SEND ONBOARDING FORM MODAL */}
      <Modal isOpen={showSendModal} onClose={() => setShowSendModal(false)} title="Send Digital Onboarding Form" width="max-w-lg">
        <div className="flex flex-col gap-4">
          <p className="text-xs text-slate-500 font-medium">Send this self-service link to candidate to complete their KYC & details on smartphone</p>

          <div className="rounded-xl p-3 bg-slate-100 border border-slate-200 font-mono text-xs text-slate-800 flex justify-between items-center">
            <span className="truncate mr-2 font-bold">{shareUrl}</span>
            <button className="btn-gold px-3 py-1 rounded text-xs font-bold cursor-pointer" onClick={handleCopy}>
              {copiedLink ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Hello! Please fill out your Sonali Enterprises worker onboarding form here: ${shareUrl}`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-gold rounded-lg px-4 py-2.5 text-xs font-bold text-center flex items-center justify-center gap-2"
            >
              <span>💬</span> WhatsApp Share
            </a>
            <button
              className="btn-outline rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              onClick={() => { setShowSendModal(false); setShowPreviewForm(true); }}
            >
              <span>📱</span> Preview Form UI
            </button>
          </div>
        </div>
      </Modal>

      {/* WORKER SELF-SERVICE MOBILE FORM PREVIEW MODAL */}
      <Modal isOpen={showPreviewForm} onClose={() => setShowPreviewForm(false)} title="Worker Mobile Self-Service Form (Preview)" width="max-w-md">
        <div className="bg-white p-4 rounded-xl border border-slate-200 text-slate-900 max-h-[75vh] overflow-y-auto">
          <div className="text-center pb-4 border-b border-slate-200 mb-4">
            <div className="w-9 h-9 rounded-lg bg-slate-900 text-white font-bold mx-auto flex items-center justify-center text-xs mb-2 font-mono">SE</div>
            <h4 className="font-bold text-slate-900 text-base">Sonali Enterprises</h4>
            <p className="text-[11px] text-slate-500 font-medium">Labour Contractor · Pune</p>
          </div>

          <div className="flex flex-col gap-3 text-left">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-widest">Candidate Registration</div>
            <Input label="Your Name *" placeholder="Enter full name" />
            <Input label="Mobile Number *" placeholder="Enter mobile number" />
            <Input label="Aadhaar Card No. *" placeholder="12-digit Aadhaar number" />
            <Input label="Bank Account No." placeholder="Enter account number" />
            <Input label="IFSC Code" placeholder="e.g. SBIN0001234" />
            <Select label="Trade / Skill">
              {SKILLS.map(s => <option key={s} value={s}>{s}</option>)}
            </Select>

            <button className="btn-gold rounded-lg py-2.5 text-xs font-bold w-full mt-2 cursor-pointer" onClick={() => setShowPreviewForm(false)}>
              Submit Onboarding Info
            </button>
          </div>
        </div>
      </Modal>

      {/* Unified Quick Manual Verification Workspace */}
      {quickVerifyCandidate && (
        <QuickVerificationWorkspace
          worker={quickVerifyCandidate}
          onClose={() => setQuickVerifyCandidate(null)}
          uploadedDocuments={quickVerifyCandidate.uploadedDocuments || []}
          onDocumentsChange={(uploadedDocuments) => {
            const updatedCandidate = { ...quickVerifyCandidate, uploadedDocuments };
            setQuickVerifyCandidate(updatedCandidate);
            setOnboardingList(list => list.map(item => item.id === updatedCandidate.id ? updatedCandidate : item));
            setSelectedRecord(current => current?.id === updatedCandidate.id ? updatedCandidate : current);
          }}
          onVerificationComplete={(summary) => {
            setOnboardingList(list =>
              list.map(i => (i.id === quickVerifyCandidate.id ? { ...i, status: 'Completed' } : i))
            );
          }}
          onNavigateNextWorker={(nextId) => {
            const next = onboardingList.find(i => i.id === nextId);
            if (next) {
              setQuickVerifyCandidate(next);
            }
          }}
        />
      )}
    </div>
  );
}
