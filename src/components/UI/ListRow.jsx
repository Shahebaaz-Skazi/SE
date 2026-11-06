import React from 'react';
import { cn } from '../../lib/utils';

export function ListRow({ icon, title, subtitle, right, onClick, className }) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center justify-between p-3.5 rounded-[16px] transition-all border border-transparent",
        onClick ? "cursor-pointer hover:bg-slate-50 hover:border-slate-200" : "",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-10 h-10 rounded-2xl bg-slate-100 border border-slate-200 flex flex-shrink-0 items-center justify-center text-[var(--color-primary)] shadow-xs">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <p className="font-bold text-[14px] text-[var(--color-text-main)] truncate">{title}</p>
          {subtitle && <p className="text-[12px] text-[var(--color-text-muted)] truncate">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="flex-shrink-0 ml-4">{right}</div>}
    </div>
  );
}

export default ListRow;
