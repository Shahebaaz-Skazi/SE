import React from 'react';
import { cn } from '../../lib/utils';

export function Tabs({ tabs = [], activeTab, onChange, className }) {
  return (
    <div role="tablist" className={cn("inline-flex items-center p-1.5 rounded-[20px] bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] gap-1", className)}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "px-5 py-2.5 text-[13px] font-bold rounded-[14px] transition-all duration-150 select-none cursor-pointer flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]",
              isActive
                ? "bg-slate-100 text-[var(--color-primary)] shadow-xs border border-slate-200/70"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border border-transparent"
            )}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  "px-2 py-0.5 rounded-full text-[10px] font-extrabold",
                  isActive
                    ? "bg-[var(--color-primary)] text-white"
                    : "bg-slate-200/80 text-slate-700"
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
