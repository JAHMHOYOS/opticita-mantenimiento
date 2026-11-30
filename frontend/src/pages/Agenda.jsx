import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Icono from '../components/Icono';
import Modal from '../components/Modal';
import AccionesCita from '../components/AccionesCita';
import ModalCitaTelefonica from '../components/ModalCitaTelefonica';
import { ESTADOS, ORIGENES, fechaLarga, hoyISO, sumarDias, hora12, celular, mayus, normalizar } from '../lib/formato';

const FILAS = Array.from({ length: 20 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
const CLASE = { confirmada: 'ev-conf', por_confirmar: 'ev-pend', atendida: 'ev-at', no_asistio: 'ev-no', cancelada: 'ev-can' };
const corto = (iso) => new Intl.DateTimeFormat('es-CO', { timeZone: 'UTC', weekday: 'short' }).format(new Date(`${iso}T12:00:00Z`)).replace('.', '');
const lunesDe = (iso) => { const wd = new Date(`${iso}T12:00:00Z`).getUTCDay(); return sumarDias(iso, wd === 0 ? -6 : 1 - wd); };
const sumar30 = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); const t = h * 60 + m + 30; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

export default function Agenda() {
  const { isAdmin, user } = useAuth();
  const hoy = hoyISO();
  const [lunes, setLunes] = useState(lunesDe(hoy));
  const [pro, setPro] = useState(isAdmin ? '' : String(user.professionalId));
  const [profesionales, setProfesionales] = useState([]);
  const [citas, setCitas] = useState(null);
  const [verCanceladas, setVerCanceladas] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [nueva, setNueva] = useState(false);
  const [error, setError] = useState('');
  const dias = Array.from({ length: 6 }, (_, i) => sumarDias(lunes, i));

  const cargar = useCallback(() => {
    setCitas(null);
    api.get('/appointments/agenda', { params: { from: lunes, to: sumarDias(lunes, 5), professionalId: pro || undefined } })
      .then(({ data }) => setCitas(data.appointments)).catch((err) => setError(errorMessage(err)));
  }, [lunes, pro]);
  useEffect(cargar, [cargar]);
  useEffect(() => { api.get('/professionals/all').then(({ data }) => setProfesionales(data)).catch(() => {}); }, []);

  const texto = normalizar(busqueda);
  const coincide = (c) => !texto || normalizar(c.patientName).includes(texto) || normalizar(c.code).includes(texto);
  const visibles = (citas || []).filter((c) => (verCanceladas || c.status !== 'cancelada') && coincide(c));
  const bloqueos = profesionales.filter((p) => !pro || String(p.id) === pro).flatMap((p) => p.blocks.map((b) => ({ ...b, profesional: p.fullName })));
  const enCelda = (dia, hora) => visibles.filter((c) => c.date === dia && c.start >= hora && c.start < sumar30(hora));
  const bloqueoEn = (dia, hora) => bloqueos.find((b) => b.date === dia && b.start <= hora && b.end > hora);
  const cambio = (c) => { setCitas((l) => l.map((x) => (x.id === c.id ? c : x))); setDetalle(c); };

  return (
    <>
      <div className="barra-superior">
        <div><p className="migas">Operación › Agenda</p><h1>{isAdmin ? 'Agenda semanal' : 'Mi agenda'}</h1></div>
        <div className="acciones"><button className="btn btn-primario" onClick={() => setNueva(true)}><Icono n="telefono" />Registrar cita telefónica</button></div>
      </div>
      {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}

      <div className="tarjeta-titulo">
        <div className="filtros">
          <button className="btn-icono" aria-label="Semana anterior" onClick={() => setLunes(sumarDias(lunes, -7))}><Icono n="chev_izq" /></button>
          <b>{Number(lunes.slice(8))} al {fechaLarga(sumarDias(lunes, 5)).replace(/^\S+ /, '')}</b>
          <button className="btn-icono" aria-label="Semana siguiente" onClick={() => setLunes(sumarDias(lunes, 7))}><Icono n="chev_der" /></button>
          <button className="btn btn-secundario btn-sm" onClick={() => setLunes(lunesDe(hoy))}>Hoy</button>
        </div>
        <div className="filtros">
          <input type="search" className="entrada" aria-label="Buscar paciente o código" placeholder="Buscar paciente o código" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          <label className="check texto-sm"><input type="checkbox" checked={verCanceladas} onChange={(e) => setVerCanceladas(e.target.checked)} />Ver canceladas</label>
          {isAdmin && (
            <select className="entrada" aria-label="Profesional" value={pro} onChange={(e) => setPro(e.target.value)}>
              <option value="">Todos los profesionales</option>
              {profesionales.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
            </select>
          )}
        </div>
      </div>

      {!citas && !error && <p className="cargando">Cargando semana…</p>}
      {citas && texto && !visibles.length && (
        <div className="alerta alerta-alerta texto-sm" role="status" style={{ marginBottom: 12 }}><Icono n="alerta" /><span>No hay citas esta semana que coincidan con “{busqueda}”.</span></div>
      )}
      {citas && (
        <div className="semana-scroll">
          <div className="semana" role="grid" aria-label="Agenda de la semana">
            <div className="cab-dia" />
            {dias.map((d) => <div key={d} className={`cab-dia${d === hoy ? ' hoy' : ''}`} style={{ textTransform: 'capitalize' }}>{corto(d)}<b>{Number(d.slice(8))}</b></div>)}
            {FILAS.map((h) => (
              <FilaHora key={h} hora={h} dias={dias} enCelda={enCelda} bloqueoEn={bloqueoEn} onAbrir={setDetalle} />
            ))}
          </div>
        </div>
      )}
      <div className="leyenda-graf" style={{ marginTop: 12 }}>
        <span><i style={{ background: 'var(--info)' }} />Confirmada</span><span><i style={{ background: 'var(--alerta)' }} />Por confirmar</span>
        <span><i style={{ background: 'var(--exito)' }} />Atendida</span><span><i style={{ background: 'var(--error)' }} />No asistió</span><span><i style={{ background: '#9CA3AF' }} />Bloqueo</span>
      </div>

      {detalle && (
        <Modal titulo={`Cita ${detalle.code}`} onCerrar={() => setDetalle(null)} pie={<div className="acciones-fila"><AccionesCita cita={detalle} onCambio={cambio} onError={setError} /></div>}>
          <div className="detalle-cita" style={{ marginTop: 0 }}>
            <div><Icono n="usuario" /><p><small>Paciente</small><b>{detalle.patientName}</b></p></div>
            <div><Icono n="telefono" /><p><small>Celular</small><b>{celular(detalle.patientPhone)}</b></p></div>
            <div><Icono n="ojo" /><p><small>Servicio</small><b>{detalle.serviceName}</b></p></div>
            <div><Icono n="usuarios" /><p><small>Profesional</small><b>{detalle.professionalName}</b></p></div>
            <div><Icono n="calendario" /><p><small>Fecha</small><b>{mayus(fechaLarga(detalle.date))}</b></p></div>
            <div><Icono n="reloj" /><p><small>Hora</small><b>{detalle.startLabel} a {detalle.endLabel}</b></p></div>
          </div>
          <p style={{ marginTop: 8 }}><span className={`chip ${ESTADOS[detalle.status].chip}`}>{ESTADOS[detalle.status].texto}</span> <span className="leyenda">· {ORIGENES[detalle.origin]}</span></p>
          {detalle.reason && <p style={{ marginTop: 12 }}><b>Motivo:</b> {detalle.reason}</p>}
          {detalle.notes && <p className="sec" style={{ marginTop: 4 }}>“{detalle.notes}”</p>}
          {detalle.cancelReason && <p className="sec" style={{ marginTop: 4 }}>Cancelación: {detalle.cancelReason}</p>}
        </Modal>
      )}
      {nueva && <ModalCitaTelefonica onCerrar={() => setNueva(false)} onListo={() => { setNueva(false); cargar(); }} />}
    </>
  );
}

function FilaHora({ hora, dias, enCelda, bloqueoEn, onAbrir }) {
  return (
    <>
      <div className="h">{hora.endsWith('00') ? hora12(hora) : ''}</div>
      {dias.map((d) => {
        const evs = enCelda(d, hora);
        const bloq = bloqueoEn(d, hora);
        return (
          <div key={d} className="celda-evento" role="gridcell">
            {bloq && bloq.start === hora && <div className="evento ev-bloq">{bloq.reason}<small>{bloq.profesional}</small></div>}
            {evs.map((c) => (
              <button key={c.id} type="button" className={`evento ${CLASE[c.status]}`} onClick={() => onAbrir(c)} title={`${c.patientName} · ${c.serviceName}`}>
                {c.startLabel.replace(/ [ap]\. m\./, '')} {c.patientName}
                <small>{c.serviceName} · {c.professionalName.split(' ')[0]}</small>
              </button>
            ))}
          </div>
        );
      })}
    </>
  );
}
