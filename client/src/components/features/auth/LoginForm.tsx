import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError } from '../../../api/client';

interface LoginFormProps {
  // Returns a promise so the form can disable itself while submitting;
  // rejects with a message when credentials are wrong.
  onSubmit: (email: string, password: string) => Promise<void>;
}

// Shared input styling for the auth screens (mirrors HabitForm inputs)
const inputClass =
  'w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border';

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
      // Surface the server's message ("Invalid email or password") rather than
      // axios's generic "Request failed with status code 401".
      setError(getApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-lg bg-error-light px-4 py-3 text-sm font-body text-text">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="login-email"
          className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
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
          className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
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

      <div className="pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary text-white font-headline font-bold py-3.5 rounded-lg transition-all duration-150 shadow-[0_4px_14px_rgba(0,106,97,0.4)] hover:bg-primary-dark hover:-translate-y-0.5 hover:shadow-[0_6px_20px_rgba(0,106,97,0.5)] active:translate-y-0 disabled:opacity-60 disabled:pointer-events-none"
        >
          {isSubmitting ? 'Signing in...' : 'Sign In'}
        </button>
      </div>

      <p className="text-sm font-body text-text-muted text-center">
        New to Compass?{' '}
        <Link to="/register" className="text-primary font-semibold hover:text-primary-dark">
          Create an account
        </Link>
      </p>
    </form>
  );
}
