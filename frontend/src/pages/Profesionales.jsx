import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import Icono from '../components/Icono';
import Modal from '../components/Modal';
import { fechaLarga, hora12, hoyISO, iniciales, mayus } from '../lib/formato';

const DIAS = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];
const HORAS = Array.from({ length: 27 }, (_, i) => `${String(6 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`); // 6:00 a 19:00
const AV = ['', 'a2', 'a3', 'a4'];

/** Editor del horario semanal: un renglon por dia con interruptor y horas */
function Horario({ profesional, onGuardado, onError }) {
  const inicial = () => Object.fromEntries(DIAS.map(([d]) => {
    const s = profesional.schedule.find((x) => x.weekday === d);
    return [d, s ? { on: true, start: s.start, end: s.end } : { on: false, start: '08:00', end: '12:00' }];
  }));
  const [h, setH] = useState(inicial);
  const [guardando, setGuardando] = useState(false);
  const [ok, setOk] = useState(false);
  useEffect(() => { setH(inicial()); setOk(false); }, [profesional]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (d, campo, valor) => { setOk(false); setH({ ...h, [d]: { ...h[d], [campo]: valor } }); };
  const guardar = async () => {
    setGuardando(true);
    try {
      const schedule = DIAS.filter(([d]) => h[d].on).map(([d]) => ({ weekday: d, start: h[d].start, end: h[d].end }));
      const { data } = await api.put(`/professionals/${profesional.id}/schedule`, { schedule });
      onGuardado(data);
      setOk(true);
    } catch (err) { onError(errorMessage(err)); } finally { setGuardando(false); }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta-titulo"><h2 className="h4">Horario semanal de {profesional.fullName}</h2><span className={`chip ${profesional.active ? 'chip-atendida' : 'chip-cancelada'}`}>{profesional.active ? 'Activo' : 'Inactivo'}</span></div>
      <div className="horario-fila sec texto-sm" style={{ fontWeight: 600 }}><span>Día</span><span>Atiende</span><span>Desde</span><span>Hasta</span></div>
      {DIAS.map(([d, nombre]) => (
        <div className="horario-fila" key={d}>
          <b>{nombre}</b>
          <button type="button" className={`interruptor${h[d].on ? ' activo' : ''}`} role="switch" aria-checked={h[d].on} aria-label={`Atiende el ${nombre.toLowerCase()}`} onClick={() => cambiar(d, 'on', !h[d].on)} />
          <select className="entrada" aria-label={`Desde, ${nombre}`} disabled={!h[d].on} value={h[d].start} onChange={(e) => cambiar(d, 'start', e.target.value)}>{HORAS.map((x) => <option key={x} value={x}>{hora12(x)}</option>)}</select>
          <select className="entrada" aria-label={`Hasta, ${nombre}`} disabled={!h[d].on} value={h[d].end} onChange={(e) => cambiar(d, 'end', e.target.value)}>{HORAS.map((x) => <option key={x} value={x}>{hora12(x)}</option>)}</select>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12, marginTop: 16 }}>
        {ok && <span className="texto-sm" style={{ color: 'var(--exito)' }}>Horario guardado</span>}
        <button className="btn btn-primario" disabled={guardando} onClick={guardar}><Icono n="check" />Guardar horario</button>
      </div>
      <p className="leyenda" style={{ marginTop: 8 }}>Las citas ya agendadas se conservan; el cambio aplica a las horas que se ofrecen desde ahora.</p>
    </section>
  );
}

function Bloqueos({ profesional, onCambio }) {
  const [f, setF] = useState({ date: hoyISO(), start: '08:00', end: '12:00', reason: '' });
  const [abierto, setAbierto] = useState(false);
  const [error, setError] = useState('');
  const agregar = async () => {
    setError('');
    try {
      await api.post(`/professionals/${profesional.id}/blocks`, f);
      setAbierto(false);
      setF({ ...f, reason: '' });
      onCambio();
    } catch (err) { setError(errorMessage(err)); }
  };
  const quitar = async (b) => {
    try { await api.delete(`/professionals/${profesional.id}/blocks/${b.id}`); onCambio(); } catch (err) { setError(errorMessage(err)); }
  };

  return (
    <section className="tarjeta">
      <div className="tarjeta-titulo"><h2 className="h4">Bloqueos (vacaciones, permisos, capacitaciones)</h2><button className="btn btn-secundario btn-sm" onClick={() => setAbierto(true)}><Icono n="bloqueo" />Agregar bloqueo</button></div>
      {!profesional.blocks.length && <p className="sec texto-sm">No hay bloqueos próximos. Los festivos de Colombia ya se bloquean solos.</p>}
      <ul className="mini-lista">
        {profesional.blocks.map((b) => (
          <li key={b.id}>
            <Icono n="bloqueo" style={{ color: 'var(--alerta)' }} />
            <div>{b.reason}<small>{mayus(fechaLarga(b.date))} · {hora12(b.start)} a {hora12(b.end)}</small></div>
            <button className="btn btn-terciario btn-sm" style={{ marginLeft: 'auto' }} onClick={() => quitar(b)}>Quitar</button>
          </li>
        ))}
      </ul>
      <div className="alerta alerta-alerta texto-sm" style={{ marginTop: 12 }}><Icono n="alerta" /><span>Si un bloqueo cruza con citas ya agendadas, el sistema pide reprogramarlas antes de guardarlo.</span></div>
      {abierto && (
        <Modal titulo={`Bloquear agenda de ${profesional.fullName}`} onCerrar={() => setAbierto(false)} ancho={480}
          pie={<><button className="btn btn-secundario" onClick={() => setAbierto(false)}>Cancelar</button><button className="btn btn-primario" onClick={agregar}>Guardar bloqueo</button></>}>
          {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
          <div className="campo"><label htmlFor="bf">Fecha</label><input id="bf" type="date" className="entrada" min={hoyISO()} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
          <div className="fila-campos">
            <div className="campo"><label htmlFor="bs">Desde</label><select id="bs" className="entrada" value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })}>{HORAS.map((x) => <option key={x} value={x}>{hora12(x)}</option>)}</select></div>
            <div className="campo"><label htmlFor="be">Hasta</label><select id="be" className="entrada" value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })}>{HORAS.map((x) => <option key={x} value={x}>{hora12(x)}</option>)}</select></div>
          </div>
          <div className="campo"><label htmlFor="br">Motivo</label><input id="br" className="entrada" maxLength={80} placeholder="Vacaciones, cita médica…" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} /></div>
        </Modal>
      )}
      {error && !abierto && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginTop: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
    </section>
  );
}

