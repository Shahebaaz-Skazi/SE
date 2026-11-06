import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);
// Demo sessions are opt-in only. Falling back after a failed sign-in creates a
// fake token, which hides API failures behind empty dashboard values.
const demoAuthEnabled = import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';

const ensureUserPermissions = (userData) => {
  if (!userData) return null;
  const role = userData.role || 'VIEWER';
  if (Array.isArray(userData.allowedModules) && userData.allowedModules.length > 0) {
    return userData;
  }
  let allowedModules = ['dashboard'];
  if (role === 'OWNER') {
    allowedModules = ['dashboard', 'workforce', 'attendance', 'finance', 'payroll', 'operations', 'settings'];
  } else if (role === 'ACCOUNTANT') {
    allowedModules = ['dashboard', 'finance', 'payroll', 'operations'];
  } else if (role === 'HR') {
    allowedModules = ['dashboard', 'workforce', 'attendance', 'operations'];
  } else if (role === 'SUPERVISOR') {
    allowedModules = ['dashboard', 'workforce', 'attendance', 'operations'];
  } else if (role === 'VIEWER') {
    allowedModules = ['dashboard', 'workforce'];
  }
  return { ...userData, allowedModules };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setLoading(false);
        return;
      }
      if (token.startsWith('demo-jwt-token-')) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('cachedUser');
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        const enriched = ensureUserPermissions(data);
        setUser(enriched);
        localStorage.setItem('cachedUser', JSON.stringify(enriched));
      } catch (err) {
        if (err.response?.status === 401 || (err.response?.status === 403 && err.response?.data?.error === 'Invalid token')) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('cachedUser');
          setUser(null);
        } else {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('cachedUser');
          setUser(null);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      const enriched = ensureUserPermissions(data.user);
      localStorage.setItem('accessToken', data.accessToken);
      localStorage.setItem('refreshToken', data.refreshToken);
      localStorage.setItem('cachedUser', JSON.stringify(enriched));
      setUser(enriched);
      return enriched;
    } catch (err) {
      // Only allow a deliberately enabled offline demo when the API is unreachable.
      // Authentication errors must remain visible so the UI never displays fake
      // zero-value data for an invalid session.
      const canUseDemoFallback = demoAuthEnabled && !err.response;
      if (canUseDemoFallback) {
        console.warn('Backend server offline or unreachable. Initiating demo session fallback...', err);
        const lower = (email || '').toLowerCase().trim();
        let role = 'OWNER';
        let name = 'Sonali Patil (Director)';
        let assignedSites;

        if (lower.includes('hr')) {
          role = 'HR';
          name = 'Rahul HR';
        } else if (lower.includes('accountant') || lower.includes('account')) {
          role = 'ACCOUNTANT';
          name = 'Amit Accountant';
        } else if (lower.includes('supervisor')) {
          role = 'SUPERVISOR';
          name = 'Kiran Supervisor';
          assignedSites = ['site-tm-1', 'site-tm-2'];
        } else if (lower.includes('viewer')) {
          role = 'VIEWER';
          name = 'Vikas Viewer';
        }

        const fallbackUser = ensureUserPermissions({
          id: `usr-demo-${Date.now()}`,
          email: lower || 'owner@sonali.com',
          name,
          role,
          assignedSites,
        });
        const demoToken = 'demo-jwt-token-' + btoa(JSON.stringify(fallbackUser));
        localStorage.setItem('accessToken', demoToken);
        localStorage.setItem('refreshToken', demoToken);
        localStorage.setItem('cachedUser', JSON.stringify(fallbackUser));
        setUser(fallbackUser);
        return fallbackUser;
      }
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('cachedUser');
    setUser(null);
  };

  const hasRole = (allowedRoles) => {
    if (!user) return false;
    return allowedRoles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
