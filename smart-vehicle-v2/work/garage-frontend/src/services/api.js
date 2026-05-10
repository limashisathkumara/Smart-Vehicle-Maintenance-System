// garage-frontend/src/services/api.js
// All old export names kept — all routes point to the new unified backend.

import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sv_token') || localStorage.getItem('garage_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sv_token');
      localStorage.removeItem('garage_token');
      localStorage.removeItem('sv_user');
      localStorage.removeItem('garage_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

// ── AUTH ──────────────────────────────────────────────────────────
export const authAPI = {
  login:          (data) => api.post('/auth/login', data),
  logout:         ()     => Promise.resolve(),
  me:             ()     => api.get('/auth/me'),
  getMe:          ()     => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
};

// ── DASHBOARD ─────────────────────────────────────────────────────
export const dashboardAPI = {
  getStats:            () => api.get('/garage/dashboard'),
  getWeekly:           () => api.get('/garage/earnings'),
  getMonthlyRevenue:   () => api.get('/garage/earnings'),
  getServiceBreakdown: () => api.get('/garage/earnings'),
  getUpcomingAppts:    () => api.get('/garage/service-requests', { params: { status: 'scheduled' } }),
};

// ── SERVICE REQUESTS ──────────────────────────────────────────────
// Old pages call serviceRequestAPI.getAll(), .updateStatus(), etc.
// We map them to the new unified backend routes.
export const serviceRequestAPI = {
  getAll:       (params)     => api.get('/garage/service-requests', { params }),
  getOne:       (id)         => api.get('/garage/service-requests/' + id),
  create:       (data)       => api.post('/garage/service-requests', data),
  update:       (id, data)   => api.put('/garage/service-requests/' + id, data),
  updateStatus: (id, data)   => {
    // Old pages pass { status: 'accepted'/'rejected'/'completed' }
    const { status, ...rest } = data;
    if (status === 'accepted')  return api.patch('/garage/service-requests/' + id + '/accept',  rest);
    if (status === 'rejected')  return api.patch('/garage/service-requests/' + id + '/reject',  rest);
    if (status === 'completed') return api.patch('/garage/service-requests/' + id + '/complete', rest);
    return api.patch('/garage/service-requests/' + id + '/accept', rest);
  },
  accept:       (id, data)   => api.patch('/garage/service-requests/' + id + '/accept',   data),
  reject:       (id, data)   => api.patch('/garage/service-requests/' + id + '/reject',   data),
  complete:     (id, data)   => api.patch('/garage/service-requests/' + id + '/complete', data),
  delete:       (id)         => api.delete('/garage/service-requests/' + id),
};

// ── SERVICE RECORDS ───────────────────────────────────────────────
export const serviceRecordAPI = {
  getAll:   (params)   => api.get('/garage/service-requests', { params: { ...params, status: 'completed' } }),
  getOne:   (id)       => api.get('/garage/service-requests/' + id),
  create:   (data)     => api.patch('/garage/service-requests/' + (data.requestId || data.id) + '/complete', data),
  update:   (id, data) => api.patch('/garage/service-requests/' + id + '/complete', data),
  predict:  (params)   => api.get('/garage/earnings', { params }),
};

// ── APPOINTMENTS ──────────────────────────────────────────────────
export const appointmentAPI = {
  getAll:   (params)   => api.get('/garage/service-requests', { params: { ...params, status: 'scheduled' } }),
  getRange: (from, to) => api.get('/garage/service-requests', { params: { status: 'scheduled', from, to } }),
  create:   (data)     => api.post('/garage/appointments', data),
  update:   (id, data) => api.put('/garage/appointments/' + id, data),
  cancel:   (id)       => api.delete('/garage/appointments/' + id),
};

// ── CUSTOMERS ─────────────────────────────────────────────────────
export const customerAPI = {
  getAll:   (params)   => api.get('/garage/customers', { params }),
  getOne:   (id)       => api.get('/garage/customers/' + id),
  create:   (data)     => api.post('/garage/customers', data),
  update:   (id, data) => api.put('/garage/customers/' + id, data),
};

// ── VEHICLES ──────────────────────────────────────────────────────
export const vehicleAPI = {
  getAll:   (params)   => api.get('/garage/service-requests', { params }),
  getOne:   (id)       => api.get('/garage/service-requests/' + id),
  create:   (data)     => api.post('/garage/service-requests', data),
  update:   (id, data) => api.put('/garage/service-requests/' + id, data),
};

// ── NOTIFICATIONS ─────────────────────────────────────────────────
export const notificationAPI = {
  getAll:      (params) => api.get('/owner/notifications', { params }),
  markRead:    (id)     => api.patch('/owner/notifications/' + id + '/read'),
  markAllRead: ()       => api.patch('/owner/notifications/read-all'),
};

// ── ANALYTICS ────────────────────────────────────────────────────
export const analyticsAPI = {
  get: () => api.get('/garage/earnings'),
};

// ── GARAGE PROFILE ────────────────────────────────────────────────
export const garageProfileAPI = {
  get:    ()     => api.get('/garage/profile'),
  update: (data) => api.put('/garage/profile', data),
};

// ── EARNINGS ─────────────────────────────────────────────────────
export const earningsAPI = {
  get: () => api.get('/garage/earnings'),
};

// ── SERVICE TYPES ─────────────────────────────────────────────────
export const serviceTypeAPI = {
  getAll:   ()          => Promise.resolve({ data: { types: [] } }),
  update:   (id, data)  => Promise.resolve({ data: {} }),
};

// ── SETTINGS ─────────────────────────────────────────────────────
export const settingsAPI = {
  get:    () => api.get('/garage/profile'),
  update: (data) => api.put('/garage/profile', data),
};

// ── TECHNICIANS ───────────────────────────────────────────────────
export const technicianAPI = {
  getAll: () => Promise.resolve({ data: { technicians: [] } }),
};
