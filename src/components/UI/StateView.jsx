import React from 'react';
import { Inbox, AlertCircle, RefreshCw, Loader2 } from 'lucide-react';

export function EmptyState({
  title = 'No records found',
  description = 'There are no items to display at this time.',
  icon: Icon = Inbox,
  action = null,
  className = '',
}) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-[20px] p-8 text-center shadow-[0_4px_20px_rgba(15,23,42,0.04)] my-4 ${className}`}>
      <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">{description}</p>
      {action && <div className="flex justify-center">{action}</div>}
    </div>
  );
}

export function LoadingState({
  label = 'Loading workspace records...',
  className = '',
}) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-[20px] p-12 text-center shadow-[0_4px_20px_rgba(15,23,42,0.04)] my-4 ${className}`}>
      <div className="flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-[var(--color-primary)] animate-spin" />
        <span className="text-xs font-bold text-slate-500">{label}</span>
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  error = 'A network or server error occurred while retrieving data.',
  onRetry = null,
  className = '',
}) {
  return (
    <div className={`bg-white border border-rose-200/80 rounded-[20px] p-8 text-center shadow-[0_4px_20px_rgba(15,23,42,0.04)] my-4 ${className}`}>
      <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">{error}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-all cursor-pointer shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Request
        </button>
      )}
    </div>
  );
}
