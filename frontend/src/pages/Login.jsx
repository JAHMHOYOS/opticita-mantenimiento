import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/axiosClient';
import Icono from '../components/Icono';
import CampoClave from '../components/CampoClave';

const VITRINA = import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:5284';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await login(form.email, form.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.paciente ? 'Esta es el área del personal de la óptica. Los pacientes ingresan desde la vitrina.' : errorMessage(err));
      setEnviando(false);
    }
  };
  const cambiar = (c) => (e) => setForm({ ...form, [c]: e.target.value });

  return (
    <main className="pantalla-auth">
      <aside className="auth-lateral">
        <span className="logo"><span className="marca"><Icono n="ojo" /></span>OptiCita · Panel</span>
        <div>
          <h2>La agenda de la óptica en un solo lugar</h2>
          <ul>
            <li><Icono n="calendario" />Citas del día con asistencia en un clic</li>
            <li><Icono n="telefono" />Registra las citas que llegan por teléfono</li>
            <li><Icono n="grafico" />Informe de inasistencias por semana</li>
          </ul>
        </div>
        <p className="texto-sm">Acceso solo para la administradora y los profesionales.</p>
      </aside>
      <section className="auth-form">
        <div className="caja">
          <h1>Ingresar al panel</h1>
          <p className="intro">Usa tu correo de la óptica.</p>
          {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
          <form onSubmit={enviar} noValidate>
            <div className="campo"><label htmlFor="correo">Correo electrónico</label><input id="correo" className="entrada" type="email" autoComplete="email" value={form.email} onChange={cambiar('email')} /></div>
            <div className="campo"><label htmlFor="clave">Contraseña</label><CampoClave id="clave" value={form.password} onChange={cambiar('password')} autoComplete="current-password" /></div>
            <button className="btn btn-primario btn-lg btn-bloque" type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
          </form>
          <div className="alerta alerta-info texto-sm" style={{ marginTop: 24 }}>
            <Icono n="info" />
            <span>
              Demo:{' '}
              <button type="button" className="btn-enlace" onClick={() => setForm({ email: 'admin@opticita.co', password: 'Admin2026*' })}>administradora</button> o{' '}
              <button type="button" className="btn-enlace" onClick={() => setForm({ email: 'laura@opticita.co', password: 'Optica2026*' })}>profesional</button>.
              {' '}¿Eres paciente? <a href={`${VITRINA}/login`}>Ingresa en la vitrina</a>.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
