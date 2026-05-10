import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PageLoader } from './components/common/Spinner';
import AppLayout from './components/layout/AppLayout';
import './i18n';

const Signup          = lazy(() => import('./pages/Signup'));
const VerifyOTP       = lazy(() => import('./pages/VerifyOTP'));
const Login           = lazy(() => import('./pages/Login'));
const Dashboard       = lazy(() => import('./pages/Dashboard'));
const Vehicles        = lazy(() => import('./pages/Vehicles'));
const Services        = lazy(() => import('./pages/Services'));
const Analytics       = lazy(() => import('./pages/Analytics'));
const Transfer        = lazy(() => import('./pages/Transfer'));
const ServiceRequests = lazy(() => import('./pages/ServiceRequests'));
const Profile         = lazy(() => import('./pages/Profile'));

// Simple guard — uses isAuthenticated from AuthContext
function Protected({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}
function Guest({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <PageLoader />;
  return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />

        {/* Public / guest */}
        <Route path="/signup"     element={<Guest><Signup /></Guest>} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/login"      element={<Guest><Login /></Guest>} />

        {/* Protected owner pages */}
        <Route element={<Protected><AppLayout /></Protected>}>
          <Route path="/dashboard"        element={<Dashboard />} />
          <Route path="/vehicles"         element={<Vehicles />} />
          <Route path="/services"         element={<Services />} />
          <Route path="/service-requests" element={<ServiceRequests />} />
          <Route path="/analytics"        element={<Analytics />} />
          <Route path="/transfer"         element={<Transfer />} />
          <Route path="/profile"          element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: { borderRadius: '12px', fontSize: '14px', fontFamily: 'DM Sans, sans-serif' },
            className: 'dark:!bg-[#1c2330] dark:!text-slate-100',
            duration: 3500,
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
