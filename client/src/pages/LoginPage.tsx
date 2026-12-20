import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoginForm from '../components/features/auth/LoginForm';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (email: string, password: string) => {
    await login(email, password);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm animate-fade-in">
        <div className="flex items-center justify-center gap-2.5 mb-7">
          <span className="w-9 h-9 rounded-xl flex items-center justify-center bg-primary-soft border border-primary/30 text-primary-light">
            <Compass size={19} />
          </span>
          <span className="text-xl font-headline font-semibold text-text tracking-tight">
            Compass
          </span>
        </div>

        <section className="bg-surface border border-border rounded-2xl p-6 sm:p-7 shadow-2xl">
          <h1 className="text-base font-headline font-semibold text-text mb-1 text-center">
            Welcome back
          </h1>
          <p className="text-xs text-text-muted mb-6 text-center">
            Sign in to continue to your dashboard.
          </p>
          <LoginForm onSubmit={handleLogin} />
        </section>
      </div>
    </div>
  );
}
