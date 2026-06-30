import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/authContext.js';

export default function ProtectedRoute({ children }) {
  const { member, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', height: '100vh', color: 'var(--text-muted)' }}>
        Loading…
      </div>
    );
  }

  if (!member) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
