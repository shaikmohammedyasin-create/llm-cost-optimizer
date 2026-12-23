import { CheckIcon, CloseIcon } from './Icons';
import type { ToastMessage } from '../../types';

interface ToastRegionProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, onDismiss }: ToastRegionProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 no-print"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'success'
            ? 'border-accent-border bg-surface text-foreground'
            : toast.tone === 'error'
              ? 'border-danger-border bg-danger-bg text-danger-text'
              : 'border-border-strong bg-surface text-foreground';
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm card-shadow ${toneClasses}`}
          >
            <div className="flex items-start gap-2.5">
              {toast.tone === 'success' ? (
                <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" />
              ) : null}
              <p className="leading-snug">{toast.text}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted hover:text-foreground hover:bg-surface-subtle cursor-pointer"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
