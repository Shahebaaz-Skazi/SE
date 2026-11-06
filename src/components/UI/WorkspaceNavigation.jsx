import React from 'react';

export default function WorkspaceNavigation({ title, description, tabs, value, onChange }) {
  return (
    <section className="border-b border-slate-200 pb-3">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-black tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-0.5 text-xs font-medium text-slate-500">{description}</p>}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{tabs.length} available</span>
      </div>
      <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist" aria-label={`${title} navigation`}>
        {tabs.map(({ label, value: tabValue, icon: Icon }) => {
          const active = value === tabValue;
          return (
            <button
              key={tabValue}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tabValue)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${active ? 'bg-white text-emerald-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white hover:text-slate-900'}`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" />}
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
