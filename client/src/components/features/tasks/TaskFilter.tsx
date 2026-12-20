import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Check, ListFilter } from 'lucide-react';
import { tagColor } from './tagColors';
import type { DueStatus, TaskFilters } from '../../../types';

const DUE_STATUS_OPTIONS: { value: DueStatus; label: string }[] = [
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'none', label: 'No due date' },
];

interface CheckboxRowProps {
  checked: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function CheckboxRow({ checked, onToggle, children }: CheckboxRowProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-left
                 text-xs text-text hover:bg-surface-subtle transition-colors focus-ring"
    >
      <span
        className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-colors ${
          checked ? 'bg-primary border-primary text-white' : 'border-border-strong'
        }`}
      >
        {checked ? <Check size={11} strokeWidth={3} /> : null}
      </span>
      {children}
    </button>
  );
}

interface TaskFilterProps {
  allTags: string[];
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
  onClear: () => void;
}

export default function TaskFilter({ allTags, filters, onChange, onClear }: TaskFilterProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const activeCount = filters.tags.length + filters.dueStatus.length;

  const toggleStatus = (status: DueStatus) => {
    const next = filters.dueStatus.includes(status)
      ? filters.dueStatus.filter((s) => s !== status)
      : [...filters.dueStatus, status];
    onChange({ ...filters, dueStatus: next });
  };

  const toggleTag = (tag: string) => {
    const key = tag.toLowerCase();
    const next = filters.tags.includes(key)
      ? filters.tags.filter((t) => t !== key)
      : [...filters.tags, key];
    onChange({ ...filters, tags: next });
  };

  const tagOptions = [...allTags];
  for (const selected of filters.tags) {
    if (!tagOptions.some((t) => t.toLowerCase() === selected)) tagOptions.push(selected);
  }

  return (
    <div className="relative shrink-0" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Filter tasks"
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors focus-ring ${
          activeCount > 0
            ? 'border-primary/40 bg-primary-soft text-primary-light'
            : 'border-border bg-surface text-text-secondary hover:text-text hover:border-border-strong'
        }`}
      >
        <ListFilter size={14} className="shrink-0" />
        Filter
        {activeCount > 0 ? (
          <span className="px-1.5 rounded-full bg-primary text-white text-xs tabular-nums">
            {activeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full mt-2 w-60 z-40 bg-surface border border-border rounded-xl shadow-2xl p-2 animate-fade-in">
          <div className="px-2 py-1 text-xs font-medium text-text-muted">Due status</div>
          {DUE_STATUS_OPTIONS.map(({ value, label }) => (
            <CheckboxRow
              key={value}
              checked={filters.dueStatus.includes(value)}
              onToggle={() => toggleStatus(value)}
            >
              {label}
            </CheckboxRow>
          ))}

          <div className="my-1.5 border-t border-border" />
          <div className="px-2 py-1 text-xs font-medium text-text-muted">Tags</div>
          {tagOptions.length === 0 ? (
            <p className="px-2 py-1.5 text-xs text-text-muted">No tags yet</p>
          ) : (
            <div className="max-h-48 overflow-y-auto">
              {tagOptions.map((tag) => (
                <CheckboxRow
                  key={tag.toLowerCase()}
                  checked={filters.tags.includes(tag.toLowerCase())}
                  onToggle={() => toggleTag(tag)}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full bg-current shrink-0 ${tagColor(tag).text}`}
                  />
                  <span className="truncate">{tag}</span>
                </CheckboxRow>
              ))}
            </div>
          )}

          {activeCount > 0 ? (
            <>
              <div className="my-1.5 border-t border-border" />
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setOpen(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg text-xs font-medium text-text-secondary hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
              >
                Clear filters
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
