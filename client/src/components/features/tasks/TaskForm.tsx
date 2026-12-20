import { useState } from 'react';
import DatePicker from '../../ui/DatePicker';
import TagInput from './TagInput';
import { getApiError } from '../../../api/client';
import { getTodayIso } from '../../../utils/dateUtils';

interface TaskFormProps {
  onCreate: (
    title: string,
    description: string,
    dueDate: string | null,
    tags: string[],
  ) => void | Promise<void>;
  onClose: () => void;
  existingTags?: string[];
}

const inputClass =
  'w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-base sm:text-sm text-text placeholder:text-text-muted input-ring disabled:opacity-60 transition-colors';

export default function TaskForm({ onCreate, onClose, existingTags = [] }: TaskFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(() => getTodayIso());
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await onCreate(title.trim(), description.trim(), dueDate || null, tags);
      onClose();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="p-5 space-y-4">
      {error ? (
        <div
          role="alert"
          className="rounded-lg bg-error-light border border-error/30 px-3.5 py-2.5 text-xs font-medium text-error"
        >
          {error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="task-form-title"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Task title
        </label>
        <input
          id="task-form-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Review pull requests"
          autoFocus
          required
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="task-form-desc"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Description <span className="text-text-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="task-form-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add context or next steps..."
          rows={2}
          disabled={isSubmitting}
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="task-form-due"
            className="block text-xs font-medium text-text-secondary mb-1.5"
          >
            Due date
          </label>
          <DatePicker
            id="task-form-due"
            value={dueDate}
            onChange={setDueDate}
            disabled={isSubmitting}
          />
        </div>

        <div>
          <label
            htmlFor="task-form-tags"
            className="block text-xs font-medium text-text-secondary mb-1.5"
          >
            Tags <span className="text-text-muted font-normal">(optional)</span>
          </label>
          <TagInput
            id="task-form-tags"
            value={tags}
            onChange={setTags}
            suggestions={existingTags}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="px-3.5 py-2 rounded-lg text-xs font-medium border border-border text-text-secondary hover:text-text hover:bg-surface-subtle transition-colors focus-ring disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !title.trim()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
        >
          {isSubmitting ? (
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : null}
          {isSubmitting ? 'Creating...' : 'Create task'}
        </button>
      </div>
    </form>
  );
}
