import React, { useId } from 'react';
import { AlertCircle, HelpCircle } from 'lucide-react';

export function FormField({
  label,
  required = false,
  tooltip = null,
  error = null,
  helper = null,
  className = '',
  children
}) {
  const generatedId = useId();
  const controlId = React.isValidElement(children) ? (children.props.id || generatedId) : generatedId;

  return (
    <div className={`space-y-1.5 w-full ${className}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label htmlFor={controlId} className="block text-xs font-bold text-slate-700">
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
          {tooltip && (
            <span className="text-[11px] text-slate-400 cursor-help" title={typeof tooltip === 'string' ? tooltip : undefined}>
              <HelpCircle className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      )}

      <div className="relative">
        {React.isValidElement(children) ? React.cloneElement(children, { id: controlId }) : children}
      </div>

      {error ? (
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-600 mt-1 animate-in fade-in duration-150">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : helper ? (
        <p className="text-[11px] text-slate-400 font-medium mt-0.5 leading-snug">
          {helper}
        </p>
      ) : null}
    </div>
  );
}

export default FormField;
