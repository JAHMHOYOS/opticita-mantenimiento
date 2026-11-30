import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Encabezado from '../components/Encabezado';
import Icono from '../components/Icono';
import Modal from '../components/Modal';
import Horas from '../components/Horas';
import { ESTADOS, fechaMedia, fechaLista, fechaCorta, mesCorto, diaSemana, primerNombre, sumarDias, hoyISO, hora12, mayus } from '../lib/formato';
import { useClinica, enlaceWhatsApp } from '../lib/clinica';

const FILTROS = { todas: 'Todas', atendida: 'Atendidas', no_asistio: 'No asistió', cancelada: 'Canceladas' };

/** HU-01: cuántas citas del historial caen en cada pestaña */
const contarPorFiltro = (lista) => Object.fromEntries(
  Object.keys(FILTROS).map((k) => [k, k === 'todas' ? lista.length : lista.filter((c) => c.status === k).length]),
);

/** Hasta cuando se puede cambiar: 2 horas antes del inicio */
function limiteCambio(cita) {
  const [h, m] = cita.start.split(':').map(Number);
  const total = h * 60 + m - 120;
  const dia = total < 0 ? sumarDias(cita.date, -1) : cita.date;
  const min = (total + 1440) % 1440;
  return `${fechaMedia(dia)} a las ${hora12(`${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`)}`;
}

function ModalReprogramar({ cita, onCerrar, onListo }) {
  const [dias, setDias] = useState(null);
  const [fecha, setFecha] = useState(null);
  const [slots, setSlots] = useState(null);
  const [hora, setHora] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api.get('/appointments/calendar', { params: { serviceId: cita.serviceId, professionalId: cita.professionalId, from: hoyISO(), days: 21 } })
      .then(({ data }) => setDias(data.filter((d) => d.free > 0).slice(0, 8)))
      .catch((err) => setError(errorMessage(err)));
  }, [cita]);

  useEffect(() => {
    if (!fecha) return;
    setSlots(null);
    setHora(null);
    api.get('/appointments/availability', { params: { serviceId: cita.serviceId, professionalId: cita.professionalId, date: fecha, exceptId: cita.id } })
      .then(({ data }) => setSlots(data.slots))
      .catch((err) => setError(errorMessage(err)));
  }, [fecha, cita]);

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${cita.id}/reschedule`, { date: fecha, start: hora.time });
      onListo(data);
    } catch (err) {
      setError(errorMessage(err));
      setGuardando(false);
    }
  };

  return (
    <Modal
      titulo="Reprogramar cita"
      onCerrar={onCerrar}
      pie={<><button className="btn btn-secundario" onClick={onCerrar}>Volver</button><button className="btn btn-primario" disabled={!hora || guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Confirmar nuevo horario'}</button></>}
    >
      <p className="sec" style={{ marginBottom: 16 }}>{cita.serviceName} · {cita.professionalName}. Elige un nuevo día y hora; tu código {cita.code} se mantiene.</p>
      {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      {!dias && !error && <p className="cargando">Buscando días con cupo…</p>}
      {dias && !dias.length && <div className="alerta alerta-alerta texto-sm"><Icono n="alerta" /><span>No hay cupos en las próximas 3 semanas con este profesional. Escríbenos por WhatsApp.</span></div>}
      {dias?.length > 0 && (
        <div className="segmentado" style={{ marginBottom: 16, gridTemplateColumns: `repeat(${Math.min(dias.length, 4)}, 1fr)` }}>
          {dias.map((d) => <button key={d.date} type="button" className={d.date === fecha ? 'elegido' : ''} aria-pressed={d.date === fecha} onClick={() => setFecha(d.date)}>{mayus(fechaCorta(d.date))}</button>)}
        </div>
      )}
      {fecha && !slots && <p className="cargando">Cargando horas…</p>}
      {slots && <Horas slots={slots} elegida={hora?.time} onElegir={setHora} />}
    </Modal>
  );
}

function ModalCancelar({ cita, onCerrar, onListo }) {
  const [motivo, setMotivo] = useState('Tengo un inconveniente');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cancelar = async () => {
    setGuardando(true);
    try {
      const { data } = await api.patch(`/appointments/${cita.id}/cancel`, { reason: motivo });
      onListo(data);
    } catch (err) {
      setError(errorMessage(err));
      setGuardando(false);
    }
  };
  return (
    <Modal
      titulo="¿Cancelar tu cita?"
      ancho={480}
      onCerrar={onCerrar}
      pie={<><button className="btn btn-secundario" onClick={onCerrar}>Mantener cita</button><button className="btn btn-peligro" style={{ background: 'var(--error)', color: '#fff' }} disabled={guardando} onClick={cancelar}>Sí, cancelar</button></>}
    >
      {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      <p style={{ marginBottom: 16 }}>Vas a cancelar <b>{cita.serviceName.toLowerCase()} del {fechaMedia(cita.date)} a las {cita.startLabel}</b>. El horario quedará libre para otro paciente.</p>
      <div className="campo">
        <label htmlFor="razon">Motivo (opcional)</label>
        <select id="razon" className="entrada" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
          <option>Tengo un inconveniente</option><option>Ya me atendieron en otro lugar</option><option>Me equivoqué de servicio</option><option>Otro</option>
        </select>
      </div>
    </Modal>
  );
}

export default function MisCitas() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const clinica = useClinica();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [filtro, setFiltro] = useState('todas');
  const [modal, setModal] = useState(null); // { tipo, cita }

  const cargar = useCallback(() => {
    api.get('/appointments/mine').then(({ data }) => setDatos(data)).catch((err) => setError(errorMessage(err)));
  }, []);
  useEffect(cargar, [cargar]);

  const historial = (datos?.history || []).filter((c) => filtro === 'todas' || c.status === filtro);
  const conteo = contarPorFiltro(datos?.history || []);
  const proxima = datos?.upcoming[0];

  return (
    <>
      <Encabezado />
      <main className="contenedor" style={{ paddingBottom: 48 }}>
        <div className="saludo">
          <div><h1 className="h2">Hola, {primerNombre(user.fullName)}</h1><p className="sec">Aquí ves tus citas y puedes cambiarlas sin llamar a la óptica.</p></div>
          <Link className="btn btn-primario btn-lg" to="/agendar"><Icono n="mas" />Agendar nueva cita</Link>
        </div>

        {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 24 }}><Icono n="circulo_x" /><span>{error}</span></div>}
        {aviso && <div className="alerta alerta-exito" role="status" style={{ marginBottom: 24 }}><Icono n="circulo_check" /><span>{aviso}</span></div>}
        {!datos && !error && <p className="cargando">Cargando tus citas…</p>}

        {proxima && !aviso && (
          <div className="alerta alerta-exito" style={{ marginBottom: 24 }}>
            <Icono n="campana" />
            <span>Te enviaremos un recordatorio el <b>{fechaMedia(sumarDias(proxima.date, -1))}</b>{proxima.reminderEmail && proxima.reminderWhatsapp ? ' por correo y WhatsApp' : proxima.reminderWhatsapp ? ' por WhatsApp' : ' por correo'}.</span>
          </div>
        )}

        {datos && (
          <>
            <h2 className="h4" style={{ marginBottom: 12 }}>{datos.upcoming.length > 1 ? 'Próximas citas' : 'Próxima cita'}</h2>
            {!datos.upcoming.length && (
              <div className="tarjeta vacio-estado" style={{ marginBottom: 32 }}>
                <p>No tienes citas próximas.</p>
                <Link className="btn btn-primario" to="/agendar" style={{ marginTop: 12 }}>Agendar una cita</Link>
              </div>
            )}
            {datos.upcoming.map((c) => (
              <article className="tarjeta cita-proxima" style={{ marginBottom: 16 }} key={c.id}>
                <div className="fecha-grande"><span style={{ textTransform: 'capitalize' }}>{mesCorto(c.date)}</span><b>{Number(c.date.slice(8))}</b><span style={{ textTransform: 'capitalize' }}>{diaSemana(c.date)}</span></div>
                <div>
                  <span className={`chip ${ESTADOS[c.status].chip}`}>{ESTADOS[c.status].texto}</span>
                  <h3 className="h4" style={{ margin: '8px 0 4px' }}>{c.serviceName}</h3>
                  <p className="sec"><Icono n="reloj" /> {c.startLabel} &nbsp;·&nbsp; <Icono n="usuario" /> {c.professionalName} &nbsp;·&nbsp; <Icono n="mapa" /> {clinica.address}</p>
                  <p className="leyenda" style={{ marginTop: 6 }}>
                    {c.canPatientChange ? <>Puedes cambiarla hasta el {limiteCambio(c)}. Código {c.code}.</> : <>Ya no se puede cambiar en línea. <a href={enlaceWhatsApp(clinica.whatsapp, `Hola, necesito ayuda con mi cita ${c.code}.`)} target="_blank" rel="noreferrer">Escríbenos por WhatsApp</a>.</>}
                  </p>
                </div>
                {c.canPatientChange && (
                  <div className="botones">
                    <button className="btn btn-secundario" onClick={() => setModal({ tipo: 'reprogramar', cita: c })}><Icono n="repetir" />Reprogramar</button>
                    <button className="btn btn-peligro" onClick={() => setModal({ tipo: 'cancelar', cita: c })}><Icono n="x" />Cancelar cita</button>
                  </div>
                )}
              </article>
            ))}

            <section className="tarjeta" style={{ marginTop: 32 }}>
              <div className="tarjeta-titulo">
                <h2 className="h4">Historial</h2>
                <div className="pestanas" style={{ margin: 0, border: 0 }} role="tablist">
                  {Object.entries(FILTROS).map(([k, t]) => <button key={k} role="tab" aria-selected={filtro === k} className={`btn-enlace${filtro === k ? ' activo' : ''}`} onClick={() => setFiltro(k)}>{t} ({conteo[k]})</button>)}
                </div>
              </div>
              {!historial.length && <p className="vacio-estado">Aún no hay citas en esta lista.</p>}
              <ul className="lista-citas">
                {historial.map((c) => (
                  <li key={c.id}>
                    <span className="sec">{fechaLista(c.date)}</span>
                    <div><b>{c.serviceName}</b><div className="texto-sm sec">{c.professionalName} · {c.startLabel}</div></div>
                    <span className={`chip ${ESTADOS[c.status].chip}`}>{ESTADOS[c.status].texto}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>

      {modal?.tipo === 'reprogramar' && (
        <ModalReprogramar cita={modal.cita} onCerrar={() => setModal(null)} onListo={(cita) => navigate('/confirmacion', { state: { cita, reprogramada: true } })} />
      )}
      {modal?.tipo === 'cancelar' && (
        <ModalCancelar cita={modal.cita} onCerrar={() => setModal(null)} onListo={() => { setModal(null); setAviso('Tu cita fue cancelada. El horario quedó libre.'); cargar(); }} />
      )}
    </>
  );
}
