import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import FormCard from '../../ui/FormCard';
import { getApiError } from '../../../api/client';

const MIN_PASSWORD_LENGTH = 8;

interface PasswordFormProps {
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}

const inputClass =
  'w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-base sm:text-sm text-text placeholder:text-text-muted input-ring disabled:opacity-60 transition-colors';

export default function PasswordForm({ onSubmit }: PasswordFormProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    if (next !== confirm) {
      setError('New passwords do not match');
      return;
    }
    if (next.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }
    if (next === current) {
      setError('New password must be different from the current one');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  const fields = [
    {
      id: 'current-password',
      label: 'Current password',
      placeholder: 'Enter current password',
      value: current,
      setValue: setCurrent,
      autoComplete: 'current-password',
    },
    {
      id: 'new-password',
      label: `New password (min ${MIN_PASSWORD_LENGTH} characters)`,
      placeholder: 'Choose a strong password',
      value: next,
      setValue: setNext,
      autoComplete: 'new-password',
    },
    {
      id: 'confirm-password',
      label: 'Confirm new password',
      placeholder: 'Re-enter new password',
      value: confirm,
      setValue: setConfirm,
      autoComplete: 'new-password',
    },
  ];

  return (
    <FormCard icon={KeyRound} title="Password">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="rounded-lg bg-error-light border border-error/30 px-3.5 py-2.5 text-xs font-medium text-error"
          >
            {error}
          </div>
        ) : null}

        {fields.map(({ id, label, placeholder, value, setValue, autoComplete }) => (
          <div key={id}>
            <label htmlFor={id} className="block text-xs font-medium text-text-secondary mb-1.5">
              {label}
            </label>
            <input
              id={id}
              type="password"
              value={value}
              placeholder={placeholder}
              onChange={(e) => setValue(e.target.value)}
              autoComplete={autoComplete}
              disabled={isSubmitting}
              required
              className={inputClass}
            />
          </div>
        ))}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg
                       bg-surface-subtle border border-border-strong text-text text-xs font-headline font-semibold
                       transition-colors hover:bg-surface-raised focus-ring
                       disabled:opacity-40 disabled:pointer-events-none"
          >
            {isSubmitting ? (
              <span className="h-3.5 w-3.5 rounded-full border-2 border-text/30 border-t-text animate-spin" />
            ) : null}
            {isSubmitting ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </FormCard>
  );
}
