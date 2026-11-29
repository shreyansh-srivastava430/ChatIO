import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('chatio_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('chatio_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const res = await authService.getMe();
          if (res.success && res.user) {
            setUser(res.user);
            localStorage.setItem('chatio_user', JSON.stringify(res.user));
          }
        } catch (err) {
          console.error('Session expired or invalid:', err);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [token]);

  const login = async (identifierOrEmail, password) => {
    const payload = typeof identifierOrEmail === 'object'
      ? identifierOrEmail
      : { identifier: identifierOrEmail, password };
    const res = await authService.login(payload);
    if (res.success) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('chatio_token', res.token);
      localStorage.setItem('chatio_user', JSON.stringify(res.user));
    }
    return res;
  };

  const sendOtp = async (data) => {
    return await authService.sendOtp(data);
  };

  const verifyOtp = async (identifier, otp) => {
    const res = await authService.verifyOtp({ identifier, otp });
    if (res.success) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('chatio_token', res.token);
      localStorage.setItem('chatio_user', JSON.stringify(res.user));
    }
    return res;
  };

  const register = async (data) => {
    const res = await authService.register(data);
    if (res.success) {
      setUser(res.user);
      setToken(res.token);
      localStorage.setItem('chatio_token', res.token);
      localStorage.setItem('chatio_user', JSON.stringify(res.user));
    }
    return res;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
    localStorage.removeItem('chatio_token');
    localStorage.removeItem('chatio_user');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('chatio_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        loading,
        login,
        register,
        sendOtp,
        verifyOtp,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

