import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ProfileForm from '../components/features/settings/ProfileForm';
import PasswordForm from '../components/features/settings/PasswordForm';
import FormCard from '../components/ui/FormCard';

export default function SettingsPage() {
  const { user, updateProfile, changePassword, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!user) return null;

  const handleSaveProfile = async (displayName: string) => {
    await updateProfile(displayName);
    showToast('Display name updated', 'success');
  };

  const handleChangePassword = async (currentPassword: string, newPassword: string) => {
    await changePassword(currentPassword, newPassword);
    showToast('Password updated', 'success');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-headline font-semibold tracking-tight text-text">
          Settings
        </h1>
        <p className="text-sm text-text-muted mt-1">Manage your profile, security, and session.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 items-start">
        <ProfileForm
          key={user.displayName}
          displayName={user.displayName}
          email={user.email}
          onSave={handleSaveProfile}
        />

        <PasswordForm onSubmit={handleChangePassword} />

        <FormCard icon={LogOut} title="Session" className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-text-muted">Sign out of Compass on this device.</p>
            <button
              type="button"
              onClick={handleLogout}
              className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg
                         border border-error/35 text-xs font-headline font-semibold text-error
                         transition-colors hover:bg-error-light focus-ring"
            >
              <LogOut size={14} />
              Sign out
            </button>
          </div>
        </FormCard>
      </div>
    </div>
  );
}
