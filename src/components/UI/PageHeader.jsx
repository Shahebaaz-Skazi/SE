import React from 'react';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <div>
        <h1 className="text-[26px] font-bold text-[var(--color-text-main)] tracking-tight leading-tight">{title}</h1>
        {subtitle && <p className="text-[13px] text-[var(--color-text-muted)] mt-1 font-medium">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}

export default PageHeader;
