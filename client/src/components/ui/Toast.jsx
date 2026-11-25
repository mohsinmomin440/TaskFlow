import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';

const STYLES = {
  success: {
    border: 'border-[#22C55E]/40',
    icon: <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />,
  },
  error: {
    border: 'border-[#EF4444]/40',
    icon: <AlertCircle className="h-4 w-4 text-[#F87171]" />,
  },
  info: {
    border: 'border-[#8B7CFF]/40',
    icon: <Info className="h-4 w-4 text-[#8B7CFF]" />,
  },
};

export default function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.variant] || STYLES.info;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-start gap-3 rounded-xl bg-[#1D2230] border p-3.5 shadow-card',
              style.border
            )}
          >
            <div className="mt-0.5 shrink-0">{style.icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#F5F6FA]">{toast.title}</p>
              {toast.message && <p className="text-xs text-[#9299AA] mt-0.5">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#9299AA] hover:text-[#F5F6FA]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
