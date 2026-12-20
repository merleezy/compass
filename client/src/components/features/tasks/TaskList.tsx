import { ChevronDown, ChevronRight } from 'lucide-react';
import TaskItem from './TaskItem';
import { getTodayIso } from '../../../utils/dateUtils';
import type { Task } from '../../../types';

interface TaskGroupProps {
  label: string;
  dotColorClass: string;
  tasks: Task[];
  pendingComplete: Set<string>;
  selectedId: string | null;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onOpen: (task: Task) => void;
  onDelete: (id: string) => void;
}

function TaskGroup({
  label,
  dotColorClass,
  tasks,
  pendingComplete,
  selectedId,
  onToggle,
  onOpen,
  onDelete,
}: TaskGroupProps) {
  if (tasks.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotColorClass}`} />
        <span className="text-xs font-semibold text-text-secondary">{label}</span>
        <span className="px-1.5 py-0.5 rounded bg-surface-subtle text-xs text-text-muted tabular-nums">
          {tasks.length}
        </span>
      </div>
      <div className="bg-surface border border-border rounded-xl overflow-hidden divide-y divide-border">
        {tasks.map((task) => (
          <TaskItem
            key={task._id}
            task={task}
            isPending={pendingComplete.has(task._id)}
            selected={selectedId === task._id}
            onToggle={onToggle}
            onOpen={onOpen}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
}

interface TaskListProps {
  tasks: Task[];
  pendingComplete: Set<string>;
  selectedId: string | null;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onOpen: (task: Task) => void;
  onDelete: (id: string) => void;
  showCompleted: boolean;
  onToggleCompleted: () => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export default function TaskList({
  tasks,
  pendingComplete,
  selectedId,
  onToggle,
  onOpen,
  onDelete,
  showCompleted,
  onToggleCompleted,
  onClearFilters,
  hasActiveFilters,
}: TaskListProps) {
  const today = getTodayIso();

  const isEffectivelyComplete = (t: Task) => t.completed && !pendingComplete.has(t._id);

  const overdue = tasks.filter((t) => !isEffectivelyComplete(t) && t.dueDate && t.dueDate < today);
  const dueToday = tasks.filter((t) => !isEffectivelyComplete(t) && t.dueDate === today);
  const upcoming = tasks
    .filter((t) => !isEffectivelyComplete(t) && t.dueDate && t.dueDate > today)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const noDueDate = tasks.filter((t) => !isEffectivelyComplete(t) && !t.dueDate);
  const completed = tasks.filter((t) => isEffectivelyComplete(t));

  const isEmpty =
    overdue.length + dueToday.length + upcoming.length + noDueDate.length + completed.length === 0;

  if (isEmpty) {
    return (
      <div className="bg-surface border border-border rounded-xl px-6 py-12 text-center">
        <p className="text-sm font-medium text-text mb-1">
          {hasActiveFilters ? 'No tasks match your filters' : 'No tasks yet'}
        </p>
        <p className="text-xs text-text-muted">
          {hasActiveFilters
            ? 'Try clearing search or filter chips to see all tasks.'
            : 'Use the quick-add bar above to capture your first task.'}
        </p>
        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 px-3 py-1.5 rounded-lg text-xs font-medium border border-border text-primary-light hover:bg-primary-soft transition-colors focus-ring"
          >
            Clear all filters
          </button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <TaskGroup
        label="Overdue"
        dotColorClass="bg-error"
        tasks={overdue}
        pendingComplete={pendingComplete}
        selectedId={selectedId}
        onToggle={onToggle}
        onOpen={onOpen}
        onDelete={onDelete}
      />

      <TaskGroup
        label="Due Today"
        dotColorClass="bg-primary"
        tasks={dueToday}
        pendingComplete={pendingComplete}
        selectedId={selectedId}
        onToggle={onToggle}
        onOpen={onOpen}
        onDelete={onDelete}
      />

      <TaskGroup
        label="Upcoming"
        dotColorClass="bg-amber"
        tasks={upcoming}
        pendingComplete={pendingComplete}
        selectedId={selectedId}
        onToggle={onToggle}
        onOpen={onOpen}
        onDelete={onDelete}
      />

      <TaskGroup
        label="No Due Date"
        dotColorClass="bg-text-muted"
        tasks={noDueDate}
        pendingComplete={pendingComplete}
        selectedId={selectedId}
        onToggle={onToggle}
        onOpen={onOpen}
        onDelete={onDelete}
      />

      {completed.length > 0 ? (
        <div className="pt-2 border-t border-border space-y-2">
          <button
            type="button"
            onClick={onToggleCompleted}
            className="w-full flex items-center gap-2 px-1 py-1 text-xs font-medium text-text-muted hover:text-text transition-colors focus-ring rounded"
          >
            {showCompleted ? (
              <ChevronDown size={14} className="shrink-0" />
            ) : (
              <ChevronRight size={14} className="shrink-0" />
            )}
            <span>Completed</span>
            <span className="px-1.5 py-0.5 rounded bg-surface-subtle text-xs tabular-nums">
              {completed.length}
            </span>
            <span className="ml-auto text-xs text-text-muted">Click check to restore</span>
          </button>

          {showCompleted ? (
            <div className="bg-surface border border-border rounded-xl overflow-hidden divide-y divide-border">
              {completed.map((task) => (
                <TaskItem
                  key={task._id}
                  task={task}
                  isPending={false}
                  selected={selectedId === task._id}
                  onToggle={onToggle}
                  onOpen={onOpen}
                  onDelete={onDelete}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
