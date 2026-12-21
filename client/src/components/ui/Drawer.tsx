import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DrawerProps {
  onClose: () => void;
  label: string;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  footerHint?: string;
  onSaveShortcut?: () => void;
  children: ReactNode;
}

export default function Drawer({
  onClose,
  label,
  headerExtra,
  footer,
  footerHint = 'Tip: press Cmd/Ctrl+Enter to save, Esc to close',
  onSaveShortcut,
  children,
}: DrawerProps) {
  const titleId = useId();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Capture focus once on mount and restore it only on unmount. Keeping this
  // separate from the keydown effect ensures re-renders (e.g. typing inside a
  // drawer form, which recreates onSaveShortcut) never steal focus back out.
  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    return () => {
      returnFocusRef.current?.focus();
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && onSaveShortcut) {
        e.preventDefault();
        onSaveShortcut();
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [onClose, onSaveShortcut]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-surface border-l border-border shadow-2xl flex flex-col animate-slide-in-right"
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              id={titleId}
              className="text-xs font-semibold uppercase tracking-wider text-text-muted"
            >
              {label}
            </span>
            {headerExtra}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details panel"
            className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
          >
            <X size={15} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">{children}</div>

        {footer ? (
          <div className="border-t border-border bg-sidebar/60 shrink-0">
            <div className="px-5 py-3.5 flex items-center justify-between gap-3">{footer}</div>
            {footerHint ? (
              <div className="px-5 pb-2.5 -mt-1.5 text-right text-xs text-text-muted">
                {footerHint}
              </div>
            ) : null}
          </div>
        ) : null}
      </aside>
    </div>,
    document.body,
  );
}
