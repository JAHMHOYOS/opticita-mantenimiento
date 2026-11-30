import { useState } from 'react';
import Icono from './Icono';

/** Campo de contrasena con boton "mostrar" (hallazgo de las pruebas de usabilidad) */
export default function CampoClave({ id, value, onChange, autoComplete, describedBy }) {
  const [ver, setVer] = useState(false);
  return (
    <div className="con-icono">
      <input id={id} className="entrada" type={ver ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} aria-describedby={describedBy} required />
      <button type="button" className="btn-icono" onClick={() => setVer(!ver)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
        <Icono n={ver ? 'ocultar' : 'ojo_ver'} />
      </button>
    </div>
  );
}
