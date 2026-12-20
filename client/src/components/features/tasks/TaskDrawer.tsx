import { useState, useRef, useEffect } from 'react';
import { Check, Trash2 } from 'lucide-react';
import Drawer from '../../ui/Drawer';
import DatePicker from '../../ui/DatePicker';
import TagInput from './TagInput';
import type { Task } from '../../../types';

interface TaskDrawerProps {
  task: Task;
  existingTags: string[];
  onClose: () => void;
  onSave: (
    id: string,
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[],
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggle: (id: string, isCurrentlyCompleted: boolean) => void;
}

export default function TaskDrawer({
  task,
  existingTags,
  onClose,
  onSave,
  onDelete,
  onToggle,
}: TaskDrawerProps) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [dueDate, setDueDate] = useState(task.dueDate ?? '');
  const [tags, setTags] = useState<string[]>(task.tags ?? []);
  const [isSaving, setIsSaving] = useState(false);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
    const len = titleRef.current?.value.length ?? 0;
    titleRef.current?.setSelectionRange(len, len);
  }, []);

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed || isSaving) {
      titleRef.current?.focus();
      return;
    }
    setIsSaving(true);
    try {
      await onSave(task._id, trimmed, description.trim(), dueDate || null, tags);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    await onDelete(task._id);
    onClose();
  };

  const existingLower = new Set(tags.map((t) => t.toLowerCase()));
  const suggestedChips = existingTags.filter((t) => !existingLower.has(t.toLowerCase()));

  return (
    <Drawer
      label="Task"
      onClose={onClose}
      onSaveShortcut={handleSave}
      headerExtra={
        <button
          type="button"
          onClick={() => onToggle(task._id, task.completed)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors focus-ring ${
            task.completed
              ? 'bg-primary-soft text-primary-light border-primary/35'
              : 'bg-surface-subtle text-text-secondary border-border hover:text-text hover:border-border-strong'
          }`}
        >
          {task.completed ? (
            <Check size={12} strokeWidth={3} />
          ) : (
            <span className="w-3 h-3 rounded-full border border-current" />
          )}
          <span>{task.completed ? 'Completed' : 'Mark complete'}</span>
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
            Delete task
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
              disabled={!title.trim() || isSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
            >
              {isSaving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </>
      }
    >
      <div>
        <label htmlFor="task-drawer-title" className="sr-only">
          Task title
        </label>
        <input
          ref={titleRef}
          id="task-drawer-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
          className="w-full text-lg font-headline font-semibold text-text bg-transparent border border-transparent hover:border-border focus:border-primary rounded-lg px-2.5 py-1.5 -mx-2.5 focus:outline-none transition-colors"
        />
      </div>

      <div>
        <label
          htmlFor="task-drawer-desc"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Notes
        </label>
        <textarea
          id="task-drawer-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add context, links, or next steps..."
          className="w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-sm text-text placeholder:text-text-muted resize-none input-ring transition-colors"
        />
      </div>

      <div>
        <label
          htmlFor="task-drawer-due"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Due date
        </label>
        <DatePicker id="task-drawer-due" value={dueDate} onChange={setDueDate} />
      </div>

      <div className="space-y-2.5">
        <label
          htmlFor="task-drawer-tags"
          className="block text-xs font-medium text-text-secondary"
        >
          Tags
        </label>
        <TagInput
          id="task-drawer-tags"
          value={tags}
          onChange={setTags}
          suggestions={existingTags}
        />
        {suggestedChips.length > 0 ? (
          <div className="pt-0.5 space-y-1.5">
            <div className="text-xs text-text-muted">Quick add existing tags</div>
            <div className="flex flex-wrap items-center gap-1.5">
              {suggestedChips.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setTags((prev) => [...prev, tag])}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border border-border text-text-secondary hover:text-text hover:border-border-strong transition-colors focus-ring"
                >
                  + {tag}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Drawer>
  );
}
