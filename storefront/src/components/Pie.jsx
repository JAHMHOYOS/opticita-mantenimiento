import { Link } from 'react-router-dom';
import Icono from './Icono';
import { useClinica, enlaceWhatsApp } from '../lib/clinica';

export default function Pie() {
  const c = useClinica();
  return (
    <footer className="pie">
      <div className="contenedor">
        <div>
          <Link className="logo" to="/"><span className="marca"><Icono n="ojo" /></span>Sinú Visión</Link>
          <p>Óptica y consultorio de optometría. Cuidamos tu salud visual con citas puntuales y atención cercana.</p>
        </div>
        <div><h4>Contacto</h4><ul><li>{c.address}</li><li>{c.phone}</li><li><a href={enlaceWhatsApp(c.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a></li></ul></div>
        <div><h4>Horario</h4><ul><li>Lun a vie: 8:00 a. m. a 6:00 p. m.</li><li>Sáb: 2:00 p. m. a 6:00 p. m.</li></ul></div>
        <div><h4>Mi cuenta</h4><ul><li><Link to="/login">Ingresar</Link></li><li><Link to="/registro">Crear cuenta</Link></li><li><Link to="/mis-citas">Mis citas</Link></li></ul></div>
        <p className="legal">© 2026 Óptica Sinú Visión · Política de tratamiento de datos personales (Ley 1581 de 2012) · Negocio ficticio con fines académicos.</p>
      </div>
    </footer>
  );
}
