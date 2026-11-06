import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const demoAuthEnabled = import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
const localTestPassword = import.meta.env.DEV ? 'SonaliDemo!2026' : '';

const QUICK_ROLES = [
  { label: 'Director / Owner', email: 'owner@gmail.com', role: 'OWNER', badge: '👑' },
  { label: 'Accountant', email: 'accountant@gmail.com', role: 'ACCOUNTANT', badge: '💼' },
  { label: 'HR Manager', email: 'hr@gmail.com', role: 'HR', badge: '👥' },
  { label: 'Supervisor', email: 'supervisor@gmail.com', role: 'SUPERVISOR', badge: '👷' },
];

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState(demoAuthEnabled ? 'owner@gmail.com' : '');
  const [password, setPassword] = useState(localTestPassword);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setSubmitting(true);
    try {
      await login(loginEmail, loginPassword);
    } catch (err) {
      console.error(err);
      if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else {
        setError(err.message || 'Login failed. Please check credentials.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleQuickRole = async (roleObj) => {
    if (!demoAuthEnabled) return;
    setEmail(roleObj.email);
    setPassword(localTestPassword);
    await performLogin(roleObj.email, localTestPassword);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 bg-white overflow-hidden selection:bg-[#012737] selection:text-white">
      {/* Ambient background glow orbs */}
      <div className="ambient-bg-orb-1" />
      <div className="ambient-bg-orb-2" />
      <div className="ambient-bg-orb-3" />

      <div className="relative z-10 w-full max-w-lg">
        <div className="glass-card p-8 md:p-10 rounded-[32px] border border-white/80 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),0_20px_45px_rgba(1,39,55,0.08)] backdrop-blur-2xl bg-white/70">
          {/* Logo / Brand Header */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-[22px] bg-gradient-to-tr from-[#012737] to-[#034561] text-white font-extrabold text-2xl shadow-lg shadow-[#012737]/25 mb-3 border border-white/30">
              SE
            </div>
            <h1 className="text-2xl font-black text-slate-800 tracking-tight">Sonali Enterprises</h1>
            <p className="text-xs uppercase tracking-widest text-[#012737] font-semibold mt-1">ERP Operations & Workforce Portal</p>
          </div>

          {demoAuthEnabled && (
            <div className="mb-6 p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/70 backdrop-blur-sm">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Local demo access enabled
                </span>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                  Non-production
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_ROLES.map((r) => (
                  <button
                    key={r.email}
                    type="button"
                    onClick={() => handleQuickRole(r)}
                    disabled={submitting}
                    className={`flex items-center gap-2 p-2 rounded-xl text-left border transition-all text-xs font-semibold ${
                      email === r.email
                        ? 'bg-[#012737] text-white border-[#012737] shadow-sm'
                        : 'bg-white/90 text-slate-700 border-white hover:bg-slate-100/80 shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                    }`}
                  >
                    <span className="text-base">{r.badge}</span>
                    <div className="min-w-0">
                      <div className="truncate leading-tight font-bold">{r.label}</div>
                      <div className={`text-[10px] truncate ${email === r.email ? 'text-white/70' : 'text-slate-400'}`}>
                        {r.email}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div role="alert" aria-live="polite" className="mb-5 p-3.5 rounded-2xl bg-rose-50/90 border border-rose-200/80 text-rose-700 text-xs font-medium text-center backdrop-blur-sm animate-shake">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 ml-1">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className="w-full px-4 py-3 rounded-2xl bg-white/80 border border-white/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                placeholder="name@sonalienterprises.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5 ml-1">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                className="w-full px-4 py-3 rounded-2xl bg-white/80 border border-white/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] text-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-[#012737]/20 focus:border-[#012737] transition-all"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 py-3.5 px-6 rounded-full font-bold text-sm text-white bg-[#012737] hover:bg-[#011E2A] shadow-lg shadow-[#012737]/25 transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Workspace</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200/50 flex items-center justify-between text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-slate-100/80 text-slate-600 border border-white/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Secure server authentication
            </span>
            <span className="text-[11px] text-slate-400 font-medium">Use your provisioned ERP account</span>
          </div>
        </div>
      </div>
    </div>
  );
}
