const { toMinutes } = require('../../../core/time/clinic-time');

/** Valida un bloqueo de agenda: { date, start, end, reason } */
function validateBlock({ date, start, end, reason }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('Fecha del bloqueo inválida');
  if (!/^\d{2}:\d{2}$/.test(start || '') || !/^\d{2}:\d{2}$/.test(end || '')) throw new Error('Las horas deben tener el formato HH:MM');
  if (toMinutes(end) <= toMinutes(start)) throw new Error('La hora final debe ser posterior a la inicial');
  const r = String(reason || '').trim();
  if (!r) throw new Error('Indica el motivo del bloqueo');
  if (r.length > 80) throw new Error('El motivo no puede superar 80 caracteres');
  return { date, start, end, reason: r };
}

module.exports = { validateBlock };
