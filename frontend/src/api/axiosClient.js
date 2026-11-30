import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4200/api';
const KEY = 'opticita-panel';

/** El token vive en sessionStorage: se borra al cerrar la pestana (computador compartido de la optica) */
export function getSession() {
  try { return JSON.parse(sessionStorage.getItem(KEY)) || null; } catch { return null; }
}
export function saveSession(session) {
  try {
    if (session) sessionStorage.setItem(KEY, JSON.stringify(session));
    else sessionStorage.removeItem(KEY);
  } catch { /* modo privado: la sesion dura mientras la pagina este abierta */ }
}

const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

api.interceptors.request.use((config) => {
  const s = getSession();
  if (s?.token) config.headers.Authorization = `Bearer ${s.token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Token vencido: AuthContext cierra la sesion en pantalla
    if (error.response?.status === 401 && !error.config.url.includes('/auth/')) {
      saveSession(null);
      window.dispatchEvent(new Event('session-expired'));
    }
    return Promise.reject(error);
  },
);

/** Mensaje para mostrar al usuario */
export function errorMessage(err) {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === 'ECONNABORTED' || !err?.response) return 'No pudimos conectar con la optica. Revisa tu internet e intenta de nuevo.';
  return 'Ocurrio un error inesperado. Intenta de nuevo.';
}

export default api;
