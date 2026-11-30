// Formatos para mostrar (RNF-01: hora de 12 horas, fechas en espanol, pesos colombianos)
const TZ = 'America/Bogota';

export const pesos = (n) => `$${Number(n || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 })}`;

export function hora12(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  if (h === 12 && m === 0) return '12:00 m.';
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

const asDate = (iso) => new Date(`${iso}T12:00:00Z`);
const fmt = (iso, opts) => new Intl.DateTimeFormat('es-CO', { timeZone: 'UTC', ...opts }).format(asDate(iso));

/** 'viernes 20 de noviembre de 2026' */
export const fechaLarga = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** 'viernes 20 de noviembre' */
export const fechaMedia = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
/** 'vie 20 nov' */
export const fechaCorta = (iso) => fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', '');
/** '20 nov 2026' */
export const fechaLista = (iso) => fmt(iso, { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\./g, '').replace(/ de /g, ' ');
export const mesAnio = (iso) => fmt(iso, { month: 'long', year: 'numeric' });
export const diaSemana = (iso) => fmt(iso, { weekday: 'long' });
export const mesCorto = (iso) => fmt(iso, { month: 'short' }).replace('.', '');

/** Fecha de hoy en Monteria: 'YYYY-MM-DD' */
export function hoyISO() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}

export function sumarDias(iso, n) {
  const d = asDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const iniciales = (nombre = '') => nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
export const primerNombre = (nombre = '') => nombre.split(/\s+/)[0] || '';
export const celular = (c = '') => String(c).replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');

export const ESTADOS = {
  por_confirmar: { texto: 'Por confirmar', chip: 'chip-pendiente' },
  confirmada: { texto: 'Confirmada', chip: 'chip-confirmada' },
  atendida: { texto: 'Atendida', chip: 'chip-atendida' },
  no_asistio: { texto: 'No asistió', chip: 'chip-noasistio' },
  cancelada: { texto: 'Cancelada', chip: 'chip-cancelada' },
};

export const ORIGENES = { en_linea: 'En línea', telefono: 'Teléfono', presencial: 'Presencial' };

/** Primera letra en mayuscula: 'miércoles 11 de noviembre' -> 'Miércoles 11 de noviembre' */
export const mayus = (t = '') => t.charAt(0).toUpperCase() + t.slice(1);

/** HU-02: texto en minúsculas y sin tildes para comparar búsquedas */
export const normalizar = (t = '') => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
