import React from 'react';
import { cn } from '../../lib/utils';

export function Card({ className, padding = 'md', hoverEffect = false, children, style = {}, ...props }) {
  return (
    <div
      className={cn(
        "bg-white rounded-[20px] border border-slate-200/80 shadow-[0_4px_20px_rgba(15,23,42,0.04)] transition-all",
        hoverEffect && "hover:shadow-[0_8px_30px_rgba(15,23,42,0.07)] hover:-translate-y-0.5",
        {
          'p-0': padding === 'none',
          'p-4': padding === 'sm',
          'p-[20px] sm:p-[24px]': padding === 'md',
          'p-8': padding === 'lg',
        },
        className
      )}
      style={{ backgroundColor: '#ffffff', ...style }}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
