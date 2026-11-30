import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/axiosClient';
import Icono from '../components/Icono';
import CampoClave from '../components/CampoClave';
import LateralAuth from '../components/LateralAuth';

const PANEL_URL = import.meta.env.VITE_PANEL_URL || 'http://localhost:5283';

/** Solo se aceptan rutas internas para volver (evita redirecciones a otros sitios) */
const rutaSegura = (r) => (r && r.startsWith('/') && !r.startsWith('//') ? r : '/mis-citas');

export default function Login() {
  const { login, start } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const volver = rutaSegura(params.get('volver'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const data = await login(form.email, form.password);
      if (data.user.role === 'paciente') {
        start(data);
        navigate(volver, { replace: true });
      } else {
        // Personal de la optica: el sistema detecta el rol y lo lleva al panel (sin selector de rol)
        window.location.href = `${PANEL_URL}/#token=${encodeURIComponent(data.token)}`;
      }
    } catch (err) {
      setError(errorMessage(err));
      setEnviando(false);
    }
  };

  const cambiar = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });
  const demo = (email, password) => setForm({ email, password });

  return (
    <main className="pantalla-auth">
      <LateralAuth
        titulo="Tu salud visual, sin filas ni llamadas"
        puntos={[['calendario', 'Agenda, reprograma o cancela en segundos'], ['campana', 'Recibe un recordatorio un día antes'], ['escudo', 'Tus datos protegidos según la Ley 1581 de 2012']]}
      />
      <section className="auth-form">
        <div className="caja">
          <Link className="btn btn-terciario" to="/" style={{ marginLeft: -12, marginBottom: 24 }}><Icono n="flecha_izq" />Volver a la vitrina</Link>
          <h1>Ingresar</h1>
          <p className="intro">Usa el correo y la contraseña con los que te registraste.</p>
          {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
          <form onSubmit={enviar} noValidate>
            <div className="campo">
              <label htmlFor="correo">Correo electrónico</label>
              <input id="correo" className="entrada" type="email" autoComplete="email" placeholder="nombre@correo.com" value={form.email} onChange={cambiar('email')} required />
            </div>
            <div className="campo">
              <label htmlFor="clave">Contraseña</label>
              <CampoClave id="clave" value={form.password} onChange={cambiar('password')} autoComplete="current-password" />
            </div>
            <button className="btn btn-primario btn-lg btn-bloque" type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
          </form>
          <div className="separador">¿Primera vez en OptiCita?</div>
          <Link className="btn btn-secundario btn-lg btn-bloque" to={`/registro${params.get('volver') ? `?volver=${encodeURIComponent(volver)}` : ''}`}>Crear una cuenta</Link>
          <p className="leyenda" style={{ marginTop: 24, textAlign: 'center' }}>El sistema reconoce automáticamente si eres paciente, profesional o administrador.</p>
          <div className="alerta alerta-info texto-sm" style={{ marginTop: 16 }}>
            <Icono n="info" />
            <span>
              Cuentas de prueba:{' '}
              <button type="button" className="btn-enlace" onClick={() => demo('andrea@correo.com', 'Paciente2026*')}>paciente</button>,{' '}
              <button type="button" className="btn-enlace" onClick={() => demo('laura@opticita.co', 'Optica2026*')}>profesional</button> y{' '}
              <button type="button" className="btn-enlace" onClick={() => demo('admin@opticita.co', 'Admin2026*')}>administradora</button>.
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
