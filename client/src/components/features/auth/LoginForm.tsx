import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError } from '../../../api/client';

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
}

const inputClass =
  'w-full bg-surface-subtle border border-border rounded-lg px-3 py-2 text-base sm:text-sm text-text placeholder:text-text-muted input-ring disabled:opacity-60 transition-colors';

export default function LoginForm({ onSubmit }: LoginFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password || isSubmitting) return;

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(email.trim(), password);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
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
          htmlFor="login-email"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Email
        </label>
        <input
          id="login-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus
          required
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="block text-xs font-medium text-text-secondary mb-1.5"
        >
          Password
        </label>
        <input
          id="login-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          autoComplete="current-password"
          required
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div className="pt-1">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 bg-primary text-white text-sm font-headline font-semibold py-2.5 rounded-lg transition-colors hover:bg-primary-hover focus-ring disabled:opacity-60 disabled:pointer-events-none"
        >
          {isSubmitting ? (
            <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
          ) : null}
          {isSubmitting ? 'Signing in...' : 'Sign in'}
        </button>
      </div>

      <p className="text-xs text-text-muted text-center pt-1">
        New to Compass?{' '}
        <Link
          to="/register"
          className="text-primary-light font-medium hover:underline rounded focus-ring"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
