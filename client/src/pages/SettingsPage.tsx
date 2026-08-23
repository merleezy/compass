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

  // ProtectedRoute guarantees a session before this page renders, so `user`
  // is only ever null in the instant before a redirect.
  if (!user) return null;

  // Neither handler catches: a rejection propagates to the form, which keeps
  // the message inline next to the field being corrected. Success is the only
  // thing worth a toast, since the page itself barely changes on save.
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
    <div>
      {/* Page heading */}
      <div className="mb-10">
        <h2 className="text-3xl md:text-4xl font-headline font-extrabold text-text tracking-tight mb-2">
          Settings
        </h2>
        <p className="text-text-muted font-body italic">Your account, your way.</p>
      </div>

      {/* Fills the same content width as the habits and tasks pages. A single
          column would leave most of that width empty, and one stretched across
          it would put form labels miles from their inputs - so the two account
          cards sit side by side once there's room, and Session spans beneath.
          items-start stops the shorter card from stretching to match its
          neighbour's height. */}
      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <ProfileForm
          // Remounts the form when the stored name changes, so its local draft
          // can't go stale against context.
          key={user.displayName}
          displayName={user.displayName}
          email={user.email}
          onSave={handleSaveProfile}
        />

        <PasswordForm onSubmit={handleChangePassword} />

        <FormCard icon={LogOut} title="Session" className="lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-sm font-body text-text-muted">
              Sign out of Compass on this device.
            </p>
            <button
              onClick={handleLogout}
              className="shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg
                         bg-surface-subtle border border-border
                         text-sm font-headline font-bold text-text-muted
                         transition-colors hover:text-error hover:border-error/40"
            >
              <LogOut size={16} />
              Sign out
            </button>
          </div>
        </FormCard>
      </div>
    </div>
  );
}
