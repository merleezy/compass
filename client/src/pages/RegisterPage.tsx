import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RegisterForm from '../components/features/auth/RegisterForm';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  // Registration auto-logs-in (the server starts a session), so a successful
  // signup goes straight to the dashboard.
  const handleRegister = async (email: string, password: string, displayName: string) => {
    await register(email, password, displayName);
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
            Create your account
          </h1>
          <RegisterForm onSubmit={handleRegister} />
        </section>
      </div>
    </div>
  );
}
