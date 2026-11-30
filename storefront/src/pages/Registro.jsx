import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/axiosClient';
import Icono from '../components/Icono';
import CampoClave from '../components/CampoClave';
import LateralAuth from '../components/LateralAuth';

const REGLAS = [
  ['Mínimo 8 caracteres', (p) => p.length >= 8],
  ['Una letra mayúscula', (p) => /[A-Z]/.test(p)],
  ['Un número', (p) => /\d/.test(p)],
  ['Un símbolo (* ! # $)', (p) => /[^A-Za-z0-9]/.test(p)],
];

function validar(f) {
  const e = {};
  if (f.fullName.trim().length < 3) e.fullName = 'Escribe tu nombre completo';
  if (f.document && !/^\d{6,10}$/.test(f.document.replace(/\D/g, ''))) e.document = 'Entre 6 y 10 dígitos';
  if (!/^3\d{9}$/.test(f.phone.replace(/\D/g, ''))) e.phone = 'Celular de 10 dígitos que empiece por 3';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = 'Escribe un correo válido, por ejemplo nombre@correo.com';
  if (!REGLAS.every(([, ok]) => ok(f.password))) e.password = 'La contraseña no cumple todas las reglas';
  if (!f.acceptsData) e.acceptsData = 'Debes aceptar la política de datos para crear la cuenta';
  return e;
}

export default function Registro() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const volver = params.get('volver')?.startsWith('/') && !params.get('volver').startsWith('//') ? params.get('volver') : '/agendar';
  const [f, setF] = useState({ fullName: '', document: '', phone: '', email: '', password: '', acceptsData: false, acceptsPromos: false });
  const [errores, setErrores] = useState({});
  const [tocado, setTocado] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiar = (campo) => (e) => {
    const nuevo = { ...f, [campo]: e.target.type === 'checkbox' ? e.target.checked : e.target.value };
    setF(nuevo);
    if (tocado) setErrores(validar(nuevo));
  };

  const enviar = async (e) => {
    e.preventDefault();
    setTocado(true);
    const v = validar(f);
    setErrores(v);
    if (Object.keys(v).length) {
      document.getElementById(Object.keys(v)[0])?.focus();
      return;
    }
    setError('');
    setEnviando(true);
    try {
      await register({ ...f, phone: f.phone.replace(/\D/g, ''), document: f.document.replace(/\D/g, '') });
      navigate(volver, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setEnviando(false);
    }
  };

  const Campo = ({ id, label, ayuda, children }) => (
    <div className={`campo${errores[id] ? ' con-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {errores[id] ? <span className="msj-error" id={`err-${id}`}><Icono n="alerta" />{errores[id]}</span> : ayuda && <span className="ayuda">{ayuda}</span>}
    </div>
  );

  return (
    <main className="pantalla-auth">
      <LateralAuth
        titulo="Crea tu cuenta en un minuto"
        puntos={[[null, 'Consulta los horarios libres en tiempo real'], [null, 'Guarda tus citas y tu historial de visitas'], [null, 'Recibe la confirmación en tu correo']]}
      />
      <section className="auth-form">
        <div className="caja" style={{ maxWidth: 520 }}>
          <h1>Crear cuenta</h1>
          <p className="intro">¿Ya tienes cuenta? <Link to={`/login?volver=${encodeURIComponent(volver)}`}>Ingresa aquí</Link></p>
          {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
          <form onSubmit={enviar} noValidate>
            {Campo({ id: 'fullName', label: 'Nombre completo', children: <input id="fullName" className="entrada" autoComplete="name" value={f.fullName} onChange={cambiar('fullName')} aria-invalid={!!errores.fullName} /> })}
            <div className="fila-campos">
              {Campo({ id: 'document', label: 'Documento (opcional)', children: <input id="document" className="entrada" inputMode="numeric" value={f.document} onChange={cambiar('document')} aria-invalid={!!errores.document} /> })}
              {Campo({ id: 'phone', label: 'Celular', ayuda: 'Para avisarte por WhatsApp', children: <input id="phone" className="entrada" type="tel" autoComplete="tel" placeholder="300 123 4567" value={f.phone} onChange={cambiar('phone')} aria-invalid={!!errores.phone} /> })}
            </div>
            {Campo({ id: 'email', label: 'Correo electrónico', children: <input id="email" className="entrada" type="email" autoComplete="email" placeholder="nombre@correo.com" value={f.email} onChange={cambiar('email')} aria-invalid={!!errores.email} /> })}
            <div className={`campo${errores.password ? ' con-error' : ''}`}>
              <label htmlFor="password">Contraseña</label>
              <CampoClave id="password" value={f.password} onChange={cambiar('password')} autoComplete="new-password" describedBy="reglas" />
              <ul className="reglas" id="reglas" aria-live="polite">
                {REGLAS.map(([texto, ok]) => (
                  <li key={texto} className={ok(f.password) ? 'ok' : ''}><Icono n={ok(f.password) ? 'circulo_check' : 'info'} />{texto}</li>
                ))}
              </ul>
            </div>
            <label className="check" style={{ margin: '8px 0 4px' }}>
              <input id="acceptsData" type="checkbox" checked={f.acceptsData} onChange={cambiar('acceptsData')} />
              <span>Autorizo el tratamiento de mis datos personales y de salud según la política de datos (Ley 1581 de 2012).</span>
            </label>
            {errores.acceptsData && <p className="msj-error texto-sm" style={{ color: 'var(--error)', marginBottom: 8 }}>{errores.acceptsData}</p>}
            <label className="check" style={{ margin: '8px 0 24px' }}>
              <input type="checkbox" checked={f.acceptsPromos} onChange={cambiar('acceptsPromos')} />
              <span>Quiero recibir promociones por correo (opcional).</span>
            </label>
            <button className="btn btn-primario btn-lg btn-bloque" type="submit" disabled={enviando}>{enviando ? 'Creando tu cuenta…' : 'Crear mi cuenta'}</button>
          </form>
        </div>
      </section>
    </main>
  );
}
