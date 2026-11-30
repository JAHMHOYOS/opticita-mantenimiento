const { mondayOf } = require('../../../core/time/clinic-time');

/**
 * Indicadores del informe (HU-11). Funcion pura: recibe citas ya presentadas
 * (con serviceName y professionalName) y devuelve los totales.
 *
 * Tasa de inasistencia = no asistió / (atendidas + no asistió).
 * Las canceladas no cuentan: avisaron y el espacio se pudo reasignar.
 */
const rate = (noShow, attended) => (noShow + attended ? Math.round((noShow / (noShow + attended)) * 1000) / 10 : 0);

function count(list, keyFn) {
  const map = new Map();
  for (const a of list) {
    const k = keyFn(a);
    const row = map.get(k) || { key: k, total: 0, atendida: 0, no_asistio: 0, cancelada: 0 };
    row.total += 1;
    if (row[a.status] !== undefined) row[a.status] += 1;
    map.set(k, row);
  }
  return [...map.values()].map((r) => ({ ...r, noShowRate: rate(r.no_asistio, r.atendida) }));
}

function buildReport(appointments, { from, to }) {
  const byStatus = { por_confirmar: 0, confirmada: 0, atendida: 0, no_asistio: 0, cancelada: 0 };
  appointments.forEach((a) => { byStatus[a.status] += 1; });
  const online = appointments.filter((a) => a.origin === 'en_linea').length;

  return {
    from,
    to,
    totals: {
      appointments: appointments.length,
      ...byStatus,
      noShowRate: rate(byStatus.no_asistio, byStatus.atendida),
      onlineShare: appointments.length ? Math.round((online / appointments.length) * 1000) / 10 : 0,
      estimatedIncome: appointments.filter((a) => a.status === 'atendida').reduce((s, a) => s + (a.price || 0), 0),
    },
    byWeek: count(appointments, (a) => mondayOf(a.date)).sort((a, b) => a.key.localeCompare(b.key)),
    byService: count(appointments, (a) => a.serviceName).sort((a, b) => b.total - a.total),
    byProfessional: count(appointments, (a) => a.professionalName).sort((a, b) => b.total - a.total),
    byOrigin: count(appointments, (a) => a.origin).sort((a, b) => b.total - a.total),
  };
}

/** CSV con separador ; (Excel en espanol lo abre en columnas) y BOM para las tildes */
function toCsv(appointments) {
  // HU-03: el precio va después del servicio, como entero sin formato para que Excel lo sume
  const cols = ['code', 'date', 'start', 'end', 'patientName', 'patientPhone', 'serviceName', 'price', 'professionalName', 'status', 'origin', 'reason'];
  const head = ['Código', 'Fecha', 'Inicio', 'Fin', 'Paciente', 'Celular', 'Servicio', 'Precio', 'Profesional', 'Estado', 'Origen', 'Motivo'];
  const esc = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita que Excel lo interprete como fórmula
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [head.join(';'), ...appointments.map((a) => cols.map((c) => esc(a[c])).join(';'))];
  return `﻿${lines.join('\r\n')}`;
}

module.exports = { buildReport, toCsv, rate };
