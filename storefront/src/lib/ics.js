// "Agregar a mi calendario": archivo .ics que abren Google Calendar, Outlook y el celular
const sinGuiones = (iso, hhmm) => `${iso.replace(/-/g, '')}T${hhmm.replace(':', '')}00`;
const escapar = (t = '') => String(t).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');

export function descargarIcs(cita, direccion) {
  const contenido = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//OptiCita//ES', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${cita.code}@opticita`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART;TZID=America/Bogota:${sinGuiones(cita.date, cita.start)}`,
    `DTEND;TZID=America/Bogota:${sinGuiones(cita.date, cita.end)}`,
    `SUMMARY:${escapar(`${cita.serviceName} - Óptica Sinú Visión`)}`,
    `DESCRIPTION:${escapar(`Con ${cita.professionalName}. Código ${cita.code}. Llega 10 minutos antes y trae tus gafas actuales.`)}`,
    `LOCATION:${escapar(direccion)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT24H', 'ACTION:DISPLAY', 'DESCRIPTION:Recordatorio de tu cita', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `cita-${cita.code}.ics` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
