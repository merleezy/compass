import { createPortal } from 'react-dom';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

export type ToastVariant = 'error' | 'success';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

const variantStyles: Record<
  ToastVariant,
  { border: string; icon: typeof CircleAlert; iconColor: string }
> = {
  error: { border: 'border-l-error', icon: CircleAlert, iconColor: 'text-error' },
  success: { border: 'border-l-primary', icon: CircleCheck, iconColor: 'text-primary-light' },
};

export default function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return createPortal(
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2
                 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map(({ id, message, variant }) => {
        const { border, icon: Icon, iconColor } = variantStyles[variant];
        return (
          <div
            key={id}
            role="status"
            className={`pointer-events-auto flex items-center gap-3 px-3.5 py-2.5
                        rounded-lg border border-border border-l-[3px] ${border}
                        bg-surface shadow-2xl animate-toast-in`}
          >
            <Icon size={16} className={`${iconColor} shrink-0`} />
            <p className="flex-1 text-xs font-medium text-text leading-snug">{message}</p>
            <button
              type="button"
              onClick={() => onDismiss(id)}
              aria-label="Dismiss notification"
              className="shrink-0 p-1 rounded text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
