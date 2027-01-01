import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { subscribeToToasts, type Toast } from '@/shared/lib/toast/toast';

const icons = { success: CheckCircle2, warning: AlertTriangle, destructive: AlertTriangle, default: Info } as const;

export function Toasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Stable identities so the subscription effect below runs once: recreating
  // these per render would resubscribe on every render and restart/duplicate
  // the auto-dismiss timers.
  const dismiss = useCallback((id: string) => {
    clearTimeout(timers.current[id]);
    delete timers.current[id];
    setToasts((items) => items.filter((item) => item.id !== id));
  }, []);

  const schedule = useCallback((toast: Toast) => {
    const id = toast.id || '';
    clearTimeout(timers.current[id]);
    if ((toast.duration ?? 0) > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), toast.duration);
    }
  }, [dismiss]);

  useEffect(() => {
    return subscribeToToasts((toast) => {
      const id = toast.id || Math.random().toString(36).slice(2);
      const next = { ...toast, id };
      setToasts((items) => {
        const existing = items.some((item) => item.id === id);
        return existing ? items.map((item) => item.id === id ? next : item) : [...items.slice(-2), next];
      });
      schedule(next);
    });
  }, [schedule]);

  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  if (!toasts.length) return null;
  return <div className="fixed bottom-4 right-4 z-admin-toast grid w-full max-w-sm gap-2 max-sm:bottom-4 max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2" aria-live="polite">
    {toasts.map((toast) => {
      const variant = toast.variant || 'default';
      const Icon = icons[variant] || Info;
      const tone = variant === 'success' ? 'border-admin-success/30 bg-admin-success-bg text-admin-success' : variant === 'warning' ? 'border-admin-warning/30 bg-admin-warning-bg text-admin-warning' : variant === 'destructive' ? 'border-admin-danger/30 bg-admin-danger-bg text-admin-danger' : 'border-admin-info/30 bg-admin-info-bg text-admin-info';
      return <div key={toast.id} role={variant === 'destructive' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded-admin-panel border p-3 text-sm ${tone}`} onMouseEnter={() => clearTimeout(timers.current[toast.id || ''])} onMouseLeave={() => schedule(toast)}>
        <Icon size={16} className="mt-0.5 shrink-0" aria-hidden="true" /><div className="min-w-0 flex-1"><p className="font-medium">{toast.title}</p>{toast.description && <p className="mt-1 text-current/80">{toast.description}</p>}</div><button type="button" aria-label="Dismiss notification" onClick={() => dismiss(toast.id || '')} className="grid h-6 w-6 shrink-0 place-items-center rounded-admin-control hover:bg-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"><X size={14} /></button>
      </div>;
    })}
  </div>;
}
