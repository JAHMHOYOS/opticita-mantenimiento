import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import api, { errorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Encabezado from '../components/Encabezado';
import Icono from '../components/Icono';
import Calendario, { moverMes, diasDelMes } from '../components/Calendario';
import Horas from '../components/Horas';
import { pesos, fechaLarga, fechaCorta, hoyISO, sumarDias, celular, mayus } from '../lib/formato';
import { useClinica } from '../lib/clinica';

const PASOS = ['Servicio', 'Profesional y horario', 'Motivo de la consulta', 'Confirmar'];
const MOTIVOS = ['Control anual / renovar fórmula', 'Visión borrosa de lejos', 'Dificultad para leer de cerca', 'Dolor de cabeza o cansancio visual', 'Primera vez', 'Otro'];
const BORRADOR = 'opticita-borrador';
const HORIZONTE = 60;

const VACIO = { paso: 1, serviceId: null, professionalId: 'any', fecha: null, hora: null, reason: MOTIVOS[0], notes: '', reminderEmail: true, reminderWhatsapp: true };

function leerBorrador() {
  try { return { ...VACIO, ...JSON.parse(sessionStorage.getItem(BORRADOR)) }; } catch { return VACIO; }
}

export default function Agendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const clinica = useClinica();
  const [params] = useSearchParams();
  const hoy = hoyISO();

  const [b, setB] = useState(() => {
    const inicial = leerBorrador();
    const servicio = Number(params.get('servicio'));
    return servicio ? { ...VACIO, serviceId: servicio, paso: 2 } : inicial;
  });
  const [servicios, setServicios] = useState([]);
  const [profesionales, setProfesionales] = useState([]);
  const [mes, setMes] = useState(`${hoy.slice(0, 7)}-01`);
  const [cupos, setCupos] = useState({});
  const [cargandoCal, setCargandoCal] = useState(false);
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const actualizar = (cambios) => setB((prev) => ({ ...prev, ...cambios }));
  useEffect(() => { try { sessionStorage.setItem(BORRADOR, JSON.stringify(b)); } catch { /* sin almacenamiento */ } }, [b]);

  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/professionals')])
      .then(([s, p]) => { setServicios(s.data); setProfesionales(p.data); })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const servicio = servicios.find((s) => s.id === b.serviceId);
  const opciones = useMemo(() => profesionales.filter((p) => servicio?.professionalIds.includes(p.id)), [profesionales, servicio]);
  const profesional = b.hora ? profesionales.find((p) => p.id === b.hora.professionalId) : profesionales.find((p) => p.id === Number(b.professionalId));

  // Calendario del mes: cuantas horas libres tiene cada dia
  const cargarCalendario = useCallback(async () => {
    if (!b.serviceId) return;
    setCargandoCal(true);
    try {
      const desde = mes < hoy ? hoy : mes;
      const dias = diasDelMes(mes) - (Number(desde.slice(8)) - 1);
      const { data } = await api.get('/appointments/calendar', { params: { serviceId: b.serviceId, professionalId: b.professionalId, from: desde, days: dias } });
      setCupos(Object.fromEntries(data.map((d) => [d.date, d.free])));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setCargandoCal(false);
    }
  }, [b.serviceId, b.professionalId, mes, hoy]);

  const cargarHoras = useCallback(async (fecha) => {
    setSlots(null);
    try {
      const { data } = await api.get('/appointments/availability', { params: { serviceId: b.serviceId, professionalId: b.professionalId, date: fecha } });
      setSlots(data.slots);
    } catch (err) {
      setError(errorMessage(err));
      setSlots([]);
    }
  }, [b.serviceId, b.professionalId]);

  useEffect(() => { if (b.paso === 2) cargarCalendario(); }, [b.paso, cargarCalendario]);
  useEffect(() => { if (b.paso === 2 && b.fecha) cargarHoras(b.fecha); }, [b.paso, b.fecha, cargarHoras]);

  const irA = (paso) => { setError(''); actualizar({ paso }); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  const confirmar = async () => {
    setEnviando(true);
    setError('');
    try {
      const { data } = await api.post('/appointments', {
        serviceId: b.serviceId, professionalId: b.hora.professionalId, date: b.fecha, start: b.hora.time,
        reason: b.reason, notes: b.notes, reminderEmail: b.reminderEmail, reminderWhatsapp: b.reminderWhatsapp,
      });
      sessionStorage.removeItem(BORRADOR);
      navigate('/confirmacion', { state: { cita: data } });
    } catch (err) {
      setError(errorMessage(err));
      setEnviando(false);
      if (err.response?.status === 409) { actualizar({ paso: 2, hora: null }); }
    }
  };

  const maxMes = `${sumarDias(hoy, HORIZONTE).slice(0, 7)}-01`;

  return (
    <>
      <Encabezado />
      <main className="contenedor" style={{ paddingTop: 32, paddingBottom: 48 }}>
        <h1 className="h2">Agendar una cita</h1>
        <ol className="pasos" aria-label="Pasos para agendar">
          {PASOS.map((p, i) => <li key={p} className={i + 1 < b.paso ? 'hecho' : i + 1 === b.paso ? 'actual' : ''} aria-current={i + 1 === b.paso ? 'step' : undefined}>{p}</li>)}
        </ol>

        {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}

        <div className="agendar">
          <div>
            {b.paso === 1 && (
              <section className="paso visible tarjeta" aria-labelledby="p1">
                <h2 className="h4" id="p1" style={{ marginBottom: 16 }}>¿Qué servicio necesitas?</h2>
                {!servicios.length && <p className="cargando">Cargando servicios…</p>}
                <div className="grupo-opciones" role="radiogroup" aria-labelledby="p1">
                  {servicios.map((s) => (
                    <div
                      key={s.id}
                      role="radio"
                      aria-checked={b.serviceId === s.id}
                      tabIndex={0}
                      className={`opcion${b.serviceId === s.id ? ' elegida' : ''}`}
                      onClick={() => actualizar({ serviceId: s.id, professionalId: 'any', fecha: null, hora: null })}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), actualizar({ serviceId: s.id, professionalId: 'any', fecha: null, hora: null }))}
                    >
                      <span className="radio" />
                      <div><b>{s.name}</b><div className="texto-sm sec">{s.description}</div></div>
                      <div className="derecha"><b>{pesos(s.price)}</b><div className="texto-sm sec">{s.durationMin} min</div></div>
                    </div>
                  ))}
                </div>
                <div className="navegacion-pasos">
                  <Link className="btn btn-terciario" to="/"><Icono n="flecha_izq" />Volver</Link>
                  <button className="btn btn-primario" disabled={!b.serviceId} onClick={() => irA(2)}>Continuar<Icono n="flecha_der" /></button>
                </div>
              </section>
            )}

            {b.paso === 2 && servicio && (
              <section className="paso visible tarjeta" aria-labelledby="p2">
                <h2 className="h4" id="p2" style={{ marginBottom: 16 }}>Elige profesional, fecha y hora</h2>
                <label className="etiqueta" htmlFor="prof">Profesional</label>
                <select id="prof" className="entrada" style={{ margin: '6px 0 20px' }} value={b.professionalId} onChange={(e) => actualizar({ professionalId: e.target.value, fecha: null, hora: null })}>
                  <option value="any">Cualquier profesional disponible</option>
                  {opciones.map((p) => <option key={p.id} value={p.id}>{p.fullName} · {p.title}</option>)}
                </select>
                <div className="rejilla-cal">
                  <Calendario
                    mes={mes}
                    cupos={cupos}
                    cargando={cargandoCal}
                    elegido={b.fecha}
                    hoy={hoy}
                    onElegir={(fecha) => actualizar({ fecha, hora: null })}
                    onMes={(n) => setMes(moverMes(mes, n))}
                    puedeAtras={mes > `${hoy.slice(0, 7)}-01`}
                    puedeAdelante={mes < maxMes}
                  />
                  <div>
                    {!b.fecha && <div className="alerta alerta-info texto-sm"><Icono n="calendario" /><span>Elige un día resaltado para ver las horas libres.</span></div>}
                    {b.fecha && (
                      <>
                        <p className="etiqueta" style={{ marginBottom: 12 }}>{mayus(fechaLarga(b.fecha))}</p>
                        {!slots && <p className="cargando">Buscando horas libres…</p>}
                        {slots && !slots.length && <div className="alerta alerta-alerta texto-sm"><Icono n="alerta" /><span>Ese día ya no tiene horas libres. Elige otro.</span></div>}
                        {slots && <Horas slots={slots} elegida={b.hora?.time} mostrarProfesional={b.professionalId === 'any'} onElegir={(hora) => actualizar({ hora })} />}
                        {b.hora && b.professionalId === 'any' && <p className="texto-sm sec" style={{ marginTop: 8 }}>Te atiende <b>{b.hora.professionalName}</b>.</p>}
                      </>
                    )}
                  </div>
                </div>
                <div className="navegacion-pasos">
                  <button className="btn btn-terciario" onClick={() => irA(1)}><Icono n="flecha_izq" />Atrás</button>
                  <button className="btn btn-primario" disabled={!b.hora} onClick={() => irA(3)}>Continuar<Icono n="flecha_der" /></button>
                </div>
              </section>
            )}

            {b.paso === 3 && (
              <section className="paso visible tarjeta" aria-labelledby="p3">
                <h2 className="h4" id="p3" style={{ marginBottom: 4 }}>Cuéntanos el motivo de tu consulta</h2>
                <p className="sec texto-sm" style={{ marginBottom: 20 }}>Así el profesional prepara tu atención. Los detalles son opcionales.</p>
                <div className="campo">
                  <label htmlFor="motivo">Motivo de la consulta</label>
                  <select id="motivo" className="entrada" value={b.reason} onChange={(e) => actualizar({ reason: e.target.value })}>{MOTIVOS.map((m) => <option key={m}>{m}</option>)}</select>
                </div>
                <div className="campo">
                  <label htmlFor="nota">Detalles adicionales</label>
                  <textarea id="nota" className="entrada" maxLength={300} value={b.notes} onChange={(e) => actualizar({ notes: e.target.value })} placeholder="Ej.: uso gafas hace 3 años y me cuesta leer la pantalla" />
                  <span className="ayuda">{300 - b.notes.length} caracteres disponibles</span>
                </div>
                <p className="etiqueta" style={{ margin: '8px 0 10px' }}>¿Cómo quieres recibir el recordatorio?</p>
                <label className="check" style={{ marginBottom: 8 }}><input type="checkbox" checked={b.reminderEmail} onChange={(e) => actualizar({ reminderEmail: e.target.checked })} />Correo electrónico{user ? ` (${user.email})` : ''}</label>
                <label className="check"><input type="checkbox" checked={b.reminderWhatsapp} onChange={(e) => actualizar({ reminderWhatsapp: e.target.checked })} />Enlace de WhatsApp{user?.phone ? ` (${celular(user.phone)})` : ''}</label>
                <div className="navegacion-pasos">
                  <button className="btn btn-terciario" onClick={() => irA(2)}><Icono n="flecha_izq" />Atrás</button>
                  <button className="btn btn-primario" onClick={() => irA(4)}>Revisar y confirmar<Icono n="flecha_der" /></button>
                </div>
              </section>
            )}

            {b.paso === 4 && servicio && b.hora && (
              <section className="paso visible tarjeta" aria-labelledby="p4">
                <h2 className="h4" id="p4" style={{ marginBottom: 16 }}>Revisa los datos de tu cita</h2>
                <div className="detalle-cita" style={{ marginTop: 0 }}>
                  <div><Icono n={servicio.icon} /><p><small>Servicio</small><b>{servicio.name}</b></p></div>
                  <div><Icono n="usuario" /><p><small>Profesional</small><b>{b.hora.professionalName}</b></p></div>
                  <div><Icono n="calendario" /><p><small>Fecha</small><b>{mayus(fechaLarga(b.fecha))}</b></p></div>
                  <div><Icono n="reloj" /><p><small>Hora</small><b>{b.hora.label} ({servicio.durationMin} min)</b></p></div>
                  <div><Icono n="mapa" /><p><small>Lugar</small><b>{clinica.address}</b></p></div>
                  <div><Icono n="etiqueta" /><p><small>Valor de referencia</small><b>{pesos(servicio.price)} · pago en la óptica</b></p></div>
                </div>
                <div className="alerta alerta-alerta"><Icono n="info" /><span>Puedes reprogramar o cancelar hasta <b>2 horas antes</b> desde “Mis citas”.</span></div>
                {!user && (
                  <div className="alerta alerta-info" style={{ marginTop: 12 }}>
                    <Icono n="usuario" />
                    <span>Para confirmar, <Link to="/login?volver=/agendar">ingresa</Link> o <Link to="/registro?volver=/agendar">crea tu cuenta</Link>. Guardamos lo que elegiste.</span>
                  </div>
                )}
                <div className="navegacion-pasos">
                  <button className="btn btn-terciario" onClick={() => irA(3)}><Icono n="flecha_izq" />Atrás</button>
                  {user
                    ? <button className="btn btn-primario btn-lg" disabled={enviando} onClick={confirmar}><Icono n="check" />{enviando ? 'Confirmando…' : 'Confirmar cita'}</button>
                    : <Link className="btn btn-primario btn-lg" to="/registro?volver=/agendar">Crear cuenta y confirmar<Icono n="flecha_der" /></Link>}
                </div>
              </section>
            )}
          </div>

          <aside className="tarjeta resumen" aria-label="Resumen de la cita">
            <h2 className="h4">Resumen</h2>
            <dl>
              <div><dt>Servicio</dt><dd>{servicio?.name || '—'}</dd></div>
              <div><dt>Profesional</dt><dd>{b.hora?.professionalName || profesional?.fullName || 'Cualquiera disponible'}</dd></div>
              <div><dt>Fecha y hora</dt><dd>{b.fecha ? `${mayus(fechaCorta(b.fecha))}${b.hora ? ` · ${b.hora.label}` : ''}` : '—'}</dd></div>
              <div><dt>Duración</dt><dd>{servicio ? `${servicio.durationMin} minutos` : '—'}</dd></div>
            </dl>
            <div style={{ borderTop: '1px solid var(--linea)', paddingTop: 16, display: 'flex', justifyContent: 'space-between' }}>
              <span className="sec">Valor de referencia</span><b className="precio" style={{ fontSize: '1.125rem' }}>{servicio ? pesos(servicio.price) : '—'}</b>
            </div>
            <p className="leyenda" style={{ marginTop: 12 }}>El pago se realiza en la óptica. No se cobra por agendar.</p>
          </aside>
        </div>
      </main>
    </>
  );
}
