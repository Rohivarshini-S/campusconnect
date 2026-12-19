import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api';
import { idOf } from '../utils';

const AuthContext = createContext(null);

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  // Saves token + user after login/register. Handles both response shapes:
  // { token, user: {...} }  or  { _id, name, ..., token }
  const saveSession = (data) => {
    const { token, user: nested, ...rest } = data;
    const profile = nested || rest;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(profile));
    setUser(profile);
    return profile;
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return saveSession(data);
  };

  const register = async (form) => {
    const { data } = await api.post('/auth/register', form);
    return saveSession(data);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  // On app start, re-check the profile with the server so changes
  // (like becoming an admin) show up without logging in again.
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then(({ data }) => {
        const fresh = data.user || data;
        if (fresh && fresh.email) {
          setUser((prev) => {
            const merged = { ...prev, ...fresh };
            localStorage.setItem('user', JSON.stringify(merged));
            return merged;
          });
        }
      })
      .catch(() => {});
  }, []);

  const value = {
    user,
    userId: idOf(user),
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);