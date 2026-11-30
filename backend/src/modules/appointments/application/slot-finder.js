const { availableSlots } = require('../domain/availability');
const { partsOf, toMinutes, addDays } = require('../../../core/time/clinic-time');

/** Hasta cuantos días adelante se puede agendar */
const BOOKING_HORIZON_DAYS = 60;

/**
 * Horas libres de UN profesional para UN servicio en UNA fecha.
 * Lo usan la consulta de disponibilidad, el agendamiento y la reprogramacion:
 * la regla es la misma en los tres, asi una hora que se ofrecio es una hora que se puede tomar.
 */
async function slotsFor({ service, professional, date, appointmentRepository, exceptId = null, now = new Date() }) {
  const n = partsOf(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('Fecha inválida');
  if (date > addDays(n.date, BOOKING_HORIZON_DAYS)) return [];
  const busy = await appointmentRepository.listBusy(professional.id, date, exceptId);
  return availableSlots({
    date,
    durationMin: service.durationMin,
    schedule: professional.schedule,
    blocks: professional.blocks,
    busy,
    nowMin: date === n.date ? toMinutes(n.time) : null,
    isPast: date < n.date,
  });
}

module.exports = { slotsFor, BOOKING_HORIZON_DAYS };
