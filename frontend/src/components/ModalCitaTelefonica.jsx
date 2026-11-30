import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import Modal from './Modal';
import Icono from './Icono';
import { useAuth } from '../context/AuthContext';
import { hoyISO } from '../lib/formato';

/** Registrar la cita de alguien que llamo o llego a la optica (HU-09): solo se ofrecen horas libres */
export default function ModalCitaTelefonica({ onCerrar, onListo }) {
  const { user, isAdmin } = useAuth();
  const [servicios, setServicios] = useState([]);
  const [profesionales, setProfesionales] = useState([]);
  const [f, setF] = useState({ serviceId: '', professionalId: isAdmin ? 'any' : String(user.professionalId), date: hoyISO(), start: '', patientName: '', patientPhone: '', origin: 'telefono', reason: '' });
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/professionals')])
      .then(([s, p]) => {
        const lista = isAdmin ? s.data : s.data.filter((x) => x.professionalIds.includes(user.professionalId));
        setServicios(lista);
        setProfesionales(p.data);
        if (lista[0]) setF((prev) => ({ ...prev, serviceId: String(lista[0].id) }));
      })
      .catch((err) => setError(errorMessage(err)));
  }, [isAdmin, user.professionalId]);

  useEffect(() => {
    if (!f.serviceId || !f.date) return;
    setSlots(null);
    api.get('/appointments/availability', { params: { serviceId: f.serviceId, professionalId: f.professionalId, date: f.date } })
      .then(({ data }) => { setSlots(data.slots); setF((prev) => ({ ...prev, start: data.slots[0]?.time || '' })); })
      .catch((err) => { setError(errorMessage(err)); setSlots([]); });
  }, [f.serviceId, f.professionalId, f.date]);

  const servicio = servicios.find((s) => String(s.id) === f.serviceId);
  const opciones = profesionales.filter((p) => servicio?.professionalIds.includes(p.id));
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value, ...(c === 'serviceId' && isAdmin ? { professionalId: 'any' } : {}) });

  const guardar = async () => {
    setError('');
    setGuardando(true);
    const slot = slots?.find((s) => s.time === f.start);
    try {
      const { data } = await api.post('/appointments', { ...f, serviceId: Number(f.serviceId), professionalId: slot?.professionalId || f.professionalId });
      onListo(data);
    } catch (err) {
      setError(errorMessage(err));
      setGuardando(false);
    }
  };

  return (
    <Modal
      titulo="Registrar cita telefónica"
      onCerrar={onCerrar}
      pie={<><button className="btn btn-secundario" onClick={onCerrar}>Cancelar</button><button className="btn btn-primario" disabled={!f.start || guardando} onClick={guardar}><Icono n="check" />{guardando ? 'Guardando…' : 'Guardar cita'}</button></>}
    >
      {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      <div className="fila-campos">
        <div className="campo"><label htmlFor="pac">Nombre del paciente</label><input id="pac" className="entrada" value={f.patientName} onChange={cambiar('patientName')} autoComplete="off" /></div>
        <div className="campo"><label htmlFor="cel">Celular</label><input id="cel" className="entrada" type="tel" placeholder="300 123 4567" value={f.patientPhone} onChange={cambiar('patientPhone')} /></div>
      </div>
      <div className="fila-campos">
        <div className="campo"><label htmlFor="ser">Servicio</label>
          <select id="ser" className="entrada" value={f.serviceId} onChange={cambiar('serviceId')}>{servicios.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.durationMin} min)</option>)}</select>
        </div>
        <div className="campo"><label htmlFor="pro">Profesional</label>
          <select id="pro" className="entrada" value={f.professionalId} onChange={cambiar('professionalId')} disabled={!isAdmin}>
            {isAdmin && <option value="any">Cualquiera disponible</option>}
            {(isAdmin ? opciones : profesionales.filter((p) => p.id === user.professionalId)).map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
          </select>
        </div>
      </div>
      <div className="fila-campos">
        <div className="campo"><label htmlFor="fec">Fecha</label><input id="fec" className="entrada" type="date" min={hoyISO()} value={f.date} onChange={cambiar('date')} /></div>
        <div className="campo"><label htmlFor="hor">Hora disponible</label>
          <select id="hor" className="entrada" value={f.start} onChange={cambiar('start')} disabled={!slots?.length}>
            {!slots && <option>Buscando…</option>}
            {slots && !slots.length && <option value="">Sin horas libres ese día</option>}
            {slots?.map((s) => <option key={s.time} value={s.time}>{s.label}{f.professionalId === 'any' ? ` · ${s.professionalName}` : ''}</option>)}
          </select>
        </div>
      </div>
      <div className="fila-campos">
        <div className="campo"><label htmlFor="ori">Origen</label><select id="ori" className="entrada" value={f.origin} onChange={cambiar('origin')}><option value="telefono">Llamada</option><option value="presencial">En la óptica</option></select></div>
        <div className="campo"><label htmlFor="mot">Motivo</label><input id="mot" className="entrada" maxLength={80} value={f.reason} onChange={cambiar('reason')} placeholder="Ej.: dificultad para leer de cerca" /></div>
      </div>
      <div className="alerta alerta-info texto-sm"><Icono n="info" /><span>Solo se muestran horas libres. Al guardar, el horario queda ocupado para los demás pacientes.</span></div>
    </Modal>
  );
}
