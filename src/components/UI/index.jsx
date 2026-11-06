import React from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icons.jsx';

export function Badge({ status }) {
  const map = {
    // Worker & Master
    Active: 'badge-green',
    Inactive: 'badge-gray',
    // Quotation
    Draft: 'badge-gray',
    Sent: 'badge-blue',
    Approved: 'badge-green',
    Rejected: 'badge-red',
    // PO
    Open: 'badge-blue',
    'In Progress': 'badge-yellow',
    Completed: 'badge-green',
    // Invoice
    Paid: 'badge-green',
    Pending: 'badge-yellow',
    Overdue: 'badge-red',
    // Onboarding / Offboarding
    Blocked: 'badge-red',
    Activated: 'badge-green',
  };

  const dots = {
    'badge-green': 'bg-emerald-500',
    'badge-yellow': 'bg-amber-500',
    'badge-red': 'bg-rose-500',
    'badge-blue': 'bg-sky-500',
    'badge-gray': 'bg-slate-400',
  };

  const cls = map[status] || 'badge-gray';
  const dotCls = dots[cls] || 'bg-slate-400';

  return (
    <span className={`badge ${cls} inline-flex items-center gap-1.5`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotCls}`} />
      <span>{status}</span>
    </span>
  );
}

export { Card } from './Card.jsx';
export { Button } from './Button.jsx';
export { KpiCard } from './KpiCard.jsx';
export { StatusPill } from './StatusPill.jsx';
export { SegmentedControl } from './SegmentedControl.jsx';
export { WorkspaceTabs } from './WorkspaceTabs.jsx';
export { Tabs } from './Tabs.jsx';
export { PageHeader } from './PageHeader.jsx';
export { ListRow } from './ListRow.jsx';
export { ThemeChanger, THEME_PRESETS } from './ThemeChanger.jsx';

export function StatCard({ icon, label, value, sub, delay = 0, variant = 'default' }) {
  const isHero = variant === 'hero';

  return (
    <div
      className={`rounded-[20px] p-5 relative overflow-hidden flex flex-col justify-between transition-all duration-300 fade-in ${
        isHero
          ? 'text-white border border-white/40 shadow-[0_12px_36px_rgba(1,39,55,0.25)]'
          : 'bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] hover:shadow-[0_8px_30px_rgba(15,23,42,0.07)] hover:-translate-y-0.5'
      }`}
      style={{
        animationDelay: `${delay * 0.05}s`,
        ...(isHero ? {
          background: 'linear-gradient(135deg, var(--color-primary), var(--color-primary-hover))',
        } : {})
      }}
    >
      <div className="flex items-center justify-between">
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-transform ${
          isHero
            ? 'bg-white/15 text-white backdrop-blur-md'
            : 'bg-slate-50 border border-slate-200 text-slate-700 shadow-xs'
        }`}>
          {icon}
        </div>
        {sub && (
          <span className={`text-[11px] font-semibold tracking-tight ${isHero ? 'text-white/80' : 'text-slate-500'}`}>
            {sub}
          </span>
        )}
      </div>

      <div className="mt-3">
        <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none ${
          isHero ? 'text-white' : 'text-slate-900'
        }`}>
          {value}
        </div>
        <div className={`text-[11px] font-bold tracking-wider uppercase mt-1.5 ${
          isHero ? 'text-white/70' : 'text-slate-400'
        }`}>
          {label}
        </div>
      </div>
    </div>
  );
}

export function Modal({ isOpen, open, onClose, title, children, width = 'max-w-lg', size, footer }) {
  const isVisible = isOpen !== undefined ? isOpen : (open !== undefined ? open : true);

  React.useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && onClose) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  if (!isVisible) return null;

  const modalWidth = size || width;

  return createPortal(
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.target === e.currentTarget && onClose && onClose()}>
      <div
        className={`relative bg-white rounded-[20px] border border-slate-200/80 shadow-[0_20px_50px_rgba(15,23,42,0.12)] w-full ${modalWidth} max-h-[88vh] overflow-hidden flex flex-col`}
      >
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-slate-100 bg-slate-50/60">
          <h2 className="text-[17px] font-bold text-slate-900 tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title || 'dialog'}`}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-white hover:text-slate-700 transition-colors cursor-pointer"
          >
            <Icon name="close" className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {children}
        </div>

        {footer && (
          <div className="p-5 sm:p-6 border-t border-slate-100 bg-slate-50/60 flex justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
    , document.body
  );
}

export function Input({ label, error, helper, ...props }) {
  const generatedId = React.useId();
  const inputId = props.id || generatedId;
  const descriptionId = helper || error ? `${inputId}-description` : undefined;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label htmlFor={inputId} className="text-[12px] font-bold text-slate-700">{label}</label>}
      <input
        id={inputId}
        aria-invalid={Boolean(error)}
        aria-describedby={descriptionId}
        className={`form-input px-3.5 py-2.5 text-xs w-full ${
          error ? 'border-rose-400 focus:ring-rose-200' : ''
        } ${props.className || ''}`}
        {...props}
      />
      {error && <span className="text-[11px] font-bold text-rose-600">⚠ {error}</span>}
      {helper && !error && <span className="text-[11px] text-slate-500 font-medium">{helper}</span>}
    </div>
  );
}

export function Select({ label, error, children, ...props }) {
  const generatedId = React.useId();
  const selectId = props.id || generatedId;
  const descriptionId = error ? `${selectId}-description` : undefined;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && <label htmlFor={selectId} className="text-[12px] font-bold text-slate-700">{label}</label>}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={descriptionId}
        className={`form-input px-3.5 py-2.5 text-xs w-full cursor-pointer ${
          error ? 'border-rose-400 focus:ring-rose-200' : ''
        } ${props.className || ''}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-[11px] font-bold text-rose-600">⚠ {error}</span>}
    </div>
  );
}

export function SectionHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3 pb-4 border-b border-white/60">
      <div>
        <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h1>
        {subtitle && <p className="text-xs text-slate-500 mt-1 font-medium">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, max, color = 'var(--color-primary)' }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="progress-bar bg-white/60 border border-white/80 h-2 rounded-full overflow-hidden shadow-inner">
      <div
        className="progress-fill h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, background: color }}
      />
    </div>
  );
}

export function formatCurrency(n) {
  return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export { ContextActionHeader, default as ContextActionHeaderDefault } from './ContextActionHeader.jsx';
export { ErrorBoundary } from './ErrorBoundary.jsx';
export { DataTable, default as DataTableDefault } from './DataTable.jsx';
export { FormField, default as FormFieldDefault } from './FormField.jsx';
export { EmptyState, LoadingState, ErrorState } from './StateView.jsx';
export { Tooltip, default as TooltipDefault } from './Tooltip.jsx';
