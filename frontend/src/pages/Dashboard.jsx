import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Icono from '../components/Icono';
import AccionesCita from '../components/AccionesCita';
import ModalCitaTelefonica from '../components/ModalCitaTelefonica';
import { ESTADOS, fechaLarga, hoyISO, primerNombre, celular, iniciales, ORIGENES, mayus } from '../lib/formato';

const AV = ['', 'a2', 'a3'];

function saludo() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', hourCycle: 'h23' }).format(new Date()));
  return h < 12 ? 'Buenos días' : h < 18 ? 'Buenas tardes' : 'Buenas noches';
}

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const hoy = hoyISO();
  const [citas, setCitas] = useState(null);
  const [informe, setInforme] = useState(null);
  const [profesionales, setProfesionales] = useState([]);
  const [filtroPro, setFiltroPro] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [modal, setModal] = useState(false);

  const cargar = useCallback(() => {
    api.get('/appointments/agenda', { params: { from: hoy, to: hoy, professionalId: filtroPro || undefined } })
      .then(({ data }) => setCitas(data.appointments)).catch((err) => setError(errorMessage(err)));
  }, [hoy, filtroPro]);

  useEffect(cargar, [cargar]);
  useEffect(() => {
    api.get('/reports/summary', { params: { from: `${hoy.slice(0, 7)}-01`, to: hoy } }).then(({ data }) => setInforme(data)).catch(() => {});
    if (isAdmin) api.get('/professionals').then(({ data }) => setProfesionales(data)).catch(() => {});
  }, [hoy, isAdmin]);

  const cambio = (nueva) => setCitas((l) => l.map((c) => (c.id === nueva.id ? nueva : c)));
  const activas = (citas || []).filter((c) => c.status !== 'cancelada');
  const atendidas = activas.filter((c) => c.status === 'atendida').length;
  const telefono = activas.filter((c) => c.origin !== 'en_linea').length;
  const pendientes = activas.filter((c) => c.isActive);

  return (
    <>
      <div className="barra-superior">
        <div><p className="migas">{mayus(fechaLarga(hoy))}</p><h1>{saludo()}, {primerNombre(user.fullName)}</h1></div>
        <div className="acciones"><button className="btn btn-primario" onClick={() => setModal(true)}><Icono n="telefono" />Registrar cita telefónica</button></div>
      </div>

      {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      {aviso && <div className="alerta alerta-exito" role="status" style={{ marginBottom: 16 }}><Icono n="circulo_check" /><span>{aviso}</span></div>}

      <section className="kpis" aria-label="Indicadores del día">
        <div className="tarjeta kpi"><span className="icono i-teal"><Icono n="calendario" /></span><div><div className="valor">{activas.length}</div><div className="nombre">Citas hoy</div><div className="tendencia sec">{telefono} por teléfono o en la óptica</div></div></div>
        <div className="tarjeta kpi"><span className="icono i-verde"><Icono n="circulo_check" /></span><div><div className="valor">{atendidas}</div><div className="nombre">Atendidas</div><div className="tendencia sec">{pendientes.length} por atender</div></div></div>
        <div className="tarjeta kpi"><span className="icono i-rojo"><Icono n="circulo_x" /></span><div><div className="valor">{informe ? `${informe.totals.noShowRate} %` : '—'}</div><div className="nombre">Inasistencia del mes</div><div className="tendencia sec">{informe ? `${informe.totals.no_asistio} de ${informe.totals.atendida + informe.totals.no_asistio}` : ''}</div></div></div>
        <div className="tarjeta kpi"><span className="icono i-ambar"><Icono n="grafico" /></span><div><div className="valor">{informe ? `${informe.totals.onlineShare} %` : '—'}</div><div className="nombre">Agendadas en línea</div><div className="tendencia sec"><Link to="/informe">Ver informe</Link></div></div></div>
      </section>

      <div className="dos-columnas">
        <section className="tarjeta" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="tarjeta-titulo" style={{ padding: '20px 24px 0' }}>
            <h2 className="h4">Agenda de hoy</h2>
            <div className="filtros">
              {isAdmin && (
                <select className="entrada" aria-label="Profesional" value={filtroPro} onChange={(e) => setFiltroPro(e.target.value)}>
                  <option value="">Todos los profesionales</option>
                  {profesionales.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
                </select>
              )}
              <Link className="btn btn-secundario btn-sm" to="/agenda">Ver semana</Link>
            </div>
          </div>
          {!citas && !error && <p className="cargando" style={{ padding: '0 24px' }}>Cargando agenda…</p>}
          {citas && !citas.length && <p className="vacio-estado">No hay citas para hoy.</p>}
          {citas?.length > 0 && (
            <div className="tabla-scroll">
              <table className="tabla">
                <thead><tr><th>Hora</th><th>Paciente</th><th>Servicio / motivo</th><th>Estado</th><th style={{ textAlign: 'right' }}>Acciones</th></tr></thead>
                <tbody>
                  {citas.map((c) => (
                    <tr key={c.id}>
                      <td className="hora-celda">{c.startLabel}</td>
                      <td className="paciente"><b>{c.patientName}</b><small>{celular(c.patientPhone)}{c.origin !== 'en_linea' ? ` · ${ORIGENES[c.origin].toLowerCase()}` : ''}</small></td>
                      <td className="servicio-celda">{c.serviceName}<br /><small className="sec">{c.reason || 'Sin motivo'} · {c.professionalName}</small></td>
                      <td><span className={`chip ${ESTADOS[c.status].chip}`}>{ESTADOS[c.status].texto}</span></td>
                      <td><div className="acciones-fila"><AccionesCita cita={c} onCambio={cambio} onError={setError} /></div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <div style={{ display: 'grid', gap: 24, alignContent: 'start' }}>
          <section className="tarjeta">
            <h2 className="h4" style={{ marginBottom: 8 }}>Próximos pacientes</h2>
            {!pendientes.length && <p className="sec texto-sm">No quedan pacientes por atender hoy.</p>}
            <ul className="mini-lista">
              {pendientes.slice(0, 4).map((c, i) => (
                <li key={c.id}><span className={`avatar avatar-sm ${AV[i % 3]}`}>{iniciales(c.patientName)}</span><div>{c.patientName}<small>{c.startLabel} · {c.notes ? `“${c.notes.slice(0, 50)}${c.notes.length > 50 ? '…' : ''}”` : c.serviceName}</small></div></li>
              ))}
            </ul>
          </section>
          <section className="tarjeta">
            <h2 className="h4" style={{ marginBottom: 8 }}>Avisos</h2>
            <div className="alerta alerta-info texto-sm" style={{ marginBottom: 8 }}><Icono n="campana" /><span>Los pacientes pueden cambiar su cita en línea hasta 2 horas antes.</span></div>
            <div className="alerta alerta-alerta texto-sm"><Icono n="bloqueo" /><span>Los festivos de Colombia se bloquean solos en la agenda.</span></div>
          </section>
        </div>
      </div>

      {modal && <ModalCitaTelefonica onCerrar={() => setModal(false)} onListo={(c) => { setModal(false); setAviso(`Cita ${c.code} registrada para ${c.patientName}.`); cargar(); }} />}
    </>
  );
}
