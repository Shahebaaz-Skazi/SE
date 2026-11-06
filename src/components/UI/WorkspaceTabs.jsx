import React from 'react';

export function WorkspaceTabs({
  title = 'Workspace sections',
  description,
  items,
  value,
  onChange,
  className = '',
}) {
  return (
    <section className={`rounded-[22px] border border-slate-200/80 bg-white p-3 shadow-[0_8px_28px_rgba(15,23,42,0.045)] ${className}`}>
      {(title || description) && (
        <div className="flex flex-col gap-1 px-2 pb-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            {title && <div className="text-sm font-extrabold text-slate-900">{title}</div>}
            {description && <p className="mt-0.5 text-xs font-medium text-slate-500">{description}</p>}
          </div>
          <div className="text-[11px] font-bold text-emerald-700">{items.length} focused views</div>
        </div>
      )}

      <div className={`grid gap-2 ${items.length <= 2 ? 'sm:grid-cols-2' : items.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 xl:grid-cols-4'}`} role="tablist" aria-label={title || 'Workspace sections'}>
        {items.map(({ value: itemValue, label, description: itemDescription, icon: Icon, badge, disabled }) => {
          const isActive = itemValue === value;
          return (
            <button
              key={itemValue}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={disabled}
              onClick={() => !disabled && onChange(itemValue)}
              className={`group relative rounded-2xl border p-3 text-left transition-all ${
                isActive
                  ? 'border-emerald-700 bg-emerald-700 text-white shadow-md shadow-emerald-900/15'
                  : disabled
                    ? 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400 opacity-70'
                    : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-emerald-200 hover:bg-emerald-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                {Icon && (
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${isActive ? 'bg-white/15 text-white' : 'bg-white text-emerald-700 shadow-xs'}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                )}
                {badge && <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${isActive ? 'bg-white/15 text-white' : 'bg-white text-slate-500'}`}>{badge}</span>}
              </div>
              <span className="mt-3 block text-xs font-extrabold leading-tight">{label}</span>
              {itemDescription && <span className={`mt-1 block text-[10px] font-medium ${isActive ? 'text-emerald-100' : 'text-slate-500'}`}>{itemDescription}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}

export default WorkspaceTabs;
