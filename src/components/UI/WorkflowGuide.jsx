import React from 'react';
import { ArrowRight, CircleHelp, Route } from 'lucide-react';

export default function WorkflowGuide({ title = 'Start here', description, steps = [], onNavigate, allowedTabs = [] }) {
  const visibleSteps = allowedTabs.length ? steps.filter((step) => allowedTabs.includes(step.tab)) : steps;
  if (!visibleSteps.length) return null;

  return (
    <section className="rounded-2xl border border-slate-300 bg-slate-50/80 p-3 shadow-2xs sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-emerald-700"><Route className="h-3.5 w-3.5" /> {title}</p>
          {description && <p className="mt-1 text-xs font-medium text-slate-600">{description}</p>}
        </div>
        <span className="inline-flex w-fit items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-500"><CircleHelp className="h-3 w-3" /> Choose the next step</span>
      </div>
      <div className="mt-3 grid gap-2 lg:grid-cols-3">
        {visibleSteps.map((step) => (
          <button
            key={step.label}
            type="button"
            onClick={() => onNavigate(step.page, step.tab)}
            className="group rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-emerald-300 hover:shadow-xs"
          >
            <span className="block text-xs font-extrabold text-slate-900">{step.label}</span>
            <span className="mt-1 block text-[11px] font-medium leading-4 text-slate-500">{step.detail}</span>
            <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">Open this step <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" /></span>
          </button>
        ))}
      </div>
    </section>
  );
}
