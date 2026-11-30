import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import Icono from './Icono';
import { useAuth } from '../context/AuthContext';
import { iniciales, primerNombre } from '../lib/formato';
import { useClinica } from '../lib/clinica';

export default function Encabezado() {
  const { user, logout } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const clinica = useClinica();
  const enInicio = pathname === '/';

  const textoGrande = () => document.documentElement.classList.toggle('texto-grande');
  const salir = () => { logout(); navigate('/'); };

  return (
    <>
      {clinica.demo && <div className="banner-demo">Demostración académica: Óptica Sinú Visión es un negocio ficticio y los datos se reinician.</div>}
      <header className={`encabezado${abierto ? ' menu-movil-abierto' : ''}`}>
        <div className="contenedor">
          <Link className="logo" to="/" aria-label="Óptica Sinú Visión, inicio">
            <span className="marca"><Icono n="ojo" /></span>
            <span>Sinú Visión<small>con OptiCita</small></span>
          </Link>
          <nav aria-label="Navegación principal" onClick={() => setAbierto(false)}>
            <ul className="menu">
              {enInicio && !user ? (
                <>
                  <li><a href="#servicios">Servicios</a></li>
                  <li><a href="#profesionales">Profesionales</a></li>
                  <li><a href="#monturas">Monturas</a></li>
                  <li><a href="#promociones">Promociones</a></li>
                </>
              ) : (
                <>
                  <li><NavLink to="/" end className={({ isActive }) => (isActive ? 'activo' : '')}>Vitrina</NavLink></li>
                  <li><NavLink to="/agendar" className={({ isActive }) => (isActive ? 'activo' : '')}>Agendar</NavLink></li>
                  {user && <li><NavLink to="/mis-citas" className={({ isActive }) => (isActive ? 'activo' : '')}>Mis citas</NavLink></li>}
                </>
              )}
              {!user && <li className="solo-movil"><Link to="/login">Ingresar</Link></li>}
              {!user && <li className="solo-movil"><Link to="/agendar">Agendar cita</Link></li>}
              {user && <li className="solo-movil"><button className="btn btn-terciario" onClick={salir}><Icono n="salir" />Cerrar sesión</button></li>}
            </ul>
          </nav>
          <div className="acciones">
            <button className="btn btn-terciario btn-aa" title="Aumentar el tamaño del texto" onClick={textoGrande}>Aa</button>
            {user ? (
              <>
                <Link className="btn btn-terciario" to="/mis-citas"><span className="avatar avatar-sm">{iniciales(user.fullName)}</span><span className="nombre-usuario">{primerNombre(user.fullName)}</span></Link>
                <button className="btn-icono" onClick={salir} aria-label="Cerrar sesión" title="Cerrar sesión"><Icono n="salir" /></button>
              </>
            ) : (
              <>
                <Link className="btn btn-secundario" to="/login"><Icono n="usuario" />Ingresar</Link>
                <Link className="btn btn-primario" to="/agendar"><Icono n="calendario" />Agendar cita</Link>
              </>
            )}
          </div>
          <button className="btn-icono btn-menu-movil" aria-label="Abrir menú" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}><Icono n={abierto ? 'x' : 'menu'} /></button>
        </div>
      </header>
    </>
  );
}
