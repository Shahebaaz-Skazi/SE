import React from 'react';
import { ArrowRight, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import StatusPill from './StatusPill';

/**
 * ContextActionHeader: Standardized usability banner answering the 3 core questions:
 * 1. Where am I? (title, role badge, plain-language description)
 * 2. What needs my attention? (attentionCount, alertText, severity)
 * 3. What should I do next? (primaryActionLabel, onPrimaryAction)
 */
export function ContextActionHeader({
  title,
  subtitle,
  category = 'Workspace',
  roleBadge,
  attentionCount = 0,
  attentionText,
  attentionSeverity = 'warning', // 'warning' | 'danger' | 'info' | 'success'
  onAttentionClick,
  primaryActionLabel,
  primaryActionIcon,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  children,
}) {
  // Strip duplicate leading count number if attentionText starts with it
  const cleanAttentionText = React.useMemo(() => {
    if (!attentionText) return '';
    if (attentionCount > 0) {
      let text = attentionText.replace(new RegExp(`^${attentionCount}\\s*`), '');
      if (attentionCount === 1) {
        text = text.replace(/items require/i, 'item requires');
      }
      return text;
    }
    return attentionText;
  }, [attentionText, attentionCount]);

  return (
    <div
      className="relative overflow-hidden rounded-[20px] border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] mb-3.5 transition-all"
      style={{ backgroundColor: '#ffffff' }}
    >
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        {/* Question 1: Where am I? */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-[11px] font-black uppercase tracking-wider text-[var(--color-primary)] bg-[var(--color-primary)]/8 px-2.5 py-0.5 rounded-full border border-[var(--color-primary)]/15">
              {category}
            </span>
            {roleBadge && (
              <span className="text-[11px] font-bold text-slate-600 bg-slate-50 px-2.5 py-0.5 rounded-full border border-slate-200 shadow-2xs">
                {roleBadge}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="text-[13px] text-slate-600 font-medium mt-0.5 max-w-2xl leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        {/* Question 2: What needs my attention? & Question 3: What should I do next? */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-shrink-0">
          {/* Question 2: Needs Attention Badge */}
          {attentionText && (
            <button
              type="button"
              onClick={onAttentionClick}
              className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-all shadow-xs ${
                onAttentionClick
                  ? 'cursor-pointer hover:shadow-md active:scale-95'
                  : 'cursor-default'
              } ${
                attentionSeverity === 'danger'
                  ? 'bg-gradient-to-r from-rose-50 via-rose-50/90 to-rose-100/70 border-rose-300 text-rose-950 hover:border-rose-400'
                  : attentionSeverity === 'warning'
                  ? 'bg-gradient-to-r from-amber-50 via-amber-50/90 to-amber-100/70 border-amber-300 text-amber-950 hover:border-amber-400'
                  : attentionSeverity === 'success'
                  ? 'bg-gradient-to-r from-emerald-50 via-emerald-50/90 to-emerald-100/70 border-emerald-300 text-emerald-950 hover:border-emerald-400'
                  : 'bg-gradient-to-r from-sky-50 via-sky-50/90 to-sky-100/70 border-sky-300 text-sky-950 hover:border-sky-400'
              }`}
            >
              {/* Pulsing beacon indicator dot */}
              <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    attentionSeverity === 'danger'
                      ? 'bg-rose-400'
                      : attentionSeverity === 'warning'
                      ? 'bg-amber-400'
                      : attentionSeverity === 'success'
                      ? 'bg-emerald-400'
                      : 'bg-sky-400'
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    attentionSeverity === 'danger'
                      ? 'bg-rose-500'
                      : attentionSeverity === 'warning'
                      ? 'bg-amber-500'
                      : attentionSeverity === 'success'
                      ? 'bg-emerald-500'
                      : 'bg-sky-500'
                  }`}
                />
              </span>

              {/* Solid count badge */}
              {attentionCount > 0 && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-2xs leading-none ${
                    attentionSeverity === 'danger'
                      ? 'bg-rose-600 text-white'
                      : attentionSeverity === 'warning'
                      ? 'bg-amber-600 text-white'
                      : attentionSeverity === 'success'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-sky-600 text-white'
                  }`}
                >
                  {attentionCount}
                </span>
              )}

              {/* Message without duplicate leading number */}
              <span className="font-bold tracking-tight">
                {cleanAttentionText}
              </span>

              {onAttentionClick && (
                <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
              )}
            </button>
          )}

          {/* Question 3: Next Actions */}
          <div className="flex items-center gap-2">
            {secondaryActionLabel && onSecondaryAction && (
              <button
                onClick={onSecondaryAction}
                className="px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer"
              >
                {secondaryActionLabel}
              </button>
            )}

            {primaryActionLabel && onPrimaryAction && (
              <button
                onClick={onPrimaryAction}
                className="px-5 py-2.5 rounded-full bg-[var(--color-primary)] hover:opacity-95 text-white text-xs font-black shadow-md shadow-[var(--color-primary)]/20 hover:shadow-lg hover:scale-[1.01] transition-all flex items-center gap-2 cursor-pointer"
              >
                {primaryActionIcon}
                <span>{primaryActionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {children && <div className="mt-4 pt-3 border-t border-slate-100">{children}</div>}
    </div>
  );
}

export default ContextActionHeader;
