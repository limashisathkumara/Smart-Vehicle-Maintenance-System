import axios, { AxiosInstance } from 'axios'

const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sv_token') || localStorage.getItem('admin_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      ;['sv_token','sv_user','admin_token','admin_user'].forEach(k => localStorage.removeItem(k))
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ── AUTH ──────────────────────────────────────────────────────────
export const authAPI = {
  login:  (data: { email: string; password: string }) => api.post('/auth/login', data),
  getMe:  () => api.get('/auth/me'),
}

// ── DASHBOARD ─────────────────────────────────────────────────────
export const adminDashboardAPI = {
  get:          () => api.get('/admin/dashboard'),
  getStats:     () => api.get('/admin/dashboard'),
  getAnalytics: () => api.get('/admin/analytics'),
}
export const dashboardAPI = adminDashboardAPI

// ── USERS ─────────────────────────────────────────────────────────
export const usersAPI = {
  getAll:       (params?: object) => api.get('/admin/users', { params }),
  updateStatus: (id: number, status: string) => api.patch(`/admin/users/${id}/status`, { status }),
  delete:       (id: number) => api.delete(`/admin/users/${id}`),
}

// ── VEHICLES ──────────────────────────────────────────────────────
export const vehiclesAPI = {
  getAll:     (params?: object) => api.get('/admin/vehicles', { params }),
  getPending: ()                => api.get('/admin/vehicles/pending'),
  approve:    (id: number)      => api.patch(`/admin/vehicles/${id}/approve`),
  reject:     (id: number, reason: string) => api.patch(`/admin/vehicles/${id}/reject`, { reason }),
}

// ── GARAGES ───────────────────────────────────────────────────────
export const garagesAPI = {
  getAll:     (params?: object) => api.get('/admin/garages', { params }),
  getPending: ()                => api.get('/admin/garages/pending'),
  approve:    (id: number)      => api.patch(`/admin/garages/${id}/approve`),
  reject:     (id: number, reason: string) => api.patch(`/admin/garages/${id}/reject`, { reason }),
}

// ── SERVICE REQUESTS ──────────────────────────────────────────────
export const serviceRequestsAPI = {
  getAll: (params?: object) => api.get('/admin/service-requests', { params }),
}

// ── ANALYTICS ────────────────────────────────────────────────────
export const analyticsAPI = { get: () => api.get('/admin/analytics') }

// ── REPORTS ──────────────────────────────────────────────────────
export const reportsAPI = { get: () => api.get('/admin/reports') }

// ── AUDIT LOGS ───────────────────────────────────────────────────
export const auditLogsAPI = {
  get: (params?: object) => api.get('/admin/audit-logs', { params }),
}

// ── SETTINGS ─────────────────────────────────────────────────────
export const settingsAPI = {
  get:    () => Promise.resolve({ data: {} }),
  update: (_data: unknown) => Promise.resolve({ data: {} }),
}

// ── ADMIN COMBINED API ────────────────────────────────────────────
export const adminAPI = {
  getGarages:      (status?: string) =>
                     api.get('/admin/garages', { params: status ? { status } : {} }),
  approveGarage:   (id: number) =>
                     api.patch(`/admin/garages/${id}/approve`),
  rejectGarage:    (id: number, reason: string) =>
                     api.patch(`/admin/garages/${id}/reject`, { reason }),
  getUsers:        (params?: object) =>
                     api.get('/admin/users', { params }),
  updateUserStatus:(id: number, status: string) =>
                     api.patch(`/admin/users/${id}/status`, { status }),
  getTransfers:    (status?: string, risk?: string) =>
                     api.get('/admin/transfers', { params: { status, risk } }),
  approveTransfer: (id: number, note?: string) =>
                     api.patch(`/admin/transfers/${id}/approve`, { note }),
  rejectTransfer:  (id: number, reason: string) =>
                     api.patch(`/admin/transfers/${id}/reject`, { reason }),
}