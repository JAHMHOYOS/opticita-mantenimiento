import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import Icono from '../components/Icono';
import Modal from '../components/Modal';
import { pesos } from '../lib/formato';

const ICONOS = [['ojo', 'Ojo'], ['lente', 'Lente de contacto'], ['nino', 'Niño'], ['gafas', 'Gafas']];
const VACIO = { name: '', description: '', durationMin: 30, price: '', icon: 'ojo', professionalIds: [], visible: true };
const abreviar = (n) => { const [a, b] = n.split(' '); return b ? `${a[0]}. ${b}` : a; };

function ModalServicio({ servicio, profesionales, onCerrar, onListo }) {
  const [f, setF] = useState(servicio ? { ...servicio } : VACIO);
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const cambiar = (c) => (e) => setF({ ...f, [c]: e.target.value });
  const alternarPro = (id) => setF({ ...f, professionalIds: f.professionalIds.includes(id) ? f.professionalIds.filter((x) => x !== id) : [...f.professionalIds, id] });

  const guardar = async () => {
    setGuardando(true);
    setError('');
    const body = { ...f, durationMin: Number(f.durationMin), price: Number(String(f.price).replace(/\D/g, '')) };
    try {
      const { data } = servicio ? await api.put(`/services/${servicio.id}`, body) : await api.post('/services', body);
      onListo(data);
    } catch (err) {
      setError(errorMessage(err));
      setGuardando(false);
    }
  };

  return (
    <Modal
      titulo={servicio ? 'Editar servicio' : 'Nuevo servicio'}
      onCerrar={onCerrar}
      pie={<><button className="btn btn-secundario" onClick={onCerrar}>Cancelar</button><button className="btn btn-primario" disabled={guardando} onClick={guardar}><Icono n="check" />Guardar</button></>}
    >
      {error && <div className="alerta alerta-error texto-sm" role="alert" style={{ marginBottom: 12 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      <div className="campo"><label htmlFor="sn">Nombre</label><input id="sn" className="entrada" maxLength={80} value={f.name} onChange={cambiar('name')} /></div>
      <div className="campo"><label htmlFor="sd">Descripción corta</label><textarea id="sd" className="entrada" maxLength={160} value={f.description} onChange={cambiar('description')} /><span className="ayuda">{160 - f.description.length} caracteres disponibles</span></div>
      <div className="fila-campos">
        <div className="campo"><label htmlFor="sdu">Duración</label><select id="sdu" className="entrada" value={f.durationMin} onChange={cambiar('durationMin')}>{[15, 30, 45, 60].map((d) => <option key={d} value={d}>{d} minutos</option>)}</select><span className="ayuda">Define cuántos espacios ocupa en la agenda</span></div>
        <div className="campo"><label htmlFor="sp">Valor de referencia (COP)</label><input id="sp" className="entrada" inputMode="numeric" value={f.price} onChange={cambiar('price')} /></div>
      </div>
      <div className="campo"><label htmlFor="si">Icono</label><select id="si" className="entrada" value={f.icon} onChange={cambiar('icon')}>{ICONOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div>
      <p className="etiqueta" style={{ marginBottom: 8 }}>Profesionales que lo atienden</p>
      <div className="grupo-check" style={{ marginBottom: 16 }}>
        {profesionales.map((p) => <label key={p.id} className="check"><input type="checkbox" checked={f.professionalIds.includes(p.id)} onChange={() => alternarPro(p.id)} />{p.fullName}</label>)}
      </div>
      <label className="check"><input type="checkbox" checked={f.visible} onChange={(e) => setF({ ...f, visible: e.target.checked })} />Visible en la vitrina y en el agendamiento</label>
    </Modal>
  );
}

export default function Servicios() {
  const [servicios, setServicios] = useState(null);
  const [profesionales, setProfesionales] = useState([]);
  const [buscar, setBuscar] = useState('');
  const [estado, setEstado] = useState('');
  const [modal, setModal] = useState(null); // 'nuevo' | servicio
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    api.get('/services/all').then(({ data }) => setServicios(data)).catch((err) => setError(errorMessage(err)));
  }, []);
  useEffect(() => { cargar(); api.get('/professionals/all').then(({ data }) => setProfesionales(data)).catch(() => {}); }, [cargar]);

  const alternar = async (s) => {
    try {
      const { data } = await api.patch(`/services/${s.id}/visible`, { visible: !s.visible });
      setServicios((l) => l.map((x) => (x.id === s.id ? data : x)));
    } catch (err) { setError(errorMessage(err)); }
  };

  const nombrePro = (id) => abreviar(profesionales.find((p) => p.id === id)?.fullName || '');
  const lista = (servicios || []).filter((s) => s.name.toLowerCase().includes(buscar.toLowerCase()) && (!estado || String(s.visible) === estado));

  return (
    <>
      <div className="barra-superior">
        <div><p className="migas">Gestión › Servicios</p><h1>Servicios</h1><p>Lo que publiques aquí aparece en la vitrina al instante.</p></div>
        <button className="btn btn-primario" onClick={() => setModal('nuevo')}><Icono n="mas" />Nuevo servicio</button>
      </div>
      {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      <div className="tarjeta-titulo">
        <div className="buscador"><Icono n="buscar" /><input className="entrada" placeholder="Buscar servicio" aria-label="Buscar servicio" value={buscar} onChange={(e) => setBuscar(e.target.value)} /></div>
        <div className="filtros"><select className="entrada" aria-label="Filtrar por estado" value={estado} onChange={(e) => setEstado(e.target.value)}><option value="">Todos los estados</option><option value="true">Visibles</option><option value="false">Ocultos</option></select></div>
      </div>
      <section className="tarjeta" style={{ padding: 0, overflow: 'hidden' }}>
        {!servicios && !error && <p className="cargando" style={{ padding: '0 24px' }}>Cargando…</p>}
        <div className="tabla-scroll">
          <table className="tabla">
            <thead><tr><th>Servicio</th><th>Duración</th><th>Valor de referencia</th><th>Profesionales</th><th>Visible en la vitrina</th><th style={{ textAlign: 'right' }}>Acciones</th></tr></thead>
            <tbody>
              {lista.map((s) => (
                <tr key={s.id}>
                  <td className="paciente"><b>{s.name}</b><small>{s.description}</small></td>
                  <td>{s.durationMin} min</td>
                  <td>{pesos(s.price)}</td>
                  <td>{s.professionalIds.map(nombrePro).join(', ')}</td>
                  <td>
                    <button className={`interruptor${s.visible ? ' activo' : ''}`} role="switch" aria-checked={s.visible} aria-label={`${s.name} visible`} onClick={() => alternar(s)} />
                    {!s.visible && <span className="leyenda"> Oculto</span>}
                  </td>
                  <td><div className="acciones-fila"><button className="btn btn-terciario btn-sm" onClick={() => setModal(s)}><Icono n="editar" />Editar</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="leyenda" style={{ marginTop: 12 }}>Ocultar un servicio no borra sus citas: solo deja de ofrecerse en la vitrina y en el agendamiento.</p>
      {modal && <ModalServicio servicio={modal === 'nuevo' ? null : modal} profesionales={profesionales} onCerrar={() => setModal(null)} onListo={() => { setModal(null); cargar(); }} />}
    </>
  );
}
