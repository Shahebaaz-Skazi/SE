import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Modal, formatCurrency, formatDate } from '../components/UI/index.jsx';

export default function StaffHR() {
  const toast = useToast();
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewPayslip, setViewPayslip] = useState(null);

  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Plant Supervision');
  const [designation, setDesignation] = useState('Plant Site Supervisor');
  const [monthlySalary, setMonthlySalary] = useState(35000);
  const [pfDeduction, setPfDeduction] = useState(true);
  const [esiDeduction, setEsiDeduction] = useState(false);
  const [bankAccount, setBankAccount] = useState('');
  const [ifscCode, setIfscCode] = useState('MAHB0000123');

  const fetchStaff = async () => {
    try {
      setLoading(true);
      const res = await api.get('/staff');
      setStaffList(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await api.post('/staff', {
        name,
        phone,
        email,
        department,
        designation,
        monthlySalaryPaise: monthlySalary * 100,
        pfDeduction,
        esiDeduction,
        ptDeductionPaise: 20000,
        bankAccount,
        ifscCode,
      });
      setShowCreateModal(false);
      setName('');
      setPhone('');
      setEmail('');
      setBankAccount('');
      toast.success('Staff member registered successfully');
      fetchStaff();
    } catch (err) {
      toast.error('Failed to register staff member');
    }
  };

  const handleOpenPayslip = async (staffId) => {
    try {
      const res = await api.get(`/staff/${staffId}/payslip`);
      setViewPayslip(res.data);
    } catch (err) {
      toast.error('Failed to generate staff payslip');
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-xs font-semibold mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#012737] animate-pulse"></span>
            Office & Field Team
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Office & Supervisor Staff</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage staff profiles and salaries for site supervisors, office clerks, accountants, and drivers.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-5 py-2.5 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] transition-all shadow-md shadow-[#012737]/20 cursor-pointer hover:scale-[1.01] active:scale-[0.99]"
        >
          + Add Staff Member
        </button>
      </div>

      {loading ? (
        <div className="text-center py-16 text-xs text-slate-500">Loading internal staff records...</div>
      ) : staffList.length === 0 ? (
        <div className="glass-card rounded-[24px] p-12 text-center text-xs text-slate-500 border border-white/80">
          No internal staff registered yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {staffList.map((staff) => (
            <div key={staff.id} className="glass-card p-6 rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] flex flex-col justify-between space-y-4 hover:shadow-lg hover:scale-[1.01] transition-all">
              <div>
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#012737] to-[#034561] text-white flex items-center justify-center font-bold text-sm shadow-sm">
                      {staff.name.charAt(0)}
                    </div>
                    <div>
                      <span className="font-mono text-[10px] font-bold text-slate-400">{staff.staffCode}</span>
                      <h3 className="font-bold text-sm text-slate-900">{staff.name}</h3>
                      <div className="text-slate-500 text-[11px]">{staff.designation} · {staff.department}</div>
                    </div>
                  </div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                    {staff.status}
                  </span>
                </div>

                <div className="mt-4 p-3.5 bg-white/60 border border-white/90 rounded-2xl space-y-2 text-[11px] text-slate-600 shadow-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Monthly CTC Salary:</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">{formatCurrency(staff.monthlySalaryPaise / 100)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">PF & ESIC Status:</span>
                    <span className="font-semibold text-slate-800">
                      PF: {staff.pfDeduction ? 'Active' : 'Exempt'} · ESI: {staff.esiDeduction ? 'Active' : 'Exempt'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Bank Transfer Account:</span>
                    <span className="font-mono text-slate-800 font-bold">••••{staff.bankAccount ? staff.bankAccount.slice(-4) : '0044'}</span>
                  </div>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                    <span className="text-slate-600 font-bold">Workers Recruited:</span>
                    <span className="font-mono font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100 text-xs">
                      {staff.recruitedCount || 0} Workers
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100/80">
                <button
                  onClick={() => handleOpenPayslip(staff.id)}
                  className="w-full py-2.5 bg-white/80 hover:bg-white text-[#012737] font-bold rounded-full border border-white/90 shadow-xs hover:border-slate-300 transition-all text-center cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <span>📄 View Monthly Payslip</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Register Staff Modal */}
      {showCreateModal && (
        <Modal title="Register Internal Staff Member" onClose={() => setShowCreateModal(false)}>
          <form onSubmit={handleCreateStaff} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Mobile Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Official Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Department</label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                >
                  <option value="Plant Supervision">Plant Supervision</option>
                  <option value="Office Management">Office Management</option>
                  <option value="Accounts & Billing">Accounts & Billing</option>
                  <option value="Fleet & Transport">Fleet & Transport</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Monthly Gross Salary (₹)</label>
                <input
                  type="number"
                  value={monthlySalary}
                  onChange={(e) => setMonthlySalary(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Bank Account Number</label>
                <input
                  type="text"
                  value={bankAccount}
                  onChange={(e) => setBankAccount(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">IFSC Code</label>
                <input
                  type="text"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                  required
                />
              </div>
            </div>

            <div className="flex items-center gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={pfDeduction}
                  onChange={(e) => setPfDeduction(e.target.checked)}
                  className="w-4 h-4 rounded text-[#012737] focus:ring-[#012737]"
                />
                <span>Deduct EPF (12%)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={esiDeduction}
                  onChange={(e) => setEsiDeduction(e.target.checked)}
                  className="w-4 h-4 rounded text-[#012737] focus:ring-[#012737]"
                />
                <span>Deduct ESIC (0.75%)</span>
              </label>
            </div>

            <div className="flex justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-full font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                Register Staff
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Staff Payslip Preview Modal */}
      {viewPayslip && (
        <Modal title={`Staff Salary Statement: ${viewPayslip.staff.name}`} onClose={() => setViewPayslip(null)}>
          <div className="space-y-4 text-xs">
            <div className="border-b border-slate-100 pb-3">
              <div className="font-bold text-slate-900 text-sm">SONALI ENTERPRISES - EXECUTIVE PAYSLIP</div>
              <div className="text-slate-500 text-[11px] mt-0.5">{viewPayslip.month} · {viewPayslip.staff.designation}</div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/70">
                <div className="font-bold text-slate-800 border-b border-slate-200/60 pb-1.5">Earnings</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Basic + HRA Salary:</span>
                  <span className="font-mono font-bold text-slate-900">{formatCurrency(viewPayslip.grossSalaryPaise / 100)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200/60 font-bold text-slate-900">
                  <span>Gross Earnings:</span>
                  <span className="font-mono">{formatCurrency(viewPayslip.grossSalaryPaise / 100)}</span>
                </div>
              </div>

              <div className="space-y-2 p-3.5 bg-slate-50/80 rounded-2xl border border-slate-200/70">
                <div className="font-bold text-slate-800 border-b border-slate-200/60 pb-1.5">Deductions</div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Provident Fund (PF):</span>
                  <span className="font-mono">{formatCurrency(viewPayslip.deductions.pfPaise / 100)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ESIC Deduction:</span>
                  <span className="font-mono">{formatCurrency(viewPayslip.deductions.esiPaise / 100)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Professional Tax (PT):</span>
                  <span className="font-mono">{formatCurrency(viewPayslip.deductions.ptPaise / 100)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200/60 font-bold text-rose-700">
                  <span>Total Deductions:</span>
                  <span className="font-mono">
                    {formatCurrency((viewPayslip.deductions.pfPaise + viewPayslip.deductions.esiPaise + viewPayslip.deductions.ptPaise) / 100)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#012737] text-white rounded-2xl flex justify-between items-center font-bold text-sm shadow-md shadow-[#012737]/20">
              <span>Net Bank Transfer Amount:</span>
              <span className="font-mono text-base">{formatCurrency(viewPayslip.netSalaryPaise / 100)}</span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => window.print()}
                className="px-5 py-2.5 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] shadow-md shadow-[#012737]/20 cursor-pointer"
              >
                🖨 Print Official Payslip
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
