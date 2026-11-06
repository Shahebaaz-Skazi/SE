import React from 'react';
import { cn } from '../../lib/utils';

export function StatusPill({ status = 'neutral', children, label, size = 'md', className }) {
  const content = children ?? label;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full font-bold transition-all shadow-xs",
        size === 'sm' ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        {
          'bg-sky-500/15 text-sky-800 border border-sky-300/60 shadow-sky-500/5': status === 'info',
          'bg-amber-500/15 text-amber-900 border border-amber-300/60 shadow-amber-500/5': status === 'warning',
          'bg-emerald-500/15 text-emerald-900 border border-emerald-300/60 shadow-emerald-500/5': status === 'success',
          'bg-rose-500/15 text-rose-800 border border-rose-300/60 shadow-rose-500/5': status === 'danger',
          'bg-slate-500/10 text-slate-700 border border-slate-300/60 shadow-slate-500/5': status === 'neutral',
          'bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/25': status === 'accent',
        },
        className
      )}
    >
      {content}
    </span>
  );
}

export default StatusPill;
