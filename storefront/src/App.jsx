import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Inicio from './pages/Inicio';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Agendar from './pages/Agendar';
import Confirmacion from './pages/Confirmacion';
import MisCitas from './pages/MisCitas';

/** Solo pacientes con sesion; si no, a ingresar y luego de vuelta */
function RutaPaciente({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to={`/login?volver=${encodeURIComponent(pathname)}`} replace />;
  return children;
}

export default function App() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);

  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/agendar" element={<Agendar />} />
      <Route path="/confirmacion" element={<RutaPaciente><Confirmacion /></RutaPaciente>} />
      <Route path="/mis-citas" element={<RutaPaciente><MisCitas /></RutaPaciente>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
