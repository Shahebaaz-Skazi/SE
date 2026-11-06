import React, { useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  Square,
  Printer,
  Globe2,
  HelpCircle,
  Shield,
  FileSpreadsheet,
  Users,
  Briefcase,
  HardHat,
  DollarSign,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Sparkles
} from 'lucide-react';

export default function TrainingHelpHub({ onNavigate, userRole = 'OWNER' }) {
  const [selectedRole, setSelectedRole] = useState(
    ['OWNER', 'ACCOUNTANT', 'HR', 'SUPERVISOR'].includes(userRole) ? userRole : 'OWNER'
  );
  const [cheatSheetLang, setCheatSheetLang] = useState('MR'); // 'EN' | 'MR' | 'HI'
  const [checkedItems, setCheckedItems] = useState({});

  const toggleCheck = (id) => {
    setCheckedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handlePrint = () => {
    window.print();
  };

  const ROLE_GUIDES = {
    OWNER: {
      title: 'Business Owner & Managing Director',
      badge: 'Executive Governance',
      icon: Briefcase,
      summary: 'Executive control over monthly cash-flow, statutory rule confirmation, profit margins, and bank disbursement approvals.',
      firstTasks: [
        { id: 'o1', task: 'Confirm Statutory & CA Rules in Rules Confirmation Center to enable production go-live.' },
        { id: 'o2', task: 'Review active Purchase Orders & Client Margins in Margin Guard to prevent below-cost rate cards.' },
        { id: 'o3', task: 'Audit weekly Cash-Flow Forecast on Owner Phone Dashboard (receipts vs payroll/statutory dues).' },
        { id: 'o4', task: 'Inspect the Collections Cockpit for 30+ and 60+ day aging client invoices.' },
        { id: 'o5', task: 'Review and approve finalized monthly payroll before the bank disbursement file is generated.' },
      ],
      sopSteps: [
        { step: '1. Morning Inspection', desc: 'Open Owner Dashboard to review today’s on-site head count, bench reserve, and overdue collections.' },
        { step: '2. Quotation Sanction', desc: 'Verify that worker billing rate covers gross wage + statutory employer costs (PF, ESIC, Bonus, Admin, Margin).' },
        { step: '3. Month-End Gatekeeping', desc: 'Verify the Month-End Wizard checklist before giving final lock approval for salary disbursement.' },
      ],
      quickCheatSheet: {
        en: [
          'Rule Confirmations: Go to Settings > Rules Center to verify PF ceiling ₹15,000, ESIC ₹21,000.',
          'Invoice Approval: Review draft invoices generated from client-certified muster before dispatch.',
          'Disbursement: Download bank file only after all HR & Accountant checklist items are green.',
          'Emergency Lock: Put system in maintenance mode anytime under System Operations & Health.'
        ]
      }
    },
    ACCOUNTANT: {
      title: 'Senior Accountant & Billing Officer',
      badge: 'Finance & Compliance',
      icon: DollarSign,
      summary: 'Responsible for attendance-driven invoicing, TDS ledgers, partial payment reconciliations, and statutory wage registers.',
      firstTasks: [
        { id: 'a1', task: 'Import opening invoice balances and customer TDS deduction rates in Data Import Kit.' },
        { id: 'a2', task: 'Verify client-certified days and approved overtime hours per PO line before generating invoices.' },
        { id: 'a3', task: 'Run Parallel-Run Reconciliation against client Excel sheets to ensure 100% calculation match.' },
        { id: 'a4', task: 'Record customer payment receipts with accurate TDS Section 194C withholding deductions.' },
        { id: 'a5', task: 'Generate Client Audit Packs (Invoice PDF, Annexure, Wage Register, PF/ESIC Challans).' },
      ],
      sopSteps: [
        { step: '1. Certified Muster Ingestion', desc: 'Pull client-certified attendance days into the Invoicing module; fallback to company muster only if approved.' },
        { step: '2. Invoice Generation', desc: 'Generate GST-compliant tax invoices with linked annexures showing worker, days, OT rate, and client penalties.' },
        { step: '3. TDS & Reconciliation', desc: 'Apply client 194C rates (1% or 2%) and log reason for any short payments or advance adjustments.' },
      ],
      quickCheatSheet: {
        en: [
          'Invoicing Formula: (Certified Days × Shift Rate) + (Approved OT × OT Multiplier) - Penalties + GST.',
          'TDS Accounting: Record TDS on gross bill value; invoice balance reflects net receivable ledger.',
          'Parallel Test: Run parallel sheet upload on month-end to diagnose wage/tax variance.',
          'Bank File Revert: If bank returns a bounce file, use "Mark Bounce & Re-pay" on specific workers.'
        ]
      }
    },
    HR: {
      title: 'HR & Operations Manager',
      badge: 'Workforce Administration',
      icon: Users,
      summary: 'Manages worker master records, gate passes, site deployments, absent replacements, and attendance muster locking.',
      firstTasks: [
        { id: 'h1', task: 'Import active worker rosters, bank details, and opening leave balances via Data Import Kit.' },
        { id: 'h2', task: 'Review Absent-Today Desk each morning at 09:30 AM to deploy bench replacements to deficit sites.' },
        { id: 'h3', task: 'Approve or reject leave requests to automatically update muster status (Paid/Unpaid).' },
        { id: 'h4', task: 'Lock monthly attendance muster after resolving supervisor mismatches and overtime claims.' },
        { id: 'h5', task: 'Process Full & Final (F&F) offboarding settlements with auto-calculated pending days and asset recovery.' },
      ],
      sopSteps: [
        { step: '1. Daily Absent Resolution', desc: 'Check Absent-Today Desk for red deficit sites; tap 1-click replacement to dispatch bench staff.' },
        { step: '2. Overtime Verification', desc: 'Audit shift overtime entries against site supervisor notes before locking payroll.' },
        { step: '3. Muster Locking', desc: 'Follow Month-End Wizard blockers: resolve leaves, certify client days, and execute lock.' },
      ],
      quickCheatSheet: {
        en: [
          'Worker Onboarding: Aadhaar, Bank Passbook, and ESIC nomination are mandatory before site deployment.',
          'Absent Desk: Bench workers within 15km of the factory get priority for urgent replacements.',
          'Muster Lock: Once locked, shift records cannot be modified without Owner override credential.',
          'Settlements: Gratuity applies after 5 continuous years of deployment service.'
        ]
      }
    },
    SUPERVISOR: {
      title: 'Site In-charge & Shift Supervisor',
      badge: 'Ground Operations',
      icon: HardHat,
      summary: 'Performs rapid mobile attendance marking, numeric OT verification, and offline synchronization at factory gates.',
      firstTasks: [
        { id: 's1', task: 'Log in on mobile device and install the Sonali ERP Progressive Web App (PWA) to home screen.' },
        { id: 's2', task: 'Review allocated site worker roster and ensure all workers have valid gate pass badges.' },
        { id: 's3', task: 'Mark shift attendance within first 15 minutes of shift start using rapid status buttons (P, A, H).' },
        { id: 's4', task: 'Enter verified overtime hours via numeric keypad at shift completion.' },
        { id: 's5', task: 'If factory has poor mobile network, work offline; tap Sync Queue once mobile signal is restored.' },
      ],
      sopSteps: [
        { step: '1. हजेरी नोंदवणे (Attendance)', desc: 'कामगार कार्डवर "हजर (P)" किंवा "गैरहजर (A)" बटण दाबा. पूर्ण शिफ्ट १ मिनिटात पूर्ण करा.' },
        { step: '2. ओव्हरटाईम नोंद (Overtime)', desc: 'शिफ्ट संपल्यावर कामगाराने केलेल्या जादा कामाचे तास (OT Hours) न्यूमेरिक पॅडवर टाईप करा.' },
        { step: '3. ऑफलाइन सिंक (Offline Sync)', desc: 'नेटवर्क नसताना काम करा. नेटवर्क आल्यावर हिरवे "Sync Now" बटण दाबा.' },
      ],
      quickCheatSheet: {
        en: [
          'Quick Mark: Green (Present), Red (Absent), Yellow (Half Day), Blue (Weekly Off).',
          'OT Recording: Only enter approved OT hours. Supervisor notes are required for OT > 2 hours.',
          'Offline Mode: The yellow offline bar indicates local caching. Do not clear browser cache.',
          'Replacement: Contact HR desk immediately if site shortfall exceeds 2 workers.'
        ],
        mr: [
          'दैनिक हजेरी: कामगार यादीत हिरवे (हजर), लाल (गैरहजर), पिवळे (अर्धा दिवस) बटण दाबा.',
          'ओव्हरटाईम (OT): शिफ्ट संपल्यावर जादा कामाचे तास टाईप करा. २ तासांपेक्षा जास्त कामासाठी नोंद आवश्यक.',
          'ऑफलाइन काम: फॅक्टरीत इंटरनेट नसले तरी काम सुरू ठेवा. इंटरनेट आल्यावर "Sync" बटण दाबा.',
          'बदली कामगार: २ पेक्षा जास्त कामगार गैरहजर असल्यास तातडीने HR डेस्कशी फोनवर संपर्क करा.'
        ],
        hi: [
          'दैनिक उपस्थिति: वर्कर कार्ड पर हरा (उपस्थित), लाल (अनुपस्थित), पीला (आधा दिन) बटन दबाएं।',
          'ओवरटाइम (OT): शिफ्ट खत्म होने पर अतिरिक्त काम के घंटे दर्ज करें। 2 घंटे से अधिक के लिए कारण लिखें।',
          'ऑफ़लाइन मोड: फैक्ट्री में इंटरनेट न होने पर भी काम चालू रखें। सिग्नल आने पर "Sync" दबाएं।',
          'बदली वर्कर: 2 से अधिक वर्कर अनुपस्थित होने पर तुरंत HR डेस्क से संपर्क करें।'
        ]
      }
    }
  };

  const activeGuide = ROLE_GUIDES[selectedRole];

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-white/10 text-white shadow-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            <BookOpen className="w-3.5 h-3.5" />
            Standard Operating Procedures (SOP) & In-App Manual
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">Training, Roles & Contextual Help Hub</h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Operational guidebooks, first-day action checklists, and printable one-page cheat sheets formatted in English, Marathi, and Hindi for field supervisors.
          </p>
        </div>

        <button
          onClick={handlePrint}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition-all shadow-sm cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4 text-emerald-400" />
          Print / PDF Cheat Sheet
        </button>
      </div>

      {/* Role Navigation Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(ROLE_GUIDES).map(([roleKey, g]) => {
          const Icon = g.icon;
          const isSelected = selectedRole === roleKey;
          return (
            <button
              key={roleKey}
              onClick={() => setSelectedRole(roleKey)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-white shadow-lg border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                  : 'bg-white/60 hover:bg-white/90 border-slate-200 text-slate-600'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className={`p-2 rounded-xl ${isSelected ? 'bg-[var(--color-primary)] text-white' : 'bg-slate-100 text-slate-700'}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {roleKey}
                </span>
              </div>
              <div className="mt-3">
                <div className="font-bold text-slate-900 text-sm">{g.title.split('&')[0]}</div>
                <div className="text-[11px] text-slate-500 font-medium">{g.badge}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Role Guide Card */}
      <div className="bg-white/80 backdrop-blur-xl border border-white/80 rounded-3xl p-6 shadow-sm space-y-6">
        
        {/* Role Overview */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">{activeGuide.title}</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                {activeGuide.badge}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 max-w-3xl leading-relaxed">
              {activeGuide.summary}
            </p>
          </div>
        </div>

        {/* What to Do First Checklist */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[var(--color-primary)]" />
            <h3 className="font-extrabold text-sm text-slate-900">What To Do First (Onboarding Checklist)</h3>
          </div>
          <div className="grid grid-cols-1 gap-2.5">
            {activeGuide.firstTasks.map((item) => {
              const isDone = !!checkedItems[item.id];
              return (
                <div
                  key={item.id}
                  onClick={() => toggleCheck(item.id)}
                  className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isDone
                      ? 'bg-emerald-50/70 border-emerald-200 text-slate-500 line-through'
                      : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    {isDone ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span className="text-xs font-semibold">{item.task}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Standard Operating Procedures (SOP) */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
            <h3 className="font-extrabold text-sm text-slate-900">Standard Operating Procedures (SOP)</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeGuide.sopSteps.map((s, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-1.5">
                <div className="font-bold text-slate-900 text-xs">{s.step}</div>
                <div className="text-[11px] text-slate-600 leading-relaxed">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Printable One-Page Cheat Sheet */}
        <div className="mt-8 p-6 rounded-3xl bg-slate-900 text-white space-y-4 print:p-0 print:bg-white print:text-black">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-white/10 print:border-black">
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400 print:text-black">
                Printable 1-Page Field Cheat Sheet
              </div>
              <div className="text-base font-bold text-white print:text-black">
                {activeGuide.title} — Quick Reference Card
              </div>
            </div>

            {selectedRole === 'SUPERVISOR' && (
              <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1 text-xs print:hidden">
                <button
                  onClick={() => setCheatSheetLang('EN')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${cheatSheetLang === 'EN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300'}`}
                >
                  English
                </button>
                <button
                  onClick={() => setCheatSheetLang('MR')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${cheatSheetLang === 'MR' ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-xs' : 'text-slate-300'}`}
                >
                  मराठी
                </button>
                <button
                  onClick={() => setCheatSheetLang('HI')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${cheatSheetLang === 'HI' ? 'bg-emerald-500 text-slate-950 font-extrabold shadow-xs' : 'text-slate-300'}`}
                >
                  हिंदी
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs leading-relaxed">
            {selectedRole === 'SUPERVISOR' && cheatSheetLang === 'MR' && (
              activeGuide.quickCheatSheet.mr.map((line, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 print:border-black print:text-black space-y-1">
                  <span className="font-bold text-emerald-400 print:text-black">नियमावली #{idx + 1}: </span>
                  <span className="text-slate-200 print:text-black">{line}</span>
                </div>
              ))
            )}

            {selectedRole === 'SUPERVISOR' && cheatSheetLang === 'HI' && (
              activeGuide.quickCheatSheet.hi.map((line, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 print:border-black print:text-black space-y-1">
                  <span className="font-bold text-emerald-400 print:text-black">निर्देश #{idx + 1}: </span>
                  <span className="text-slate-200 print:text-black">{line}</span>
                </div>
              ))
            )}

            {(selectedRole !== 'SUPERVISOR' || cheatSheetLang === 'EN') && (
              activeGuide.quickCheatSheet.en.map((line, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white/5 border border-white/10 print:border-black print:text-black space-y-1">
                  <span className="font-bold text-emerald-400 print:text-black">Rule #{idx + 1}: </span>
                  <span className="text-slate-200 print:text-black">{line}</span>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 text-[10px] text-slate-400 print:text-black flex justify-between items-center border-t border-white/10 print:border-black">
            <span>Sonali Enterprises ERP v2.4 • Maharashtra Industrial Compliance Standard</span>
            <span>Helpline: +91 98220 00000 | ops@sonalienterprises.com</span>
          </div>
        </div>

      </div>

    </div>
  );
}
