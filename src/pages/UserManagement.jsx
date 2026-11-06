import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../api/client';
import { SUBTAB_DEFINITIONS, createDefaultSubtabAccess } from '../lib/subtabAccess';
import {
  Users,
  UserPlus,
  Shield,
  Key,
  Trash2,
  Edit2,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Search,
  Building2,
  Check,
  Eye,
  IndianRupee,
  Clock,
  LayoutDashboard,
  ShieldCheck,
  Settings,
  Wallet,
  Sparkles,
  RefreshCw,
  X
} from 'lucide-react';

const MODULE_DEFINITIONS = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    description: 'Executive KPIs, daily alerts, and high-level industrial overview',
    icon: LayoutDashboard,
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200'
  },
  {
    key: 'workforce',
    label: 'Workers & Team',
    description: 'Worker master registry, recruiter hiring, onboarding & bench deployment',
    icon: Users,
    color: 'text-blue-600 bg-blue-50 border-blue-200'
  },
  {
    key: 'attendance',
    label: 'Daily Attendance',
    description: 'Daily muster, supervisor mobile punch, overtime roster & leave desk',
    icon: Clock,
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200'
  },
  {
    key: 'finance',
    label: 'Quotations & Orders',
    description: 'Client price proposals, work order POs, billing models & GST invoices',
    icon: IndianRupee,
    color: 'text-amber-600 bg-amber-50 border-amber-200'
  },
  {
    key: 'payroll',
    label: 'Salary & Accounts',
    description: 'Monthly payroll calculation, month-end wizard, cash book & taxes',
    icon: Wallet,
    color: 'text-rose-600 bg-rose-50 border-rose-200'
  },
  {
    key: 'operations',
    label: 'Safety, Store & EHS',
    description: 'Pending approvals, safety gear PPE store, worker welfare & staff',
    icon: ShieldCheck,
    color: 'text-purple-600 bg-purple-50 border-purple-200'
  },
  {
    key: 'settings',
    label: 'Reports & Settings',
    description: 'System reports, compliance documents, audit logs & user management',
    icon: Settings,
    color: 'text-slate-700 bg-slate-100 border-slate-300'
  }
];

const ROLE_DEFAULT_MODULES = {
  OWNER: ['dashboard', 'workforce', 'attendance', 'finance', 'payroll', 'operations', 'settings'],
  ACCOUNTANT: ['dashboard', 'finance', 'payroll'],
  HR: ['dashboard', 'workforce', 'attendance', 'operations'],
  SUPERVISOR: ['dashboard', 'attendance'],
  VIEWER: ['dashboard']
};

