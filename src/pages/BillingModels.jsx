import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { formatCurrency } from '../components/UI/index.jsx';
import { useToast } from '../context/ToastContext';

export default function BillingModels() {
  const { showToast } = useToast();
  const [modelType, setModelType] = useState('COST_PLUS');
  const [daysWorked, setDaysWorked] = useState(26);
  const [hoursWorked, setHoursWorked] = useState(208);
  const [unitsProduced, setUnitsProduced] = useState(1500);

  // Model parameters
  const [fixedDailyRate, setFixedDailyRate] = useState(750);
  const [dailyWage, setDailyWage] = useState(550);
  const [adminPercent, setAdminPercent] = useState(10);
  const [hourlyRate, setHourlyRate] = useState(120);
  const [unitRate, setUnitRate] = useState(25);

  const [calculationResult, setCalculationResult] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);
  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('');

  useEffect(() => {
    api.get('/clients')
      .then((res) => {
        const availableClients = res.data || [];
        setClients(availableClients);
        if (availableClients[0]) setSelectedClientId(availableClients[0].id);
      })
      .catch(() => showToast({ title: 'Clients unavailable', message: 'Could not load clients for billing model assignment.', type: 'error' }));
  }, [showToast]);

  const handleApply = async () => {
    if (!selectedClientId) {
      showToast({ title: 'Select client', message: 'Choose the client whose contract rate card should be updated.', type: 'error' });
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    try {
      const res = await api.post('/billing/apply', {
        modelId: modelType,
        modelName: modelType === 'COST_PLUS' ? 'Transparent Cost-Plus' : modelType === 'FIXED_DAILY' ? 'Fixed Daily Rate' : modelType === 'HOURLY' ? 'Hourly Rate' : 'Unit-Based Piece Rate',
        clientId: selectedClientId,
        config: {
          fixedDailyRatePaise: Math.round(fixedDailyRate * 100),
          dailyWagePaise: Math.round(dailyWage * 100),
          costPlusAdminPercent: Number(adminPercent),
          hourlyRatePaise: Math.round(hourlyRate * 100),
          unitRatePaise: Math.round(unitRate * 100),
        },
      });
      const msg = res.data.message || 'Billing model applied successfully to client rate card.';
      setSaveMessage(msg);
      showToast({ title: 'Model Applied', message: msg, type: 'success' });
      setTimeout(() => setSaveMessage(null), 5000);
    } catch (err) {
      showToast({ title: 'Application Error', message: err.response?.data?.error || 'Failed to apply configuration', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleCalculate = async () => {
    try {
      const config = {
        billingModel: modelType,
        fixedDailyRatePaise: fixedDailyRate * 100,
        dailyWagePaise: dailyWage * 100,
        costPlusAdminPercent: Number(adminPercent),
        hourlyRatePaise: hourlyRate * 100,
        unitRatePaise: unitRate * 100,
      };

      const res = await api.post('/billing/calculate', {
        config,
        daysWorked: Number(daysWorked),
        hoursWorked: Number(hoursWorked),
        unitsProduced: Number(unitsProduced),
      });
      setCalculationResult(res.data);
      showToast({ title: 'Calculation Complete', message: 'Rate simulation computed successfully.', type: 'info' });
    } catch (err) {
      showToast({ title: 'Calculation Failed', message: err.response?.data?.error || 'Calculation failed', type: 'error' });
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-6 text-xs">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#012737]/5 border border-[#012737]/10 text-[#012737] text-xs font-semibold mb-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[#012737] animate-pulse"></span>
          Commercial Rate Engineering
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Contract Billing Models & Cost-Plus Calculator</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Configure transparent commercial models for rate cards, quotations, and PO consumption: Fixed Daily, Cost-Plus, Hourly, and Unit-Based
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form: Model Configurator */}
        <div className="glass-card p-6 rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] space-y-4">
          <div className="font-bold text-sm text-slate-900 border-b border-slate-100/80 pb-2.5">
            1. Select Billing Model
          </div>

          <div>
            <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Client contract</label>
            <select value={selectedClientId} onChange={(event) => setSelectedClientId(event.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium">
              <option value="">Select client</option>
              {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
            </select>
          </div>

          <div className="space-y-2.5">
            {[
              { id: 'FIXED_DAILY', label: 'Fixed Rate Per Worker-Day', desc: 'Standard industrial day rate' },
              { id: 'COST_PLUS', label: 'Cost-Plus (Transparent Breakdown)', desc: 'Base wage + PF (12%) + ESI (3.25%) + Bonus (8.33%) + Admin Fee' },
              { id: 'PER_HOUR', label: 'Hourly Contracting Model', desc: 'Biometric shift hours × Hourly rate' },
              { id: 'PER_UNIT_LUMP_SUM', label: 'Per-Unit Piece Rate / Lump Sum', desc: 'Finished output quantity or milestone' },
            ].map(m => (
              <label
                key={m.id}
                onClick={() => setModelType(m.id)}
                className={`block p-3.5 rounded-2xl border cursor-pointer transition-all ${
                  modelType === m.id
                    ? 'border-[#012737] bg-white/90 shadow-sm'
                    : 'border-white/80 bg-white/40 hover:bg-white/70'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="billingModel"
                    checked={modelType === m.id}
                    onChange={() => setModelType(m.id)}
                    className="text-[#012737] focus:ring-[#012737] cursor-pointer"
                  />
                  <span className="font-bold text-slate-900 text-xs">{m.label}</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1 ml-6 leading-relaxed">{m.desc}</div>
              </label>
            ))}
          </div>

          <div className="font-bold text-sm text-slate-900 border-b border-slate-100/80 pb-2.5 pt-2">
            2. Parameters & Variables
          </div>

          {modelType === 'FIXED_DAILY' && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Fixed Rate per Day (₹)</label>
              <input
                type="number"
                value={fixedDailyRate}
                onChange={(e) => setFixedDailyRate(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
              />
            </div>
          )}

          {modelType === 'COST_PLUS' && (
            <div className="space-y-3.5">
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Worker Base Daily Wage (₹)</label>
                <input
                  type="number"
                  value={dailyWage}
                  onChange={(e) => setDailyWage(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                />
              </div>
              <div>
                <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Service / Admin Charge (%)</label>
                <input
                  type="number"
                  value={adminPercent}
                  onChange={(e) => setAdminPercent(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
                />
              </div>
              <div className="p-3 bg-white/60 rounded-2xl border border-white/90 text-[11px] text-slate-600 space-y-1 shadow-xs">
                <div>• Employer PF Provision: <strong className="text-slate-800">12.00%</strong></div>
                <div>• Employer ESI Provision: <strong className="text-slate-800">3.25%</strong></div>
                <div>• Statutory Annual Bonus Provision: <strong className="text-slate-800">8.33%</strong></div>
              </div>
            </div>
          )}

          {modelType === 'PER_HOUR' && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Rate per Hour (₹)</label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
              />
            </div>
          )}

          {modelType === 'PER_UNIT_LUMP_SUM' && (
            <div>
              <label className="block font-bold uppercase tracking-wider text-slate-600 mb-1.5 text-[11px]">Rate per Unit / Part (₹)</label>
              <input
                type="number"
                value={unitRate}
                onChange={(e) => setUnitRate(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white/90 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#012737]/20"
              />
            </div>
          )}

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">Days</label>
              <input
                type="number"
                value={daysWorked}
                onChange={(e) => setDaysWorked(Number(e.target.value))}
                className="w-full px-2 py-2 bg-white/90 border border-slate-200 rounded-xl text-center font-bold text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">Hours</label>
              <input
                type="number"
                value={hoursWorked}
                onChange={(e) => setHoursWorked(Number(e.target.value))}
                className="w-full px-2 py-2 bg-white/90 border border-slate-200 rounded-xl text-center font-bold text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1 text-center">Units</label>
              <input
                type="number"
                value={unitsProduced}
                onChange={(e) => setUnitsProduced(Number(e.target.value))}
                className="w-full px-2 py-2 bg-white/90 border border-slate-200 rounded-xl text-center font-bold text-xs"
              />
            </div>
          </div>

          <button
            onClick={handleCalculate}
            className="w-full py-3 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] transition-all shadow-md shadow-[#012737]/20 cursor-pointer hover:scale-[1.01] active:scale-[0.99] text-xs flex items-center justify-center gap-1.5 mt-2"
          >
            <span>⚡ Run Billing Calculation</span>
          </button>
        </div>

        {/* Right Preview: Cost Breakdown & Invoice Annexure */}
        <div className="lg:col-span-2 glass-card p-6 rounded-[24px] border border-white/80 shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.95),0_10px_25px_rgba(15,23,42,0.04)] space-y-5">
          <div className="flex justify-between items-center border-b border-slate-100/80 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Computed Billable Amount & Annexure Breakdown</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Transparency statement for client invoice annexure</p>
            </div>
            {calculationResult && (
              <span className="inline-flex items-center px-4 py-1.5 rounded-full text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shadow-xs">
                Total: {formatCurrency(calculationResult.totalPaise / 100)}
              </span>
            )}
          </div>

          {!calculationResult ? (
            <div className="text-center py-20 text-slate-400 bg-white/40 rounded-[20px] border border-dashed border-slate-200">
              Click "Run Billing Calculation" to generate the cost breakdown and invoice annexure statement.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/60 p-4 rounded-2xl border border-white/90 text-center shadow-xs">
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Model</div>
                  <div className="font-bold text-slate-900 mt-1 text-xs">{modelType}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Direct Wages</div>
                  <div className="font-bold font-mono text-slate-900 mt-1 text-xs">
                    {formatCurrency(calculationResult.breakdown.wagesPaise / 100)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Statutory Provisions</div>
                  <div className="font-bold font-mono text-slate-900 mt-1 text-xs">
                    {formatCurrency(
                      (calculationResult.breakdown.pfEmployerPaise +
                        calculationResult.breakdown.esiEmployerPaise +
                        calculationResult.breakdown.bonusProvisionPaise) /
                        100
                    )}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-slate-400">Admin Charge</div>
                  <div className="font-bold font-mono text-emerald-700 mt-1 text-xs">
                    {formatCurrency(calculationResult.breakdown.adminChargePaise / 100)}
                  </div>
                </div>
              </div>

              {/* Cost-Plus Annexure Table */}
              {modelType === 'COST_PLUS' && (
                <div className="rounded-2xl overflow-hidden border border-slate-200/80 shadow-xs">
                  <div className="bg-[#012737]/5 px-4 py-2.5 font-bold text-[#012737] border-b border-white/80 text-xs">
                    Official Client Annexure Breakdown (Tata Motors Format)
                  </div>
                  <table className="w-full text-left text-xs border-collapse">
                    <tbody className="divide-y divide-slate-100/70">
                      <tr className="hover:bg-white/60">
                        <td className="p-3 pl-4 font-semibold text-slate-800">1. Base Worker Earned Wages ({daysWorked} Days @ ₹{dailyWage}/day)</td>
                        <td className="p-3 pr-4 text-right font-mono font-bold text-slate-900">{formatCurrency(calculationResult.breakdown.wagesPaise / 100)}</td>
                      </tr>
                      <tr className="hover:bg-white/60">
                        <td className="p-3 pl-4 text-slate-600">2. Employer PF Contribution (12.00%)</td>
                        <td className="p-3 pr-4 text-right font-mono text-slate-800">{formatCurrency(calculationResult.breakdown.pfEmployerPaise / 100)}</td>
                      </tr>
                      <tr className="hover:bg-white/60">
                        <td className="p-3 pl-4 text-slate-600">3. Employer ESIC Contribution (3.25%)</td>
                        <td className="p-3 pr-4 text-right font-mono text-slate-800">{formatCurrency(calculationResult.breakdown.esiEmployerPaise / 100)}</td>
                      </tr>
                      <tr className="hover:bg-white/60">
                        <td className="p-3 pl-4 text-slate-600">4. Statutory Annual Bonus Provision (8.33%)</td>
                        <td className="p-3 pr-4 text-right font-mono text-slate-800">{formatCurrency(calculationResult.breakdown.bonusProvisionPaise / 100)}</td>
                      </tr>
                      <tr className="bg-slate-50/70 font-semibold">
                        <td className="p-3 pl-4 text-slate-800">Subtotal Total Direct Cost to Employer</td>
                        <td className="p-3 pr-4 text-right font-mono text-slate-900 font-bold">
                          {formatCurrency(
                            (calculationResult.breakdown.wagesPaise +
                              calculationResult.breakdown.pfEmployerPaise +
                              calculationResult.breakdown.esiEmployerPaise +
                              calculationResult.breakdown.bonusProvisionPaise) /
                              100
                          )}
                        </td>
                      </tr>
                      <tr className="hover:bg-white/60">
                        <td className="p-3 pl-4 font-bold text-emerald-800">5. Agreed Contractor Management Fee ({adminPercent}%)</td>
                        <td className="p-3 pr-4 text-right font-mono font-bold text-emerald-800">
                          {formatCurrency(calculationResult.breakdown.adminChargePaise / 100)}
                        </td>
                      </tr>
                      <tr className="bg-[#012737] text-white font-bold">
                        <td className="p-3.5 pl-4">Grand Total Billable to Client (Excl. 18% GST)</td>
                        <td className="p-3.5 pr-4 text-right font-mono text-sm">
                          {formatCurrency(calculationResult.totalPaise / 100)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {saveMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                  {saveMessage}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={handleApply}
                  disabled={saving}
                  className="px-6 py-2.5 bg-[#012737] text-white font-bold rounded-full hover:bg-[#011E2A] transition-all shadow-md shadow-[#012737]/20 cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {saving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      Saving...
                    </>
                  ) : (
                    'Save to Rate Card / Contract'
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
