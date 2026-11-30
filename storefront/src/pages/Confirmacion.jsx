import { Link, Navigate, useLocation } from 'react-router-dom';
import Encabezado from '../components/Encabezado';
import Icono from '../components/Icono';
import { useAuth } from '../context/AuthContext';
import { useClinica, enlaceWhatsApp } from '../lib/clinica';
import { fechaMedia, sumarDias, mayus } from '../lib/formato';
import { descargarIcs } from '../lib/ics';

export default function Confirmacion() {
  const { state } = useLocation();
  const { user } = useAuth();
  const clinica = useClinica();
  const cita = state?.cita;
  if (!cita) return <Navigate to="/mis-citas" replace />;

  const reprogramada = state.reprogramada;
  return (
    <>
      <Encabezado />
      <main className="contenedor">
        <section className="confirmacion tarjeta" role="status">
          <div className="sello"><Icono n="check" /></div>
          <h1 className="h2">{reprogramada ? '¡Tu cita quedó reprogramada!' : '¡Tu cita quedó confirmada!'}</h1>
          <p className="sec" style={{ marginTop: 8 }}>
            {cita.reminderEmail && <>Enviaremos los detalles a <b>{user.email}</b>. </>}
            Te recordaremos la cita el <span>{fechaMedia(sumarDias(cita.date, -1))}</span>.
          </p>
          <div className="detalle-cita">
            <div><Icono n="ojo" /><p><small>Servicio</small><b>{cita.serviceName}</b></p></div>
            <div><Icono n="usuario" /><p><small>Profesional</small><b>{cita.professionalName}</b></p></div>
            <div><Icono n="calendario" /><p><small>Fecha</small><b>{mayus(fechaMedia(cita.date))}</b></p></div>
            <div><Icono n="reloj" /><p><small>Hora</small><b>{cita.startLabel}</b></p></div>
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-secundario" onClick={() => descargarIcs(cita, clinica.address)}><Icono n="calendario" />Agregar a mi calendario</button>
            <a className="btn btn-secundario" href={enlaceWhatsApp(clinica.whatsapp, `Hola, tengo la cita ${cita.code}.`)} target="_blank" rel="noreferrer"><Icono n="whatsapp" />Escribir a la óptica</a>
            <Link className="btn btn-primario" to="/mis-citas">Ver mis citas<Icono n="flecha_der" /></Link>
          </div>
          <p className="leyenda" style={{ marginTop: 24 }}>Código de la cita: {cita.code} · Llega 10 minutos antes y trae tus gafas actuales.</p>
        </section>
      </main>
    </>
  );
}
