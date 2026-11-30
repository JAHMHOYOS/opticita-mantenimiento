import { Link } from 'react-router-dom';
import Icono from './Icono';
import { useClinica } from '../lib/clinica';

export default function LateralAuth({ titulo, puntos, icono = 'check' }) {
  const c = useClinica();
  return (
    <aside className="auth-lateral">
      <Link className="logo" to="/"><span className="marca"><Icono n="ojo" /></span>Sinú Visión</Link>
      <div>
        <h2>{titulo}</h2>
        <ul>{puntos.map(([ico, texto]) => <li key={texto}><Icono n={ico || icono} />{texto}</li>)}</ul>
      </div>
      <p className="texto-sm">¿Necesitas ayuda? Escríbenos por WhatsApp al {c.whatsapp.replace(/^57(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3')}.</p>
    </aside>
  );
}
