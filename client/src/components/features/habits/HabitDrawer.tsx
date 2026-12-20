import { useState, useRef, useEffect } from 'react';
import { Check, Flame, Trash2, Trophy } from 'lucide-react';
import Drawer from '../../ui/Drawer';
import { StreakBadge } from './HabitItem';
import type { Habit } from '../../../types';

interface HabitDrawerProps {
  habit: Habit;
  onClose: () => void;
  onSave: (id: string, name: string, description: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
}

export default function HabitDrawer({
  habit,
  onClose,
  onSave,
  onDelete,
  onToggle,
}: HabitDrawerProps) {
  const [name, setName] = useState(habit.name);
  const [description, setDescription] = useState(habit.description ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
    const len = titleRef.current?.value.length ?? 0;
    titleRef.current?.setSelectionRange(len, len);
  }, []);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed || isSaving) {
      titleRef.current?.focus();
      return;
    }
    setIsSaving(true);
    try {
      await onSave(habit._id, trimmed, description.trim());
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    await onDelete(habit._id);
    onClose();
  };

  return (
    <Drawer
      label="Habit"
      onClose={onClose}
      onSaveShortcut={handleSave}
      headerExtra={
        <button
          type="button"
          onClick={() => onToggle(habit._id, habit.completedToday)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors focus-ring ${
            habit.completedToday
              ? 'bg-primary-soft text-primary-light border-primary/35'
              : 'bg-surface-subtle text-text-secondary border-border hover:text-text hover:border-border-strong'
          }`}
        >
          {habit.completedToday ? (
            <Check size={12} strokeWidth={3} />
          ) : (
            <span className="w-3 h-3 rounded-full border border-current" />
          )}
          <span>{habit.completedToday ? 'Completed today' : 'Mark complete'}</span>
        </button>
      }
      footer={
        <>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-error hover:bg-error-light transition-colors focus-ring"
          >
            <Trash2 size={14} />
            Delete habit
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-lg text-xs font-medium border border-border text-text-secondary hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!name.trim() || isSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
            >
              {isSaving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </>
      }
    >
      <div>
        <label htmlFor="habit-drawer-title" className="sr-only">
          Habit name
        </label>
        <input
          ref={titleRef}
          id="habit-drawer-title"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Habit name"
          className="w-full text-lg font-headline font-semibold text-text bg-transparent border border-transparent hover:border-border focus:border-primary rounded-lg px-2.5 py-1.5 -mx-2.5 focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label
          htmlFor="habit-drawer-desc"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Notes / Intention
        </label>
        <textarea
          id="habit-drawer-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Define your cue, duration, or why this matters..."
          className="w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-muted resize-none input-ring transition-colors"
        />
      </div>

      <div className="rounded-xl p-4 border border-border bg-surface-subtle/55 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-text-secondary">Streak snapshot</span>
          <StreakBadge streak={habit.currentStreak} completedToday={habit.completedToday} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg p-3 bg-surface border border-border">
            <div className="flex items-center gap-1.5 text-xs text-text-muted mb-1">
              <Flame size={13} className="text-primary-light" />
              Current
            </div>
            <div className="text-xl font-headline font-semibold text-text tabular-nums">
              {habit.currentStreak}{' '}
              <span className="text-xs font-normal text-text-muted">
                {habit.currentStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
          <div className="rounded-lg p-3 bg-surface border border-border">
            <div className="flex items-center gap-1.5 text-xs text-text-muted mb-1">
              <Trophy size={13} className="text-amber" />
              Longest
            </div>
            <div className="text-xl font-headline font-semibold text-text tabular-nums">
              {habit.longestStreak}{' '}
              <span className="text-xs font-normal text-text-muted">
                {habit.longestStreak === 1 ? 'day' : 'days'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Drawer>
  );
}
