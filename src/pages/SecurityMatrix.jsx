import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext.jsx';
import { Card as UICard, StatCard, Button, Modal, Input, Select, SectionHeader, formatCurrency } from '../components/UI/index.jsx';
import { ThemeChanger } from '../components/ui/ThemeChanger.jsx';
import { Icon } from '../components/UI/Icons.jsx';

export default function SecurityMatrix() {
  const toast = useToast();
  const [matrixRules, setMatrixRules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Threshold Simulator
  const [simActionType, setSimActionType] = useState('PAYROLL_RUN');
  const [simAmountRupees, setSimAmountRupees] = useState(1500000);
  const [simResult, setSimResult] = useState(null);
  const [testingMatrix, setTestingMatrix] = useState(false);

  // 2FA Verification Modal
  const [is2faModalOpen, setIs2faModalOpen] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [twoFactorStatus, setTwoFactorStatus] = useState('ACTIVE_ENFORCED');
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState(null);

  useEffect(() => {
    fetchMatrixRules();
  }, []);

  const fetchMatrixRules = async () => {
    try {
      setLoading(true);
      const res = await api.get('/security/approval-matrix');
      setMatrixRules(res.data || []);
    } catch (err) {
      console.error('Failed to load approval matrix', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTestApprover = async () => {
    try {
      setTestingMatrix(true);
      const res = await api.post('/security/check-approver', {
        actionType: simActionType,
        amountPaise: Math.round(Number(simAmountRupees) * 100),
      });
      setSimResult(res.data);
      toast.success('Threshold evaluation completed');
    } catch (err) {
      toast.error('Threshold test evaluation failed');
    } finally {
      setTestingMatrix(false);
    }
  };

  const handleVerify2fa = async (e) => {
    e.preventDefault();
    try {
      setVerifyingOtp(true);
      const res = await api.post('/auth/verify-2fa', { code: otpCode });
      setVerificationFeedback({ success: true, message: res.data.message });
      setTimeout(() => {
        setIs2faModalOpen(false);
        setOtpCode('');
        setVerificationFeedback(null);
      }, 1500);
    } catch (err) {
      setVerificationFeedback({ success: false, message: err.response?.data?.error || 'Verification failed' });
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-[11px] font-bold tracking-wide uppercase mb-2">
            Security & Access Control
          </div>
          <h1 className="text-2xl font-black text-[#012737] tracking-tight">Security & Login Roles</h1>
          <p className="text-slate-500 mt-1 max-w-2xl text-xs leading-relaxed">
            Control who can approve salary, bills above ₹5 Lakhs, and mobile OTP security.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIs2faModalOpen(true)}
            className="px-5 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center gap-2 cursor-pointer text-xs"
          >
            <Icon name="shield" className="w-3.5 h-3.5" />
            <span>Test OTP Verification</span>
          </button>
        </div>
      </div>

      {/* Visual Workspace Appearance */}
      <ThemeChanger />

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Icon name="shield" className="w-5 h-5 text-emerald-600" />}
          label="Login Security (2FA)"
          value="Active"
          sub="Owner & Accounts protected"
        />
        <StatCard
          icon={<Icon name="file-text" className="w-5 h-5 text-amber-600" />}
          label="Approval Limit Rules"
          value={matrixRules.length}
          sub="Amount limits for staff"
        />
        <StatCard
          icon={<Icon name="lock" className="w-5 h-5 text-sky-600" />}
          label="Owner Approval Needed"
          value="> ₹5 Lakhs"
          sub="Requires Owner confirmation"
        />
        <StatCard
          icon={<Icon name="check-circle" className="w-5 h-5 text-purple-600" />}
          label="Data Protection"
          value="Active"
          sub="100% Protected"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Approval Matrix Table */}
        <div className="lg:col-span-2 glass-card overflow-hidden">
          <div className="p-5 border-b border-slate-100/80 flex items-center justify-between">
            <div>
              <span className="font-black text-slate-800 text-sm">Dynamic Financial Approval Hierarchy</span>
              <p className="text-slate-400 text-[11px] mt-0.5">Determines required signing authority based on transaction magnitude</p>
            </div>
            <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-3 py-1 rounded-full border border-emerald-200/80">
              Active Policy
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#012737]/5 border-b border-slate-100 text-[#012737] font-bold uppercase tracking-wider text-[10px]">
                  <th className="p-3.5">Action / Transaction Type</th>
                  <th className="p-3.5">Threshold Min</th>
                  <th className="p-3.5">Threshold Max</th>
                  <th className="p-3.5 text-right">Mandatory Signer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {matrixRules.map(rule => (
                  <tr key={rule.id} className="hover:bg-white/70 transition-colors">
                    <td className="p-3.5 font-bold text-slate-800">
                      <span className="px-2.5 py-1 rounded-full bg-white/80 text-[#012737] text-[10px] font-mono font-bold border border-slate-200/80 shadow-xs">
                        {rule.actionType}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-slate-700">
                      {formatCurrency(rule.minAmountPaise / 100)}
                    </td>
                    <td className="p-3.5 font-mono font-bold text-slate-700">
                      {rule.maxAmountPaise ? formatCurrency(rule.maxAmountPaise / 100) : '∞ (Unlimited)'}
                    </td>
                    <td className="p-3.5 text-right">
                      <span className={`px-3 py-1 rounded-full font-bold text-[10px] tracking-wide ${
                        rule.requiredRole === 'Owner'
                          ? 'bg-amber-50 text-amber-900 border border-amber-300'
                          : rule.requiredRole === 'Accountant'
                          ? 'bg-sky-50 text-sky-900 border border-sky-300'
                          : rule.requiredRole === 'HR'
                          ? 'bg-purple-50 text-purple-900 border border-purple-300'
                          : 'bg-slate-100 text-slate-800'
                      }`}>
                        {rule.requiredRole}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Col: Interactive Threshold Simulator */}
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100/80">
            <span className="w-8 h-8 rounded-full bg-[#012737]/10 text-[#012737] flex items-center justify-center font-black text-xs">
              ⚡
            </span>
            <div>
              <h3 className="font-black text-sm text-[#012737]">Threshold Simulator</h3>
              <p className="text-[11px] text-slate-400">Evaluate signing authority pre-submission</p>
            </div>
          </div>

          <p className="text-slate-500 text-xs">
            Verify which executive role is required before submitting transactions.
          </p>

          <Select
            label="Transaction Action Type"
            value={simActionType}
            onChange={e => setSimActionType(e.target.value)}
          >
            <option value="PAYROLL_RUN">PAYROLL_RUN (Monthly Worker Wage Run)</option>
            <option value="VENDOR_PAYMENT">VENDOR_PAYMENT (Supplier Bill Settlement)</option>
            <option value="ADVANCE_PAYOUT">ADVANCE_PAYOUT (Worker Cash Advance)</option>
            <option value="CREDIT_NOTE">CREDIT_NOTE (Billing Adjustment)</option>
            <option value="QUOTATION">QUOTATION (Client Commercial Tender)</option>
          </Select>

          <Input
            type="number"
            label="Transaction Amount (₹)"
            value={simAmountRupees}
            onChange={e => setSimAmountRupees(e.target.value)}
            required
          />

          <button
            disabled={testingMatrix}
            onClick={handleTestApprover}
            className="w-full py-3 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-xs"
          >
            {testingMatrix ? 'Evaluating...' : 'Check Required Role'}
          </button>

          {simResult && (
            <div className="mt-4 p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2.5">
              <div className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Evaluation Result</div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Action:</span>
                <span className="font-mono font-bold text-slate-900">{simResult.actionType}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Amount:</span>
                <span className="font-mono font-black text-[#012737]">
                  {formatCurrency(simResult.amountPaise / 100)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-amber-200/80">
                <span className="font-black text-amber-950">Sign-off Authority:</span>
                <span className="bg-[#012737] text-white font-black px-3 py-1 rounded-full text-xs shadow-xs">
                  {simResult.requiredApproverRole}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2FA Modal */}
      <Modal
        isOpen={is2faModalOpen}
        onClose={() => setIs2faModalOpen(false)}
        title="Two-Factor Authentication (2FA) Verification"
        width="max-w-sm"
      >
        <form onSubmit={handleVerify2fa} className="space-y-4">
          <p className="text-slate-500 text-xs leading-relaxed">
            Enter the 6-digit one-time code sent to your registered authenticator or phone to authorize sensitive operations (Demo code: <strong>123456</strong>).
          </p>

          <Input
            type="text"
            maxLength="6"
            label="6-Digit Verification Code"
            value={otpCode}
            onChange={e => setOtpCode(e.target.value)}
            placeholder="e.g. 123456"
            required
            autoFocus
          />

          {verificationFeedback && (
            <div className={`p-3 rounded-2xl text-xs font-bold ${
              verificationFeedback.success ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}>
              {verificationFeedback.message}
            </div>
          )}

          <div className="pt-3 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIs2faModalOpen(false)}
              className="px-5 py-2.5 bg-white/80 hover:bg-white text-slate-600 font-bold rounded-full border border-slate-200 shadow-xs transition-all cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifyingOtp}
              className="px-6 py-2.5 bg-[#012737] hover:bg-[#011E2A] text-white font-bold rounded-full shadow-lg shadow-[#012737]/20 hover:shadow-[#012737]/30 transition-all cursor-pointer text-xs"
            >
              {verifyingOtp ? 'Verifying...' : 'Authenticate'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
