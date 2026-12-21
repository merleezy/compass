import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export default function Modal({
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-md',
}: ModalProps) {
  const titleId = useId();
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Capture focus once on mount and restore it only on unmount so parent
  // re-renders passing a fresh inline onClose never steal focus out of inputs.
  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    return () => {
      returnFocusRef.current?.focus();
    };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handler);
    return () => {
      document.removeEventListener('keydown', handler);
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[4px]"
      onClick={onClose}
    >
      {/* Stop clicks inside the card from closing the modal. Overflow stays visible
          so inline dropdowns inside forms never clip at the modal edge. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : 'Dialog'}
        className={`w-full ${maxWidthClass} bg-surface border border-border rounded-2xl shadow-2xl overflow-visible animate-fade-in`}
        onClick={(e) => e.stopPropagation()}
      >
        {title ? (
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 id={titleId} className="text-sm font-headline font-semibold text-text">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
            >
              <X size={15} />
            </button>
          </div>
        ) : null}
        {children}
      </div>
    </div>,
    document.body,
  );
}