function ModalNuevo({ onCerrar, onListo }) {
  const [f, setF] = useState({ fullName: '', title: 'Optómetra', specialty: '', license: '', color: '#0F766E' });
  const [error, setError] = useState('');
  const guardar = async () => {
    try {
      const { data } = await api.post('/professionals', { ...f, schedule: [1, 2, 3, 4, 5].map((d) => ({ weekday: d, start: '08:00', end: '12:00' })) });
      onListo(data);
    } catch (err) { setError(errorMessage(err)); }
  };
  const c = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Modal titulo="Nuevo profesional" onCerrar={onCerrar} ancho={480} pie={<><button className="btn btn-secundario" onClick={onCerrar}>Cancelar</button><button className="btn btn-primario" onClick={guardar}>Crear</button></>}>
      {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      <div className="campo"><label htmlFor="pn">Nombre completo</label><input id="pn" className="entrada" value={f.fullName} onChange={c('fullName')} /></div>
      <div className="fila-campos">
        <div className="campo"><label htmlFor="pt">Título</label><input id="pt" className="entrada" value={f.title} onChange={c('title')} /></div>
        <div className="campo"><label htmlFor="pl">Tarjeta profesional</label><input id="pl" className="entrada" value={f.license} onChange={c('license')} /></div>
      </div>
      <div className="campo"><label htmlFor="pe">Especialidad</label><input id="pe" className="entrada" value={f.specialty} onChange={c('specialty')} /></div>
      <p className="leyenda">Se crea con horario de lunes a viernes de 8:00 a. m. a 12:00 m.; ajústalo después. Para que reciba citas, asígnale servicios en “Servicios”.</p>
    </Modal>
  );
}

export default function Profesionales() {
  const [lista, setLista] = useState(null);
  const [elegido, setElegido] = useState(null);
  const [error, setError] = useState('');
  const [nuevo, setNuevo] = useState(false);

  const cargar = useCallback(() => {
    api.get('/professionals/all').then(({ data }) => { setLista(data); setElegido((e) => e ?? data[0]?.id ?? null); }).catch((err) => setError(errorMessage(err)));
  }, []);
  useEffect(cargar, [cargar]);
  const pro = lista?.find((p) => p.id === elegido);

  return (
    <>
      <div className="barra-superior">
        <div><p className="migas">Gestión › Profesionales y horarios</p><h1>Profesionales y horarios</h1><p>Solo se ofrecen a los pacientes las horas que configures aquí.</p></div>
        <button className="btn btn-primario" onClick={() => setNuevo(true)}><Icono n="mas" />Nuevo profesional</button>
      </div>
      {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      {!lista && !error && <p className="cargando">Cargando…</p>}
      {lista && (
        <div className="rejilla-profesionales">
          <section className="tarjeta" style={{ padding: 12 }} role="listbox" aria-label="Profesionales">
            {lista.map((p, i) => (
              <div key={p.id} role="option" aria-selected={p.id === elegido} tabIndex={0} className={`opcion${p.id === elegido ? ' elegida' : ''}`} style={{ marginBottom: 8 }}
                onClick={() => setElegido(p.id)} onKeyDown={(e) => e.key === 'Enter' && setElegido(p.id)}>
                <span className={`avatar avatar-sm ${AV[i % 4]}`}>{iniciales(p.fullName)}</span>
                <div><b>{p.fullName}</b><div className="texto-sm sec">{p.title} · {p.schedule.length} días</div></div>
              </div>
            ))}
          </section>
          {pro && (
            <div style={{ display: 'grid', gap: 24 }}>
              <Horario profesional={pro} onError={setError} onGuardado={(data) => setLista((l) => l.map((x) => (x.id === data.id ? data : x)))} />
              <Bloqueos profesional={pro} onCambio={cargar} />
            </div>
          )}
        </div>
      )}
      {nuevo && <ModalNuevo onCerrar={() => setNuevo(false)} onListo={(p) => { setNuevo(false); setElegido(p.id); cargar(); }} />}
    </>
  );
}
