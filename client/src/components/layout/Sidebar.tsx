import { useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Compass,
  LayoutDashboard,
  Repeat2,
  CircleCheck,
  Trophy,
  BookOpen,
  Settings,
  LogOut,
  Search,
  PanelLeftClose,
  ChevronsUpDown,
  Keyboard,
  X,
} from 'lucide-react';

const workspaceNav = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/habits', icon: Repeat2, label: 'Habits' },
  { to: '/tasks', icon: CircleCheck, label: 'Tasks' },
];

const comingSoonNav = [
  { to: '/reflections', icon: BookOpen, label: 'Reflections' },
  { to: '/goals', icon: Trophy, label: 'Goals' },
];

interface SidebarProps {
  hidden: boolean;
  onHide: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenCommand: () => void;
  onOpenShortcuts: () => void;
  userName: string;
  userEmail: string;
  onLogout: () => void;
  onNavigateSettings: () => void;
}

export default function Sidebar({
  hidden,
  onHide,
  mobileOpen,
  onCloseMobile,
  onOpenCommand,
  onOpenShortcuts,
  userName,
  userEmail,
  onLogout,
  onNavigateSettings,
}: SidebarProps) {
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!accountOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAccountOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

  const userInitial = (userName || '?').charAt(0).toUpperCase();

  const renderNavLink = (
    item: { to: string; icon: typeof LayoutDashboard; label: string },
    mutedBadge?: string,
  ) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          `flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium border transition-colors focus-ring ${
            isActive
              ? 'bg-primary-soft border-primary/30 text-text'
              : 'border-transparent text-text-secondary hover:text-text hover:bg-surface-subtle'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              size={16}
              className={`shrink-0 ${isActive ? 'text-primary-light' : 'text-text-muted'}`}
            />
            <span className="truncate">{item.label}</span>
            {mutedBadge ? (
              <span className="ml-auto px-1.5 py-0.5 rounded bg-surface-subtle text-xs text-text-muted">
                {mutedBadge}
              </span>
            ) : null}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={`fixed inset-y-0 left-0 z-50 lg:z-20 h-dvh w-64 bg-sidebar border-r border-border
                  flex flex-col transition-all duration-200 ease-out
                  ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
                  lg:translate-x-0 lg:[&>*]:min-w-60
                  ${
                    hidden
                      ? 'lg:w-0 lg:border-r-0 lg:overflow-hidden lg:opacity-0 lg:pointer-events-none'
                      : 'lg:w-60 lg:opacity-100'
                  }`}
    >
      {/* Brand header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-3">
        <NavLink
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 min-w-0 rounded-lg focus-ring"
        >
          <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-primary-soft border border-primary/30 text-primary-light">
            <Compass size={17} />
          </span>
          <span className="text-left min-w-0">
            <span className="block text-sm font-headline font-semibold tracking-tight text-text leading-tight">
              Compass
            </span>
            <span className="block text-xs text-text-muted leading-tight">Personal OS</span>
          </span>
        </NavLink>

        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            onHide();
          }}
          aria-label="Hide sidebar"
          title="Hide sidebar ([)"
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring shrink-0"
        >
          <PanelLeftClose size={15} />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-text-muted hover:text-text hover:bg-surface-subtle transition-colors focus-ring"
        >
          <X size={18} />
        </button>
      </div>

      {/* Quick command trigger */}
      <div className="px-3 mb-3">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenCommand();
          }}
          title="Open command palette (Cmd/Ctrl+K)"
          className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-border bg-surface text-xs text-text-muted hover:text-text hover:border-border-strong transition-colors focus-ring"
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search size={14} className="shrink-0" />
            <span className="truncate">Jump or create...</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-surface-subtle border border-border text-xs font-mono text-text-secondary shrink-0">
            Cmd K
          </kbd>
        </button>
      </div>

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-5">
        <div>
          <div className="px-2.5 mb-1.5 text-xs font-medium text-text-muted">Workspace</div>
          <div className="space-y-1">{workspaceNav.map((item) => renderNavLink(item))}</div>
        </div>

        <div>
          <div className="px-2.5 mb-1.5 text-xs font-medium text-text-muted">Coming Soon</div>
          <div className="space-y-1">
            {comingSoonNav.map((item) => renderNavLink(item, 'Soon'))}
          </div>
        </div>
      </nav>

      {/* Account footer popover */}
      <div ref={accountRef} className="p-3 border-t border-border relative">
        {accountOpen && !hidden ? (
          <div
            role="menu"
            aria-label="Account actions"
            className="absolute bottom-full left-3 right-3 mb-2 rounded-xl bg-surface border border-border shadow-2xl p-1.5 z-50 animate-fade-in"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAccountOpen(false);
                onCloseMobile();
                onNavigateSettings();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-text hover:bg-surface-subtle transition-colors focus-ring"
            >
              <Settings size={14} className="text-text-muted shrink-0" />
              Account settings
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAccountOpen(false);
                onCloseMobile();
                onOpenShortcuts();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-text hover:bg-surface-subtle transition-colors focus-ring"
            >
              <Keyboard size={14} className="text-text-muted shrink-0" />
              Keyboard shortcuts
            </button>
            <div className="my-1 border-t border-border" />
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAccountOpen(false);
                onLogout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-error hover:bg-error-light transition-colors focus-ring"
            >
              <LogOut size={14} className="shrink-0" />
              Sign out
            </button>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setAccountOpen((o) => !o)}
          aria-haspopup="menu"
          aria-expanded={accountOpen}
          aria-label="Open account menu"
          className="w-full flex items-center gap-2.5 p-1.5 rounded-lg hover:bg-surface-subtle transition-colors focus-ring text-left"
        >
          <span className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center bg-surface-raised border border-border-strong text-xs font-headline font-semibold text-text">
            {userInitial}
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-text truncate">{userName}</span>
            <span className="block text-xs text-text-muted truncate">{userEmail}</span>
          </span>
          <ChevronsUpDown size={14} className="text-text-muted shrink-0" />
        </button>
      </div>
    </aside>
  );
}
