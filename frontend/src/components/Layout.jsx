import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import Icono from './Icono';
import { useAuth } from '../context/AuthContext';
import { iniciales } from '../lib/formato';

const VITRINA = import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:5284';

export default function Layout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const navigate = useNavigate();
  const enlace = ({ isActive }) => (isActive ? 'activo' : '');
  const salir = () => { logout(); navigate('/login'); };

  return (
    <div className="panel">
      <aside className={`barra-lateral${abierto ? ' abierta' : ''}`} aria-label="Menú del panel" onClick={(e) => e.target.closest('a') && setAbierto(false)}>
        <NavLink className="logo" to="/"><span className="marca"><Icono n="ojo" /></span>OptiCita</NavLink>
        <span className="grupo">Operación</span>
        <NavLink to="/" end className={enlace}><Icono n="inicio" />Panel principal</NavLink>
        <NavLink to="/agenda" className={enlace}><Icono n="calendario" />{isAdmin ? 'Agenda' : 'Mi agenda'}</NavLink>
        {isAdmin && (
          <>
            <span className="grupo">Gestión</span>
            <NavLink to="/servicios" className={enlace}><Icono n="etiqueta" />Servicios</NavLink>
            <NavLink to="/profesionales" className={enlace}><Icono n="usuarios" />Profesionales y horarios</NavLink>
          </>
        )}
        <span className="grupo">Análisis</span>
        <NavLink to="/informe" className={enlace}><Icono n="grafico" />Informe de citas</NavLink>
        <a href={VITRINA} target="_blank" rel="noreferrer"><Icono n="ojo_ver" />Ver vitrina pública</a>
        <div className="usuario">
          <span className="avatar avatar-sm a4">{iniciales(user.fullName)}</span>
          <div>{user.fullName}<small>{isAdmin ? 'Administradora' : 'Profesional'}</small></div>
          <button className="btn-icono" style={{ marginLeft: 'auto', color: '#CCFBF1' }} onClick={salir} aria-label="Cerrar sesión" title="Cerrar sesión"><Icono n="salir" /></button>
        </div>
      </aside>
      <div style={{ minWidth: 0 }}>
        <div className="panel-movil">
          <span className="logo"><span className="marca"><Icono n="ojo" /></span>OptiCita</span>
          <button className="btn-icono" style={{ color: '#fff' }} aria-label="Abrir menú" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><Icono n={abierto ? 'x' : 'menu'} /></button>
        </div>
        <main className="principal">{children}</main>
      </div>
    </div>
  );
}