export default function UserManagement({ onNavigate, language }) {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  // Modals state
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'password' | 'delete' | null
  const [selectedUser, setSelectedUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'SUPERVISOR',
    sites: [],
    allowedModules: ['dashboard', 'attendance'],
    allowedSubtabs: createDefaultSubtabAccess(['dashboard', 'attendance']),
    isStatutoryApprover: false
  });

  const [passwordResetData, setPasswordResetData] = useState({
    newPassword: '',
    confirmPassword: '',
    unlock: true
  });

  // Fetch users & plant sites on load
  const fetchData = async () => {
    setLoading(true);
    setFormError('');
    try {
      const [usersRes, clientsRes] = await Promise.all([
        api.get('/users'),
        api.get('/clients')
      ]);
      setUsers(usersRes.data || []);
      setClients(clientsRes.data || []);
    } catch (err) {
      console.error('Error fetching users:', err);
      setFormError(err.response?.data?.error || 'Failed to load user management registry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Extract all sites across all clients
  const allPlantSites = (Array.isArray(clients) ? clients : []).flatMap(c =>
    (Array.isArray(c.sites) ? c.sites : []).map(s => ({
      id: s.id,
      name: s.name,
      clientName: c.name,
      location: s.address || c.state
    }))
  );

  const openCreateModal = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'SUPERVISOR',
      sites: [],
      allowedModules: [...ROLE_DEFAULT_MODULES.SUPERVISOR],
      allowedSubtabs: createDefaultSubtabAccess(ROLE_DEFAULT_MODULES.SUPERVISOR),
      isStatutoryApprover: false
    });
    setFormError('');
    setFormSuccess('');
    setModalMode('create');
  };

  const openEditModal = (u) => {
    setSelectedUser(u);
    setFormData({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'VIEWER',
      sites: Array.isArray(u.sites) ? [...u.sites] : [],
      allowedModules: Array.isArray(u.allowedModules) ? [...u.allowedModules] : (ROLE_DEFAULT_MODULES[u.role] || ['dashboard']),
      allowedSubtabs: u.allowedSubtabs && typeof u.allowedSubtabs === 'object' ? { ...u.allowedSubtabs } : createDefaultSubtabAccess(u.allowedModules || ROLE_DEFAULT_MODULES[u.role] || ['dashboard']),
      isStatutoryApprover: !!u.isStatutoryApprover
    });
    setFormError('');
    setFormSuccess('');
    setModalMode('edit');
  };

  const openPasswordModal = (u) => {
    setSelectedUser(u);
    setPasswordResetData({
      newPassword: '',
      confirmPassword: '',
      unlock: true
    });
    setFormError('');
    setFormSuccess('');
    setModalMode('password');
  };

  const openDeleteModal = (u) => {
    setSelectedUser(u);
    setFormError('');
    setModalMode('delete');
  };

  const handleRoleChange = (newRole) => {
    const defaultMods = ROLE_DEFAULT_MODULES[newRole] || ['dashboard'];
    setFormData(prev => ({
      ...prev,
      role: newRole,
      allowedModules: [...defaultMods],
      allowedSubtabs: createDefaultSubtabAccess(defaultMods)
    }));
  };

  const toggleModule = (moduleKey) => {
    setFormData(prev => {
      const current = prev.allowedModules || [];
      if (current.includes(moduleKey)) {
        // Prevent removing all modules
        if (current.length === 1) return prev;
        const { [moduleKey]: removedSubtabs, ...remainingSubtabs } = prev.allowedSubtabs || {};
        return { ...prev, allowedModules: current.filter(m => m !== moduleKey), allowedSubtabs: remainingSubtabs };
      } else {
        const moduleSubtabs = SUBTAB_DEFINITIONS[moduleKey]?.map(subtab => subtab.key) || [];
        return {
          ...prev,
          allowedModules: [...current, moduleKey],
          allowedSubtabs: { ...(prev.allowedSubtabs || {}), ...(moduleSubtabs.length ? { [moduleKey]: moduleSubtabs } : {}) }
        };
      }
    });
  };

  const toggleSubtab = (moduleKey, subtabKey) => {
    setFormData(prev => {
      const current = prev.allowedSubtabs?.[moduleKey] || [];
      if (current.includes(subtabKey)) {
        if (current.length === 1) return prev;
        return { ...prev, allowedSubtabs: { ...prev.allowedSubtabs, [moduleKey]: current.filter(key => key !== subtabKey) } };
      }
      return { ...prev, allowedSubtabs: { ...prev.allowedSubtabs, [moduleKey]: [...current, subtabKey] } };
    });
  };

  const selectAllSubtabs = (moduleKey) => {
    setFormData(prev => ({
      ...prev,
      allowedSubtabs: { ...prev.allowedSubtabs, [moduleKey]: (SUBTAB_DEFINITIONS[moduleKey] || []).map(subtab => subtab.key) }
    }));
  };

  const toggleSite = (siteId) => {
    setFormData(prev => {
      const current = prev.sites || [];
      if (current.includes(siteId)) {
        return { ...prev, sites: current.filter(s => s !== siteId) };
      } else {
        return { ...prev, sites: [...current, siteId] };
      }
    });
  };

  const handleSelectAllSites = () => {
    setFormData(prev => ({
      ...prev,
      sites: allPlantSites.map(s => s.id)
    }));
  };

  const handleClearSites = () => {
    setFormData(prev => ({
      ...prev,
      sites: []
    }));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    if (!formData.name.trim()) {
      setFormError('Please enter user full name.');
      setSaving(false);
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFormError('Please enter a valid login email address.');
      setSaving(false);
      return;
    }
    if (!formData.password || formData.password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      setSaving(false);
      return;
    }

    try {
      await api.post('/users', formData);
      setFormSuccess('User login created successfully!');
      setTimeout(() => {
        setModalMode(null);
        fetchData();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setSaving(true);

    if (!formData.name.trim()) {
      setFormError('Please enter user full name.');
      setSaving(false);
      return;
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setFormError('Please enter a valid login ID (email address).');
      setSaving(false);
      return;
    }
    if (formData.password && formData.password.trim().length > 0 && formData.password.trim().length < 6) {
      setFormError('New password must be at least 6 characters long.');
      setSaving(false);
      return;
    }

    try {
      const payload = { ...formData };
      if (!payload.password || !payload.password.trim()) {
        delete payload.password;
      }
      await api.put(`/users/${selectedUser.id}`, payload);
      setFormSuccess('User login ID and access privileges updated successfully!');
      setTimeout(() => {
        setModalMode(null);
        fetchData();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to update user.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (passwordResetData.newPassword.length < 6) {
      setFormError('New password must be at least 6 characters.');
      return;
    }
    if (passwordResetData.newPassword !== passwordResetData.confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await api.put(`/users/${selectedUser.id}`, {
        password: passwordResetData.newPassword,
        unlock: passwordResetData.unlock
      });
      setFormSuccess('Password updated and account unlocked successfully!');
      setTimeout(() => {
        setModalMode(null);
        fetchData();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to reset password.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubmit = async () => {
    setFormError('');
    setSaving(true);
    try {
      await api.delete(`/users/${selectedUser.id}`);
      setFormSuccess('User deactivated successfully!');
      setTimeout(() => {
        setModalMode(null);
        fetchData();
      }, 700);
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to deactivate user.');
    } finally {
      setSaving(false);
    }
  };

  // Quick unlock action directly from table
  const handleQuickUnlock = async (userId) => {
    try {
      await api.put(`/users/${userId}`, { unlock: true });
      toast.success('User unlocked successfully');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to unlock user.');
    }
  };

  // Filtered users
  const safeUsers = Array.isArray(users) ? users : [];
  const filteredUsers = safeUsers.filter(u => {
    const matchSearch =
      (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  // Role badges helper
  const renderRoleBadge = (role) => {
    switch (role) {
      case 'OWNER':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-violet-100 text-violet-800 border border-violet-200 shadow-xs">
            <Shield className="w-3.5 h-3.5 text-violet-600" />
            Director / Owner
          </span>
        );
      case 'ACCOUNTANT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 shadow-xs">
            <IndianRupee className="w-3.5 h-3.5 text-amber-600" />
            Accountant
          </span>
        );
      case 'HR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 shadow-xs">
            <Users className="w-3.5 h-3.5 text-sky-600" />
            HR & Recruitment
          </span>
        );
      case 'SUPERVISOR':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            Plant Supervisor
          </span>
        );
      case 'VIEWER':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300 shadow-xs">
            <Eye className="w-3.5 h-3.5 text-slate-500" />
            Auditor / Viewer
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="backdrop-blur-2xl bg-white/70 border border-white/80 rounded-[28px] p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[var(--color-primary)] text-white shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  User Management & Module Access Control
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 font-medium">
                  Create, update, and manage employee login IDs, password credentials, and select exactly which ERP modules each staff member can access.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchData}
              className="p-2.5 rounded-2xl backdrop-blur-xl bg-white/80 border border-white text-slate-700 hover:bg-white shadow-xs transition-all cursor-pointer"
              title="Refresh users"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[var(--color-primary)] text-white text-xs font-bold hover:brightness-110 shadow-[0_4px_16px_var(--color-theme-glow)] transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              Add New User
            </button>
          </div>
        </div>

        {/* Quick KPI stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-slate-200/60">
          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 shadow-xs">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total System Users</div>
            <div className="text-2xl font-black text-slate-900 mt-0.5">{users.length}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 shadow-xs">
            <div className="text-[11px] font-bold text-violet-700 uppercase tracking-wider">Director / Owners</div>
            <div className="text-2xl font-black text-violet-900 mt-0.5">{users.filter(u => u.role === 'OWNER').length}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 shadow-xs">
            <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Finance & HR Staff</div>
            <div className="text-2xl font-black text-amber-900 mt-0.5">{users.filter(u => u.role === 'ACCOUNTANT' || u.role === 'HR').length}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/60 border border-white/80 shadow-xs">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">Plant Supervisors</div>
            <div className="text-2xl font-black text-emerald-900 mt-0.5">{users.filter(u => u.role === 'SUPERVISOR').length}</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by staff name or login email ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl backdrop-blur-xl bg-white/80 border border-white/90 text-xs font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] shadow-xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Role Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'OWNER', 'ACCOUNTANT', 'HR', 'SUPERVISOR', 'VIEWER'].map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                roleFilter === r
                  ? 'bg-[var(--color-primary)] text-white shadow-xs'
                  : 'backdrop-blur-md bg-white/60 text-slate-600 hover:bg-white/90 border border-white/80'
              }`}
            >
              {r === 'ALL' ? 'All Roles' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table Card */}
      <div className="backdrop-blur-2xl bg-white/70 border border-white/80 rounded-[28px] shadow-xl overflow-hidden">
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 rounded-full border-2 border-slate-300 border-t-slate-900 animate-spin" />
            <div className="text-xs text-slate-500 font-bold">Loading security registry...</div>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <div className="text-sm font-bold text-slate-700">No users match your filter</div>
            <div className="text-xs text-slate-400 mt-1">Try clearing search or filters to see all accounts.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200/70 bg-white/40 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Staff Member & Login ID</th>
                  <th className="py-3.5 px-4">System Role</th>
                  <th className="py-3.5 px-4">Authorized Modules</th>
                  <th className="py-3.5 px-4">Assigned Plant Sites</th>
                  <th className="py-3.5 px-4">Account Status</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredUsers.map((u) => {
                  const isCurrent = currentUser?.id === u.id;
                  const isOwner = u.role === 'OWNER';
                  const modules = u.allowedModules || (ROLE_DEFAULT_MODULES[u.role] || ['dashboard']);

                  return (
                    <tr key={u.id} className="hover:bg-white/80 transition-colors">
                      {/* Name & Email */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-xs bg-[var(--color-primary)] text-white shadow-xs font-mono uppercase flex-shrink-0">
                            {u.name ? u.name.substring(0, 2) : 'SE'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 flex items-center gap-1.5">
                              {u.name}
                              {isCurrent && (
                                <span className="px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-500 font-mono truncate">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role Badge */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {renderRoleBadge(u.role)}
                      </td>

                      {/* Authorized Modules */}
                      <td className="py-4 px-4">
                        {isOwner ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 bg-violet-50 px-2.5 py-1 rounded-lg border border-violet-200">
                            <Sparkles className="w-3 h-3 text-violet-500" />
                            Full System Access (All 7 Modules)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {modules.map((mKey) => {
                              const def = MODULE_DEFINITIONS.find(d => d.key === mKey);
                              return (
                                <span
                                  key={mKey}
                                  className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-white border border-slate-200 text-slate-700 shadow-2xs"
                                  title={def?.description}
                                >
                                  {def?.label || mKey}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* Plant Sites */}
                      <td className="py-4 px-4">
                        {u.sites && u.sites.length > 0 ? (
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                            <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>
                              {u.sites.length === allPlantSites.length
                                ? 'All Plant Sites'
                                : `${u.sites.length} Plant Site${u.sites.length > 1 ? 's' : ''}`}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400 italic">All Sites / Corporate</span>
                        )}
                      </td>

                      {/* Account Status / Lock */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {u.isLocked ? (
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              <Lock className="w-3 h-3 text-rose-600" />
                              Locked Out
                            </span>
                            <button
                              onClick={() => handleQuickUnlock(u.id)}
                              className="text-[10px] font-bold text-blue-600 hover:underline cursor-pointer"
                            >
                              Unlock
                            </button>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Active
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openEditModal(u)}
                            className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-white shadow-2xs border border-transparent hover:border-slate-200 transition-all cursor-pointer"
                            title="Edit User & Permissions"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openPasswordModal(u)}
                            className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-white shadow-2xs border border-transparent hover:border-slate-200 transition-all cursor-pointer"
                            title="Reset Password & Credentials"
                          >
                            <Key className="w-3.5 h-3.5" />
                          </button>
                          {!isCurrent && (
                            <button
                              onClick={() => openDeleteModal(u)}
                              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 shadow-2xs border border-transparent hover:border-rose-200 transition-all cursor-pointer"
                              title="Deactivate User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* CREATE / EDIT USER MODAL */}
      {/* ========================================================================= */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-[var(--color-primary)] text-white shadow-md">
                  {modalMode === 'create' ? <UserPlus className="w-5 h-5" /> : <Edit2 className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">
                    {modalMode === 'create' ? 'Create New System User' : `Edit Access: ${selectedUser?.name}`}
                  </h2>
                  <p className="text-xs text-slate-500 font-semibold">
                    Configure staff login credentials and select exact module visibility.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form Error / Success Notice */}
            {formError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{formError}</span>
              </div>
            )}
            {formSuccess && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{formSuccess}</span>
              </div>
            )}

            <form onSubmit={modalMode === 'create' ? handleCreateSubmit : handleEditSubmit} className="space-y-6">
              {/* Profile Details */}
              <div className="space-y-4">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  1. Staff Identity & Login ID
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Full Employee Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Ramesh Kadam"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Login ID (Email Address) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. ramesh@sonali.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                </div>

                {modalMode === 'create' ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Initial Login Password <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Min 6 characters (e.g. password123)"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      New Password <span className="text-slate-400 font-normal text-[11px]">(Leave blank to keep existing password)</span>
                    </label>
                    <input
                      type="password"
                      placeholder="Enter new password to change, or leave blank"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                    />
                  </div>
                )}
              </div>

              {/* System Role Selection */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    2. System Role & Quick Presets
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Selecting a role sets recommended module visibility
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: 'OWNER', label: 'Director / Owner', icon: Shield },
                    { id: 'ACCOUNTANT', label: 'Accountant', icon: IndianRupee },
                    { id: 'HR', label: 'HR Manager', icon: Users },
                    { id: 'SUPERVISOR', label: 'Supervisor', icon: Clock },
                    { id: 'VIEWER', label: 'Auditor', icon: Eye }
                  ].map((r) => {
                    const Icon = r.icon;
                    const isSelected = formData.role === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleRoleChange(r.id)}
                        className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[var(--color-primary)] text-white border-transparent shadow-sm'
                            : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                        }`}
                      >
                        <Icon className={`w-4 h-4 mb-2 ${isSelected ? 'text-white' : 'text-slate-500'}`} />
                        <div className="text-[11px] font-bold leading-tight">{r.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Granular Module Privileges */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    3. Granular ERP Module Visibility Checkboxes
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      const defaultMods = ROLE_DEFAULT_MODULES[formData.role] || ['dashboard'];
                      setFormData(prev => ({ ...prev, allowedModules: [...defaultMods], allowedSubtabs: createDefaultSubtabAccess(defaultMods) }));
                    }}
                    className="text-[11px] text-[var(--color-primary)] font-bold hover:underline cursor-pointer"
                  >
                    Reset to Role Defaults
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MODULE_DEFINITIONS.map((mod) => {
                    const Icon = mod.icon;
                    const isAllowed = formData.allowedModules.includes(mod.key);

                    return (
                      <div
                        key={mod.key}
                        onClick={() => toggleModule(mod.key)}
                        className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 select-none ${
                          isAllowed
                            ? 'bg-white border-emerald-400 shadow-xs ring-1 ring-emerald-400/20'
                            : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100/80'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border ${
                          isAllowed ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300'
                        }`}>
                          {isAllowed && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <Icon className={`w-3.5 h-3.5 ${isAllowed ? 'text-slate-800' : 'text-slate-400'}`} />
                            <span className={`text-xs font-bold ${isAllowed ? 'text-slate-900' : 'text-slate-500'}`}>
                              {mod.label}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-tight mt-0.5">
                            {mod.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">4. Selective workspace access</h3>
                    <p className="mt-1 text-[11px] font-medium text-slate-500">Choose the specific subtabs this user can open within each selected sidebar module.</p>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">At least one workspace is required per module</span>
                </div>

                <div className="space-y-3">
                  {formData.allowedModules.filter(moduleKey => SUBTAB_DEFINITIONS[moduleKey]?.length).map(moduleKey => {
                    const module = MODULE_DEFINITIONS.find(item => item.key === moduleKey);
                    const ModuleIcon = module?.icon;
                    const selectedSubtabs = formData.allowedSubtabs?.[moduleKey] || [];
                    return (
                      <section key={moduleKey} className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            {ModuleIcon && <ModuleIcon className="h-4 w-4 text-emerald-700" />}
                            <div><div className="text-xs font-extrabold text-slate-800">{module?.label || moduleKey}</div><div className="text-[10px] font-medium text-slate-500">{selectedSubtabs.length} of {SUBTAB_DEFINITIONS[moduleKey].length} workspaces selected</div></div>
                          </div>
                          <button type="button" onClick={() => selectAllSubtabs(moduleKey)} className="text-[11px] font-bold text-[var(--color-primary)] hover:underline">Select all</button>
                        </div>
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {SUBTAB_DEFINITIONS[moduleKey].map(subtab => {
                            const isSelected = selectedSubtabs.includes(subtab.key);
                            return (
                              <button key={subtab.key} type="button" onClick={() => toggleSubtab(moduleKey, subtab.key)} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${isSelected ? 'border-emerald-300 bg-white text-slate-800 shadow-xs' : 'border-slate-200 bg-slate-100 text-slate-400 hover:bg-white'}`}>
                                <span className={`flex h-4 w-4 items-center justify-center rounded-md border ${isSelected ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-300 bg-white'}`}>{isSelected && <Check className="h-3 w-3 stroke-[3]" />}</span>
                                {subtab.label}
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}
                </div>
              </div>

              {/* Plant Sites Attachment */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                    5. Assigned Plant Sites (Optional for Field Staff)
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllSites}
                      className="text-[11px] text-[var(--color-primary)] font-bold hover:underline cursor-pointer"
                    >
                      All Sites
                    </button>
                    <span className="text-slate-300">•</span>
                    <button
                      type="button"
                      onClick={handleClearSites}
                      className="text-[11px] text-slate-500 font-bold hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 rounded-2xl bg-slate-50 border border-slate-200">
                  {allPlantSites.length === 0 ? (
                    <div className="text-xs text-slate-400 py-2 text-center">No plant sites found.</div>
                  ) : (
                    allPlantSites.map((site) => {
                      const isSelected = formData.sites.includes(site.id);
                      return (
                        <div
                          key={site.id}
                          onClick={() => toggleSite(site.id)}
                          className={`flex items-center justify-between p-2 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                            isSelected
                              ? 'bg-white border border-slate-200 text-slate-900 shadow-2xs font-bold'
                              : 'text-slate-600 hover:bg-white/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <div className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                            <span className="truncate">{site.name}</span>
                            <span className="text-[10px] text-slate-400 font-normal">({site.clientName})</span>
                          </div>
                          <span className="text-[10px] text-slate-400 shrink-0">{site.location}</span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-5 py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-2xl bg-[var(--color-primary)] text-white text-xs font-bold hover:brightness-110 shadow-[0_4px_16px_var(--color-theme-glow)] transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving Changes...' : modalMode === 'create' ? 'Create User Account' : 'Save Module Privileges'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* RESET PASSWORD MODAL */}
      {/* ========================================================================= */}
      {modalMode === 'password' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-2xl w-full max-w-md p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-amber-500 text-white shadow-md">
                  <Key className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900">Reset Password</h2>
                  <p className="text-xs text-slate-500 font-semibold">{selectedUser?.name} ({selectedUser?.email})</p>
                </div>
              </div>
              <button
                onClick={() => setModalMode(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {formSuccess}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">New Password (Min 6 chars)</label>
                <input
                  type="password"
                  required
                  placeholder="Enter new secure password"
                  value={passwordResetData.newPassword}
                  onChange={(e) => setPasswordResetData({ ...passwordResetData, newPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Confirm New Password</label>
                <input
                  type="password"
                  required
                  placeholder="Re-enter password"
                  value={passwordResetData.confirmPassword}
                  onChange={(e) => setPasswordResetData({ ...passwordResetData, confirmPassword: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="unlockCheck"
                  checked={passwordResetData.unlock}
                  onChange={(e) => setPasswordResetData({ ...passwordResetData, unlock: e.target.checked })}
                  className="rounded border-slate-300 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <label htmlFor="unlockCheck" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Reset failed login attempts and unlock account immediately
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 shadow-md cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE / DEACTIVATE MODAL */}
      {/* ========================================================================= */}
      {modalMode === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-[20px] border border-slate-200/80 shadow-2xl w-full max-w-md p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-rose-500 text-white shadow-md">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Deactivate Staff Account</h2>
                <p className="text-xs text-slate-500 font-semibold">{selectedUser?.name}</p>
              </div>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {formSuccess}
              </div>
            )}

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to deactivate login ID <strong className="text-slate-900 font-mono">{selectedUser?.email}</strong>?
              This employee will immediately be blocked from logging into the ERP system. Historical attendance, payroll, and audit records will remain intact.
            </p>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-md cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Deactivating...' : 'Yes, Deactivate Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
