import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Agenda from './pages/Agenda';
import Servicios from './pages/Servicios';
import Profesionales from './pages/Profesionales';
import Informe from './pages/Informe';

function Privada({ children, soloAdmin }) {
  const { user, listo, isAdmin } = useAuth();
  if (!listo) return <p className="cargando" style={{ padding: 32 }}>Validando sesión…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (soloAdmin && !isAdmin) return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<Privada><Dashboard /></Privada>} />
      <Route path="/agenda" element={<Privada><Agenda /></Privada>} />
      <Route path="/servicios" element={<Privada soloAdmin><Servicios /></Privada>} />
      <Route path="/profesionales" element={<Privada soloAdmin><Profesionales /></Privada>} />
      <Route path="/informe" element={<Privada><Informe /></Privada>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
