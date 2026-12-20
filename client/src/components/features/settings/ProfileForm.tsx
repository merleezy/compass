import { useState } from 'react';
import { UserRound } from 'lucide-react';
import FormCard from '../../ui/FormCard';
import { getApiError } from '../../../api/client';

const DISPLAY_NAME_MAX = 50;

interface ProfileFormProps {
  displayName: string;
  email: string;
  onSave: (displayName: string) => Promise<void>;
}

const inputClass =
  'w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-base sm:text-sm text-text placeholder:text-text-muted input-ring disabled:opacity-60 transition-colors';

export default function ProfileForm({ displayName, email, onSave }: ProfileFormProps) {
  const [value, setValue] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmed = value.trim();
  const isDirty = trimmed.length > 0 && trimmed !== displayName;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isDirty || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await onSave(trimmed);
      setValue(trimmed);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FormCard icon={UserRound} title="Profile">
      <form onSubmit={handleSubmit} className="space-y-4">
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
            htmlFor="settings-display-name"
            className="block text-xs font-medium text-text-secondary mb-1.5"
          >
            Display name
          </label>
          <input
            id="settings-display-name"
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={DISPLAY_NAME_MAX}
            disabled={isSubmitting}
            required
            className={inputClass}
          />
          <p className="text-xs text-text-muted mt-1.5">
            Shown across Compass. Its first letter is your avatar.
          </p>
        </div>

        <div>
          <label
            htmlFor="settings-email"
            className="block text-xs font-medium text-text-secondary mb-1.5"
          >
            Email
          </label>
          <input
            id="settings-email"
            type="email"
            value={email}
            readOnly
            disabled
            className={`${inputClass} cursor-not-allowed text-text-muted`}
          />
          <p className="text-xs text-text-muted mt-1.5">
            Email changes need verification - coming in a later release.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={!isDirty || isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg
                       bg-primary text-white text-xs font-headline font-semibold
                       transition-colors hover:bg-primary-hover focus-ring
                       disabled:opacity-40 disabled:pointer-events-none"
          >
            {isSubmitting ? (
              <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : null}
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </FormCard>
  );
}
