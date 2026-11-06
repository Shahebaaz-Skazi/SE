import React from 'react';
import { cn } from '../../lib/utils';
import { Loader2 } from 'lucide-react';

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-bold transition-all duration-200 focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] select-none rounded-full cursor-pointer",
        {
          'bg-[var(--color-primary)] text-white hover:brightness-110 shadow-[0_4px_16px_var(--color-theme-glow)] border border-transparent': variant === 'primary',
          'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-xs': variant === 'secondary',
          'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/60 border border-transparent': variant === 'tertiary',
          'bg-rose-500 text-white hover:bg-rose-600 shadow-[0_4px_16px_rgba(244,63,94,0.2)] border border-transparent': variant === 'destructive',

          'h-8 px-3.5 text-xs': size === 'sm',
          'h-10 px-5 text-sm': size === 'md',
          'h-11 px-6 text-sm': size === 'lg',
        },
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
      {!loading && icon && <span className="mr-2 -ml-1 flex items-center">{icon}</span>}
      {children}
    </button>
  );
}

export default Button;
