import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { getSession, saveSession } from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    return data; // quien llama decide: paciente se queda, personal va al panel
  }, []);

  const start = useCallback((data) => {
    saveSession(data);
    setSession(data);
  }, []);

  const register = useCallback(async (form) => {
    const { data } = await api.post('/auth/register', form);
    start(data);
    return data;
  }, [start]);

  const logout = useCallback(() => {
    saveSession(null);
    setSession(null);
  }, []);

  useEffect(() => {
    const onExpired = () => setSession(null);
    window.addEventListener('session-expired', onExpired);
    return () => window.removeEventListener('session-expired', onExpired);
  }, []);

  const value = useMemo(() => ({ user: session?.user || null, login, start, register, logout }), [session, login, start, register, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
