import { Plus } from 'lucide-react';
import HabitItem from './HabitItem';
import type { Habit } from '../../../types';

interface HabitListProps {
  habits: Habit[];
  selectedId?: string | null;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onOpen: (habit: Habit) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

export default function HabitList({
  habits,
  selectedId = null,
  onToggle,
  onOpen,
  onDelete,
  onAdd,
}: HabitListProps) {
  return (
    <section className="bg-surface border border-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-border text-xs font-medium text-text-muted">
        <span>Habit</span>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline w-24 text-right">Streak</span>
          <span className="w-16 text-right">Actions</span>
        </div>
      </div>

      {habits.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-text mb-1">No habits yet</p>
          <p className="text-xs text-text-muted mb-4">
            Start small with one daily ritual using the quick-add bar above.
          </p>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring"
          >
            <Plus size={14} />
            Create first habit
          </button>
        </div>
      ) : (
        <div className="divide-y divide-border">
          {habits.map((habit) => (
            <HabitItem
              key={habit._id}
              habit={habit}
              selected={selectedId === habit._id}
              onToggle={onToggle}
              onOpen={onOpen}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </section>
  );
}
