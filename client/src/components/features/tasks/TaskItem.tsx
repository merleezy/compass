import { Check, Pencil, Trash2, Undo2 } from 'lucide-react';
import DueDateBadge from './DueDateBadge';
import TagBadge from './TagBadge';
import type { Task } from '../../../types';

interface TaskItemProps {
  task: Task;
  isPending?: boolean;
  selected?: boolean;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
  onOpen: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function TaskItem({
  task,
  isPending = false,
  selected = false,
  onToggle,
  onOpen,
  onDelete,
}: TaskItemProps) {
  const { _id, title, description, dueDate, completed, tags } = task;

  return (
    <div
      className={`group flex items-start justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surface-subtle/65 ${
        selected ? 'drawer-selected-row' : ''
      }`}
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          type="button"
          role="checkbox"
          aria-checked={completed}
          aria-label={`Mark ${title} as ${completed ? 'incomplete' : 'complete'}`}
          onClick={() => onToggle(_id, completed)}
          className="mt-0.5 inline-flex items-center justify-center p-2.5 -m-2.5 sm:p-1.5 sm:-m-1.5 rounded-lg shrink-0 focus-ring"
        >
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center border transition-colors ${
              completed
                ? 'bg-primary border-primary text-white'
                : 'bg-transparent border-border-strong hover:border-primary/70'
            }`}
          >
            {completed ? <Check size={12} strokeWidth={3} /> : null}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpen(task)}
          aria-label={`Open details for ${title}`}
          className="flex-1 min-w-0 text-left rounded focus-ring"
        >
          <span
            className={`block text-sm font-medium leading-snug ${
              completed ? 'line-through text-text-muted' : 'text-text'
            }`}
          >
            {title}
          </span>
          {description ? (
            <span
              className={`block text-xs text-text-muted mt-0.5 ${completed ? 'opacity-70' : ''}`}
            >
              {description}
            </span>
          ) : null}
          <span
            className={`mt-2 flex flex-wrap items-center gap-1.5 ${
              completed && !isPending ? 'opacity-70' : ''
            }`}
          >
            {dueDate || !tags?.length ? (
              <DueDateBadge dueDate={dueDate} completed={completed} />
            ) : null}
            {(tags ?? []).map((tag) => (
              <TagBadge key={tag} tag={tag} />
            ))}
          </span>
        </button>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isPending ? (
          <button
            type="button"
            onClick={() => onToggle(_id, completed)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-surface-raised text-text border border-border-strong hover:bg-primary-soft hover:text-primary-light transition-colors focus-ring"
          >
            <Undo2 size={12} />
            Undo
          </button>
        ) : (
          <div className="flex items-center gap-1 opacity-100 sm:opacity-60 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
            <button
              type="button"
              onClick={() => onOpen(task)}
              aria-label={`Edit ${title}`}
              title="Edit details"
              className="p-2 sm:p-1.5 rounded-md text-text-muted hover:text-text hover:bg-surface-raised transition-colors focus-ring"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(_id)}
              aria-label={`Delete ${title}`}
              title="Delete"
              className="p-2 sm:p-1.5 rounded-md text-text-muted hover:text-error hover:bg-error-light transition-colors focus-ring"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
