import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getApiError } from '../../../api/client';

const MIN_PASSWORD_LENGTH = 8;

interface RegisterFormProps {
  // Returns a promise so the form can disable itself while submitting;
  // rejects with a message when validation fails server-side.
  onSubmit: (email: string, password: string, displayName: string) => Promise<void>;
}

// Shared input styling for the auth screens (mirrors HabitForm inputs)
const inputClass =
  'w-full bg-surface-subtle rounded-lg px-4 py-3 text-base sm:text-sm font-body text-text placeholder:text-text-muted/50 focus:outline-none focus:ring-2 focus:ring-border';

export default function RegisterForm({ onSubmit }: RegisterFormProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() || !email.trim() || isSubmitting) return;

    // Mirror the server's rule so users get instant feedback without a
    // round trip; the server re-validates regardless.
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      await onSubmit(email.trim(), password, displayName.trim());
    } catch (err) {
      // getApiError digs out the server's `{ error }` body (e.g. "Email already
      // registered"); err.message would only ever say "Request failed with
      // status code 409".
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
          htmlFor="register-name"
          className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
        >
          Display Name
        </label>
        <input
          id="register-name"
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="e.g. Isaac"
          autoComplete="name"
          autoFocus
          required
          maxLength={50}
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="register-email"
          className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
        >
          Email
        </label>
        <input
          id="register-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={isSubmitting}
          className={inputClass}
        />
      </div>

      <div>
        <label
          htmlFor="register-password"
          className="block text-xs font-body font-bold text-text-muted uppercase tracking-wider mb-2"
        >
          Password
          <span className="normal-case tracking-normal ml-1 font-normal">
            (min {MIN_PASSWORD_LENGTH} characters)
          </span>
        </label>
        <input
          id="register-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Choose a strong password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD_LENGTH}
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
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </div>

      <p className="text-sm font-body text-text-muted text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-primary font-semibold hover:text-primary-dark">
          Sign in
        </Link>
      </p>
    </form>
  );
}
