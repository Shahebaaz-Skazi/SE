import React, { useState, useEffect } from 'react';
import {
  FileText,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Building2,
  User,
  AlertCircle,
  Download,
  DollarSign,
  Printer,
  Clock,
} from 'lucide-react';

export default function SelfServicePortal() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Extract token from query params: ?token=...
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (!token) {
      setError('No security token provided in URL. Please click the full link shared with you.');
      setLoading(false);
      return;
    }

    const verifyToken = async () => {
      try {
        setLoading(true);
        setError(null);
        const apiUrl = import.meta.env.VITE_API_URL || '/api';
        const res = await fetch(`${apiUrl}/self-service/verify?token=${encodeURIComponent(token)}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || 'Failed to verify self-service link.');
        }
        setData(json);
      } catch (err) {
        console.error('Token verification error', err);
        setError(err.message || 'The link may have expired or is invalid. Please request a new link.');
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="glass-card p-8 rounded-3xl text-center max-w-sm w-full space-y-3">
          <div className="w-10 h-10 border-3 border-slate-300 border-t-[#012737] rounded-full animate-spin mx-auto" />
          <h2 className="text-sm font-bold text-slate-800">Verifying Security Credentials...</h2>
          <p className="text-xs text-slate-500">Connecting to Sonali Enterprises secure ledger</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="glass-card p-8 rounded-3xl text-center max-w-md w-full border border-rose-200 bg-white shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-base font-extrabold text-slate-900">Access Link Expired or Invalid</h2>
          <p className="text-xs text-slate-600 leading-relaxed">{error}</p>
          <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 text-left">
            <strong>Security Notice:</strong> For worker privacy and enterprise confidentiality, all share tokens expire automatically. Contact Sonali Enterprises operations to receive a renewed link.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 p-4 sm:p-8 flex flex-col items-center">
      <div className="max-w-2xl w-full space-y-6">
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-300/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#012737] text-white flex items-center justify-center font-extrabold text-xs font-mono shadow-md">
              SE
            </div>
            <div>
              <div className="font-extrabold text-sm text-slate-900">Sonali Enterprises</div>
              <div className="text-[10px] text-slate-500 font-semibold">Self-Service Verification Portal</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              Verified Authenticity
            </span>
          </div>
        </div>

        {/* ================================================================= */}
        {/* VIEW 1: WORKER SALARY PAYSLIP */}
        {/* ================================================================= */}
        {data.entityType === 'WORKER_PAYSLIP' && (
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-md p-6 sm:p-8 space-y-6">
            {/* Header info */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full">
                  Monthly Salary Slip
                </span>
                <h1 className="text-xl font-black text-slate-900 mt-1">{data.worker?.name}</h1>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  ID: {data.worker?.workerCode} • Trade: {data.worker?.skill}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs font-bold text-slate-400">Pay Period</div>
                <div className="text-sm font-black font-mono text-slate-900">{data.month}</div>
                {data.payslip?.paidDate && (
                  <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
                    Disbursed on {data.payslip.paidDate}
                  </div>
                )}
              </div>
            </div>

            {data.payslip ? (
              <div className="space-y-6">
                {/* Attendance Summary Bar */}
                <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Days Worked</div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      {data.payslip.daysWorked} Days
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Overtime</div>
                    <div className="text-lg font-black font-mono text-slate-900">
                      {data.payslip.otHours} Hours
                    </div>
                  </div>
                </div>

                {/* Earnings & Deductions Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Earnings */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Earnings
                    </h3>
                    <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Earned Wages</span>
                        <span className="font-mono font-bold">₹{data.payslip.grossPayRupees.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-slate-200 font-bold">
                        <span>Total Gross</span>
                        <span className="font-mono text-emerald-700">₹{data.payslip.grossPayRupees.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Deductions */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                      Statutory Deductions
                    </h3>
                    <div className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Employee PF (12%)</span>
                        <span className="font-mono text-rose-700">-₹{data.payslip.pfDeductionRupees.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Employee ESIC (0.75%)</span>
                        <span className="font-mono text-rose-700">-₹{data.payslip.esiDeductionRupees.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Prof. Tax (PT)</span>
                        <span className="font-mono text-rose-700">-₹{data.payslip.ptDeductionRupees.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">Advance Recovered</span>
                        <span className="font-mono text-rose-700">-₹{data.payslip.advanceDeductionRupees.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Net Take-Home Wage Card */}
                <div className="p-5 rounded-2xl bg-[#012737] text-white flex items-center justify-between shadow-lg">
                  <div>
                    <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Net Take-Home Salary (Disbursed to Bank)
                    </div>
                    <div className="text-3xl font-black font-mono mt-1">
                      ₹{data.payslip.netPayRupees.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-emerald-500 text-white font-mono">
                      {data.payslip.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-400">
                Payroll for this period has not been generated yet.
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* VIEW 2: CLIENT PORTAL (ATTENDANCE & INVOICES) */}
        {/* ================================================================= */}
        {data.entityType === 'CLIENT_PORTAL' && (
          <div className="bg-white rounded-[28px] border border-slate-200 shadow-md p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full">
                  Client Partner Portal
                </span>
                <h1 className="text-xl font-black text-slate-900 mt-1">{data.client?.name}</h1>
                <div className="text-xs text-slate-500 font-mono mt-0.5">
                  GSTIN: {data.client?.gstin || 'Unregistered'}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <div className="text-xs font-bold text-slate-400">Billing Month</div>
                <div className="text-sm font-black font-mono text-slate-900">{data.month}</div>
              </div>
            </div>

            {/* Invoices List */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Monthly Invoices & Remittance Status
              </h3>

              {data.invoices && data.invoices.length > 0 ? (
                <div className="rounded-xl overflow-hidden border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="p-3 pl-4">Invoice No</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Amount</th>
                        <th className="p-3">Balance Due</th>
                        <th className="p-3 pr-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.invoices.map((inv, idx) => (
                        <tr key={idx}>
                          <td className="p-3 pl-4 font-mono font-bold text-slate-900">{inv.invoiceNo}</td>
                          <td className="p-3 font-mono text-slate-600">{inv.date}</td>
                          <td className="p-3 font-mono font-bold">₹{inv.amountRupees.toLocaleString('en-IN')}</td>
                          <td className="p-3 font-mono font-bold text-rose-700">₹{inv.balanceRupees.toLocaleString('en-IN')}</td>
                          <td className="p-3 pr-4 text-right">
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  No billing invoices issued yet for this period.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-[11px] text-slate-400">
          Powered by Sonali Enterprises Cloud ERP • Certified Industrial Workforce Solutions
        </div>
      </div>
    </div>
  );
}
