import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { getSession, saveSession } from '../api/axiosClient';

const AuthContext = createContext(null);
const STAFF = ['admin', 'profesional'];

/**
 * Sesion del panel. Si el personal ingreso desde la vitrina, llega con #token=... en la URL:
 * se valida con /auth/me, se guarda y se borra de la barra de direcciones.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(getSession);
  const [listo, setListo] = useState(!window.location.hash.includes('token='));

  useEffect(() => {
    const m = window.location.hash.match(/token=([^&]+)/);
    if (!m) return;
    const token = decodeURIComponent(m[1]);
    window.history.replaceState(null, '', window.location.pathname);
    saveSession({ token });
    api.get('/auth/me')
      .then(({ data }) => {
        if (STAFF.includes(data.role)) { saveSession({ token, user: data }); setSession({ token, user: data }); } else saveSession(null);
      })
      .catch(() => saveSession(null))
      .finally(() => setListo(true));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (!STAFF.includes(data.user.role)) {
      const err = new Error('paciente');
      err.paciente = true;
      throw err;
    }
    saveSession(data);
    setSession(data);
    return data;
  }, []);

  const logout = useCallback(() => { saveSession(null); setSession(null); }, []);

  useEffect(() => {
    const onExpired = () => setSession(null);
    window.addEventListener('session-expired', onExpired);
    return () => window.removeEventListener('session-expired', onExpired);
  }, []);

  const user = session?.user || null;
  const value = useMemo(() => ({ user, listo, isAdmin: user?.role === 'admin', login, logout }), [user, listo, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
