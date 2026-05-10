// admin-frontend/src/context/AuthContext.tsx

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
  avatar_url?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser]       = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('sv_token') || localStorage.getItem('admin_token');
    const saved = localStorage.getItem('sv_user')   || localStorage.getItem('admin_user');
    if (token && saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.role === 'system_admin') {
          setUser(parsed);
          localStorage.setItem('sv_token', token);
          localStorage.setItem('sv_user', JSON.stringify(parsed));
        } else {
          localStorage.clear();
        }
      } catch { localStorage.clear(); }
    }
    setLoading(false);
  }, []);

  const login = async (email: string, password: string) => {
    const { data } = await authAPI.login({ email, password });

    if (data.user.role !== 'system_admin') {
      throw new Error('Access denied. This portal is for System Admins only.');
    }

    localStorage.setItem('sv_token',    data.token);
    localStorage.setItem('sv_user',     JSON.stringify(data.user));
    localStorage.setItem('admin_token', data.token);
    localStorage.setItem('admin_user',  JSON.stringify(data.user));

    setUser(data.user);
    navigate('/dashboard');
  };

  const logout = () => {
    localStorage.removeItem('sv_token');
    localStorage.removeItem('sv_user');
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    setUser(null);
    navigate('/login');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
};

export default AuthContext;
