import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('wondertoy_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('wondertoy_token')));

  useEffect(() => {
    const token = localStorage.getItem('wondertoy_token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiRequest('/auth/me')
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('wondertoy_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('wondertoy_token');
        localStorage.removeItem('wondertoy_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('wondertoy_token', data.token);
    localStorage.setItem('wondertoy_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const signup = async (payload) => {
    const data = await apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    localStorage.setItem('wondertoy_token', data.token);
    localStorage.setItem('wondertoy_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const completeOAuthLogin = async (token) => {
    localStorage.setItem('wondertoy_token', token);
    const data = await apiRequest('/auth/me');
    localStorage.setItem('wondertoy_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore network error on logout
    }
    localStorage.removeItem('wondertoy_token');
    localStorage.removeItem('wondertoy_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, completeOAuthLogin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
