import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = 'toast-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const newToast = { id, message, type };

    setToasts(prev => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, duration);
    }
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const success = useCallback((msg, duration) => addToast(msg, 'success', duration), [addToast]);
  const error = useCallback((msg, duration) => addToast(msg, 'error', duration), [addToast]);
  const info = useCallback((msg, duration) => addToast(msg, 'info', duration), [addToast]);
  const warning = useCallback((msg, duration) => addToast(msg, 'warning', duration), [addToast]);

  const showToast = useCallback((opts) => {
    if (!opts) return;
    if (typeof opts === 'string') {
      return addToast(opts, 'info');
    }
    const msg = opts.title ? `${opts.title}: ${opts.message || ''}` : (opts.message || '');
    const type = opts.type || 'info';
    return addToast(msg, type);
  }, [addToast]);

  // Expose global window.toast and safe non-blocking alert override
  useEffect(() => {
    window.toast = {
      success,
      error,
      info,
      warning,
      showToast,
    };

    // Override browser blocking alert with modern toast
    const originalAlert = window.alert;
    window.alert = (msg) => {
      if (typeof msg === 'string' && (msg.toLowerCase().includes('error') || msg.toLowerCase().includes('failed') || msg.toLowerCase().includes('required') || msg.toLowerCase().includes('invalid'))) {
        error(String(msg));
      } else {
        info(String(msg));
      }
    };

    return () => {
      window.alert = originalAlert;
    };
  }, [success, error, info, warning, showToast]);

  return (
    <ToastContext.Provider value={{ addToast, removeToast, success, error, info, warning, showToast }}>
      {children}
      {/* Toast Notification Container */}
      <div
        className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none"
        aria-live="polite"
      >
        {toasts.map(t => {
          let bg = 'bg-slate-900 text-white border-slate-800';
          let icon = <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />;

          if (t.type === 'success') {
            bg = 'bg-emerald-950 text-emerald-100 border-emerald-800';
            icon = <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />;
          } else if (t.type === 'error') {
            bg = 'bg-rose-950 text-rose-100 border-rose-800';
            icon = <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />;
          } else if (t.type === 'warning') {
            bg = 'bg-amber-950 text-amber-100 border-amber-800';
            icon = <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />;
          }

          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl shadow-xl border backdrop-blur-md transition-all duration-300 animate-in slide-in-from-bottom-2 ${bg}`}
            >
              <div className="pt-0.5">{icon}</div>
              <div className="flex-1 text-xs font-medium leading-relaxed break-words">
                {t.message}
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-white/60 hover:text-white p-0.5 rounded-lg transition-colors cursor-pointer flex-shrink-0"
                aria-label="Close notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: (msg) => window.toast?.success ? window.toast.success(msg) : console.log('[Toast success]', msg),
      error: (msg) => window.toast?.error ? window.toast.error(msg) : console.error('[Toast error]', msg),
      info: (msg) => window.toast?.info ? window.toast.info(msg) : console.info('[Toast info]', msg),
      warning: (msg) => window.toast?.warning ? window.toast.warning(msg) : console.warn('[Toast warning]', msg),
      showToast: (opts) => window.toast?.showToast ? window.toast.showToast(opts) : console.log('[Toast showToast]', opts),
    };
  }
  return ctx;
}

export default useToast;
