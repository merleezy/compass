import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  formatDateTrigger,
  getMonthDayShort,
  getShortWeekday,
  getTodayIso,
  isoOffset,
  parseIsoDate,
  toIsoDate,
} from '../../utils/dateUtils';

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (iso: string) => void;
  disabled?: boolean;
}

const GAP = 6;
const MARGIN = 12;

export default function DatePicker({ id, value, onChange, disabled = false }: DatePickerProps) {
  const today = getTodayIso();
  const tomorrow = isoOffset(1);
  const nextWeek = isoOffset(7);

  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => {
    const parsed = parseIsoDate(value) ?? parseIsoDate(today)!;
    return { year: parsed.y, month: parsed.m };
  });
  const [pos, setPos] = useState<{ top: number; left: number; ready: boolean }>({
    top: 0,
    left: 0,
    ready: false,
  });

  const boxRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const parsed = parseIsoDate(value) ?? parseIsoDate(today)!;
    setView({ year: parsed.y, month: parsed.m });
    setPos((prev) => ({ ...prev, ready: false }));
    setOpen(true);
  };

  // Position in useLayoutEffect before paint so the portaled popover never
  // flashes at (0, 0) and is immune to transform containing blocks on drawers/modals.
  useLayoutEffect(() => {
    if (!open || !boxRef.current || !popRef.current) return;

    const tr = boxRef.current.getBoundingClientRect();
    const pr = popRef.current.getBoundingClientRect();
    const below = tr.bottom + GAP;
    const top =
      below + pr.height > window.innerHeight - MARGIN && tr.top - pr.height - GAP >= MARGIN
        ? tr.top - pr.height - GAP
        : Math.min(below, Math.max(MARGIN, window.innerHeight - pr.height - MARGIN));
    const left = Math.min(
      Math.max(MARGIN, tr.left),
      Math.max(MARGIN, window.innerWidth - pr.width - MARGIN),
    );
    setPos({ top, left, ready: true });
  }, [open, view.year, view.month]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (boxRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        // Swallow Escape in capture phase so a parent Drawer or Modal stays open
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        setOpen(false);
      }
    };
    const onReflow = () => setOpen(false);

    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onReflow, true);
    window.addEventListener('resize', onReflow);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('scroll', onReflow, true);
      window.removeEventListener('resize', onReflow);
    };
  }, [open]);

  const handleSelect = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(view.year, view.month + delta, 1, 12, 0, 0);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };

  const hasValue = Boolean(value);
  const triggerText = formatDateTrigger(value);

  const monthLabel = new Date(view.year, view.month, 1, 12, 0, 0).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const firstWeekday = new Date(view.year, view.month, 1, 12, 0, 0).getDay();
  const daysInMonth = new Date(view.year, view.month + 1, 0, 12, 0, 0).getDate();
  const daysInPrev = new Date(view.year, view.month, 0, 12, 0, 0).getDate();

  const quickPicks = [
    { label: 'Today', meta: getShortWeekday(today), value: today },
    { label: 'Tomorrow', meta: getShortWeekday(tomorrow), value: tomorrow },
    { label: 'Next week', meta: getMonthDayShort(nextWeek), value: nextWeek },
    { label: 'No date', meta: '', value: '' },
  ];

  const cells: { iso: string; day: number; inMonth: boolean }[] = [];
  for (let i = 0; i < 42; i += 1) {
    let cm = view.month;
    let cd = 0;
    let inMonth = true;
    if (i < firstWeekday) {
      cm = view.month - 1;
      cd = daysInPrev - firstWeekday + i + 1;
      inMonth = false;
    } else if (i >= firstWeekday + daysInMonth) {
      cm = view.month + 1;
      cd = i - (firstWeekday + daysInMonth) + 1;
      inMonth = false;
    } else {
      cd = i - firstWeekday + 1;
    }
    cells.push({ iso: toIsoDate(view.year, cm, cd), day: cd, inMonth });
  }

  return (
    <div ref={boxRef} className="relative">
      <div
        className={`w-full flex items-center justify-between gap-2 bg-surface-subtle border rounded-lg px-2.5 py-2 transition-colors ${
          open ? 'border-primary' : 'border-border hover:border-border-strong'
        } ${disabled ? 'opacity-60 pointer-events-none' : ''}`}
      >
        <button
          id={id}
          type="button"
          onClick={handleToggle}
          disabled={disabled}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="flex-1 min-w-0 flex items-center gap-2 text-left text-xs rounded focus-ring"
        >
          <Calendar
            size={13}
            className={`shrink-0 ${hasValue ? 'text-primary-light' : 'text-text-muted'}`}
          />
          <span
            className={`truncate tabular-nums ${
              hasValue ? 'text-text font-medium' : 'text-text-muted'
            }`}
          >
            {triggerText}
          </span>
        </button>
        <div className="flex items-center gap-1 shrink-0">
          {hasValue ? (
            <button
              type="button"
              onClick={() => handleSelect('')}
              aria-label="Clear due date"
              title="Clear date"
              className="p-0.5 rounded text-text-muted hover:text-text hover:bg-surface-raised transition-colors focus-ring"
            >
              <X size={13} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleToggle}
            tabIndex={-1}
            aria-label="Toggle calendar"
            className="p-0.5 rounded text-text-muted hover:text-text transition-colors"
          >
            <ChevronDown size={13} />
          </button>
        </div>
      </div>

      {open
        ? createPortal(
            <div
              ref={popRef}
              role="dialog"
              aria-label="Choose date"
              style={{
                top: pos.top,
                left: pos.left,
                visibility: pos.ready ? 'visible' : 'hidden',
              }}
              className="fixed z-[80] w-72 bg-surface border border-border rounded-xl shadow-2xl p-3 space-y-2.5 animate-fade-in"
            >
              <div className="space-y-0.5">
                {quickPicks.map((q) => {
                  const active = value === q.value && q.value !== '';
                  return (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => handleSelect(q.value)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors focus-ring ${
                        active
                          ? 'bg-primary-soft text-primary-light font-medium'
                          : 'text-text hover:bg-surface-subtle'
                      }`}
                    >
                      <span>{q.label}</span>
                      {q.meta ? (
                        <span className="text-xs text-text-muted tabular-nums">{q.meta}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-border" />

              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-text">{monthLabel}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 text-center text-xs font-medium text-text-muted">
                <span>Su</span>
                <span>Mo</span>
                <span>Tu</span>
                <span>We</span>
                <span>Th</span>
                <span>Fr</span>
                <span>Sa</span>
              </div>

              <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map(({ iso, day, inMonth }) => {
                  const isSelected = value === iso;
                  const isToday = iso === today;
                  let cellClass =
                    'w-8 h-8 mx-auto rounded-lg text-xs tabular-nums flex items-center justify-center transition-colors focus-ring ';
                  if (isSelected) {
                    cellClass += 'bg-primary text-white font-semibold';
                  } else if (isToday) {
                    cellClass +=
                      'border border-primary/55 text-primary-light font-semibold hover:bg-surface-raised';
                  } else if (inMonth) {
                    cellClass += 'text-text hover:bg-surface-raised';
                  } else {
                    cellClass +=
                      'text-text-muted/60 hover:bg-surface-raised hover:text-text-secondary';
                  }
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => handleSelect(iso)}
                      aria-label={formatDateTrigger(iso)}
                      aria-pressed={isSelected}
                      className={cellClass}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
