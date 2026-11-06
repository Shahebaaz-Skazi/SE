import React, { useState } from 'react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';
import {
  Building2,
  Landmark,
  ShieldAlert,
  UserCheck,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Key,
  Shield,
  FileText,
  BadgeAlert,
  Database
} from 'lucide-react';

export default function FirstRunSetupWizard({ onComplete }) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [mode, setMode] = useState('PRODUCTION'); // 'PRODUCTION' | 'DEMO'

  const [formData, setFormData] = useState({
    companyName: '',
    gstin: '',
    address: '',
    financialYear: '2026-27',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    logoUrl: '',
    ownerName: '',
    ownerEmail: '',
    ownerPassword: '',
    confirmPassword: '',
  });

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateStep = (currentStep) => {
    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const DUMMY_PLACEHOLDERS = ['27AAAAA0000A1Z5', '000000000000000', '27XXXXX0000X1ZX', '27TEST00000T1Z1'];

    if (currentStep === 1) {
      if (!formData.companyName.trim()) {
        showToast({ title: 'Validation', message: 'Company Name is required', type: 'error' });
        return false;
      }
      const cleanGstin = formData.gstin.trim().toUpperCase();
      if (!cleanGstin) {
        showToast({ title: 'Validation', message: 'Legitimate 15-character GSTIN is required', type: 'error' });
        return false;
      }
      if (!GSTIN_REGEX.test(cleanGstin)) {
        showToast({
          title: 'Invalid GSTIN Format',
          message: 'GSTIN must match standard Indian format (e.g. 27AABCS1234F1Z8: 2 digits + 10-char PAN + 1 entity + Z + 1 check)',
          type: 'error',
        });
        return false;
      }
      if (DUMMY_PLACEHOLDERS.includes(cleanGstin)) {
        showToast({
          title: 'Dummy GSTIN Prohibited',
          message: 'Placeholder or sample GSTINs cannot be used for production setup. Enter your actual business GSTIN.',
          type: 'error',
        });
        return false;
      }
    } else if (currentStep === 2) {
      if (!formData.bankName.trim() || !formData.accountNumber.trim()) {
        showToast({ title: 'Validation', message: 'Bank name and account number are required for billing', type: 'error' });
        return false;
      }
      if (!formData.ifsc.trim() || formData.ifsc.length < 11) {
        showToast({ title: 'Validation', message: 'Valid 11-character IFSC code is required', type: 'error' });
        return false;
      }
    } else if (currentStep === 3) {
      if (!formData.ownerEmail.trim() || !formData.ownerEmail.includes('@')) {
        showToast({ title: 'Validation', message: 'Valid owner email is required', type: 'error' });
        return false;
      }
      if (!formData.ownerPassword || formData.ownerPassword.length < 8) {
        showToast({ title: 'Validation', message: 'Password must be at least 8 characters (Security Policy)', type: 'error' });
        return false;
      }
      if (formData.ownerPassword !== formData.confirmPassword) {
        showToast({ title: 'Validation', message: 'Passwords do not match', type: 'error' });
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setStep(prev => Math.max(1, prev - 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    try {
      setSubmitting(true);
      const payload = {
        companyName: formData.companyName.trim(),
        gstin: formData.gstin.trim(),
        address: formData.address.trim(),
        financialYear: formData.financialYear,
        bankName: formData.bankName.trim(),
        accountNumber: formData.accountNumber.trim(),
        ifsc: formData.ifsc.trim(),
        logoUrl: formData.logoUrl.trim(),
        ownerName: formData.ownerName.trim(),
        ownerEmail: formData.ownerEmail.trim().toLowerCase(),
        ownerPassword: formData.ownerPassword,
        mode: mode,
      };

      const res = await api.post('/system/first-run-setup', payload);
      showToast({
        title: 'Setup Completed Successfully',
        message: res.data.message || 'System initialized in clean production mode.',
        type: 'success',
      });

      if (onComplete) {
        onComplete(res.data);
      } else {
        window.location.reload();
      }
    } catch (err) {
      console.error('First run setup failed', err);
      showToast({
        title: 'Setup Error',
        message: err.response?.data?.error || err.message || 'Failed to complete first run setup.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-10 space-y-8">
        
        {/* Wizard Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            First-Run Production Initializer
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Welcome to Sonali Enterprises ERP
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
            Configure your enterprise profile, statutory defaults, and administrative credentials before entering production.
          </p>
        </div>

        {/* Stepper Progress */}
        <div className="flex items-center justify-between border-b border-white/10 pb-6">
          {[
            { num: 1, label: 'Company' },
            { num: 2, label: 'Bank & GST' },
            { num: 3, label: 'Owner Access' },
            { num: 4, label: 'Mode' }
          ].map((s) => (
            <div key={s.num} className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                  step === s.num
                    ? 'bg-emerald-500 text-slate-950 ring-4 ring-emerald-500/20'
                    : step > s.num
                    ? 'bg-emerald-500/30 text-emerald-300'
                    : 'bg-white/5 text-slate-500'
                }`}
              >
                {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
              </div>
              <span className={`text-xs font-medium hidden sm:inline ${step === s.num ? 'text-white' : 'text-slate-500'}`}>
                {s.label}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1: Enterprise Profile */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Building2 className="w-4 h-4 text-emerald-400" />
              <span>Step 1: Enterprise Legal Profile</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-300">Registered Business Name *</label>
                <input
                  type="text"
                  value={formData.companyName}
                  onChange={(e) => handleChange('companyName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="e.g. Sonali Enterprises"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">GSTIN Identification Number *</label>
                <input
                  type="text"
                  value={formData.gstin}
                  onChange={(e) => handleChange('gstin', e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="27AAAAA0000A1Z5"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Financial Year</label>
                <select
                  value={formData.financialYear}
                  onChange={(e) => handleChange('financialYear', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="2026-27">2026-27 (Current)</option>
                  <option value="2025-26">2025-26</option>
                  <option value="2027-28">2027-28</option>
                </select>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-300">Registered Office Address</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => handleChange('address', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Full physical registered address"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Banking & Invoicing */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Landmark className="w-4 h-4 text-emerald-400" />
              <span>Step 2: Bank Account & Invoicing Details</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-300">Primary Bank Name *</label>
                <input
                  type="text"
                  value={formData.bankName}
                  onChange={(e) => handleChange('bankName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="State Bank of India / HDFC Bank"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Account Number *</label>
                <input
                  type="text"
                  value={formData.accountNumber}
                  onChange={(e) => handleChange('accountNumber', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="39485729103"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">IFSC Code *</label>
                <input
                  type="text"
                  value={formData.ifsc}
                  onChange={(e) => handleChange('ifsc', e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="SBIN0001234"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-xs font-medium text-slate-300">Company Logo Public URL (Optional)</label>
                <input
                  type="url"
                  value={formData.logoUrl}
                  onChange={(e) => handleChange('logoUrl', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="https://example.com/logo.png"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Owner Administrator Account */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>Step 3: First Owner Administrator Credentials</span>
            </div>
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300 flex items-start gap-2">
              <Shield className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                This root account possesses ultimate governance over company P&L, bank files, rule confirmations, and role security.
              </span>
            </div>
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Full Name</label>
                <input
                  type="text"
                  value={formData.ownerName}
                  onChange={(e) => handleChange('ownerName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="Sonali Patil"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-300">Login Email *</label>
                <input
                  type="email"
                  value={formData.ownerEmail}
                  onChange={(e) => handleChange('ownerEmail', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="owner@sonalienterprises.com"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Password (Min 8 Chars) *</label>
                  <input
                    type="password"
                    value={formData.ownerPassword}
                    onChange={(e) => handleChange('ownerPassword', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="••••••••"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-300">Confirm Password *</label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    placeholder="••••••••"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Installation Mode Selection */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Database className="w-4 h-4 text-emerald-400" />
              <span>Step 4: Installation Mode & Data Integrity</span>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div
                onClick={() => setMode('PRODUCTION')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  mode === 'PRODUCTION'
                    ? 'bg-emerald-500/15 border-emerald-500/60 ring-2 ring-emerald-500/20'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">Clean Production Mode (Recommended)</span>
                      <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold rounded-full">
                        0 Demo Records
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Starts completely fresh with <strong>ZERO dummy clients, workers, POs, or invoices</strong>.
                      Initializes default number series, sets statutory rules to unconfirmed state pending CA verification, and generates clean production logs.
                    </p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === 'PRODUCTION' ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-500'
                  }`}>
                    {mode === 'PRODUCTION' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>
                </div>
              </div>

              <div
                onClick={() => setMode('DEMO')}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  mode === 'DEMO'
                    ? 'bg-amber-500/15 border-amber-500/60 ring-2 ring-amber-500/20'
                    : 'bg-white/5 border-white/10 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">Evaluation Mode with Demo Data</span>
                      <span className="px-2 py-0.5 bg-amber-500/20 text-amber-400 text-[10px] font-bold rounded-full">
                        Chakan & Bhosari MIDC
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Populates sample industrial clients (Tata Motors, Bharat Forge), workforce rosters, active purchase orders, and past month payroll for staff training and demonstration. Displays a persistent DEMO banner.
                    </p>
                  </div>
                  <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    mode === 'DEMO' ? 'border-amber-500 bg-amber-500 text-slate-950' : 'border-slate-500'
                  }`}>
                    {mode === 'DEMO' && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-3 bg-slate-800/80 border border-white/10 rounded-xl text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Ready to Commit:</div>
              <div>• Business: <span className="text-white font-medium">{formData.companyName}</span> ({formData.gstin ? formData.gstin.toUpperCase() : 'Pending Entry'})</div>
              <div>• Administrator: <span className="text-white font-medium">{formData.ownerEmail}</span></div>
              <div>• Mode: <span className="text-emerald-400 font-medium">{mode === 'PRODUCTION' ? 'Clean Production' : 'Demo / Training'}</span></div>
            </div>
          </div>
        )}

        {/* Wizard Controls */}
        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          {step > 1 ? (
            <button
              onClick={handleBack}
              disabled={submitting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : <div />}

          {step < 4 ? (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              Next Step <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 text-xs font-extrabold transition-all shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              {submitting ? (
                <span>Initializing Database...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Finish & Launch ERP
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
