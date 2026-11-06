import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Card, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency, formatDate } from '../components/UI/index.jsx';
import { Icon } from '../components/UI/Icons.jsx';
import { useToast } from '../context/ToastContext';

export default function LeadsPipeline() {
  const { showToast } = useToast();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Lead Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState('Mahindra CIE Automotive');
  const [contactPerson, setContactPerson] = useState('Vinay Sharma (GM HR)');
  const [phone, setPhone] = useState('+91 98220 11223');
  const [email, setEmail] = useState('vinay.sharma@mahindracie.com');
  const [plantLocation, setPlantLocation] = useState('Chakan MIDC Phase 2, Pune');
  const [estimatedHeadcount, setEstimatedHeadcount] = useState(60);
  const [estimatedValue, setEstimatedValue] = useState(1500000);
  const [notes, setNotes] = useState('Requires 40 fitters and 20 quality inspectors for axle line');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, []);

  const fetchLeads = async () => {
    try {
      setLoading(true);
      const res = await api.get('/leads');
      setLeads(res.data || []);
    } catch (err) {
      console.error('Failed to load leads', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await api.post('/leads', {
        companyName,
        contactPerson,
        phone,
        email,
        plantLocation,
        estimatedHeadcount: Number(estimatedHeadcount),
        estimatedMonthlyValuePaise: Math.round(Number(estimatedValue) * 100),
        notes,
        nextFollowUpDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString().split('T')[0],
      });
      setIsModalOpen(false);
      showToast({ title: 'Lead Registered', message: 'New client opportunity added to business pipeline.', type: 'success' });
      fetchLeads();
    } catch (err) {
      showToast({ title: 'Registration Failed', message: err.response?.data?.error || 'Failed to register lead', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConvertLead = async (leadId) => {
    try {
      const res = await api.post(`/leads/${leadId}/convert`);
      showToast({ title: 'Lead Converted', message: res.data.message || 'Opportunity converted into an active client record!', type: 'success' });
      fetchLeads();
    } catch (err) {
      showToast({ title: 'Conversion Failed', message: err.response?.data?.error || 'Failed to convert lead', type: 'error' });
    }
  };

  const pipelineValuePaise = leads.filter(l => l.status !== 'LOST').reduce((sum, l) => sum + l.estimatedMonthlyValuePaise, 0);
  const totalProspectiveHeadcount = leads.filter(l => l.status !== 'LOST').reduce((sum, l) => sum + l.estimatedHeadcount, 0);

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Commercial Pipeline & CRM
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Business Development & Client Leads</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Industrial client pipeline tracking in Pune, Chakan, Talegaon, and Ranjangaon industrial corridors.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="plus" className="w-3.5 h-3.5" />
            <span>Add New Industrial Lead</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="dollar-sign" className="w-5 h-5 text-emerald-600" />}
          label="Pipeline Monthly Value"
          value={formatCurrency(pipelineValuePaise / 100)}
          sub="Potential Recurring Revenue"
        />
        <StatCard
          icon={<Icon name="users" className="w-5 h-5 text-sky-600" />}
          label="Potential Headcount"
          value={`${totalProspectiveHeadcount} Workers`}
          sub="Across Inquiries"
        />
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-amber-600" />}
          label="Active Enquiries"
          value={leads.length}
          sub="In Proposal / Negotiation"
        />
        <StatCard
          icon={<Icon name="award" className="w-5 h-5 text-purple-600" />}
          label="Converted to Contracts"
          value={leads.filter(l => l.status === 'CONVERTED').length}
          sub="Live Active Accounts"
        />
      </div>

      {/* Leads Pipeline Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
          <div>
            <span className="font-black text-slate-800 text-sm">Industrial Client Opportunities Pipeline</span>
            <p className="text-slate-400 text-[11px] mt-0.5">Follow-ups synchronized with executive calendar</p>
          </div>
          <span className="px-3 py-1 bg-white/80 border border-slate-200 text-slate-600 text-[11px] font-bold rounded-full shadow-xs">
            {leads.length} Prospects
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                <th className="p-3.5">Lead Ref & Company</th>
                <th className="p-3.5">Location / Industrial Zone</th>
                <th className="p-3.5">Key Contact</th>
                <th className="p-3.5">Required Headcount</th>
                <th className="p-3.5">Est. Monthly Value</th>
                <th className="p-3.5">Next Follow-Up</th>
                <th className="p-3.5">Pipeline Stage</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.map(lead => (
                <tr key={lead.id} className="hover:bg-white/70 transition-colors">
                  <td className="p-3.5">
                    <div className="font-black text-slate-900 text-sm">{lead.companyName}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{lead.leadNo}</div>
                  </td>
                  <td className="p-3.5 text-slate-700 font-semibold">{lead.plantLocation}</td>
                  <td className="p-3.5">
                    <div className="font-bold text-slate-900">{lead.contactPerson}</div>
                    <div className="text-[10px] text-slate-500">{lead.phone}</div>
                  </td>
                  <td className="p-3.5 font-mono font-black text-[#012737]">{lead.estimatedHeadcount} Manpower</td>
                  <td className="p-3.5 font-mono font-black text-emerald-600 text-sm">
                    {formatCurrency(lead.estimatedMonthlyValuePaise / 100)} <span className="text-[10px] font-normal text-slate-400">/mo</span>
                  </td>
                  <td className="p-3.5 font-mono text-slate-600">{formatDate(lead.nextFollowUpDate)}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wide ${
                      lead.status === 'CONVERTED' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/80' :
                      lead.status === 'PROPOSAL_SENT' ? 'bg-sky-50 text-sky-800 border border-sky-200/80' :
                      lead.status === 'NEGOTIATION' ? 'bg-purple-50 text-purple-800 border border-purple-200/80' :
                      'bg-amber-50 text-amber-800 border border-amber-200/80'
                    }`}>
                      {(lead.status || 'NEW_ENQUIRY').replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="p-3.5 text-right">
                    {lead.status !== 'CONVERTED' ? (
                      <button
                        onClick={() => handleConvertLead(lead.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-1.5 rounded-full text-[10px] shadow-sm shadow-emerald-600/20 cursor-pointer transition-all"
                      >
                        Convert & Quote
                      </button>
                    ) : (
                      <span className="text-emerald-700 font-bold text-[10px] flex items-center justify-end gap-1">
                        <Icon name="check" className="w-3.5 h-3.5" />
                        Converted
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Lead Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register New Client Prospect / Enquiry"
        width="max-w-lg"
      >
        <form onSubmit={handleCreateLead} className="space-y-4">
          <Input
            label="Company / Enterprise Name"
            value={companyName}
            onChange={e => setCompanyName(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Contact Person & Title"
              value={contactPerson}
              onChange={e => setContactPerson(e.target.value)}
              required
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="email"
              label="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
            <Input
              label="Plant Location (MIDC / Industrial Zone)"
              value={plantLocation}
              onChange={e => setPlantLocation(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              type="number"
              label="Estimated Manpower Required"
              value={estimatedHeadcount}
              onChange={e => setEstimatedHeadcount(e.target.value)}
              required
            />
            <Input
              type="number"
              label="Estimated Monthly Billing Value (₹)"
              value={estimatedValue}
              onChange={e => setEstimatedValue(e.target.value)}
              required
            />
          </div>

          <Input
            label="Inquiry Details & Skill Categories"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            required
          />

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
              className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
            >
              {submitting ? 'Registering...' : 'Save Prospect'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
