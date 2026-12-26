import { createContext, useContext, useState, useEffect } from 'react';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { requestGet, requestPost } from '@/utils/request';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('gercep_kurir_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('gercep_kurir_token');
    if (token && !user) {
      requestGet(API_ENDPOINTS.AUTH.PROFILE)
        .then((res) => {
          if (res?.data && ['admin', 'courier'].includes(res.data.role)) {
            setUser(res.data);
            localStorage.setItem('gercep_kurir_user', JSON.stringify(res.data));
          } else {
            localStorage.removeItem('gercep_kurir_token');
            localStorage.removeItem('gercep_kurir_user');
          }
        })
        .catch(() => {
          localStorage.removeItem('gercep_kurir_token');
          localStorage.removeItem('gercep_kurir_user');
          setUser(null);
        });
    }
  }, []);

  const login = async (identifier, password) => {
    setLoading(true);
    try {
      const res = await requestPost(API_ENDPOINTS.AUTH.LOGIN, {
        email: identifier,
        password,
      });
      const { token, user: loggedUser } = res.data;
      if (!['admin', 'courier'].includes(loggedUser?.role)) {
        throw new Error('Akun ini bukan akun Admin atau Kurir GERCEP EXPRES.');
      }
      localStorage.setItem('gercep_kurir_token', token);
      localStorage.setItem('gercep_kurir_user', JSON.stringify(loggedUser));
      setUser(loggedUser);
      return loggedUser;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('gercep_kurir_token');
    localStorage.removeItem('gercep_kurir_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        isCourier: user?.role === 'courier',
        login,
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
