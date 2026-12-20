import { useState } from 'react';
import { getApiError } from '../../../api/client';

interface HabitFormProps {
  onCreate: (name: string, description: string) => void | Promise<void>;
  onClose?: () => void;
}

const inputClass =
  'w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-base sm:text-sm text-text placeholder:text-text-muted input-ring disabled:opacity-60 transition-colors';

export default function HabitForm({ onCreate, onClose }: HabitFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await onCreate(name.trim(), description.trim());
      setName('');
      setDescription('');
      onClose?.();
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
          htmlFor="habit-form-name"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Habit name
        </label>
        <input
          id="habit-form-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Morning mobility"
          autoFocus
          required
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="habit-form-desc"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Description <span className="text-text-muted font-normal">(optional)</span>
        </label>
        <textarea
          id="habit-form-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Define your cue or intention..."
          rows={3}
          disabled={isSubmitting}
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="pt-2 flex items-center justify-end gap-2">
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-3.5 py-2 rounded-lg text-xs font-medium border border-border text-text-secondary hover:text-text hover:bg-surface-subtle transition-colors focus-ring disabled:opacity-50"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          disabled={isSubmitting || !name.trim()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-headline font-semibold bg-primary text-white hover:bg-primary-hover transition-colors focus-ring disabled:opacity-50 disabled:pointer-events-none"
        >
          {isSubmitting ? (
            <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : null}
          {isSubmitting ? 'Creating...' : 'Create habit'}
        </button>
      </div>
    </form>
  );
}
