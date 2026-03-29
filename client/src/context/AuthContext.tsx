import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { authAPI } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string, role?: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: User) => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface Props {
  children: ReactNode;
}

export const AuthProvider: React.FC<Props> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  console.log('[AuthProvider] Render/State:', { userEmail: user?.email, token: token ? 'present' : 'null', loading });

  useEffect(() => {
    console.log('[AuthProvider] useEffect mounted. Token from localStorage:', token ? 'present' : 'null');
    if (token) {
      validateToken();
    } else {
      setLoading(false);
    }
    // Only run on initial mount, not on token changes (e.g., after login)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const validateToken = async () => {
    console.log('[AuthProvider] validateToken called with token:', token ? 'present' : 'null');
    try {
      console.log('[AuthProvider] Calling authAPI.getProfile()...');
      const response = await authAPI.getProfile();
      console.log('[AuthProvider] getProfile success:', response.data);
      setUser(response.data.user);
      setError(null);
    } catch (err: any) {
      console.error('[AuthProvider] Token validation error:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      const status = err.response?.status;
      // Only clear auth if token is invalid or expired (401/403)
      if (status === 401 || status === 403) {
        console.log('[AuthProvider] Clearing invalid token from storage');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        setError('Session expired. Please log in again.');
      } else {
        // For other errors (network, server), keep current state but clear loading
        console.error('[AuthProvider] Non-auth error during validation, keeping current state');
        // Still clear loading, but don't clear user/token
      }
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    console.log('[AuthProvider] login called with email:', email);
    try {
      console.log('[AuthProvider] Calling authAPI.login()...');
      const response = await authAPI.login(email, password);
      const { user, token } = response.data;
      console.log('[AuthProvider] Login response received:', { user: user.email, token: token.substring(0, 20) + '...' });

      console.log('[AuthProvider] Writing to localStorage');
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      console.log('[AuthProvider] Calling setToken and setUser');
      setToken(token);
      setUser(user);
      setError(null);
      console.log('[AuthProvider] Auth state updated (after setState)');
    } catch (err: any) {
      console.error('[AuthProvider] Login error:', {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message
      });
      const errorMessage = err.response?.data?.error || 'Login failed';
      setError(errorMessage);
      throw err;
    }
  };

  const register = async (email: string, password: string, name: string, role?: string) => {
    try {
      const response = await authAPI.register(email, password, name, role);
      const { user, token } = response.data;

      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setToken(token);
      setUser(user);
      setError(null);
    } catch (err: any) {
      const errorMessage = err.response?.data?.error || 'Registration failed';
      setError(errorMessage);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        login,
        register,
        logout,
        updateUser,
        clearError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
