import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sv_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('sv_token');
      localStorage.removeItem('sv_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;

export const authAPI = {
  signup:      (data) => api.post('/auth/register-owner', data),
  login:       (data) => api.post('/auth/login', data),
  googleAuth:  (data) => api.post('/auth/google', data),
  getMe:       ()     => api.get('/auth/me'),
  verifyOTP:   (data) => api.post('/auth/verify-otp', data),
  resendOTP:   (data) => api.post('/auth/resend-otp', data),
};

export const vehicleAPI = {
  getAll:        ()         => api.get('/owner/vehicles'),
  getOne:        (id)       => api.get('/owner/vehicles/' + id),
  create:        (data)     => api.post('/owner/vehicles/register', data),
  register:      (data)     => api.post('/owner/vehicles/register', data),
  update:        (id, data) => api.put('/owner/vehicles/' + id, data),
  remove:        (id)       => api.delete('/owner/vehicles/' + id),
  updateMileage: (id, data) => api.patch('/owner/vehicles/' + id + '/mileage', data),
};

export const serviceAPI = {
  getAll:       (params) => api.get('/owner/service-records', { params }),
  getOne:       (id)     => api.get('/owner/service-records/' + id),
  getReminders: ()       => api.get('/owner/reminders'),
  getAnalytics: (params) => api.get('/owner/analytics', { params }),
  create:       (data)   => api.post('/owner/service-records', data),
  remove:       (id)     => api.delete('/owner/service-records/' + id),
};

export const serviceRecordAPI = {
  getAll:       ()          => api.get('/owner/service-records'),
  getByVehicle: (vehicleId) => api.get('/owner/service-records', { params: { vehicleId } }),
};

export const serviceRequestAPI = {
  getAll:     ()     => api.get('/owner/service-requests'),
  getGarages: ()     => api.get('/owner/garages'),
  create:     (data) => api.post('/owner/service-requests', data),
  cancel:     (id)   => api.patch('/owner/service-requests/' + id + '/cancel'),
};

export const garageAPI = {
  getApproved:   ()       => api.get('/owner/garages'),
  getProfile:    ()       => api.get('/garage/profile'),
  upsertProfile: (data)   => api.post('/garage/profile', data),
  getRequests:   (params) => api.get('/garage/service-requests', { params }),
  updateRequest: (id, d)  => api.patch('/garage/service-requests/' + id, d),
  getStats:      ()       => api.get('/garage/dashboard'),
};

export const notifAPI = {
  getAll:      ()   => api.get('/owner/notifications'),
  markRead:    (id) => api.patch('/owner/notifications/' + id + '/read'),
  markAllRead: ()   => api.patch('/owner/notifications/read-all'),
  remove:      (id) => api.delete('/owner/notifications/' + id),
};

export const reportAPI = {
  serviceHistory: (vehicleId) => api.get('/owner/reports/service-history',
    { params: { vehicleId }, responseType: 'blob' }),
  maintenance: () => api.get('/owner/reports/maintenance',
    { responseType: 'blob' }),
};

// ── Ownership Transfer API ───────────────────────────────────────
// Uses the new RESTful routes: /api/owner/vehicles/:id/transfer/*
export const transferAPI = {
  getVehicles:  ()            => api.get('/owner/vehicles'),
  sendOTP:      (data)        => {
    const vid = parseInt(data.vehicle_id);
    if (!vid || isNaN(vid)) return Promise.reject(new Error('Invalid vehicle ID'));
    // Normalize to camelCase so backend receives newOwnerEmail (not new_owner_email)
    const payload = {
      newOwnerEmail: data.new_owner_email || data.newOwnerEmail,
    };
    return api.post(`/owner/vehicles/${vid}/transfer/send-otp`, payload);
  },
  verifyOTP:    (data)        => {
    const vid = parseInt(data.vehicle_id);
    if (!vid || isNaN(vid)) return Promise.reject(new Error('Invalid vehicle ID'));
    return api.post(`/owner/vehicles/${vid}/transfer/verify-otp`, data);
  },
  getHistory:   ()            => api.get('/owner/transfers/history'),
  getStatus:    (id)          => api.get(`/owner/transfers/status/${id}`),
  checkOwner:   (data)        => api.post('/owner/transfer/check-owner', data),
};

export const adminAPI = {
  getDashboard:  ()         => api.get('/admin/dashboard'),
  getUsers:      (params)   => api.get('/admin/users', { params }),
  updateUser:    (id, data) => api.put('/admin/users/' + id, data),
  deleteUser:    (id)       => api.delete('/admin/users/' + id),
  getGarages:    ()         => api.get('/admin/garages'),
  approveGarage: (id, data) => api.patch('/admin/garages/' + id + '/approve', data),
  rejectGarage:  (id, data) => api.patch('/admin/garages/' + id + '/reject', data),
  deleteGarage:  (id)       => api.delete('/admin/garages/' + id),
  getAnalytics:  ()         => api.get('/admin/analytics'),
  getAuditLogs:  (params)   => api.get('/admin/audit-logs', { params }),
};
