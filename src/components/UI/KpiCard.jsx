import React from 'react';
import { cn } from '../../lib/utils';
import { ArrowUpRight, ArrowDownRight, ArrowRight, Lock } from 'lucide-react';

export function KpiCard({
  label,
  value,
  delta,
  trend = 'neutral',
  variant = 'default',
  icon,
  locked = false,
  onClick,
  className,
}) {
  if (locked) {
    return (
      <div 
        onClick={onClick}
        className={cn(
          "bg-white rounded-[22px] p-5 border border-slate-200/80 shadow-xs relative overflow-hidden h-[148px] flex flex-col justify-between cursor-pointer",
          className
        )}
      >
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
          <Lock className="w-5 h-5 text-amber-500" />
        </div>
      </div>
    );
  }

  const isDark = variant === 'hero' || variant === 'dark';

  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-[22px] p-5 relative overflow-hidden flex flex-col justify-between min-h-[148px] transition-all duration-200",
        onClick && "cursor-pointer hover:-translate-y-0.5",
        isDark
          ? "text-white border border-white/20 shadow-sm"
          : "bg-white border border-slate-200/80 shadow-xs hover:shadow-sm",
        className
      )}
      style={isDark ? { backgroundColor: 'var(--color-primary)' } : {}}
    >
      {/* Top Header: Label + Circular Arrow Icon */}
      <div className="flex justify-between items-center gap-2 min-w-0">
        <p className={cn(
          "text-xs font-bold tracking-tight truncate flex-1 min-w-0",
          isDark ? "text-white/85" : "text-slate-500"
        )} title={label}>
          {label}
        </p>

        {icon ? (
          <div className={cn(
            "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-transform",
            isDark
              ? "bg-white/15 text-white"
              : "bg-slate-50 border border-slate-200/60 text-slate-500"
          )}>
            {icon}
          </div>
        ) : (
          <div className={cn(
            "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold",
            isDark
              ? "bg-white/15 text-white"
              : "bg-slate-50 border border-slate-200/60 text-slate-500"
          )}>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </div>
        )}
      </div>

      {/* Middle: Big Value */}
      <div className="my-2 min-w-0">
        <div className={cn(
          "text-2xl lg:text-[28px] font-black tracking-tight tabular-nums leading-none truncate",
          isDark ? "text-white" : "text-slate-900"
        )} title={typeof value === 'string' ? value : undefined}>
          {value}
        </div>
      </div>

      {/* Bottom: Context Pill Badge */}
      {delta && (
        <div className="flex items-center min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-tight max-w-full truncate shadow-2xs",
              isDark
                ? "bg-white/20 text-white border border-white/30"
                : trend === 'up'
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                : trend === 'down'
                ? "bg-rose-50 text-rose-700 border border-rose-200/70"
                : trend === 'warning'
                ? "bg-amber-50 text-amber-700 border border-amber-200/70"
                : "bg-slate-100 text-slate-600 border border-slate-200/70"
            )}
            title={typeof delta === 'string' ? delta : undefined}
          >
            {trend === 'up' ? <ArrowUpRight className="w-3 h-3 flex-shrink-0" /> :
             trend === 'down' ? <ArrowDownRight className="w-3 h-3 flex-shrink-0" /> : null}
            <span className="truncate">{delta}</span>
          </span>
        </div>
      )}
    </div>
  );
}

export default KpiCard;
