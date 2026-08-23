import { Menu, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';

interface TopBarProps {
  collapsed: boolean;
  onMenuClick: () => void;
  // First letter of the signed-in user's display name
  userInitial: string;
  // Full display name, used for the avatar's accessible label
  userName: string;
  onLogout: () => void;
}

export default function TopBar({
  collapsed,
  onMenuClick,
  userInitial,
  userName,
  onLogout,
}: TopBarProps) {
  return (
    <header
      className={`fixed top-0 right-0 z-40 h-16 bg-bg
                  flex items-center justify-between px-6
                  transition-all duration-300
                  /* On desktop, left edge follows the sidebar width */
                  lg:px-10
                  ${collapsed ? 'lg:left-16' : 'lg:left-64'}
                  /* On mobile the topbar spans the full width */
                  left-0`}
    >
      {/* Hamburger: mobile only */}
      <button
        onClick={onMenuClick}
        className="lg:hidden p-2 -ml-2 rounded-lg text-text-muted
                   hover:text-text hover:bg-white/5 transition-colors"
        aria-label="Toggle menu"
      >
        <Menu size={22} />
      </button>

      {/* Spacer so the avatar stays right on desktop where hamburger is hidden */}
      <div className="hidden lg:block" />

      <div className="flex items-center gap-3">
        {/* Avatar doubles as the entry point to account settings. It renders a
            monogram for now; swapping in a real image later only changes what
            lives inside this link. */}
        <Link
          to="/settings"
          className="w-9 h-9 rounded-lg bg-slate-700
                     flex items-center justify-center
                     select-none shrink-0
                     ring-2 ring-transparent transition-all
                     hover:bg-slate-600 hover:ring-primary/60
                     focus-visible:outline-none focus-visible:ring-primary"
          aria-label={`Account settings for ${userName}`}
          title="Account settings"
        >
          <span className="text-white font-headline font-bold text-sm">{userInitial}</span>
        </Link>

        <button
          onClick={onLogout}
          className="p-2 rounded-lg text-text-muted
                     hover:text-error hover:bg-error-light transition-colors"
          aria-label="Log out"
          title="Log out"
        >
          <LogOut size={20} />
        </button>
      </div>
    </header>
  );
}
