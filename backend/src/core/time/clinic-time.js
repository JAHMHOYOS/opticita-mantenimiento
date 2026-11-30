/**
 * Hora de la óptica (America/Bogota), sin depender de la zona del servidor.
 * En Vercel el servidor corre en UTC: si se usara new Date() directo, "hoy" cambiaria a las 7 p. m.
 *
 * Las citas se guardan como fecha 'YYYY-MM-DD' y hora 'HH:MM' locales de la óptica.
 */
const TZ = process.env.CLINIC_TZ || 'America/Bogota';

function partsOf(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Fecha de hoy en la óptica: 'YYYY-MM-DD' */
const today = () => partsOf().date;

/** Minutos desde la medianoche: '09:30' -> 570 */
function toMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

/** 570 -> '09:30' */
function fromMinutes(min) {
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
}

/** Suma días a una fecha 'YYYY-MM-DD' (calculo en UTC puro para no cruzar zonas) */
function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Día de la semana de una fecha: 0 = domingo ... 6 = sabado */
const weekday = (isoDate) => new Date(`${isoDate}T00:00:00Z`).getUTCDay();

/** Minutos que faltan para una cita (negativo si ya paso) */
function minutesUntil(isoDate, hhmm, now = new Date()) {
  const n = partsOf(now);
  const dayDiff = Math.round((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${n.date}T00:00:00Z`)) / 86400000);
  return dayDiff * 1440 + toMinutes(hhmm) - toMinutes(n.time);
}

/** Formato de 12 horas para mostrar: '15:00' -> '3:00 p. m.' (RNF-01) */
function to12h(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  const suf = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return h === 12 && m === 0 ? '12:00 m.' : `${h12}:${String(m).padStart(2, '0')} ${suf}`;
}

/** Lunes de la semana de una fecha */
function mondayOf(isoDate) {
  const wd = weekday(isoDate);
  return addDays(isoDate, wd === 0 ? -6 : 1 - wd);
}

module.exports = { TZ, partsOf, today, toMinutes, fromMinutes, addDays, weekday, minutesUntil, to12h, mondayOf };
