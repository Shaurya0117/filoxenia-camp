import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';
import { jwtDecode } from 'jwt-decode';
import { getDemoProfile } from '../lib/demoStore';

const AuthContext = createContext(null);

const DEMO_FALLBACK_CREDENTIALS = {
  parent: {
    name: 'Elena Papadopoulos',
    email: 'demo-parent@filoxenia.com',
    role: 'parent',
  },
  admin: {
    name: 'Nikos Nikolaidis',
    email: 'demo-admin@filoxenia.com',
    role: 'admin',
  },
  staff: {
    name: 'Maria Georgiou',
    email: 'demo-staff@filoxenia.com',
    role: 'staff',
  },
};

const DEMO_FALLBACK_SECRET = 'FiloxeniaDemo2026!';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const decoded = jwtDecode(token);
        setUser(decoded);
      } catch (err) {
        localStorage.removeItem('token');
      }
    } else {
      const demoRole = localStorage.getItem('filoxenia_demo_role');
      const profile = demoRole ? getDemoProfile(demoRole) : null;
      if (profile) {
        setUser(profile);
      } else {
        localStorage.removeItem('filoxenia_demo_role');
      }
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    localStorage.removeItem('filoxenia_demo_role');
    const response = await api.post('/auth/login', { email, password });
    const { token, user: userData } = response.data;
    localStorage.setItem('token', token);
    setUser(userData);
    return userData;
  };

  const demoLogin = async (role) => {
    localStorage.removeItem('filoxenia_demo_role');
    try {
      const response = await api.post('/auth/demo', { role }, { timeout: 4000 });
      const { token, user: userData } = response.data;
      localStorage.setItem('token', token);
      setUser(userData);
      return userData;
    } catch (err) {
      // Fallback if live backend doesn't have /auth/demo yet
      if (err.response?.status === 404 && DEMO_FALLBACK_CREDENTIALS[role]) {
        const profile = DEMO_FALLBACK_CREDENTIALS[role];
        try {
          return await login(profile.email, DEMO_FALLBACK_SECRET);
        } catch (loginErr) {
          if (loginErr.response?.status === 401) {
            await api.post('/auth/register', {
              name: profile.name,
              email: profile.email,
              password: DEMO_FALLBACK_SECRET,
              role: profile.role,
            });
            return await login(profile.email, DEMO_FALLBACK_SECRET);
          }
          // Fall through to sandbox preview if database is unavailable
        }
      }

      // If backend DB is offline/paused (e.g. ENOTFOUND or 500/network), activate explicit Demo Preview Mode
      const demoProfile = getDemoProfile(role);
      if (demoProfile && (!err.response || err.response.status >= 500 || err.response.status === 404)) {
        localStorage.removeItem('token');
        localStorage.setItem('filoxenia_demo_role', role);
        setUser(demoProfile);
        return demoProfile;
      }

      throw err;
    }
  };

  const register = async (name, email, password, role) => {
    localStorage.removeItem('filoxenia_demo_role');
    const response = await api.post('/auth/register', { name, email, password, role });
    return response.data.user;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('filoxenia_demo_role');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, demoLogin, register, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
