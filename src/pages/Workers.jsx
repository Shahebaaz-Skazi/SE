import React, { useState, useEffect, useMemo } from 'react';
import api from '../api/client';
import { Modal, Input, Select, formatDate } from '../components/UI/index.jsx';
import { PageHeader, Card, KpiCard, StatusPill, Button, SegmentedControl } from '../components/ui';
import WorkspaceTabs from '../components/UI/WorkspaceTabs.jsx';
import { formatCurrency } from '../lib/utils';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { workforceDirectoryLandingEnabled } from '../config/featureFlags';
import KycVerificationSection from '../components/KycVerificationSection.jsx';
import QuickVerificationWorkspace from '../components/QuickVerificationWorkspace.jsx';
import WorkerHistory from '../components/WorkerHistory.jsx';
import {
  Users,
  UserPlus,
  Search,
  Wrench,
  CheckCircle2,
  AlertCircle,
  Phone,
  Calendar,
  BarChart2,
  ShieldCheck,
  Zap,
  ArrowRightLeft,
  UserCheck,
  Building2,
  Factory,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Clock,
  ArrowLeft,
  Filter,
  Briefcase,
  AlertTriangle,
  Layers,
  ArrowUpDown,
  FileCheck,
  TrendingUp,
  History,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

const SKILLS = [
  'Welding',
  'Fitter',
  'Electrician',
  'Helper',
  'Painter',
  'CNC Operator',
  'Turner',
  'Forklift Operator',
  'Quality Inspector',
  'Machinist',
  'Plumber',
  'Carpenter',
];
const DEPARTMENTS = [
  'Assembly',
  'Fabrication',
  'Electrical',
  'General',
  'Finishing',
  'Machining',
  'Logistics',
  'Quality',
  'Maintenance',
];

function WorkerAvatar({ name, size = 'md' }) {
  const initials = (name || 'W')
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('');
  const sizeClasses = size === 'sm' ? 'w-7 h-7 text-[10px]' : 'w-9 h-9 text-xs';
  return (
    <div
      className={`${sizeClasses} rounded-2xl flex items-center justify-center font-extrabold flex-shrink-0 bg-[#012737] text-white shadow-xs font-mono uppercase`}
    >
      {initials}
    </div>
  );
}

function RecruiterAvatar({ name, role }) {
  const initials = (name || 'Staff')
    .split(' ')
    .slice(0, 2)
    .map(n => n[0])
    .join('');
  let bg = 'bg-slate-900 text-white';
  if (role === 'OWNER') bg = 'bg-gradient-to-br from-amber-500 to-amber-700 text-slate-950 font-black';
  else if (role === 'HR') bg = 'bg-gradient-to-br from-indigo-600 to-indigo-800 text-white';
  else if (role === 'SUPERVISOR') bg = 'bg-gradient-to-br from-[#012737] to-slate-800 text-amber-400';

  return (
    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-extrabold shadow-sm font-mono text-sm uppercase ${bg}`}>
      {initials}
    </div>
  );
}

export default function Workers({ onNavigate }) {
  const { user } = useAuth();
  const toast = useToast();
  const isOwner = user?.role === 'OWNER';
  const canManageWorkforce = ['HR', 'SUPERVISOR'].includes(user?.role);
  const [viewMode, setViewMode] = useState(workforceDirectoryLandingEnabled ? 'master' : 'recruiter'); // 'recruiter' | 'master'
  const [selectedRecruiterId, setSelectedRecruiterId] = useState(null); // When drilled into a recruiter

  // Recruiter Dashboard Data
  const [dashboardData, setDashboardData] = useState(null);
  const [recruiterDetail, setRecruiterDetail] = useState(null);
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Recruiter Overview Filters
  const [recruiterSearch, setRecruiterSearch] = useState('');
  const [recruiterSort, setRecruiterSort] = useState('total'); // 'total' | 'awaiting' | 'deployed' | 'available'
  const [recruiterRoleFilter, setRecruiterRoleFilter] = useState('All');
  const [recruiterCompanyFilter, setRecruiterCompanyFilter] = useState('All');

  // Recruiter Detail State
  const [recruiterTab, setRecruiterTab] = useState('deployments'); // 'deployments' | 'all' | 'onboarding' | 'awaiting' | 'review' | 'verified' | 'deployed' | 'previously_deployed'
  const [expandedCompanies, setExpandedCompanies] = useState(new Set());
  const [expandedPlants, setExpandedPlants] = useState(new Set());
  const [detailWorkerSearch, setDetailWorkerSearch] = useState('');

  // Master Worker Directory State (Real Database Query)
  const [workers, setWorkers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterRecruiter, setFilterRecruiter] = useState('All');

  // Modals & Shared State
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [quickVerifyWorker, setQuickVerifyWorker] = useState(null);
  const [workerTab, setWorkerTab] = useState('kyc'); // 'overview' | 'kyc'
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingWorker, setEditingWorker] = useState(null);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [targetSupervisorId, setTargetSupervisorId] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [transferLoading, setTransferLoading] = useState(false);
  const [workerToast, setWorkerToast] = useState('');
  const [sendingOwnerFollowUp, setSendingOwnerFollowUp] = useState('');
  const [supervisors, setSupervisors] = useState([]);

  // Forms
  const [editFormData, setEditFormData] = useState({
    name: '',
    phone: '',
    skill: 'Welding',
    dailyWage: '',
    department: 'Assembly',
    emergencyName: '',
    emergencyPhone: '',
  });
  const [editFormErrors, setEditFormErrors] = useState({});

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    skill: 'Welding',
    dailyWage: '',
    joiningDate: '',
    department: 'Assembly',
  });
  const [formErrors, setFormErrors] = useState({});

  // --------------------------------------------------------------------------
  // API LOADERS
  // --------------------------------------------------------------------------
  const fetchDashboardData = async () => {
    try {
      setLoadingDashboard(true);
      const res = await api.get('/workforce/recruiter-dashboard');
      if (res.data) {
        setDashboardData(res.data);
      }
    } catch (err) {
      console.warn('Failed to load recruiter dashboard', err);
    } finally {
      setLoadingDashboard(false);
    }
  };

  const fetchRecruiterDetail = async (recId) => {
    try {
      setLoadingDetail(true);
      const res = await api.get(`/workforce/recruiters/${recId}`);
      if (res.data) {
        setRecruiterDetail(res.data);
        // Expand all company accordions by default for instant visibility
        if (res.data.companyDeployments) {
          const cIds = new Set(res.data.companyDeployments.map(c => c.clientId));
          setExpandedCompanies(cIds);
          const pIds = new Set();
          res.data.companyDeployments.forEach(c => {
            c.plants?.forEach(p => pIds.add(`${c.clientId}-${p.siteId}`));
          });
          setExpandedPlants(pIds);
        }
      }
    } catch (err) {
      console.error('Failed to load recruiter detail', err);
    } finally {
      setLoadingDetail(false);
    }
  };

  const sendOwnerFollowUp = async (type) => {
    try {
      setSendingOwnerFollowUp(type);
      const response = await api.post('/notifications/workforce-follow-up', { type });
      setWorkerToast(response.data?.message || 'Staff follow-up sent.');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Unable to send the staff follow-up.');
    } finally {
      setSendingOwnerFollowUp('');
    }
  };

  const fetchWorkers = async () => {
    try {
      const res = await api.get('/workers');
      if (res.data && Array.isArray(res.data) && res.data.length > 0) {
        setWorkers(res.data);
      }
    } catch (err) {
      console.warn('Using fallback workers list', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchWorkers();
    api
      .get('/workforce/supervisors')
      .then(res => setSupervisors(res.data || []))
      .catch(() => {});
  }, []);

  // When drilling into a recruiter detail
  useEffect(() => {
    if (selectedRecruiterId) {
      fetchRecruiterDetail(selectedRecruiterId);
    } else {
      setRecruiterDetail(null);
    }
  }, [selectedRecruiterId]);

  // --------------------------------------------------------------------------
  // ACCORDION TOGGLES
  // --------------------------------------------------------------------------
  const toggleCompanyAccordion = (clientId) => {
    setExpandedCompanies(prev => {
      const next = new Set(prev);
      if (next.has(clientId)) next.delete(clientId);
      else next.add(clientId);
      return next;
    });
  };

  const togglePlantAccordion = (plantKey) => {
    setExpandedPlants(prev => {
      const next = new Set(prev);
      if (next.has(plantKey)) next.delete(plantKey);
      else next.add(plantKey);
      return next;
    });
  };

  const expandAllCompanies = () => {
    if (!recruiterDetail?.companyDeployments) return;
    const allC = new Set(recruiterDetail.companyDeployments.map(c => c.clientId));
    const allP = new Set();
    recruiterDetail.companyDeployments.forEach(c => {
      c.plants?.forEach(p => allP.add(`${c.clientId}-${p.siteId}`));
    });
    setExpandedCompanies(allC);
    setExpandedPlants(allP);
  };

  const collapseAllCompanies = () => {
    setExpandedCompanies(new Set());
    setExpandedPlants(new Set());
  };

  // --------------------------------------------------------------------------
  // FORM HANDLERS
  // --------------------------------------------------------------------------
  const validate = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Worker name is required';
    if (!/^\d{10}$/.test(formData.phone)) errors.phone = 'Phone must be 10 digits';
    if (!formData.skill) errors.skill = 'Please select a skill';
    if (!formData.dailyWage || Number(formData.dailyWage) <= 0) errors.dailyWage = 'Daily wage must be greater than 0';
    if (!formData.joiningDate) errors.joiningDate = 'Joining date is required';
    return errors;
  };

  const handleAddWorker = async () => {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    try {
      const res = await api.post('/workers', {
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        skillCategory: formData.skill,
        skill: formData.skill,
        dailyWage: Number(formData.dailyWage),
        dailyWagePaise: Number(formData.dailyWage) * 100,
        department: formData.department,
        joiningDate: formData.joiningDate,
        responsibleSupervisorId: selectedRecruiterId || supervisors[0]?.id || 'usr-4',
        responsibleSupervisorName: supervisors.find(s => s.id === (selectedRecruiterId || 'usr-4'))?.name || 'Kiran Supervisor',
      });
      const created = res.data;
      setWorkers(prev => [created, ...prev]);
      setShowAddModal(false);
      setFormData({ name: '', phone: '', skill: 'Welding', dailyWage: '', joiningDate: '', department: 'Assembly' });
      setFormErrors({});
      setWorkerToast(`🎉 Worker ${created.name} (${created.workerId || created.id}) added and registered!`);
      setTimeout(() => setWorkerToast(''), 4000);

      // Refresh recruiter dashboard & detail
      fetchDashboardData();
      if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add worker');
    }
  };

  const handleFormChange = (field, value) => {
    setFormData(f => ({ ...f, [field]: value }));
    if (formErrors[field]) setFormErrors(e => ({ ...e, [field]: '' }));
  };

  const handleOpenEdit = (w) => {
    setEditingWorker(w);
    setEditFormData({
      name: w.name || '',
      phone: w.phone || '',
      skill: w.skill || w.skillCategory || 'Welding',
      dailyWage: w.dailyWage || Math.round((w.dailyWagePaise || 60000) / 100),
      department: w.department || 'Assembly',
      emergencyName: w.emergencyContact?.name || '',
      emergencyPhone: w.emergencyContact?.phone || '',
    });
    setEditFormErrors({});
    setShowEditModal(true);
  };

  const handleEditFormChange = (field, value) => {
    setEditFormData(f => ({ ...f, [field]: value }));
    if (editFormErrors[field]) setEditFormErrors(e => ({ ...e, [field]: '' }));
  };

  const handleSaveEdit = async () => {
    if (!editingWorker) return;
    const errors = {};
    if (!editFormData.name.trim()) errors.name = 'Worker name is required';
    if (!/^\d{10}$/.test(editFormData.phone)) errors.phone = 'Phone must be 10 digits';
    if (!editFormData.dailyWage || Number(editFormData.dailyWage) <= 0) errors.dailyWage = 'Daily wage must be greater than 0';
    if (Object.keys(errors).length > 0) {
      setEditFormErrors(errors);
      return;
    }

    try {
      const res = await api.put(`/workers/${editingWorker.id}`, {
        name: editFormData.name.trim(),
        phone: editFormData.phone.trim(),
        skillCategory: editFormData.skill,
        department: editFormData.department,
        dailyWage: Number(editFormData.dailyWage),
        dailyWagePaise: Number(editFormData.dailyWage) * 100,
        emergencyContact: {
          name: editFormData.emergencyName.trim() || undefined,
          phone: editFormData.emergencyPhone.trim() || undefined,
        },
      });

      const updated = res.data.worker || {
        ...editingWorker,
        name: editFormData.name.trim(),
        phone: editFormData.phone.trim(),
        skill: editFormData.skill,
        skillCategory: editFormData.skill,
        department: editFormData.department,
        dailyWage: Number(editFormData.dailyWage),
        dailyWagePaise: Number(editFormData.dailyWage) * 100,
      };

      setWorkers(ws => ws.map(w => (w.id === editingWorker.id ? { ...w, ...updated } : w)));
      if (selectedWorker && (selectedWorker.id === editingWorker.id || selectedWorker.workerId === editingWorker.id)) {
        setSelectedWorker(prev => ({ ...prev, ...updated }));
      }
      setShowEditModal(false);
      setWorkerToast(`✓ Worker ${updated.name} updated successfully!`);
      setTimeout(() => setWorkerToast(''), 4000);

      fetchDashboardData();
      if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update worker details');
    }
  };

  const toggleStatus = async (id) => {
    const worker = workers.find(w => w.id === id);
    if (!worker) return;
    const newStatus = worker.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await api.put(`/workers/${id}/status`, { status: newStatus });
      const updatedWorker = response.data?.worker;
      setWorkers(ws => ws.map(w => (w.id === id ? { ...w, ...updatedWorker } : w)));
      setWorkerToast(`Worker ${worker.name} status updated to ${newStatus}`);
      setTimeout(() => setWorkerToast(''), 3000);
      fetchDashboardData();
      if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update status');
    }
  };

  // --------------------------------------------------------------------------
  // RECRUITER OVERVIEW FILTERING & SORTING
  // --------------------------------------------------------------------------
  // --------------------------------------------------------------------------
  // EFFECTIVE DASHBOARD DATA (LIVE API FIRST + WORKERS FALLBACK)
  // --------------------------------------------------------------------------
  const effectiveDashboardData = useMemo(() => {
    if (dashboardData?.summary && dashboardData?.recruiters && dashboardData.recruiters.length > 0) {
      return dashboardData;
    }
    // Fallback calculation directly from workers state
    const staffMeta = {
      'usr-1': { name: 'Sonali Patil', role: 'OWNER', email: 'owner@sonali.com', assignedSites: [] },
      'usr-2': { name: 'Rahul HR', role: 'HR', email: 'hr@sonali.com', assignedSites: [] },
      'usr-4': { name: 'Kiran Supervisor', role: 'SUPERVISOR', email: 'supervisor@sonali.com', assignedSites: ['site-tm-1', 'site-tm-2'] },
      'usr-6': { name: 'Sachin Supervisor', role: 'SUPERVISOR', email: 'supervisor2@sonali.com', assignedSites: ['site-bf-1'] },
      'usr-7': { name: 'Priya Sharma', role: 'HR', email: 'recruiter@sonali.com', assignedSites: ['site-tm-2', 'site-tm-3'] },
    };

    const recMap = new Map();
    for (const [id, meta] of Object.entries(staffMeta)) {
      recMap.set(id, {
        id,
        name: meta.name,
        role: meta.role,
        email: meta.email,
        assignedSites: meta.assignedSites,
        totalWorkersAdded: 0,
        inOnboarding: 0,
        awaitingVerification: 0,
        needsReview: 0,
        verified: 0,
        currentlyDeployed: 0,
        currentlyAvailable: 0,
        blocked: 0,
        clientDeployments: [],
        plantsCount: 0,
      });
    }

    const sum = {
      totalActiveWorkers: 0,
      inOnboarding: 0,
      awaitingVerification: 0,
      needsReview: 0,
      verifiedAndAvailable: 0,
      currentlyDeployed: 0,
      assignmentsEndingSoon: 0,
      recruiterCount: 0,
      totalWorkersCount: workers.length,
    };

    const companyDistMap = new Map();
    const rClientMap = new Map();
    const rPlantMap = new Map();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    workers.forEach(w => {
      let recId = w.recruitedBy?.userId || w.responsibleSupervisorId || 'usr-1';
      if (recId.includes('usr-1')) recId = 'usr-1';
      else if (recId.includes('usr-2')) recId = 'usr-2';
      else if (recId.includes('usr-4')) recId = 'usr-4';
      else if (recId.includes('usr-6')) recId = 'usr-6';
      else if (recId.includes('usr-7')) recId = 'usr-7';

      if (!recMap.has(recId)) {
        const meta = staffMeta[recId] || {
          name: w.recruitedBy?.userName || w.responsibleSupervisorName || 'Staff Recruiter',
          role: w.recruitedBy?.userRole || 'SUPERVISOR',
          email: 'staff@sonali.com',
          assignedSites: [],
        };
        recMap.set(recId, {
          id: recId,
          name: meta.name,
          role: meta.role,
          email: meta.email,
          assignedSites: meta.assignedSites,
          totalWorkersAdded: 0,
          inOnboarding: 0,
          awaitingVerification: 0,
          needsReview: 0,
          verified: 0,
          currentlyDeployed: 0,
          currentlyAvailable: 0,
          blocked: 0,
          clientDeployments: [],
          plantsCount: 0,
        });
      }

      const r = recMap.get(recId);
      r.totalWorkersAdded++;

      const isVerified = w.kycStatus === 'VERIFIED';
      const isAwaiting = w.kycStatus === 'PENDING' || w.kycStatus === 'IN_PROGRESS' || !w.kycStatus;
      const isNeedsReview = w.kycStatus === 'MANUAL_REVIEW' || w.kycStatus === 'MISMATCH';
      const isOnboarding = w.status === 'ONBOARDING';
      const isInactive = w.status === 'INACTIVE' || w.status === 'Inactive' || w.status === 'OFFBOARDED';
      const isDeployed = Boolean(w.activeAssignment || w.client);
      const isAvailable = (w.status === 'Active' || w.status === 'ACTIVE') && isVerified && !isDeployed;

      if (w.status === 'Active' || w.status === 'ACTIVE') sum.totalActiveWorkers++;
      if (isOnboarding) sum.inOnboarding++;
      if (isAwaiting && !isInactive) sum.awaitingVerification++;
      if (isNeedsReview && !isInactive) sum.needsReview++;
      if (isAvailable) sum.verifiedAndAvailable++;
      if (isDeployed) sum.currentlyDeployed++;

      if (isOnboarding) r.inOnboarding++;
      if (isAwaiting && !isInactive) r.awaitingVerification++;
      if (isNeedsReview && !isInactive) r.needsReview++;
      if (isVerified) r.verified++;
      if (isDeployed) r.currentlyDeployed++;
      if (isAvailable) r.currentlyAvailable++;
      if (isInactive) r.blocked++;

      const cName = w.activeAssignment?.clientName || w.client;
      const sName = w.activeAssignment?.siteName || (cName === 'Tata Motors' ? 'Pimpri Car Plant - Line 1' : cName === 'Mahindra Heavy Auto' ? 'Chakan Assembly Plant 2' : cName === 'Bharat Forge Ltd' ? 'Forging Shop Mundra' : cName === 'Thermax Ltd' ? 'Bhosari Boiler Plant' : null);

      if (cName && isDeployed) {
        companyDistMap.set(cName, (companyDistMap.get(cName) || 0) + 1);
        if (!rClientMap.has(recId)) rClientMap.set(recId, new Map());
        const rc = rClientMap.get(recId);
        rc.set(cName, (rc.get(cName) || 0) + 1);
        if (sName) {
          if (!rPlantMap.has(recId)) rPlantMap.set(recId, new Set());
          rPlantMap.get(recId).add(sName);
        }
      }

      if (w.activeAssignment?.status === 'RELEASE_DUE' || (w.activeAssignment?.expectedReleaseDate && Math.ceil((new Date(w.activeAssignment.expectedReleaseDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) <= 14)) {
        sum.assignmentsEndingSoon++;
      }

      if (!r.lastWorkerAdded || new Date(w.joiningDate || w.createdAt || 0) > new Date(r.lastWorkerAdded.date || 0)) {
        r.lastWorkerAdded = {
          workerId: w.workerId || w.id,
          name: w.name,
          date: w.joiningDate || w.createdAt || '2026-01-01',
        };
      }
    });

    for (const [recId, r] of recMap.entries()) {
      const c = rClientMap.get(recId);
      if (c) {
        r.clientDeployments = Array.from(c.entries()).map(([clientName, count]) => ({ clientName, count }));
      }
      const p = rPlantMap.get(recId);
      r.plantsCount = p ? p.size : 0;
    }

    const recruiters = Array.from(recMap.values()).filter(r => r.totalWorkersAdded > 0 || ['usr-1', 'usr-2', 'usr-4', 'usr-6', 'usr-7'].includes(r.id));
    recruiters.sort((a, b) => b.totalWorkersAdded - a.totalWorkersAdded);
    sum.recruiterCount = recruiters.length;

    const companyDistribution = Array.from(companyDistMap.entries()).map(([clientName, count]) => ({
      clientId: clientName.toLowerCase().replace(/\s+/g, '-'),
      clientName,
      count,
    })).sort((a, b) => b.count - a.count);

    return {
      summary: sum,
      recruiters,
      companyDistribution,
    };
  }, [dashboardData, workers]);

  // Fallback / Effective Recruiter Detail
  const effectiveRecruiterDetail = useMemo(() => {
    if (recruiterDetail?.recruiter && recruiterDetail?.companyDeployments) return recruiterDetail;
    if (!selectedRecruiterId) return null;

    const rec = effectiveDashboardData.recruiters.find(r => r.id === selectedRecruiterId) || {
      id: selectedRecruiterId,
      name: 'Staff Recruiter',
      role: 'Staff',
      email: 'staff@sonali.com',
      assignedSites: [],
      totalWorkersAdded: 0,
      inOnboarding: 0,
      awaitingVerification: 0,
      needsReview: 0,
      verified: 0,
      currentlyDeployed: 0,
      currentlyAvailable: 0,
      blocked: 0,
      clientDeployments: [],
      plantsCount: 0,
    };

    const matchingWorkers = workers.filter(w => {
      let rId = w.recruitedBy?.userId || w.responsibleSupervisorId || 'usr-1';
      if (rId.includes('usr-1')) rId = 'usr-1';
      else if (rId.includes('usr-2')) rId = 'usr-2';
      else if (rId.includes('usr-4')) rId = 'usr-4';
      else if (rId.includes('usr-6')) rId = 'usr-6';
      else if (rId.includes('usr-7')) rId = 'usr-7';
      return rId === selectedRecruiterId;
    });

    const companyMap = new Map();
    matchingWorkers.forEach(w => {
      const asgn = w.activeAssignment;
      const cName = asgn?.clientName || w.client;
      if (cName && (asgn || w.status === 'Active' || w.status === 'ACTIVE')) {
        const cId = asgn?.clientId || cName.toLowerCase().replace(/\s+/g, '-');
        if (!companyMap.has(cId)) {
          companyMap.set(cId, {
            clientId: cId,
            clientName: cName,
            totalDeployed: 0,
            activeAssignmentsCount: 0,
            endingSoonCount: 0,
            scheduledReleaseCount: 0,
            plants: [],
          });
        }
        const comp = companyMap.get(cId);
        comp.totalDeployed++;
        comp.activeAssignmentsCount++;
        const sName = asgn?.siteName || 'Main Plant Line 1';
        const sId = asgn?.siteId || `${cId}-site-1`;
        let plant = comp.plants.find(p => p.siteId === sId);
        if (!plant) {
          plant = { siteId: sId, siteName: sName, workers: [] };
          comp.plants.push(plant);
        }
        const wage = w.dailyWage || Math.round((w.dailyWagePaise || 70000) / 100);
        plant.workers.push({
          id: w.id,
          workerId: w.workerId || w.id,
          name: w.name,
          phone: w.phone,
          skillCategory: w.skillCategory || w.skill || 'Technician',
          department: w.department || 'Assembly',
          plant: sName,
          siteId: sId,
          clientId: cId,
          clientName: cName,
          deploymentStart: asgn?.startDate || w.joiningDate || '2025-06-01',
          daysDeployed: w.daysWorked || 30,
          expectedRelease: asgn?.expectedReleaseDate || '2026-12-31',
          availabilityStatus: asgn?.status === 'RELEASE_DUE' ? 'AVAILABLE_SOON' : 'DEPLOYED',
          agreedDailyWagePaise: asgn?.agreedDailyWagePaise || w.dailyWagePaise || (wage * 100),
          agreedDailyWage: wage,
          shift: asgn?.shift || 'General',
          notes: asgn?.notes || 'Operational plant deployment',
        });
      }
    });

    return {
      recruiter: rec,
      summary: rec,
      companyDeployments: Array.from(companyMap.values()),
      workers: matchingWorkers.map(w => ({
        ...w,
        workerId: w.workerId || w.id,
        skillCategory: w.skillCategory || w.skill || 'Technician',
        dailyWage: w.dailyWage || Math.round((w.dailyWagePaise || 65000) / 100),
        daysWorked: w.daysWorked || 20,
      })),
    };
  }, [recruiterDetail, selectedRecruiterId, effectiveDashboardData, workers]);

  // --------------------------------------------------------------------------
  // RECRUITER OVERVIEW FILTERING & SORTING
  // --------------------------------------------------------------------------
  const filteredRecruiters = useMemo(() => {
    if (!effectiveDashboardData?.recruiters) return [];
    let list = [...effectiveDashboardData.recruiters];

    // Search filter
    if (recruiterSearch.trim()) {
      const q = recruiterSearch.toLowerCase();
      list = list.filter(r => r.name.toLowerCase().includes(q) || r.role.toLowerCase().includes(q) || r.id.toLowerCase().includes(q));
    }

    // Role filter
    if (recruiterRoleFilter !== 'All') {
      list = list.filter(r => r.role === recruiterRoleFilter);
    }

    // Company filter
    if (recruiterCompanyFilter !== 'All') {
      list = list.filter(r => r.clientDeployments.some(cd => cd.clientName.toLowerCase().includes(recruiterCompanyFilter.toLowerCase())));
    }

    // Sorting
    list.sort((a, b) => {
      if (recruiterSort === 'total') return b.totalWorkersAdded - a.totalWorkersAdded;
      if (recruiterSort === 'awaiting') return b.awaitingVerification - a.awaitingVerification;
      if (recruiterSort === 'deployed') return b.currentlyDeployed - a.currentlyDeployed;
      if (recruiterSort === 'available') return b.currentlyAvailable - a.currentlyAvailable;
      return 0;
    });

    return list;
  }, [effectiveDashboardData, recruiterSearch, recruiterSort, recruiterRoleFilter, recruiterCompanyFilter]);

  // Recruiter Workload Distribution Chart Data
  const workloadChartData = useMemo(() => {
    if (!effectiveDashboardData?.recruiters) return [];
    return effectiveDashboardData.recruiters
      .filter(r => r.totalWorkersAdded > 0)
      .map(r => ({
        name: r.name.split(' ')[0], // First name for compact display
        fullName: r.name,
        Total: r.totalWorkersAdded,
        Deployed: r.currentlyDeployed,
        Bench: r.currentlyAvailable,
        Onboarding: r.inOnboarding,
      }));
  }, [effectiveDashboardData]);

  // Client Deployments Chart Data
  const companyChartData = useMemo(() => {
    if (!effectiveDashboardData?.companyDistribution) return [];
    return effectiveDashboardData.companyDistribution.map(c => ({
      name: c.clientName.length > 14 ? c.clientName.slice(0, 12) + '…' : c.clientName,
      fullName: c.clientName,
      count: c.count,
    }));
  }, [effectiveDashboardData]);

  // --------------------------------------------------------------------------
  // MASTER WORKER TABLE FILTERING
  // --------------------------------------------------------------------------
  const recruiterOptions = Array.from(
    new Set(workers.map(w => w.recruitedBy?.userName || w.responsibleSupervisorName || 'Direct Staff').filter(Boolean))
  ).sort();

  const filteredMasterWorkers = workers.filter(w => {
    const recName = w.recruitedBy?.userName || w.responsibleSupervisorName || 'Direct Staff';
    const matchSearch =
      (w.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.skill || w.skillCategory || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.id || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.workerId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      recName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchStatus =
      filterStatus === 'All'
        ? true
        : filterStatus === 'Awaiting_KYC'
        ? w.kycStatus !== 'VERIFIED'
        : filterStatus === 'Verified_KYC'
        ? w.kycStatus === 'VERIFIED'
        : w.status === filterStatus;
    const matchRecruiter = filterRecruiter === 'All' || recName === filterRecruiter;
    return matchSearch && matchStatus && matchRecruiter;
  });

  // Filtered workers inside recruiter detail tabs
  const filteredRecruiterWorkers = useMemo(() => {
    const detail = effectiveRecruiterDetail;
    if (!detail?.workers) return [];
    let list = [...detail.workers];

    // Filter by tab
    if (recruiterTab === 'onboarding') {
      list = list.filter(w => w.status === 'ONBOARDING');
    } else if (recruiterTab === 'awaiting') {
      list = list.filter(w => w.kycStatus !== 'VERIFIED' && w.status !== 'INACTIVE' && w.status !== 'Inactive');
    } else if (recruiterTab === 'review') {
      list = list.filter(w => w.kycStatus === 'MANUAL_REVIEW' || w.kycStatus === 'MISMATCH');
    } else if (recruiterTab === 'verified') {
      list = list.filter(w => w.kycStatus === 'VERIFIED' && (!w.activeAssignment || w.availabilityStatus === 'AVAILABLE'));
    } else if (recruiterTab === 'deployed') {
      list = list.filter(w => w.activeAssignment && ['ACTIVE', 'RELEASE_DUE', 'CONFIRMATION_PENDING'].includes(w.activeAssignment.status));
    } else if (recruiterTab === 'previously_deployed') {
      list = list.filter(w => !w.activeAssignment || w.activeAssignment.status === 'COMPLETED');
    }

    // Search filter inside tab
    if (detailWorkerSearch.trim()) {
      const q = detailWorkerSearch.toLowerCase();
      list = list.filter(w => (w.name || '').toLowerCase().includes(q) || (w.skillCategory || '').toLowerCase().includes(q) || (w.workerId || w.id || '').toLowerCase().includes(q));
    }

    return list;
  }, [effectiveRecruiterDetail, recruiterTab, detailWorkerSearch]);

  const summary = effectiveDashboardData?.summary;
  const activeDetail = effectiveRecruiterDetail;

  return (
    <div className="pb-24 md:pb-8 space-y-6">
      {/* Toast Alert */}
      {workerToast && (
        <div className="p-3.5 rounded-2xl border text-xs font-bold bg-emerald-50 text-emerald-900 border-emerald-200 flex items-center justify-between shadow-xs animate-in fade-in">
          <span>{workerToast}</span>
          <button onClick={() => setWorkerToast('')} className="text-emerald-700 hover:text-emerald-950 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {/* Top Application Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/60">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 text-slate-900 text-[10px] font-extrabold uppercase tracking-wider mb-1.5 border border-amber-400/30">
            <span>🛡️ Recruiter Accountability & Deployment Control</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {viewMode === 'master'
              ? 'Worker directory'
              : (isOwner ? 'Executive Workforce Oversight' : 'Workforce Management Dashboard')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {viewMode === 'master'
              ? 'Search workers, open their record, and use only the actions available to your role.'
              : (isOwner ? 'Monitor workforce readiness and delegate follow-ups to HR and supervisors without performing operational verification.' : 'Accountability hierarchy: Track which management staff person added which worker, monitor live verification backlogs, and inspect factory deployments by plant.')}
          </p>
        </div>

      </div>

      <WorkspaceTabs
        title="Worker management workspaces"
        description="Choose the level of detail you need, then work with the matching tools below."
        value={viewMode}
        onChange={(val) => {
          setViewMode(val);
          if (val !== 'recruiter') setSelectedRecruiterId(null);
        }}
        items={workforceDirectoryLandingEnabled ? [
          { value: 'master', label: 'Master worker directory', description: 'Search and manage every worker', icon: FileCheck },
          { value: 'recruiter', label: 'Recruiter dashboard', description: 'Ownership, workload & deployment', icon: Users },
        ] : [
          { value: 'recruiter', label: 'Recruiter dashboard', description: 'Ownership, workload & deployment', icon: Users },
          { value: 'master', label: 'Master worker directory', description: 'Search and manage every worker', icon: FileCheck },
        ]}
      />

      {isOwner && summary && (
        <section className="rounded-3xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-emerald-800"><ShieldCheck className="h-4 w-4" /> Owner control desk</div>
              <h2 className="mt-2 text-lg font-black text-slate-900">Monitor the workforce. Delegate the work.</h2>
              <p className="mt-1 max-w-2xl text-xs font-medium leading-relaxed text-slate-600">Verification, onboarding, edits, and transfers are staff actions. Use these controls to keep the responsible HR and supervisors accountable.</p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl border border-amber-200 bg-white px-3 py-2"><strong className="block text-lg font-black text-amber-800">{summary.inOnboarding}</strong><span className="text-[10px] font-bold text-amber-700">Onboarding</span></div>
              <div className="rounded-2xl border border-indigo-200 bg-white px-3 py-2"><strong className="block text-lg font-black text-indigo-800">{summary.awaitingVerification}</strong><span className="text-[10px] font-bold text-indigo-700">Awaiting KYC</span></div>
              <div className="rounded-2xl border border-rose-200 bg-white px-3 py-2"><strong className="block text-lg font-black text-rose-800">{summary.needsReview}</strong><span className="text-[10px] font-bold text-rose-700">Exceptions</span></div>
            </div>
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-emerald-100 pt-4 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={() => sendOwnerFollowUp('verification')} disabled={!!sendingOwnerFollowUp} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-extrabold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"><ShieldCheck className="h-4 w-4" />{sendingOwnerFollowUp === 'verification' ? 'Sending reminder…' : `Remind staff: ${summary.awaitingVerification} KYC pending`}</button>
            <button type="button" onClick={() => sendOwnerFollowUp('onboarding')} disabled={!!sendingOwnerFollowUp} className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-60"><Clock className="h-4 w-4" />{sendingOwnerFollowUp === 'onboarding' ? 'Sending reminder…' : `Follow up: ${summary.inOnboarding} onboarding`}</button>
            <button type="button" onClick={() => onNavigate?.('worker-history')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-50"><History className="h-4 w-4" />Open worker history</button>
          </div>
        </section>
      )}

      {/* ==================================================================== */}
      {/* VIEW MODE 1: RECRUITER CENTRIC WORKFORCE DASHBOARD (PRIMARY)         */}
      {/* ==================================================================== */}
      {viewMode === 'recruiter' && !selectedRecruiterId && (
        <div className="space-y-6">
          {/* SECTION 5: OWNER-LEVEL WORKFORCE SUMMARY */}
          {summary && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#012737]" />
                    <span>Executive Workforce Overview (All Recruiters)</span>
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Mutually exclusive primary worker states and live deployment status across all {summary.recruiterCount} active staff recruiters.
                  </p>
                </div>
                <div className="text-[11px] font-mono font-bold text-slate-600 bg-white/80 px-3 py-1 rounded-full border border-slate-200 shadow-2xs">
                  {summary.totalWorkersCount} Total Registered Workers
                </div>
              </div>

              {/* KPI Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <div className="p-3.5 rounded-2xl bg-[#012737] text-white shadow-xs border border-slate-800">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400">Total Active</div>
                  <div className="text-xl font-black font-mono mt-1 text-white">{summary.totalActiveWorkers}</div>
                  <div className="text-[10px] text-emerald-400 mt-1 font-semibold flex items-center gap-1">
                    <span>✓ Ready in ERP</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-emerald-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-700">Currently Deployed</div>
                  <div className="text-xl font-black font-mono mt-1 text-emerald-800">{summary.currentlyDeployed}</div>
                  <div className="text-[10px] text-emerald-600 mt-1 font-semibold">Active at plants</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-sky-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-sky-700">Verified Bench</div>
                  <div className="text-xl font-black font-mono mt-1 text-sky-800">{summary.verifiedAndAvailable}</div>
                  <div className="text-[10px] text-sky-600 mt-1 font-semibold">Ready to deploy</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-amber-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-amber-700">In Onboarding</div>
                  <div className="text-xl font-black font-mono mt-1 text-amber-800">{summary.inOnboarding}</div>
                  <div className="text-[10px] text-amber-600 mt-1 font-semibold">Profile creation</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-indigo-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-indigo-700">Awaiting Verify</div>
                  <div className="text-xl font-black font-mono mt-1 text-indigo-800">{summary.awaitingVerification}</div>
                  <div className="text-[10px] text-indigo-600 mt-1 font-semibold">Pending KYC</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-rose-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-rose-700">Needs Review</div>
                  <div className="text-xl font-black font-mono mt-1 text-rose-800">{summary.needsReview}</div>
                  <div className="text-[10px] text-rose-600 mt-1 font-semibold">Mismatch / manual</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/90 text-slate-900 shadow-xs border border-amber-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-amber-700">Ending Soon</div>
                  <div className="text-xl font-black font-mono mt-1 text-amber-800">{summary.assignmentsEndingSoon}</div>
                  <div className="text-[10px] text-amber-600 mt-1 font-semibold">&lt; 14 days release</div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-100 text-slate-900 shadow-xs border border-slate-200">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-600">Staff Recruiters</div>
                  <div className="text-xl font-black font-mono mt-1 text-slate-800">{summary.recruiterCount}</div>
                  <div className="text-[10px] text-slate-500 mt-1 font-semibold">Active managers</div>
                </div>
              </div>

              {/* Dual Charts: Recruiter Workload Distribution + Company Deployments */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                {/* Chart 1: Recruiter Workload Distribution */}
                <Card padding="md" className="border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <BarChart2 className="w-3.5 h-3.5 text-[#012737]" />
                        <span>Recruiter Workload & Deployment Breakdown</span>
                      </h3>
                      <p className="text-[10px] text-slate-500">Workers added by recruiter: Deployed on site vs Bench available</p>
                    </div>
                  </div>
                  <div className="h-44 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={workloadChartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} stroke="#64748b" />
                        <YAxis axisLine={false} tickLine={false} fontSize={10} stroke="#94a3b8" allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid rgba(0,0,0,0.08)',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                        />
                        <Bar dataKey="Deployed" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={44} />
                        <Bar dataKey="Bench" fill="#0ea5e9" radius={[4, 4, 0, 0]} maxBarSize={44} />
                        <Bar dataKey="Onboarding" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                {/* Chart 2: Deployments by Client Company */}
                <Card padding="md" className="border border-slate-200/80 shadow-xs">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-indigo-700" />
                        <span>Active Workforce Deployments by Client Company</span>
                      </h3>
                      <p className="text-[10px] text-slate-500">Total assigned workers currently operating at each factory client</p>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                      {companyChartData.length} Client Companies
                    </span>
                  </div>
                  <div className="h-44 w-full pt-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={companyChartData} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} stroke="#64748b" />
                        <YAxis axisLine={false} tickLine={false} fontSize={10} stroke="#94a3b8" allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '12px',
                            border: '1px solid rgba(0,0,0,0.08)',
                            fontSize: '11px',
                            fontWeight: 700,
                          }}
                          formatter={(val) => [`${val} Workers`, 'Deployed']}
                        />
                        <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* SECTION 1: RECRUITER SEARCH & FILTER CONTROLS */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 bg-white/80 backdrop-blur-md rounded-2xl border border-white/90 shadow-xs">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                className="form-input rounded-full pl-10 pr-4 py-2 text-xs w-full font-medium"
                placeholder="Search recruiters by name, role, ID, or plant..."
                value={recruiterSearch}
                onChange={e => setRecruiterSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto">
              <div className="flex items-center gap-1.5 text-xs">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[11px] font-bold text-slate-600">Role:</span>
                <select
                  value={recruiterRoleFilter}
                  onChange={e => setRecruiterRoleFilter(e.target.value)}
                  className="text-xs font-bold bg-white border border-slate-200 rounded-full px-3 py-1.5 text-slate-800 shadow-2xs focus:outline-none cursor-pointer"
                >
                  <option value="All">All Roles</option>
                  <option value="SUPERVISOR">Supervisors</option>
                  <option value="HR">HR Staff</option>
                  <option value="OWNER">Directors / Owners</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <Building2 className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[11px] font-bold text-slate-600">Company:</span>
                <select
                  value={recruiterCompanyFilter}
                  onChange={e => setRecruiterCompanyFilter(e.target.value)}
                  className="text-xs font-bold bg-white border border-slate-200 rounded-full px-3 py-1.5 text-slate-800 shadow-2xs focus:outline-none cursor-pointer"
                >
                  <option value="All">All Companies</option>
                  {effectiveDashboardData?.companyDistribution?.map(c => (
                    <option key={c.clientId} value={c.clientName}>
                      {c.clientName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-[11px] font-bold text-slate-600">Sort:</span>
                <select
                  value={recruiterSort}
                  onChange={e => setRecruiterSort(e.target.value)}
                  className="text-xs font-bold bg-white border border-slate-200 rounded-full px-3 py-1.5 text-slate-800 shadow-2xs focus:outline-none cursor-pointer"
                >
                  <option value="total">Most Workers Added</option>
                  <option value="awaiting">Most Awaiting KYC</option>
                  <option value="deployed">Most Deployed on Site</option>
                  <option value="available">Most Available Bench</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION 1: RECRUITER CARDS GRID */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <span>Recruiter Accountability Cards</span>
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                Click any recruiter card to open their dedicated worker management workspace &amp; plant deployment breakdown
              </span>
            </div>

            {loadingDashboard ? (
              <div className="py-16 text-center text-slate-400 text-xs font-medium">
                Loading recruiter statistics from master records...
              </div>
            ) : filteredRecruiters.length === 0 ? (
              <Card padding="lg" className="text-center py-12 text-slate-400 text-xs">
                No recruiters found matching the selected filter criteria.
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {filteredRecruiters.map(r => {
                  const total = r.totalWorkersAdded || 1;
                  const pctDeployed = Math.round((r.currentlyDeployed / total) * 100);
                  const pctBench = Math.round((r.currentlyAvailable / total) * 100);
                  const pctPending = Math.round(((r.inOnboarding + r.awaitingVerification) / total) * 100);

                  return (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRecruiterId(r.id)}
                      className="bg-white/90 hover:bg-white rounded-2xl border border-slate-200/90 hover:border-[#012737]/40 shadow-xs hover:shadow-md transition-all cursor-pointer p-4 flex flex-col justify-between group"
                    >
                      <div>
                        {/* Recruiter Header */}
                        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-3">
                            <RecruiterAvatar name={r.name} role={r.role} />
                            <div>
                              <div className="font-extrabold text-slate-900 text-sm group-hover:text-[#012737] transition-colors flex items-center gap-1.5">
                                <span>{r.name}</span>
                              </div>
                              <div className="text-[11px] text-slate-500 font-medium">{r.role} • {r.id}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{r.email}</div>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.role === 'OWNER'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : r.role === 'HR'
                                ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                : 'bg-slate-100 text-slate-800 border border-slate-300'
                            }`}
                          >
                            {r.role}
                          </span>
                        </div>

                        {/* Primary Stat: Total Workers Added */}
                        <div className="pt-3 pb-2 flex items-baseline justify-between">
                          <div>
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Total Workers Added</div>
                            <div className="text-2xl font-black font-mono text-slate-900 tracking-tight">
                              {r.totalWorkersAdded} <span className="text-xs font-normal text-slate-500">workers</span>
                            </div>
                          </div>

                          <div className="text-right">
                            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                              {r.currentlyDeployed} Deployed
                            </span>
                          </div>
                        </div>

                        {/* Visual Progress Bar */}
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex my-2">
                          <div
                            style={{ width: `${pctDeployed}%` }}
                            className="bg-emerald-500 h-full"
                            title={`Deployed: ${r.currentlyDeployed} (${pctDeployed}%)`}
                          />
                          <div
                            style={{ width: `${pctBench}%` }}
                            className="bg-sky-400 h-full"
                            title={`Available Bench: ${r.currentlyAvailable} (${pctBench}%)`}
                          />
                          <div
                            style={{ width: `${pctPending}%` }}
                            className="bg-amber-400 h-full"
                            title={`Onboarding/Pending: ${r.inOnboarding + r.awaitingVerification} (${pctPending}%)`}
                          />
                        </div>

                        {/* Detailed Metrics Grid */}
                        <div className="grid grid-cols-2 gap-2 text-xs pt-1 pb-3">
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="text-[10px] text-slate-500 font-semibold">In Onboarding</div>
                            <div className="font-extrabold text-amber-700 font-mono text-sm">{r.inOnboarding}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="text-[10px] text-slate-500 font-semibold">Awaiting Verify</div>
                            <div className="font-extrabold text-indigo-700 font-mono text-sm">{r.awaitingVerification}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="text-[10px] text-slate-500 font-semibold">Needs Review</div>
                            <div className="font-extrabold text-rose-700 font-mono text-sm">{r.needsReview}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                            <div className="text-[10px] text-slate-500 font-semibold">Verified Total</div>
                            <div className="font-extrabold text-emerald-700 font-mono text-sm">{r.verified}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-emerald-50/60 border border-emerald-100">
                            <div className="text-[10px] text-emerald-800 font-semibold">Deployed on Site</div>
                            <div className="font-extrabold text-emerald-800 font-mono text-sm">{r.currentlyDeployed}</div>
                          </div>
                          <div className="p-2 rounded-xl bg-sky-50/60 border border-sky-100">
                            <div className="text-[10px] text-sky-800 font-semibold">Free on Bench</div>
                            <div className="font-extrabold text-sky-800 font-mono text-sm">{r.currentlyAvailable}</div>
                          </div>
                        </div>

                        {/* Deployed Client Companies Mini Tags */}
                        <div className="pt-2 border-t border-slate-100 text-[11px]">
                          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                            Deployments Covered ({r.plantsCount} Plants):
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {r.clientDeployments && r.clientDeployments.length > 0 ? (
                              r.clientDeployments.map((cd, idx) => (
                                <span
                                  key={idx}
                                  className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 text-[10px] font-bold border border-slate-200"
                                >
                                  {cd.clientName}: <strong>{cd.count}</strong>
                                </span>
                              ))
                            ) : (
                              <span className="text-[10px] text-slate-400">All workers currently on bench / general pool</span>
                            )}
                          </div>
                        </div>

                        {/* Recent Activity / Last Worker Added */}
                        {r.lastWorkerAdded && (
                          <div className="mt-3 pt-2 border-t border-slate-100 text-[10px] text-slate-500 flex items-center justify-between">
                            <span className="flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Last added:</span>
                              <strong className="text-slate-800">{r.lastWorkerAdded.name}</strong>
                            </span>
                            <span className="font-mono text-slate-400">
                              {r.lastWorkerAdded.date ? new Date(r.lastWorkerAdded.date).toLocaleDateString() : ''}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Action Button */}
                      <div className="mt-4 pt-3 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedRecruiterId(r.id);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-[#012737] hover:bg-[#011E2A] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer group-hover:bg-amber-400 group-hover:text-slate-950"
                        >
                          <span>Open Recruiter Detail &amp; Deployments</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW MODE 1B: DEDICATED RECRUITER DETAIL SCREEN                      */}
      {/* ==================================================================== */}
      {viewMode === 'recruiter' && selectedRecruiterId && (
        <div className="space-y-6 animate-in fade-in">
          {/* Back Navigation Bar */}
          <div className="flex items-center justify-between pb-2 border-b border-white/60">
            <button
              onClick={() => setSelectedRecruiterId(null)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200 shadow-2xs cursor-pointer transition-all"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
              <span>← Back to All Recruiters Overview</span>
            </button>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fetchRecruiterDetail(selectedRecruiterId)}
              >
                🔄 Refresh Records
              </Button>
              <Button
                variant="primary"
                size="sm"
                icon={<UserPlus className="w-3.5 h-3.5" />}
                onClick={() => setShowAddModal(true)}
              >
                + Add Worker Under {activeDetail?.recruiter?.name || 'Recruiter'}
              </Button>
            </div>
          </div>

          {/* Recruiter Hero Header Card */}
          {activeDetail?.recruiter && (
            <Card padding="md" className="bg-gradient-to-br from-slate-900 via-[#012737] to-slate-950 text-white shadow-md border-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 font-black text-xl flex items-center justify-center font-mono shadow-sm">
                    {activeDetail.recruiter.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black tracking-tight text-white">{activeDetail.recruiter.name}</h2>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/20 text-slate-200 font-bold">
                        {activeDetail.recruiter.id}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-slate-950">
                        {activeDetail.recruiter.role}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 mt-1 flex items-center gap-3 flex-wrap">
                      <span>📧 {activeDetail.recruiter.email}</span>
                      <span>•</span>
                      <span>Total Workers Onboarded: <strong className="text-white">{activeDetail.recruiter.totalWorkersAdded}</strong></span>
                      <span>•</span>
                      <span>Currently Deployed: <strong className="text-emerald-400">{activeDetail.recruiter.currentlyDeployed}</strong></span>
                      <span>•</span>
                      <span>Available on Bench: <strong className="text-sky-300">{activeDetail.recruiter.currentlyAvailable}</strong></span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <div className="text-right">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Recruitment Credit</div>
                    <div className="text-2xl font-black font-mono text-amber-300">{activeDetail.recruiter.totalWorkersAdded}</div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          {/* Recruiter Detail Tabs */}
          <div className="flex items-center justify-between gap-3 overflow-x-auto pb-1 border-b border-slate-200">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setRecruiterTab('deployments')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 cursor-pointer transition-all ${
                  recruiterTab === 'deployments'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <Building2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Company Deployment Breakdown</span>
                <span className="px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-mono">
                  {activeDetail?.companyDeployments?.reduce((s, c) => s + c.totalDeployed, 0) || 0}
                </span>
              </button>

              <button
                onClick={() => setRecruiterTab('all')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'all'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>All Workers ({activeDetail?.recruiter?.totalWorkersAdded || 0})</span>
              </button>

              <button
                onClick={() => setRecruiterTab('onboarding')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'onboarding'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>Onboarding ({activeDetail?.recruiter?.inOnboarding || 0})</span>
              </button>

              <button
                onClick={() => setRecruiterTab('awaiting')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'awaiting'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>Awaiting Verification ({activeDetail?.recruiter?.awaitingVerification || 0})</span>
              </button>

              <button
                onClick={() => setRecruiterTab('review')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'review'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>Needs Review ({activeDetail?.recruiter?.needsReview || 0})</span>
              </button>

              <button
                onClick={() => setRecruiterTab('verified')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'verified'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>Verified / Available Bench ({activeDetail?.recruiter?.currentlyAvailable || 0})</span>
              </button>

              <button
                onClick={() => setRecruiterTab('deployed')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                  recruiterTab === 'deployed'
                    ? 'bg-[#012737] text-white shadow-xs'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                <span>Currently Deployed ({activeDetail?.recruiter?.currentlyDeployed || 0})</span>
              </button>
            </div>
          </div>

          {/* ================================================================ */}
          {/* TAB 1: COMPANY-CENTRIC DEPLOYMENT BREAKDOWN (CRITICAL SECTION 3) */}
          {/* ================================================================ */}
          {recruiterTab === 'deployments' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white/80 rounded-2xl border border-slate-200 shadow-2xs">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-700" />
                    <span>Company-Centric Deployment Breakdown</span>
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Workers recruited by <strong>{activeDetail?.recruiter?.name}</strong> grouped by client company and specific plant location.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={expandAllCompanies}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Expand All Companies
                  </button>
                  <button
                    onClick={collapseAllCompanies}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              {loadingDetail && !activeDetail?.companyDeployments ? (
                <div className="py-12 text-center text-slate-400 text-xs">Loading company deployment structure...</div>
              ) : !activeDetail?.companyDeployments || activeDetail.companyDeployments.length === 0 ? (
                <Card padding="lg" className="text-center py-12 text-slate-400 text-xs">
                  This recruiter currently has no workers actively deployed at client factories. All recruited workers are on the available bench or in onboarding.
                </Card>
              ) : (
                <div className="space-y-4">
                  {activeDetail.companyDeployments.map(comp => {
                    const isCompExpanded = expandedCompanies.has(comp.clientId);

                    return (
                      <Card key={comp.clientId} padding="none" className="overflow-hidden border border-slate-200 shadow-xs">
                        {/* Company Card Header (Distinct Expandable Accordion) */}
                        <div
                          onClick={() => toggleCompanyAccordion(comp.clientId)}
                          className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-[#012737] to-slate-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-800 transition-colors"
                        >
                          <div className="flex items-center gap-3.5">
                            <div className="w-10 h-10 rounded-2xl bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center font-mono shadow-xs flex-shrink-0">
                              <Building2 className="w-5 h-5 text-slate-950" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-extrabold text-sm sm:text-base text-white tracking-tight">
                                  {comp.clientName}
                                </h3>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
                                  {comp.totalDeployed} Workers Deployed
                                </span>
                              </div>
                              <div className="text-xs text-slate-300 flex items-center gap-3 mt-1 flex-wrap">
                                <span>{comp.activeAssignmentsCount} Active Assignments</span>
                                <span>•</span>
                                <span>{comp.plantsCount} Distinct Plant{comp.plantsCount !== 1 ? 's' : ''}</span>
                                {comp.endingSoonCount > 0 && (
                                  <>
                                    <span>•</span>
                                    <span className="text-amber-300 font-bold">{comp.endingSoonCount} Ending Soon (&lt;14d)</span>
                                  </>
                                )}
                                <span>•</span>
                                <span>{comp.scheduledReleaseCount} Scheduled Releases</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-3 self-end sm:self-center">
                            <span className="text-xs font-bold text-slate-300 hidden sm:inline">
                              {isCompExpanded ? 'Collapse' : 'Expand Plant List'}
                            </span>
                            <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-slate-300">
                              {isCompExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </div>
                          </div>
                        </div>

                        {/* When Expanded: Show Plants and Detailed Tables */}
                        {isCompExpanded && (
                          <div className="p-4 bg-slate-50/50 space-y-4">
                            {comp.plants.map(plant => {
                              const plantKey = `${comp.clientId}-${plant.siteId}`;
                              const isPlantExpanded = expandedPlants.has(plantKey);

                              return (
                                <div key={plant.siteId} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                                  {/* Plant Sub-heading */}
                                  <div
                                    onClick={() => togglePlantAccordion(plantKey)}
                                    className="p-3.5 bg-slate-100/70 border-b border-slate-200/80 flex items-center justify-between cursor-pointer hover:bg-slate-200/60 transition-colors"
                                  >
                                    <div className="flex items-center gap-2">
                                      <Factory className="w-4 h-4 text-slate-600" />
                                      <span className="text-xs font-black text-slate-900 tracking-tight">
                                        Plant / Location: {plant.siteName}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200 font-mono">
                                        {plant.workerCount} Workers
                                      </span>
                                    </div>
                                    <div className="text-slate-400">
                                      {isPlantExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                                    </div>
                                  </div>

                                  {/* SECTION 4: DEPLOYMENT WORKER TABLE */}
                                  {isPlantExpanded && (
                                    <div className="overflow-x-auto">
                                      <table className="data-table">
                                        <thead>
                                          <tr>
                                            <th>Worker</th>
                                            <th>Skill / Department</th>
                                            <th>Plant / Location</th>
                                            <th>Deployment Start</th>
                                            <th>Days Deployed</th>
                                            <th>Expected Release</th>
                                            <th>Availability</th>
                                            <th>Daily Wage</th>
                                            <th>Assignment</th>
                                            <th className="text-right">Actions</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {plant.workers.map(w => (
                                            <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                                              <td>
                                                <div className="flex items-center gap-2.5">
                                                  <WorkerAvatar name={w.name} size="sm" />
                                                  <div>
                                                    <div className="font-bold text-slate-900 text-xs">{w.name}</div>
                                                    <div className="text-[10px] text-slate-500 font-mono">
                                                      {w.workerId} • {w.phone}
                                                    </div>
                                                  </div>
                                                </div>
                                              </td>

                                              <td>
                                                <div className="font-semibold text-slate-800 text-xs">{w.skillCategory}</div>
                                                <div className="text-[10px] text-slate-500">{w.department}</div>
                                              </td>

                                              <td>
                                                <div className="text-xs font-medium text-slate-800">{w.plant}</div>
                                              </td>

                                              <td>
                                                <div className="text-xs font-mono font-medium text-slate-700">
                                                  {w.deploymentStart}
                                                </div>
                                              </td>

                                              <td>
                                                <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                                                  {w.daysDeployed} days
                                                </span>
                                              </td>

                                              <td>
                                                <span className="text-xs font-mono font-semibold text-slate-700">
                                                  {w.expectedRelease}
                                                </span>
                                              </td>

                                              <td>
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                                  {w.availabilityStatus}
                                                </span>
                                              </td>

                                              <td className="font-mono tabular-nums font-bold text-slate-900 text-xs">
                                                {formatCurrency(w.dailyWage)}
                                              </td>

                                              <td>
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                                  {w.assignmentStatus}
                                                </span>
                                              </td>

                                              <td className="text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                  {canManageWorkforce && <button
                                                    onClick={() => {
                                                      setQuickVerifyWorker({
                                                        id: w.id,
                                                        workerId: w.workerId,
                                                        name: w.name,
                                                        phone: w.phone,
                                                        skill: w.skillCategory,
                                                      });
                                                    }}
                                                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1 shadow-2xs cursor-pointer"
                                                    title="Open Quick Manual Verification Workspace"
                                                  >
                                                    <Zap className="w-3 h-3 text-amber-400" />
                                                    <span>Verify</span>
                                                  </button>}

                                                  <button
                                                    onClick={() => {
                                                      const fullWorker = workers.find(wk => wk.id === w.id) || w;
                                                      setSelectedWorker(fullWorker);
                                                    }}
                                                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                                                  >
                                                    View
                                                  </button>

                                                  {canManageWorkforce && <button
                                                    onClick={() => {
                                                      const fullWorker = workers.find(wk => wk.id === w.id) || w;
                                                      handleOpenEdit(fullWorker);
                                                    }}
                                                    className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                                                  >
                                                    Edit
                                                  </button>}
                                                </div>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================================================================ */}
          {/* TAB 2: STATUS-SPECIFIC WORKER TABLES (ONBOARDING, VERIFY, ETC.)  */}
          {/* ================================================================ */}
          {recruiterTab !== 'deployments' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 p-3 bg-white/80 rounded-2xl border border-slate-200">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    className="form-input rounded-full pl-10 pr-4 py-1.5 text-xs w-full font-medium"
                    placeholder="Search workers in this section..."
                    value={detailWorkerSearch}
                    onChange={e => setDetailWorkerSearch(e.target.value)}
                  />
                </div>
                <div className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
                  {filteredRecruiterWorkers.length} Workers in Section
                </div>
              </div>

              <Card padding="none" className="overflow-hidden border border-slate-200 shadow-xs">
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Worker</th>
                        <th>Trade &amp; Department</th>
                        <th>KYC State</th>
                        <th>Availability</th>
                        <th>Current Assignment</th>
                        <th>Daily Wage</th>
                        <th>Onboarded Date</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecruiterWorkers.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-10 text-slate-400 text-xs">
                            No workers found matching this status filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRecruiterWorkers.map(w => (
                          <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                            <td>
                              <div className="flex items-center gap-2.5">
                                <WorkerAvatar name={w.name} />
                                <div>
                                  <div className="font-bold text-slate-900 text-xs">{w.name}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    {w.workerId || w.id} • {w.phone}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td>
                              <div className="font-semibold text-slate-800 text-xs">{w.skillCategory || w.skill}</div>
                              <div className="text-[10px] text-slate-500">{w.department}</div>
                            </td>

                            <td>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  w.kycStatus === 'VERIFIED'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : w.kycStatus === 'MANUAL_REVIEW' || w.kycStatus === 'MISMATCH'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                                }`}
                              >
                                {w.kycStatus}
                              </span>
                            </td>

                            <td>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                                {w.availabilityStatus}
                              </span>
                            </td>

                            <td>
                              {w.activeAssignment ? (
                                <div>
                                  <div className="font-bold text-slate-900 text-xs">{w.activeAssignment.clientName}</div>
                                  <div className="text-[10px] text-slate-500">{w.activeAssignment.siteName}</div>
                                </div>
                              ) : (
                                <span className="text-slate-400 text-xs">Unassigned / Bench</span>
                              )}
                            </td>

                            <td className="font-mono tabular-nums font-bold text-slate-900 text-xs">
                              {formatCurrency(w.dailyWage || 500)}
                            </td>

                            <td>
                              <div className="text-xs font-mono text-slate-700">
                                {w.recruitedBy?.recruitedAt ? formatDate(w.recruitedBy.recruitedAt) : 'Permanent'}
                              </div>
                            </td>

                            <td className="text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {canManageWorkforce && <button
                                  onClick={() => setQuickVerifyWorker(w)}
                                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1 shadow-2xs cursor-pointer"
                                  title="Open Quick Manual Verification Workspace"
                                >
                                  <Zap className="w-3 h-3 text-amber-400" />
                                  <span>Verify</span>
                                </button>}
                                <button
                                  onClick={() => setSelectedWorker(w)}
                                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                                >
                                  View
                                </button>
                                {canManageWorkforce && <button
                                  onClick={() => handleOpenEdit(w)}
                                  className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer"
                                >
                                  Edit
                                </button>}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW MODE 2: MASTER WORKER DIRECTORY (FLAT TABLE VIEW)               */}
      {/* ==================================================================== */}
      {viewMode === 'master' && (
        <div className="space-y-6">
          {/* Filter and Search Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input
                className="form-input rounded-full pl-11 pr-4 py-2.5 text-xs w-full font-medium"
                placeholder="Search by worker name, skill, ID, or recruiter..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2 overflow-x-auto">
              <select
                value={filterRecruiter}
                onChange={e => setFilterRecruiter(e.target.value)}
                className="text-xs font-bold bg-white/80 border border-white/90 rounded-full px-3.5 py-2 text-slate-800 shadow-xs focus:outline-none cursor-pointer"
                title="Filter by who added the worker"
              >
                <option value="All">All Staff (Recruiters)</option>
                {recruiterOptions.map(r => {
                  const count = workers.filter(w => (w.recruitedBy?.userName || w.responsibleSupervisorName || 'Direct Staff') === r).length;
                  return (
                    <option key={r} value={r}>
                      Added by {r} ({count})
                    </option>
                  );
                })}
              </select>

              <SegmentedControl
                options={[
                  { label: 'All', value: 'All' },
                  { label: 'Working', value: 'Active' },
                  { label: 'Free', value: 'Inactive' },
                  { label: '⚡ Awaiting KYC', value: 'Awaiting_KYC' },
                  { label: '🛡️ Verified', value: 'Verified_KYC' },
                ]}
                value={filterStatus}
                onChange={setFilterStatus}
              />
            </div>
          </div>

          {/* Workers Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Worker</th>
                    <th>Skill &amp; Department</th>
                    <th>Added By (Recruiter)</th>
                    <th>Daily Wage</th>
                    <th>Days Worked</th>
                    <th>Total Earned</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMasterWorkers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-slate-400 text-xs">
                        No workers found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredMasterWorkers.map(w => (
                      <tr key={w.id} className="cursor-pointer group">
                        <td onClick={() => setSelectedWorker(w)}>
                          <div className="flex items-center gap-3">
                            <WorkerAvatar name={w.name} />
                            <div>
                              <div className="font-bold text-slate-900 group-hover:text-[#012737] transition-colors">{w.name}</div>
                              <div className="text-[11px] text-slate-500 font-mono">{w.id} • {w.phone}</div>
                            </div>
                          </div>
                        </td>
                        <td onClick={() => setSelectedWorker(w)}>
                          <StatusPill status="neutral" size="sm">
                            {w.skill}
                          </StatusPill>
                          <span className="text-[11px] text-slate-500 ml-2 font-medium">{w.department}</span>
                        </td>
                        <td onClick={() => setSelectedWorker(w)}>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[10px] font-black flex items-center justify-center font-mono">
                              {(w.recruitedBy?.userName || w.responsibleSupervisorName || 'ST').slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-bold text-slate-800 text-xs">
                                {w.recruitedBy?.userName || w.responsibleSupervisorName || 'Direct Staff'}
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {w.recruitedBy?.recruitedAt ? formatDate(w.recruitedBy.recruitedAt) : 'Permanent Attribution'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td onClick={() => setSelectedWorker(w)} className="font-mono tabular-nums font-bold text-slate-900">
                          {formatCurrency(w.dailyWage)}
                        </td>
                        <td onClick={() => setSelectedWorker(w)}>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-xs">{w.daysWorked}/26</span>
                            <div className="w-16 h-1.5 rounded-full bg-slate-200/70 overflow-hidden">
                              <div className="h-full bg-[#012737] rounded-full" style={{ width: `${(w.daysWorked / 26) * 100}%` }} />
                            </div>
                          </div>
                        </td>
                        <td onClick={() => setSelectedWorker(w)} className="font-mono tabular-nums font-bold text-emerald-700">
                          {formatCurrency(w.daysWorked * w.dailyWage)}
                        </td>
                        <td>
                          <StatusPill status={w.status === 'Active' ? 'success' : 'neutral'} size="sm">
                            {w.status === 'Active' ? 'Working' : 'Free / Inactive'}
                          </StatusPill>
                        </td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {canManageWorkforce && <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setQuickVerifyWorker(w);
                              }}
                              className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#012737] hover:bg-[#011E2A] text-white flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                              title="Open Quick Manual Verification Workspace"
                            >
                              <Zap className="w-3 h-3 text-amber-400" />
                              <span>Verify</span>
                            </button>}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedWorker(w);
                              }}
                              className="px-3 py-1 rounded-full text-xs font-bold bg-white/70 hover:bg-white text-slate-700 border border-white/80 transition-all cursor-pointer"
                            >
                              View
                            </button>
                            {canManageWorkforce && <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEdit(w);
                              }}
                              className="px-3 py-1 rounded-full text-xs font-bold bg-white/70 hover:bg-white text-slate-700 border border-white/80 transition-all cursor-pointer"
                              title="Edit worker details"
                            >
                              Edit
                            </button>}
                            {canManageWorkforce && <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleStatus(w.id);
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer ${
                                w.status === 'Active'
                                  ? 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
                              }`}
                            >
                              {w.status === 'Active' ? 'Deactivate' : 'Activate'}
                            </button>}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {viewMode === 'history' && (
        <WorkerHistory onEditWorker={handleOpenEdit} />
      )}

      {/* ==================================================================== */}
      {/* MODALS & WORKSPACES (PRESERVED ACROSS ALL VIEWS)                     */}
      {/* ==================================================================== */}

      {/* Add Worker Modal */}
      {showAddModal && (
        <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Worker">
          <div className="space-y-4">
            <Input
              label="Full Name"
              placeholder="e.g. Ramesh Shankar Patil"
              value={formData.name}
              onChange={e => handleFormChange('name', e.target.value)}
              error={formErrors.name}
            />

            <Input
              label="Mobile Number (10 Digits)"
              placeholder="e.g. 9876543210"
              value={formData.phone}
              onChange={e => handleFormChange('phone', e.target.value)}
              error={formErrors.phone}
            />

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Job / Skill"
                value={formData.skill}
                onChange={e => handleFormChange('skill', e.target.value)}
                options={SKILLS.map(s => ({ value: s, label: s }))}
              />

              <Select
                label="Department"
                value={formData.department}
                onChange={e => handleFormChange('department', e.target.value)}
                options={DEPARTMENTS.map(d => ({ value: d, label: d }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Daily Wage (₹ / Day)"
                type="number"
                placeholder="e.g. 750"
                value={formData.dailyWage}
                onChange={e => handleFormChange('dailyWage', e.target.value)}
                error={formErrors.dailyWage}
              />

              <Input
                label="Joining Date"
                type="date"
                value={formData.joiningDate}
                onChange={e => handleFormChange('joiningDate', e.target.value)}
                error={formErrors.joiningDate}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-200/60 mt-4">
              <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleAddWorker}>
                Save Worker
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Edit Worker Modal */}
      {showEditModal && editingWorker && (
        <Modal open={showEditModal} onClose={() => setShowEditModal(false)} title={`Edit Worker: ${editingWorker.name}`}>
          <div className="space-y-4">
            <Input
              label="Full Name"
              placeholder="e.g. Ramesh Shankar Patil"
              value={editFormData.name}
              onChange={e => handleEditFormChange('name', e.target.value)}
              error={editFormErrors.name}
            />

            <Input
              label="Mobile Number (10 Digits)"
              placeholder="e.g. 9876543210"
              value={editFormData.phone}
              onChange={e => handleEditFormChange('phone', e.target.value)}
              error={editFormErrors.phone}
            />

            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Job / Skill"
                value={editFormData.skill}
                onChange={e => handleEditFormChange('skill', e.target.value)}
                options={SKILLS.map(s => ({ value: s, label: s }))}
              />

              <Select
                label="Department"
                value={editFormData.department}
                onChange={e => handleEditFormChange('department', e.target.value)}
                options={DEPARTMENTS.map(d => ({ value: d, label: d }))}
              />
            </div>

            <Input
              label="Daily Wage (₹ / Day)"
              type="number"
              placeholder="e.g. 750"
              value={editFormData.dailyWage}
              onChange={e => handleEditFormChange('dailyWage', e.target.value)}
              error={editFormErrors.dailyWage}
            />

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Emergency Contact Name"
                placeholder="e.g. Ramesh Patil (Father)"
                value={editFormData.emergencyName}
                onChange={e => handleEditFormChange('emergencyName', e.target.value)}
              />

              <Input
                label="Emergency Contact Phone"
                placeholder="e.g. 9822019999"
                value={editFormData.emergencyPhone}
                onChange={e => handleEditFormChange('emergencyPhone', e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-200/60 mt-4">
              <Button variant="secondary" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSaveEdit}>
                Save Changes
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Worker Detail Profile & KYC Verification Modal */}
      {selectedWorker && (
        <Modal
          open={!!selectedWorker}
          onClose={() => setSelectedWorker(null)}
          title={`Worker Profile: ${selectedWorker.name} (${selectedWorker.workerId || selectedWorker.id})`}
        >
          <div className="space-y-4">
            <section className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-4" aria-label="Worker record summary">
              <div><div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Employment</div><div className="mt-1 text-xs font-bold text-slate-900">{selectedWorker.status || 'Not recorded'}</div></div>
              <div><div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Verification</div><div className="mt-1 text-xs font-bold text-slate-900">{selectedWorker.kycStatus || 'Pending'}</div></div>
              <div><div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Current assignment</div><div className="mt-1 truncate text-xs font-bold text-slate-900">{selectedWorker.clientName || selectedWorker.siteName || 'Available / unassigned'}</div></div>
              <div><div className="text-[10px] font-extrabold uppercase tracking-wide text-slate-500">Supervisor</div><div className="mt-1 truncate text-xs font-bold text-slate-900">{selectedWorker.responsibleSupervisorName || 'Not assigned'}</div></div>
            </section>
            {/* Quick Verification Launcher Banner */}
            {!isOwner && <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl bg-slate-900 text-white shadow-xs gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center font-bold text-sm flex-shrink-0 shadow-xs">
                  <Zap className="w-4 h-4 text-slate-950 fill-slate-950" />
                </div>
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>Quick Manual Verification System</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-amber-400/20 text-amber-300">Fast HR Flow</span>
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Open official UIDAI, Income Tax &amp; Parivahan portals in 1-click and record verified checks.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickVerifyWorker(selectedWorker)}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs transition-all flex-shrink-0"
              >
                <span>Start Verification →</span>
              </button>
            </div>}

            {/* Modal Segmented Tabs */}
            <div className="hidden bg-slate-100 p-1 rounded-xl">
              {canManageWorkforce && <button
                onClick={() => setWorkerTab('kyc')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  workerTab === 'kyc' ? 'bg-white text-[#012737] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🛡️ KYC &amp; Automated Verification
              </button>}
              <button
                onClick={() => setWorkerTab('overview')}
                className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                  (isOwner || workerTab === 'overview') ? 'bg-white text-[#012737] shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                👤 Employment &amp; Attribution Details
              </button>
            </div>

            {/* TAB 1: KYC VERIFICATION */}
            {canManageWorkforce && (
              <KycVerificationSection
                worker={selectedWorker}
                onVerificationUpdated={() => {
                  fetchWorkers();
                  fetchDashboardData();
                  if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
                }}
              />
            )}

            {/* TAB 2: OVERVIEW */}
            {true && (
              <div className="space-y-4 text-xs">
                {/* Permanent Recruiter Attribution Card */}
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                  <div className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-indigo-700" />
                    <span>Permanent Recruiter Attribution (Immutable Record)</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                    <div>
                      <div className="text-[10px] text-slate-500 font-semibold">Recruited By</div>
                      <div className="font-bold text-slate-900 text-xs">
                        {selectedWorker.recruitedBy?.userName || selectedWorker.responsibleSupervisorName || 'Direct Staff'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        ID: {selectedWorker.recruitedBy?.userId || 'usr-1'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-semibold">Onboarded At</div>
                      <div className="font-bold text-slate-900 text-xs">
                        {selectedWorker.recruitedBy?.recruitedAt ? formatDate(selectedWorker.recruitedBy.recruitedAt) : 'Permanent initial record'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500 font-semibold">Current Site Supervisor</div>
                      <div className="font-bold text-slate-900 text-xs">
                        {selectedWorker.responsibleSupervisorName || 'Kiran Supervisor'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Supervisor Transfer Action */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-slate-900 text-xs">Operational Site Supervisor</div>
                    <div className="text-[11px] text-slate-500">
                      Currently assigned to: <strong>{selectedWorker.responsibleSupervisorName || 'Kiran Supervisor'}</strong>
                    </div>
                  </div>
                  {canManageWorkforce && <button
                    onClick={() => {
                      setTargetSupervisorId('');
                      setTransferReason('');
                      setShowTransferModal(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-100 flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-slate-500" />
                    <span>Transfer Supervisor</span>
                  </button>}
                </div>
              </div>
            )}

            {/* Transfer Modal Form */}
            {canManageWorkforce && showTransferModal && (
              <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 mt-2 text-xs">
                <div className="font-bold text-amber-950 mb-2">Transfer Operational Supervision to Another Supervisor</div>
                <div className="space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Target Supervisor *</label>
                    <select
                      value={targetSupervisorId}
                      onChange={e => setTargetSupervisorId(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none"
                    >
                      <option value="">Select Supervisor</option>
                      {supervisors.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.email})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Transfer Reason (Audit Trail) *</label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Shift reallocation to Bharat Forge under Sachin..."
                      value={transferReason}
                      onChange={e => setTransferReason(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-900 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowTransferModal(false)}
                      className="px-3 py-1.5 rounded-xl font-bold text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={transferLoading || !targetSupervisorId || !transferReason.trim()}
                      onClick={async () => {
                        try {
                          setTransferLoading(true);
                          const targetSup = supervisors.find(s => s.id === targetSupervisorId);
                          await api.post('/workforce/transfer-supervisor', {
                            workerId: selectedWorker.id,
                            toSupervisorId: targetSupervisorId,
                            toSupervisorName: targetSup?.name || 'Supervisor',
                            reason: transferReason,
                          });
                          setSelectedWorker(prev => ({
                            ...prev,
                            responsibleSupervisorId: targetSupervisorId,
                            responsibleSupervisorName: targetSup?.name || 'Supervisor',
                          }));
                          setWorkers(ws =>
                            ws.map(w =>
                              w.id === selectedWorker.id
                                ? {
                                    ...w,
                                    responsibleSupervisorId: targetSupervisorId,
                                    responsibleSupervisorName: targetSup?.name || 'Supervisor',
                                  }
                                : w
                            )
                          );
                          setWorkerToast(`✓ Transferred ${selectedWorker.name} to ${targetSup?.name}. Recruiter attribution preserved.`);
                          setShowTransferModal(false);
                          fetchDashboardData();
                          if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
                        } catch (err) {
                          toast.error(err.response?.data?.error || 'Transfer failed');
                        } finally {
                          setTransferLoading(false);
                        }
                      }}
                      className="px-4 py-1.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      {transferLoading ? 'Saving...' : 'Confirm Transfer'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-between items-center pt-4 border-t border-slate-100">
              {canManageWorkforce && <Button variant="secondary" onClick={() => handleOpenEdit(selectedWorker)}>
                ✏️ Edit Worker Details
              </Button>}
              <Button variant="secondary" onClick={() => setSelectedWorker(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Unified Quick Manual Verification Workspace */}
      {canManageWorkforce && quickVerifyWorker && (
        <QuickVerificationWorkspace
          worker={quickVerifyWorker}
          onClose={() => setQuickVerifyWorker(null)}
          onVerificationComplete={() => {
            setWorkers(prev => prev.map(w => (w.id === quickVerifyWorker.id ? { ...w, kycStatus: 'VERIFIED' } : w)));
            fetchDashboardData();
            if (selectedRecruiterId) fetchRecruiterDetail(selectedRecruiterId);
          }}
          onNavigateNextWorker={nextId => {
            const next = workers.find(w => w.id === nextId);
            if (next) {
              setQuickVerifyWorker(next);
            }
          }}
        />
      )}
    </div>
  );
}
