import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';

export default function WorkerWelfare() {
  const toast = useToast();
  const [insurances, setInsurances] = useState([]);
  const [esicClaims, setEsicClaims] = useState([]);
  const [grievances, setGrievances] = useState([]);
  const [blacklists, setBlacklists] = useState([]);
  const [activeTab, setActiveTab] = useState('INSURANCE');
  const [loading, setLoading] = useState(true);

  // Grievance Modal
  const [isGrievanceModalOpen, setIsGrievanceModalOpen] = useState(false);
  const [workerName, setWorkerName] = useState('Santosh Shinde');
  const [gCategory, setGCategory] = useState('PAYROLL_DISCREPANCY');
  const [gDescription, setGDescription] = useState('Advance deduction was doubled in last month voucher');
  const [submittingGrievance, setSubmittingGrievance] = useState(false);

  // Blacklist Modal
  const [isBlacklistModalOpen, setIsBlacklistModalOpen] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState('w-99');
  const [blacklistReason, setBlacklistReason] = useState('Unsafe machinery tampering / repeated unnotified absenteeism');
  const [submittingBlacklist, setSubmittingBlacklist] = useState(false);

  useEffect(() => {
    fetchWelfareData();
  }, []);

  const fetchWelfareData = async () => {
    try {
      setLoading(true);
      const [insRes, esicRes, grvRes, blkRes] = await Promise.all([
        api.get('/welfare/insurances'),
        api.get('/welfare/esic-claims'),
        api.get('/welfare/grievances'),
        api.get('/welfare/blacklists'),
      ]);
      setInsurances(insRes.data || []);
      setEsicClaims(esicRes.data || []);
      setGrievances(grvRes.data || []);
      setBlacklists(blkRes.data || []);
    } catch (err) {
      console.error('Failed to load worker welfare data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGrievance = async (e) => {
    e.preventDefault();
    try {
      setSubmittingGrievance(true);
      await api.post('/welfare/grievances', {
        workerId: 'w-1',
        workerName,
        category: gCategory,
        description: gDescription,
      });
      setIsGrievanceModalOpen(false);
      toast.success('Grievance registered successfully');
      fetchWelfareData();
    } catch (err) {
      toast.error('Failed to register grievance');
    } finally {
      setSubmittingGrievance(false);
    }
  };

  const handleToggleBlacklist = async (e) => {
    e.preventDefault();
    try {
      setSubmittingBlacklist(true);
      await api.post('/welfare/toggle-blacklist', {
        workerId: selectedWorkerId,
        isBlacklisted: true,
        reason: blacklistReason,
      });
      setIsBlacklistModalOpen(false);
      toast.success('Blacklist status updated');
      fetchWelfareData();
    } catch (err) {
      toast.error('Failed to update blacklist');
    } finally {
      setSubmittingBlacklist(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Worker Health & Support
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Medical & Worker Help</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Manage worker medical insurance, ESIC hospital claims, complaints, and blocked workers.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsBlacklistModalOpen(true)}
            className="px-5 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 font-bold rounded-full shadow-xs transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="slash" className="w-3.5 h-3.5" />
            <span>Block Worker</span>
          </button>
          <button
            onClick={() => setIsGrievanceModalOpen(true)}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="plus" className="w-3.5 h-3.5" />
            <span>+ Add Worker Complaint</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-emerald-600" />}
          label="Active Insurance Policies"
          value={insurances.length}
          sub="₹5 Lakhs cover per worker"
        />
        <StatCard
          icon={<Icon name="alert-triangle" className="w-5 h-5 text-amber-600" />}
          label="ESIC Hospital Claims"
          value={esicClaims.length}
          sub="Accident / medical claims"
        />
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-sky-600" />}
          label="Pending Complaints"
          value={grievances.filter(g => g.status === 'OPEN').length}
          sub="Issues to solve"
        />
        <StatCard
          icon={<Icon name="slash" className="w-5 h-5 text-rose-600" />}
          label="Blocked Workers"
          value={blacklists.filter(b => b.isBlacklisted).length}
          sub="Not allowed on site"
        />
      </div>

      {/* Segmented Pill Tabs */}
      <div className="p-1 bg-white/60 backdrop-blur-md rounded-full border border-white/80 inline-flex shadow-xs gap-1">
        {[
          { id: 'INSURANCE', label: 'Insurance Cover' },
          { id: 'ESIC', label: 'ESIC Medical Claims' },
          { id: 'GRIEVANCES', label: 'Worker Complaints' },
          { id: 'BLACKLIST', label: 'Blocked Workers' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-2 rounded-full font-bold text-xs transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#012737] text-white shadow-md shadow-[#012737]/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'INSURANCE' && (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">Workmen Compensation & Group Personal Accident Policies</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Mandatory statutory risk coverage for factory deployment</p>
            </div>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[11px] font-bold rounded-full">
              All Deployed Workers Covered
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Policy Number</th>
                  <th className="p-3.5">Insurance Underwriter</th>
                  <th className="p-3.5">Policy Type</th>
                  <th className="p-3.5">Sum Insured Per Worker</th>
                  <th className="p-3.5">Covered Headcount</th>
                  <th className="p-3.5">Valid Until</th>
                  <th className="p-3.5 text-right">Policy Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {insurances.map(ins => (
                  <tr key={ins.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-mono font-black text-[#012737]">{ins.policyNo}</td>
                    <td className="p-3.5 font-bold text-slate-800">{ins.insurer}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-800 border border-sky-200/80 text-[10px] font-bold">
                        {(ins.type || 'GROUP_ACCIDENT').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-black text-emerald-600">{formatCurrency(ins.sumInsuredPaise / 100)}</td>
                    <td className="p-3.5 font-mono text-slate-600">{ins.workerCount} Contract Workers</td>
                    <td className="p-3.5 font-mono text-slate-600">{formatDate(ins.validUntil)}</td>
                    <td className="p-3.5 text-right">
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                        {ins.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'ESIC' && (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">ESIC Statutory Accident Reports & Benefit Claims</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Includes Form 16 / Notice of Accident filed with Branch Office</p>
            </div>
            <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
              {esicClaims.length} Claims Logged
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Claim Reference</th>
                  <th className="p-3.5">Worker Name</th>
                  <th className="p-3.5">Incident Date</th>
                  <th className="p-3.5">Nature of Injury</th>
                  <th className="p-3.5">Statutory Form 16 Status</th>
                  <th className="p-3.5 text-right">ESIC Claim Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {esicClaims.map(claim => (
                  <tr key={claim.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-mono font-black text-[#012737]">{claim.claimNo}</td>
                    <td className="p-3.5 font-bold text-slate-800">{claim.workerName}</td>
                    <td className="p-3.5 font-mono text-slate-600">{formatDate(claim.incidentDate)}</td>
                    <td className="p-3.5 text-slate-600">{claim.injuryDescription}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/80 text-[10px] font-bold">
                        {claim.form16Submitted ? 'Form 16 Submitted to Branch Office' : 'Pending Filing'}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <span className="bg-amber-50 text-amber-800 border border-amber-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                        {claim.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'GRIEVANCES' && (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">Worker Grievances & Redressal Ledger</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Empowering fair and transparent workplace resolution</p>
            </div>
            <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
              {grievances.length} Tickets
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Ticket No</th>
                  <th className="p-3.5">Worker Name</th>
                  <th className="p-3.5">Filing Date</th>
                  <th className="p-3.5">Issue Category</th>
                  <th className="p-3.5">Details / Complaint</th>
                  <th className="p-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {grievances.map(g => (
                  <tr key={g.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-mono font-black text-[#012737]">{g.grievanceNo}</td>
                    <td className="p-3.5 font-bold text-slate-800">{g.workerName}</td>
                    <td className="p-3.5 font-mono text-slate-600">{formatDate(g.filingDate)}</td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-white/80 text-slate-700 text-[10px] font-bold border border-slate-200/80 shadow-xs">
                        {(g.category || 'WORKPLACE').replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 max-w-sm">{g.description}</td>
                    <td className="p-3.5 text-right">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        g.status === 'RESOLVED' 
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' 
                          : 'bg-amber-50 text-amber-800 border border-amber-200/80'
                      }`}>
                        {g.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'BLACKLIST' && (
        <div className="glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">Do-Not-Redeploy Blacklist Register</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Automated ERP block prevents adding these workers to any client roster or requirement</p>
            </div>
            <span className="bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-bold border border-rose-200/80">
              Strict Enforcement
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Worker ID</th>
                  <th className="p-3.5">Date Blacklisted</th>
                  <th className="p-3.5">Reason / Misconduct Findings</th>
                  <th className="p-3.5">Authorized By</th>
                  <th className="p-3.5 text-right">Redeployment Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {blacklists.map((b, idx) => (
                  <tr key={idx} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-mono font-black text-[#012737]">{b.workerId}</td>
                    <td className="p-3.5 font-mono text-slate-600">{formatDate(b.blacklistedDate)}</td>
                    <td className="p-3.5 text-rose-700 font-bold max-w-md">{b.reason}</td>
                    <td className="p-3.5 text-slate-600">{b.approvedBy || 'Disciplinary Board'}</td>
                    <td className="p-3.5 text-right">
                      <span className="bg-rose-50 text-rose-800 border border-rose-200/80 font-bold px-2.5 py-1 rounded-full text-[10px]">
                        BLOCKED FROM ALL SITES
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Log Grievance Modal */}
      <Modal
        isOpen={isGrievanceModalOpen}
        onClose={() => setIsGrievanceModalOpen(false)}
        title="Register Worker Grievance"
        width="max-w-md"
      >
        <form onSubmit={handleCreateGrievance} className="space-y-4">
          <Input
            label="Worker Name"
            value={workerName}
            onChange={e => setWorkerName(e.target.value)}
            required
          />

          <Select
            label="Issue Category"
            value={gCategory}
            onChange={e => setGCategory(e.target.value)}
          >
            <option value="PAYROLL_DISCREPANCY">Wage / Advance Deduction Discrepancy</option>
            <option value="PPE_DEFECT">PPE / Safety Footwear Sizing & Replacement</option>
            <option value="CANTEEN_AND_WATER">Site Drinking Water & Canteen Conditions</option>
            <option value="SUPERVISOR_BEHAVIOR">Harassment / Unfair Supervisor Conduct</option>
            <option value="SITE_TRANSPORT">Worker Bus Pickup Route Issue</option>
          </Select>

          <Input
            label="Grievance Details & Specific Incident"
            value={gDescription}
            onChange={e => setGDescription(e.target.value)}
            required
          />

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsGrievanceModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingGrievance}
              className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
            >
              {submittingGrievance ? 'Logging...' : 'Submit Grievance'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Blacklist Modal */}
      <Modal
        isOpen={isBlacklistModalOpen}
        onClose={() => setIsBlacklistModalOpen(false)}
        title="Disciplinary Blacklist Entry"
        width="max-w-md"
      >
        <form onSubmit={handleToggleBlacklist} className="space-y-4">
          <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-2xl text-rose-850 text-xs leading-relaxed">
            ⚠ <strong>Strict Notice:</strong> Blacklisting an operative will permanently revoke all site gate passes and block them from future onboarding, payroll muster rolls, or shift rosters across all industrial units.
          </div>

          <Input
            label="Worker ID to Blacklist"
            value={selectedWorkerId}
            onChange={e => setSelectedWorkerId(e.target.value)}
            placeholder="e.g. w-045"
            required
          />

          <Input
            label="Specific Cause / Incident Documentation"
            value={blacklistReason}
            onChange={e => setBlacklistReason(e.target.value)}
            required
          />

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsBlacklistModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingBlacklist}
              className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-full shadow-lg shadow-rose-600/20 hover:shadow-rose-600/30 transition-all cursor-pointer text-xs"
            >
              {submittingBlacklist ? 'Blocking...' : 'Enforce Redeployment Ban'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
