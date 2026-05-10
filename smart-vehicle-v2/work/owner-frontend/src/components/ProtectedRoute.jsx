// src/components/ProtectedRoute.jsx
// Use this in ALL 3 frontends to guard routes by role.
//
// Usage examples:
//   <ProtectedRoute role="owner">         <Dashboard />       </ProtectedRoute>
//   <ProtectedRoute role="garage_admin">  <GarageDashboard /> </ProtectedRoute>
//   <ProtectedRoute role="system_admin">  <AdminPanel />      </ProtectedRoute>

import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();

  // While checking localStorage/token, show nothing
  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <p>Loading...</p>
      </div>
    );
  }

  // Not logged in → redirect to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but wrong role → redirect to login
  if (role && user.role !== role) {
    return <Navigate to="/login" replace />;
  }

  // Blocked or rejected
  if (user.status === 'blocked' || user.status === 'rejected') {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Account {user.status}</h2>
        <p>Your account has been {user.status}. Please contact support.</p>
        <button onClick={() => {
          localStorage.clear();
          window.location.href = '/login';
        }}>Back to Login</button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
