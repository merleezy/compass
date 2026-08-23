import { useState } from 'react';
import { UserRound } from 'lucide-react';
import FormCard from '../../ui/FormCard';
import { getApiError } from '../../../api/client';

const DISPLAY_NAME_MAX = 50; // mirrors the User schema's maxlength

interface ProfileFormProps {
  displayName: string;
  email: string;
  // Rejects with the server's message when the update fails
  onSave: (displayName: string) => Promise<void>;
}

const inputClass =
  'w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border disabled:opacity-60';

export default function ProfileForm({ displayName, email, onSave }: ProfileFormProps) {
  const [value, setValue] = useState(displayName);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmed = value.trim();
  // Nothing to save when the field is empty or still matches what's stored.
  const isDirty = trimmed.length > 0 && trimmed !== displayName;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isDirty || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await onSave(trimmed);
      // Collapse any whitespace the user typed so the field matches what the
      // server stored - otherwise the form still looks dirty after saving.
      setValue(trimmed);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <FormCard icon={UserRound} title="Profile">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-error-light px-4 py-3 text-sm font-body text-text">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="settings-display-name"
            className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
          >
            Display Name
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
          <p className="text-xs font-body text-text-muted mt-2">
            Shown across Compass. Its first letter is your avatar.
          </p>
        </div>

        <div>
          <label
            htmlFor="settings-email"
            className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
          >
            Email
          </label>
          {/* Read-only: changing an email is a credential change that needs a
              verification round trip, which ships with the V2 email flows. */}
          <input
            id="settings-email"
            type="email"
            value={email}
            readOnly
            disabled
            className={`${inputClass} cursor-not-allowed`}
          />
          <p className="text-xs font-body text-text-muted mt-2">
            Email changes need verification - coming in a later release.
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={!isDirty || isSubmitting}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg
                       bg-primary text-white text-sm font-headline font-bold
                       transition-colors hover:bg-primary-dark
                       disabled:opacity-40 disabled:pointer-events-none"
          >
            {isSubmitting && (
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            )}
            {isSubmitting ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </FormCard>
  );
}
