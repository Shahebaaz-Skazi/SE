import React from 'react';
import { cn } from '../../lib/utils';

export function SegmentedControl({ options = [], value, onChange, className }) {
  return (
    <div
      role="tablist"
      aria-label="Workspace sections"
      className={cn("inline-flex p-1 bg-slate-100/80 rounded-full border border-slate-200/70 gap-1 w-fit", className)}
    >
      {options.map((opt) => {
        const isActive = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={`workspace-panel-${opt.value}`}
            onClick={() => onChange(opt.value)}
            className={cn(
              "px-3.5 py-1.5 text-xs font-bold rounded-full transition-all duration-150 select-none cursor-pointer flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]",
              isActive
                ? "text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-white/60"
            )}
            style={isActive ? { backgroundColor: 'var(--color-primary)' } : {}}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-black",
                isActive ? "bg-white/20 text-white" : "bg-slate-200 text-slate-700"
              )}>
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
