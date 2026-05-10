import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ServiceRequests from './pages/ServiceRequests';
import ServiceProcessing from './pages/ServiceProcessing';
import Appointments from './pages/Appointments';
import ServiceHistory from './pages/ServiceHistory';
import Customers from './pages/Customers';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import './i18n';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useApp();
  if (loading) return <div className="min-h-screen flex items-center justify-center" style={{background:'#040d1a'}}><div style={{color:'#00c2ff'}}>Loading...</div></div>;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { isAuthenticated } = useApp();
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/" replace /> : <Register />} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index element={<Dashboard />} />
        <Route path="requests"    element={<ServiceRequests />} />
        <Route path="processing"  element={<ServiceProcessing />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="history"     element={<ServiceHistory />} />
        <Route path="customers"   element={<Customers />} />
        <Route path="analytics"   element={<Analytics />} />
        <Route path="settings"    element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
