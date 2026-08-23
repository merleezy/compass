import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import FormCard from '../../ui/FormCard';
import { getApiError } from '../../../api/client';

const MIN_PASSWORD_LENGTH = 8; // mirrors the server's rule

interface PasswordFormProps {
  // Rejects with the server's message (e.g. "Current password is incorrect")
  onSubmit: (currentPassword: string, newPassword: string) => Promise<void>;
}

const inputClass =
  'w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border disabled:opacity-60';

export default function PasswordForm({ onSubmit }: PasswordFormProps) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    // Checks the server can't make: it only ever receives one new password,
    // so "do the two boxes match" is necessarily a client-side concern.
    if (next !== confirm) {
      setError('New passwords do not match');
      return;
    }
    // These two mirror server rules, purely to save a round trip. The server
    // re-validates regardless - client checks are a convenience, not a gate.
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
      // Never leave credentials sitting in state after a successful change.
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
      label: 'Current Password',
      value: current,
      setValue: setCurrent,
      autoComplete: 'current-password',
    },
    {
      id: 'new-password',
      label: `New Password (min ${MIN_PASSWORD_LENGTH} characters)`,
      value: next,
      setValue: setNext,
      autoComplete: 'new-password',
    },
    {
      id: 'confirm-password',
      label: 'Confirm New Password',
      value: confirm,
      setValue: setConfirm,
      autoComplete: 'new-password',
    },
  ];

  return (
    <FormCard icon={KeyRound} title="Password">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-error-light px-4 py-3 text-sm font-body text-text">
            {error}
          </div>
        )}

        {fields.map(({ id, label, value, setValue, autoComplete }) => (
          <div key={id}>
            <label
              htmlFor={id}
              className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
            >
              {label}
            </label>
            <input
              id={id}
              type="password"
              value={value}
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
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg
                       bg-primary text-white text-sm font-headline font-bold
                       transition-colors hover:bg-primary-dark
                       disabled:opacity-40 disabled:pointer-events-none"
          >
            {isSubmitting && (
              <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            )}
            {isSubmitting ? 'Updating...' : 'Update password'}
          </button>
        </div>
      </form>
    </FormCard>
  );
}
