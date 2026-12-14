import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { LandingScreen } from './screens/LandingScreen';
import { AuthFlowScreen } from './screens/AuthFlowScreen';
import { BookScreen } from './screens/BookScreen';
import { MyBookingsScreen } from './screens/MyBookingsScreen';
import { AdminPage } from './admin/AdminPage';

function Loading() {
  return (
    <div className="loading-screen" aria-live="polite">
      <span className="loading-dot" aria-hidden="true" />
      Cargando…
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading />;
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Loading />;
  if (!user) return <Navigate to={`/entrar?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { status } = useAuth();
  if (status === 'loading') return <Loading />;

  return (
    <Routes>
      <Route path="/" element={<LandingScreen />} />
      <Route path="/entrar" element={<AuthFlowScreen />} />
      <Route path="/reservar" element={<RequireAuth><BookScreen /></RequireAuth>} />
      <Route path="/mis-reservas" element={<RequireAuth><MyBookingsScreen /></RequireAuth>} />
      <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
