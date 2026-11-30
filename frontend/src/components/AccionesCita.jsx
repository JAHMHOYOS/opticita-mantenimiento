import { useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import Icono from './Icono';
import { hoyISO } from '../lib/formato';
import { enlaceWhatsApp } from '../lib/clinica';

function ahoraHHMM() {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
}

/** ¿La cita ya empezo? (la asistencia solo se marca desde ese momento, HU-10) */
export const yaEmpezo = (c) => c.date < hoyISO() || (c.date === hoyISO() && c.start <= ahoraHHMM());

/** Botones visibles segun el estado (hallazgo de las pruebas: nada escondido en un menu "...") */
export default function AccionesCita({ cita, onCambio, onError }) {
  const [ocupado, setOcupado] = useState(false);

  const enviar = async (url, body) => {
    setOcupado(true);
    try {
      const { data } = await api.patch(url, body);
      onCambio(data);
    } catch (err) {
      onError?.(errorMessage(err));
    } finally {
      setOcupado(false);
    }
  };
  const estado = (status) => enviar(`/appointments/${cita.id}/status`, { status });
  const cancelar = () => {
    // eslint-disable-next-line no-alert
    if (window.confirm(`¿Cancelar la cita de ${cita.patientName} (${cita.startLabel})? El horario quedará libre.`)) enviar(`/appointments/${cita.id}/cancel`, { reason: 'Cancelada por la optica' });
  };
  const wa = (texto) => enlaceWhatsApp(`57${cita.patientPhone}`, texto);

  if (cita.status === 'cancelada') return <span className="leyenda">Horario liberado</span>;
  if (cita.status === 'atendida' || cita.status === 'no_asistio') {
    return <button className="btn btn-terciario btn-sm" disabled={ocupado} onClick={() => estado('deshacer')}>Deshacer</button>;
  }
  if (cita.status === 'por_confirmar') {
    return (
      <>
        <a className="btn btn-secundario btn-sm" href={wa(`Hola ${cita.patientName}, confirmamos tu cita de ${cita.serviceName} a las ${cita.startLabel}.`)} target="_blank" rel="noreferrer"><Icono n="whatsapp" />Escribir</a>
        <button className="btn btn-primario btn-sm" disabled={ocupado} onClick={() => estado('confirmada')}><Icono n="check" />Confirmar</button>
      </>
    );
  }
  if (yaEmpezo(cita)) {
    return (
      <>
        <button className="btn btn-exito btn-sm" disabled={ocupado} onClick={() => estado('atendida')}><Icono n="check" />Asistió</button>
        <button className="btn btn-peligro btn-sm" disabled={ocupado} onClick={() => estado('no_asistio')}><Icono n="x" />No asistió</button>
      </>
    );
  }
  return <button className="btn btn-terciario btn-sm" disabled={ocupado} onClick={cancelar}><Icono n="x" />Cancelar</button>;
}
