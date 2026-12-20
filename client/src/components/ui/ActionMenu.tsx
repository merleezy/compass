import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { EllipsisVertical } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface ActionMenuItem {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  // 'danger' paints the row in the error color (delete and friends)
  variant?: 'default' | 'danger';
}

interface ActionMenuProps {
  items: ActionMenuItem[];
  // Accessible name for the trigger, e.g. "Habit options"
  label: string;
}

const GAP = 4;
const MENU_WIDTH = 144; // matches the old w-36

export default function ActionMenu({ items, label }: ActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // The menu is portaled to <body> and positioned with `fixed`, measured from
  // the trigger. That indirection is the whole point: the habits table sits in
  // an `overflow-x-auto` scroller, and CSS can't make a box visible on one axis
  // while scrollable on the other - it clips both. A normally-positioned
  // dropdown inside that scroller gets sliced in half; a portaled one has no
  // clipping ancestor to be sliced by.
  //
  // useLayoutEffect (not useEffect) so the corrected position is committed
  // before the browser paints, otherwise the menu flashes at 0,0 first.
  useLayoutEffect(() => {
    if (!open || !buttonRef.current || !menuRef.current) return;

    const trigger = buttonRef.current.getBoundingClientRect();
    const menu = menuRef.current.getBoundingClientRect();

    // Prefer below the trigger; flip above when the viewport bottom is closer
    // than the menu is tall (the last rows of a long list).
    const below = trigger.bottom + GAP;
    const top =
      below + menu.height > window.innerHeight ? trigger.top - menu.height - GAP : below;

    // Right-align to the trigger, clamped so it can never leave the viewport.
    const left = Math.min(
      Math.max(GAP, trigger.right - menu.width),
      window.innerWidth - menu.width - GAP,
    );

    setPos({ top, left });
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      // The menu is no longer a DOM descendant of the trigger, so both refs
      // have to be checked before treating a click as "outside".
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    // A fixed-position menu doesn't travel with the content it belongs to, so
    // dismiss it rather than let it detach. Capture phase is required: the app
    // scrolls inside <main>, and scroll events don't bubble to window.
    const onReflow = () => setOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onReflow, true);
    window.addEventListener('resize', onReflow);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onReflow, true);
      window.removeEventListener('resize', onReflow);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={buttonRef}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-label={label}
        aria-expanded={open}
        className="p-1.5 rounded-md text-text-muted hover:text-text hover:bg-surface-raised transition-colors
                   opacity-100 md:opacity-0 md:group-hover:opacity-100
                   focus-visible:opacity-100 aria-expanded:opacity-100 focus-ring"
      >
        <EllipsisVertical size={16} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
            className="fixed z-50 rounded-xl bg-surface border border-border
                       shadow-2xl overflow-hidden animate-fade-in p-1"
          >
            {items.map(({ label: itemLabel, icon: Icon, onClick, variant = 'default' }) => (
              <button
                type="button"
                key={itemLabel}
                onClick={() => {
                  setOpen(false);
                  onClick();
                }}
                className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-lg
                            text-xs font-medium transition-colors focus-ring
                            ${
                              variant === 'danger'
                                ? 'text-error hover:bg-error-light'
                                : 'text-text-secondary hover:text-text hover:bg-surface-subtle'
                            }`}
              >
                <Icon size={14} className="shrink-0" />
                {itemLabel}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
