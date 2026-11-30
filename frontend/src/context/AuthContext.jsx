import { createContext, useContext, useEffect, useState } from 'react';
import { API_ENDPOINTS } from '../utils/endpoints';
import { request } from '../utils/request';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('mahatani_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('mahatani_token');
    if (token && !user) {
      request
        .get(API_ENDPOINTS.AUTH.PROFILE)
        .then((res) => {
          if (res?.data) {
            setUser(res.data);
            localStorage.setItem('mahatani_user', JSON.stringify(res.data));
          }
        })
        .catch(() => {
          localStorage.removeItem('mahatani_token');
          localStorage.removeItem('mahatani_user');
          setUser(null);
        });
    }
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.AUTH.LOGIN, { email, password });
      const { token, user: loggedUser } = res.data;
      localStorage.setItem('mahatani_token', token);
      localStorage.setItem('mahatani_user', JSON.stringify(loggedUser));
      setUser(loggedUser);
      return loggedUser;
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload) => {
    setLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.AUTH.REGISTER, payload);
      const { token, user: newUser } = res.data;
      localStorage.setItem('mahatani_token', token);
      localStorage.setItem('mahatani_user', JSON.stringify(newUser));
      setUser(newUser);
      return newUser;
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async (payload) => {
    setLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.AUTH.PROFILE, payload);
      localStorage.setItem('mahatani_user', JSON.stringify(res.data));
      setUser(res.data);
      return res.data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('mahatani_token');
    localStorage.removeItem('mahatani_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
