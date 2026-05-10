// AuthContext.jsx — matches exactly what Login.jsx and Signup.jsx expect
// login(token, user) — the page already fetched the token, we just store it
// isAuthenticated   — boolean flag used by Protected/Guest route guards

import { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Restore session on page reload ──────────────────────────────
  useEffect(() => {
    try {
      const token = localStorage.getItem('sv_token');
      const saved = localStorage.getItem('sv_user');
      if (token && saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      localStorage.removeItem('sv_token');
      localStorage.removeItem('sv_user');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── login(token, user) — called by Login.jsx and Signup.jsx ─────
  // The pages call the API themselves, then pass the result here.
  const login = useCallback((token, userData) => {
    localStorage.setItem('sv_token', token);
    localStorage.setItem('sv_user',  JSON.stringify(userData));
    setUser(userData);
  }, []);

  // ── logout ───────────────────────────────────────────────────────
  const logout = useCallback(() => {
    localStorage.removeItem('sv_token');
    localStorage.removeItem('sv_user');
    setUser(null);
  }, []);

  // ── updateUser — used by Profile page ────────────────────────────
  const updateUser = useCallback((updates) => {
    setUser(prev => {
      const next = { ...prev, ...updates };
      localStorage.setItem('sv_user', JSON.stringify(next));
      return next;
    });
  }, []);

  const value = {
    user,
    currentUser:     user,                 // alias used by some pages
    isAuthenticated: !!user,               // boolean guard
    loading,
    login,
    logout,
    updateUser,
    setCurrentUser:  updateUser,           // alias
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth        = () => useContext(AuthContext);
export const useAuthContext = () => useContext(AuthContext);   // alias
export default AuthContext;
