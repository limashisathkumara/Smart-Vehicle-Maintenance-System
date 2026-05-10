// vehicle-admin/src/components/ProtectedRoute.tsx
// Create this new file in the system admin frontend.

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface Props {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: Props) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-500 text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  // This portal is ONLY for system admins
  if (user.role !== 'system_admin') return <Navigate to="/login" replace />;

  return <>{children}</>;
};

export default ProtectedRoute;
