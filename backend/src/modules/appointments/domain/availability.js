const { toMinutes, fromMinutes, weekday } = require('../../../core/time/clinic-time');
const { isHoliday } = require('./holidays');

/**
 * Horas libres de un profesional en un día (regla pura, sin base de datos).
 *
 * Una hora se ofrece solo si:
 *  - el profesional atiende ese día de la semana y no es festivo (HU-08);
 *  - el servicio cabe completo antes del fin de su jornada;
 *  - no se cruza con otra cita activa ni con un bloqueo (RF-06: sin doble reserva);
 *  - si es hoy, empieza al menos MIN_NOTICE_MIN minutos despues de ahora.
 *
 * @param {object} p
 * @param {string} p.date              'YYYY-MM-DD'
 * @param {number} p.durationMin       duración del servicio
 * @param {{weekday:number,start:string,end:string}[]} p.schedule  horario semanal
 * @param {{date:string,start:string,end:string}[]} p.blocks       bloqueos del profesional
 * @param {{start:string,end:string}[]} p.busy                     citas activas de ese día
 * @param {number|null} p.nowMin       minutos actuales si la fecha es hoy; null si es otro día
 * @param {boolean} p.isPast           true si la fecha ya paso
 * @returns {string[]} horas de inicio 'HH:MM'
 */
const STEP_MIN = 30;
const MIN_NOTICE_MIN = 60;

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function availableSlots({ date, durationMin, schedule, blocks = [], busy = [], nowMin = null, isPast = false }) {
  if (isPast || isHoliday(date)) return [];
  const day = schedule.find((s) => s.weekday === weekday(date));
  if (!day) return [];
  const taken = [
    ...busy.map((b) => [toMinutes(b.start), toMinutes(b.end)]),
    ...blocks.filter((b) => b.date === date).map((b) => [toMinutes(b.start), toMinutes(b.end)]),
  ];
  const slots = [];
  const end = toMinutes(day.end);
  for (let t = toMinutes(day.start); t + durationMin <= end; t += STEP_MIN) {
    if (nowMin !== null && t < nowMin + MIN_NOTICE_MIN) continue;
    if (taken.some(([s, e]) => overlaps(t, t + durationMin, s, e))) continue;
    slots.push(fromMinutes(t));
  }
  return slots;
}

/** Valida un horario semanal antes de guardarlo */
function validateSchedule(schedule) {
  if (!Array.isArray(schedule)) throw new Error('El horario debe ser una lista de días');
  const seen = new Set();
  for (const s of schedule) {
    if (!Number.isInteger(s.weekday) || s.weekday < 0 || s.weekday > 6) throw new Error('Día de la semana inválido');
    if (seen.has(s.weekday)) throw new Error('Hay un día repetido en el horario');
    seen.add(s.weekday);
    if (!/^\d{2}:\d{2}$/.test(s.start) || !/^\d{2}:\d{2}$/.test(s.end)) throw new Error('Las horas deben tener el formato HH:MM');
    if (toMinutes(s.end) - toMinutes(s.start) < 30) throw new Error('Cada jornada debe durar al menos 30 minutos');
  }
  return schedule;
}

module.exports = { availableSlots, validateSchedule, overlaps, STEP_MIN, MIN_NOTICE_MIN };
