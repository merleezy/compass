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

// Per-variant presentation. Borrowing the border-l-4 accent from TaskItem
// keeps toasts reading as part of the same card language.
const variantStyles: Record<ToastVariant, { border: string; icon: typeof CircleAlert; iconColor: string }> = {
  error: { border: 'border-error', icon: CircleAlert, iconColor: 'text-error' },
  success: { border: 'border-primary', icon: CircleCheck, iconColor: 'text-primary' },
};

// Purely presentational: it renders whatever it's handed and reports dismissals
// upward. All the timing and queue logic lives in ToastProvider.
export default function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) return null;

  return createPortal(
    <div
      // polite (not assertive) so a screen reader finishes the current
      // sentence before announcing - these are never urgent enough to interrupt.
      aria-live="polite"
      className="fixed bottom-6 right-6 z-[60] flex flex-col gap-3
                 w-[calc(100vw-3rem)] max-w-sm pointer-events-none"
    >
      {toasts.map(({ id, message, variant }) => {
        const { border, icon: Icon, iconColor } = variantStyles[variant];
        return (
          <div
            key={id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 px-4 py-3
                        rounded-lg border-l-4 ${border}
                        bg-surface shadow-lg animate-toast-in`}
          >
            <Icon size={18} className={`${iconColor} shrink-0 mt-0.5`} />
            <p className="flex-1 text-sm font-body text-text leading-snug">{message}</p>
            <button
              onClick={() => onDismiss(id)}
              aria-label="Dismiss notification"
              className="shrink-0 text-text-muted hover:text-text transition-colors mt-0.5"
            >
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>,
    document.body,
  );
}
