import { useEffect, useRef } from 'react';
import Icono from './Icono';

/** Ventana modal accesible: Esc cierra, el foco entra al abrir y vuelve al cerrar */
export default function Modal({ titulo, onCerrar, children, pie, ancho }) {
  const ref = useRef(null);

  useEffect(() => {
    const previo = document.activeElement;
    ref.current?.querySelector('input, select, textarea, button:not([data-cerrar])')?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); previo?.focus?.(); };
  }, [onCerrar]);

  return (
    <div className="velo abierto" role="dialog" aria-modal="true" aria-label={titulo} onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="modal" style={ancho ? { width: ancho } : undefined} ref={ref}>
        <div className="modal-cab">
          <h2 className="h4">{titulo}</h2>
          <button className="btn-icono" data-cerrar onClick={onCerrar} aria-label="Cerrar"><Icono n="x" /></button>
        </div>
        <div className="modal-cuerpo">{children}</div>
        {pie && <div className="modal-pie">{pie}</div>}
      </div>
    </div>
  );
}
