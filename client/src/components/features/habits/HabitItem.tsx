import { Check, Flame, Pencil, Trash2 } from 'lucide-react';
import type { Habit } from '../../../types';

export function StreakBadge({
  streak,
  completedToday,
}: {
  streak: number;
  completedToday: boolean;
}) {
  if (streak === 0) {
    return (
      <span className="inline-flex items-center whitespace-nowrap shrink-0 px-2 py-0.5 rounded-full bg-surface-subtle border border-border text-text-muted text-xs tabular-nums">
        No streak
      </span>
    );
  }

  if (completedToday) {
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-full bg-primary-soft border border-primary/30 text-primary-light text-xs font-medium tabular-nums">
        <Flame size={12} className="shrink-0" />
        {streak}d
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-2 py-0.5 rounded-full bg-amber-soft border border-amber/30 text-amber text-xs font-medium tabular-nums">
      <Flame size={12} className="shrink-0" />
      {streak}d
    </span>
  );
}

interface HabitItemProps {
  habit: Habit;
  selected?: boolean;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onOpen: (habit: Habit) => void;
  onDelete: (id: string) => void;
}

export default function HabitItem({
  habit,
  selected = false,
  onToggle,
  onOpen,
  onDelete,
}: HabitItemProps) {
  const { _id, name, description, completedToday, currentStreak = 0 } = habit;

  return (
    <div
      className={`group flex items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-surface-subtle/65 ${
        selected ? 'drawer-selected-row' : ''
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          type="button"
          role="checkbox"
          aria-checked={completedToday}
          aria-label={`Mark ${name} as ${completedToday ? 'incomplete' : 'complete'}`}
          onClick={() => onToggle(_id, completedToday)}
          className="mt-0.5 inline-flex items-center justify-center p-2.5 -m-2.5 sm:p-1.5 sm:-m-1.5 rounded-lg shrink-0 focus-ring"
        >
          <span
            className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
              completedToday
                ? 'bg-primary border-primary text-white'
                : 'bg-transparent border-border-strong hover:border-primary/70'
            }`}
          >
            {completedToday ? <Check size={12} strokeWidth={3} /> : null}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpen(habit)}
          aria-label={`Open details for ${name}`}
          className="flex-1 min-w-0 text-left rounded focus-ring"
        >
          <span
            className={`block text-sm font-medium leading-snug ${
              completedToday ? 'line-through text-text-muted' : 'text-text'
            }`}
          >
            {name}
          </span>
          {description ? (
            <span
              className={`block text-xs text-text-muted mt-0.5 ${
                completedToday ? 'opacity-70' : ''
              }`}
            >
              {description}
            </span>
          ) : null}
          <span className="mt-2 sm:hidden inline-block">
            <StreakBadge streak={currentStreak} completedToday={completedToday} />
          </span>
        </button>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="hidden sm:flex justify-end w-24 shrink-0">
          <StreakBadge streak={currentStreak} completedToday={completedToday} />
        </div>
        <div className="flex items-center gap-1 opacity-100 sm:opacity-60 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onOpen(habit)}
            aria-label={`Edit ${name}`}
            title="Edit details"
            className="p-2 sm:p-1.5 rounded-md text-text-muted hover:text-text hover:bg-surface-raised transition-colors focus-ring"
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(_id)}
            aria-label={`Delete ${name}`}
            title="Delete"
            className="p-2 sm:p-1.5 rounded-md text-text-muted hover:text-error hover:bg-error-light transition-colors focus-ring"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
