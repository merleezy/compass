import { useState, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useAuth } from '../../context/AuthContext';

export default function AppShell() {
  // Desktop: collapsed = icon-only rail; Mobile: collapsed = fully hidden
  const [collapsed, setCollapsed] = useState(false);
  // Mobile-only drawer open state (separate from desktop collapse)
  const [mobileOpen, setMobileOpen] = useState(false);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  // Close mobile drawer whenever the viewport grows past the lg breakpoint
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handler = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false);
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return (
    <div className="h-dvh overflow-hidden bg-bg text-text">
      {/* Mobile backdrop — shown when drawer is open */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <TopBar
        collapsed={collapsed}
        onMenuClick={() => setMobileOpen((o) => !o)}
        userInitial={(user?.displayName ?? '?').charAt(0).toUpperCase()}
        userName={user?.displayName ?? 'your account'}
        onLogout={handleLogout}
      />

      {/* Main content shifts with the sidebar on desktop */}
      <main
        className={`mt-16 h-[calc(100dvh-4rem)] overflow-auto transition-all duration-300
                    px-6 md:px-10 lg:px-14
                    ${collapsed ? 'lg:ml-16' : 'lg:ml-64'}`}
      >
        <div className="py-8 max-w-screen-2xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
