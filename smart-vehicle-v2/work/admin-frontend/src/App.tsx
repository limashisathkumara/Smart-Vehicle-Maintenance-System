import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useAppSelector } from './hooks/redux'
import AdminLayout from './components/layout/AdminLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import VehiclesPage from './pages/VehiclesPage'
import ServicesPage from './pages/ServicesPage'
import ServiceCentersPage from './pages/ServiceCentersPage'
import GarageApprovalsPage from './pages/GarageApprovalsPage'
import OwnershipTransfersPage from './pages/OwnershipTransfersPage'
import AnalyticsPage from './pages/AnalyticsPage'
import ReportsPage from './pages/ReportsPage'
import AuditLogsPage from './pages/AuditLogsPage'
import SettingsPage from './pages/SettingsPage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAppSelector(s => s.auth)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (user?.role !== 'system_admin') return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  const { darkMode } = useAppSelector(s => s.ui)

  useEffect(() => {
    if (darkMode) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [darkMode])

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000, style: { fontFamily: 'Inter, sans-serif', fontSize: '14px' } }} />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"            element={<DashboardPage />} />
          <Route path="users"                element={<UsersPage />} />
          <Route path="vehicles"             element={<VehiclesPage />} />
          <Route path="services"             element={<ServicesPage />} />
          <Route path="service-centers"      element={<ServiceCentersPage />} />
          <Route path="garage-approvals"     element={<GarageApprovalsPage />} />
          <Route path="ownership-transfers"  element={<OwnershipTransfersPage />} />
          <Route path="analytics"            element={<AnalyticsPage />} />
          <Route path="reports"              element={<ReportsPage />} />
          <Route path="audit-logs"           element={<AuditLogsPage />} />
          <Route path="settings"             element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
