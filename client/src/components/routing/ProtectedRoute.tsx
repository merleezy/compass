import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Gate for private routes. While the session is being restored we must not
// redirect - a signed-in user would get bounced to /login on every refresh
// before /me has a chance to answer. Once loading resolves, unauthenticated
// visitors are sent to the sign-in page.
export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-dvh bg-bg flex items-center justify-center">
        <div className="flex items-center gap-3 text-text-muted">
          <div className="h-5 w-5 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
          <span className="font-body">Loading...</span>
        </div>
      </div>
    );
  }

  // Phase 5 will replace this with the public landing page at "/".
  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}
