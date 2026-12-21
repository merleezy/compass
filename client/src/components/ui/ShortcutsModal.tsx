import { Fragment, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ShortcutEntry {
  label: string;
  keys: string[];
}

interface ShortcutGroup {
  title: string;
  items: ShortcutEntry[];
  fullWidth?: boolean;
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'Create & Capture',
    items: [
      { label: 'New task', keys: ['T'] },
      { label: 'New habit', keys: ['H'] },
      { label: 'Focus quick-add', keys: ['Q'] },
      { label: 'Search tasks or jump', keys: ['/'] },
    ],
  },
  {
    title: 'Navigation',
    items: [
      { label: 'Dashboard', keys: ['G', 'D'] },
      { label: 'Habits', keys: ['G', 'H'] },
      { label: 'Tasks', keys: ['G', 'T'] },
      { label: 'Settings', keys: ['G', 'S'] },
    ],
  },
  {
    title: 'Interface & Editing',
    fullWidth: true,
    items: [
      { label: 'Command palette', keys: ['Cmd/Ctrl + K'] },
      { label: 'Show / hide sidebar', keys: ['['] },
      { label: 'Save detail drawer', keys: ['Cmd/Ctrl + Enter'] },
      { label: 'Close panel or dialog', keys: ['Esc'] },
      { label: 'Show keyboard shortcuts', keys: ['?'] },
    ],
  },
];

interface ShortcutsModalProps {
  onClose: () => void;
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const titleId = useId();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  // Capture/restore focus only on mount and unmount so parent re-renders
  // passing a fresh inline onClose do not bounce focus back and forth.
  useEffect(() => {
    returnFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();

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
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <div>
            <h2 id={titleId} className="text-sm font-headline font-semibold text-text">
              Keyboard Shortcuts
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Single-key shortcuts pause while you are typing in an input.
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="p-1.5 rounded-lg text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-6 max-h-[75vh] overflow-y-auto">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className={group.fullWidth ? 'sm:col-span-2' : ''}>
              <div className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2.5">
                {group.title}
              </div>
              <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-surface"
                  >
                    <span className="text-xs text-text">{item.label}</span>
                    <span className="inline-flex items-center shrink-0">
                      {item.keys.map((key, idx) => (
                        <Fragment key={key}>
                          {idx > 0 ? (
                            <span className="text-xs text-text-muted mx-1">then</span>
                          ) : null}
                          <kbd className="inline-flex items-center justify-center min-w-[1.5rem] px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-xs font-mono text-text-secondary">
                            {key}
                          </kbd>
                        </Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
