import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import RegisterForm from '../components/features/auth/RegisterForm';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (email: string, password: string, displayName: string) => {
    await register(email, password, displayName);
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
            Create your account
          </h1>
          <p className="text-xs text-text-muted mb-6 text-center">
            Start tracking your habits, tasks, and daily focus.
          </p>
          <RegisterForm onSubmit={handleRegister} />
        </section>
      </div>
    </div>
  );
}
