import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import type { AdminUser } from '../types/admin';

const isValidToken = (value: string | null): value is string =>
  Boolean(value && !value.startsWith('local-auth-token-'));

export function useAuth() {
  const [token, setToken] = useState<string | null>(() => {
    const saved = localStorage.getItem('admin_token');
    if (!isValidToken(saved)) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      return null;
    }
    return saved;
  });
  const [user, setUser] = useState<AdminUser | null>(() => {
    const savedToken = localStorage.getItem('admin_token');
    if (!isValidToken(savedToken)) return null;
    try {
      const saved = localStorage.getItem('admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isValidToken(token)) {
      localStorage.setItem('admin_token', token);
    } else {
      localStorage.removeItem('admin_token');
    }
  }, [token]);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.post('/admin/login', { email, password });
      const { token: receivedToken, user: receivedUser } = response.data;
      setToken(receivedToken);
      setUser(receivedUser);
      localStorage.setItem('admin_token', receivedToken);
      localStorage.setItem('admin_user', JSON.stringify(receivedUser));
      return true;
    } catch (err: any) {
      const message =
        err.response?.data?.errors?.email?.[0] ||
        err.response?.data?.message ||
        'Login failed. Please check your credentials and server connection.';
      setError(message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (token) {
        await api.post('/admin/logout');
      }
    } catch {
      // ignore logout failure
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      window.location.href = '/admin/login';
    }
  }, [token]);

  return {
    token,
    user,
    isAuthenticated: Boolean(token),
    loading,
    error,
    login,
    logout,
  };
}

