import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { serviceRequests as mockRequests } from '../utils/mockData';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [user,          setUser]          = useState(null);
  const [garage,        setGarage]        = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [requests,      setRequests]      = useState(mockRequests);
  const [notifications, setNotifications] = useState([]);
  const navigate = useNavigate();

  const updateRequestStatus = useCallback((id, status) => {
    setRequests(prev => prev.map(r => r.id === id ? { ...r, status } : r));
  }, []);

  const markNotificationRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  // ── Restore session on reload ────────────────────────────────────
  useEffect(() => {
    try {
      const token = localStorage.getItem('sv_token') || localStorage.getItem('garage_token');
      const saved = localStorage.getItem('sv_user')   || localStorage.getItem('garage_user');
      if (token && saved) {
        const parsed = JSON.parse(saved);
        if (parsed.role === 'garage_admin' && parsed.status === 'approved') setUser(parsed);
        else localStorage.clear();
      }
    } catch { localStorage.clear(); }
    finally  { setLoading(false); }
  }, []);

  // ── login(email, password) — called by Login.jsx ─────────────────
  const login = useCallback(async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });

      if (data.user.role !== 'garage_admin') {
        return { success: false, message: 'Access denied. Garage Admins only.' };
      }
      if (data.user.status === 'pending') {
        return { success: false, message: 'Your garage is awaiting admin approval.' };
      }
      if (data.user.status === 'blocked') {
        return { success: false, message: 'Your account has been blocked.' };
      }

      localStorage.setItem('sv_token',     data.token);
      localStorage.setItem('sv_user',      JSON.stringify(data.user));
      localStorage.setItem('garage_token', data.token);
      localStorage.setItem('garage_user',  JSON.stringify(data.user));
      setUser(data.user);
      return { success: true };
    } catch (err) {
      const errData = err.response?.data || {};
      const msg = errData.error || 'Login failed. Check your credentials.';
      return {
        success: false,
        message: msg,
        pendingApproval: errData.pendingApproval || false,
        rejected: errData.rejected || false,
        reason: errData.reason || null,
      };
    }
  }, []);

  // ── registerGarage ──────────────────────────────────────────────
  const registerGarage = useCallback(async (formData) => {
    try {
      const { data } = await api.post('/auth/register-garage', {
        name:                   formData.name,
        email:                  formData.email,
        phone:                  formData.phone,
        password:               formData.password,
        garageName:             formData.garageName,
        businessRegistrationNo: formData.businessRegistrationNo,
        serviceType:            formData.serviceType,
        address:                formData.address,
        city:                   formData.city,
        district:               formData.district,
        contactNumber:          formData.contactNumber,
        openingHours:           formData.openingHours,
        description:            formData.description,
      });
      return { success: true, message: data.message };
    } catch (err) {
      const msg = err.response?.data?.error || 'Registration failed.';
      return { success: false, message: msg };
    }
  }, []);

  // ── logout ───────────────────────────────────────────────────────
  const logout = useCallback(() => {
    ['sv_token','sv_user','garage_token','garage_user'].forEach(k => localStorage.removeItem(k));
    setUser(null);
    setGarage(null);
    navigate('/login');
  }, [navigate]);

  const value = {
    user,
    garage,
    setGarage,
    loading,
    login,
    logout,
    registerGarage,
    isAuthenticated: !!user,
    requests,
    updateRequestStatus,
    notifications,
    markNotificationRead,
    markAllRead,
    unreadCount,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp        = () => useContext(AppContext);
export const useAppContext = () => useContext(AppContext);
export default AppContext;
