import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import LoginForm from '../components/features/auth/LoginForm';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  // On success the context holds the user, ProtectedRoute stops bouncing us,
  // and we land on the dashboard.
  const handleLogin = async (email: string, password: string) => {
    await login(email, password);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Wordmark */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <Compass size={28} className="text-primary" />
          <span className="text-2xl font-headline font-extrabold text-text tracking-tight">
            Compass
          </span>
        </div>

        <section className="bg-surface rounded-xl p-8 shadow-sm">
          <h1 className="text-lg font-headline font-bold text-text mb-6 text-center">
            Welcome back
          </h1>
          <LoginForm onSubmit={handleLogin} />
        </section>
      </div>
    </div>
  );
}
