const bcrypt = require('bcryptjs');
const { today, addDays, weekday, toMinutes, fromMinutes } = require('../time/clinic-time');
const { isHoliday } = require('../../modules/appointments/domain/holidays');

/**
 * Datos de demostración en memoria (DB_DRIVER=memory).
 *
 * Es la "base de datos" de los repositorios memory-*.repository.js. Las citas se generan
 * alrededor de la fecha de hoy, asi la demo siempre tiene agenda del día, historial e informe.
 * Todo es ficticio: Óptica Sinú Visión no existe.
 */
const store = { accounts: [], services: [], professionals: [], appointments: [], seq: {} };

function nextId(table) {
  store.seq[table] = (store.seq[table] || 0) + 1;
  return store.seq[table];
}

// Generador pseudoaleatorio con semilla: la demo sale igual en cada arranque del mismo día
function seeded(seed) {
  let s = seed % 2147483647;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const DEMO_PASSWORDS = { admin: 'Admin2026*', profesional: 'Optica2026*', paciente: 'Paciente2026*' };

function seed() {
  const hash = (p) => bcrypt.hashSync(p, 8);

  // --- Profesionales: horario semanal por día (1 = lunes ... 6 = sabado)
  const weekdays = (days, start, end) => days.map((d) => ({ weekday: d, start, end }));
  [
    { fullName: 'Laura Méndez', title: 'Optómetra', specialty: 'Examen visual y control de fórmula', license: 'TP 12345', color: '#0F766E', schedule: weekdays([1, 2, 3, 4, 5], '08:00', '12:00') },
    { fullName: 'Carlos Ruiz', title: 'Optómetra', specialty: 'Lentes de contacto', license: 'TP 23456', color: '#7C3AED', schedule: weekdays([1, 2, 3, 4, 5, 6], '14:00', '18:00') },
    { fullName: 'Valentina Pérez', title: 'Optómetra', specialty: 'Optometría infantil', license: 'TP 34567', color: '#DB2777', schedule: weekdays([2, 4], '08:00', '17:00') },
  ].forEach((p) => store.professionals.push({ id: nextId('professionals'), active: true, blocks: [], ...p }));

  // --- Servicios (valores de referencia en pesos colombianos)
  [
    { name: 'Examen visual completo', description: 'Agudeza visual, refracción y salud ocular. Incluye fórmula de lentes si la necesitas.', durationMin: 30, price: 45000, icon: 'ojo', professionalIds: [1, 2] },
    { name: 'Adaptación de lentes de contacto', description: 'Evaluación, prueba de lentes y entrenamiento para ponerlos y retirarlos con seguridad.', durationMin: 45, price: 80000, icon: 'lente', professionalIds: [2] },
    { name: 'Optometría infantil', description: 'Control visual para niños desde los 4 años, con pruebas adaptadas a su edad.', durationMin: 30, price: 40000, icon: 'nino', professionalIds: [3] },
    { name: 'Control de fórmula', description: 'Revisión de tus lentes actuales y ajuste de la fórmula.', durationMin: 15, price: 25000, icon: 'gafas', professionalIds: [1, 2] },
    { name: 'Toma de presión intraocular', description: 'Medición de la presión del ojo. Servicio en revisión de precios.', durationMin: 15, price: 20000, icon: 'ojo', professionalIds: [1], visible: false },
  ].forEach((s) => store.services.push({ id: nextId('services'), visible: true, ...s }));

  // --- Cuentas de demostración
  const account = (a) => { const acc = { id: nextId('accounts'), createdAt: new Date().toISOString(), acceptsPromos: false, ...a }; store.accounts.push(acc); return acc; };
  account({ email: 'admin@opticita.co', passwordHash: hash(DEMO_PASSWORDS.admin), role: 'admin', fullName: 'Marta Villadiego', phone: '3000000001' });
  account({ email: 'laura@opticita.co', passwordHash: hash(DEMO_PASSWORDS.profesional), role: 'profesional', fullName: 'Laura Méndez', phone: '3000000002', professionalId: 1 });
  const andrea = account({ email: 'andrea@correo.com', passwordHash: hash(DEMO_PASSWORDS.paciente), role: 'paciente', fullName: 'Andrea Gómez Ríos', document: '1067123456', phone: '3001234567' });

  const patients = ['Jorge Petro', 'Luz Mery Díaz', 'Samuel Hoyos', 'Mario Lugo', 'Rafael Ortega', 'Camila Negrete', 'Pedro Arrieta', 'María Doria',
    'José Ramos', 'Elena Cogollo', 'Daniela Paternina', 'Hernán Lora', 'Sofía Banda', 'Iván Montes', 'Rosa Pineda', 'Tomás Garces', 'Karen Vidal', 'Oscar Salgado']
    .map((name, i) => ({ name, phone: `3${String(100000000 + i * 7654321).slice(0, 9)}` }));

  // --- Citas: 5 semanas atras y 2 adelante
  const hoy = today();
  const rnd = seeded(Number(hoy.replace(/-/g, '')));
  const reasons = ['Control anual', 'Visión borrosa de lejos', 'Cansancio visual', 'Renovar fórmula', 'Dolor de cabeza', 'Primera vez'];
  // Bloqueo de ejemplo: capacitación de Laura el primer día hábil desde dentro de 3 días
  let blockDate = addDays(hoy, 3);
  while (weekday(blockDate) === 0 || weekday(blockDate) === 6 || isHoliday(blockDate)) blockDate = addDays(blockDate, 1);
  const block = { date: blockDate, start: '10:30', end: '12:00' };
  const inBlock = (profId, date, t, dur) => profId === 1 && date === block.date && t < toMinutes(block.end) && t + dur > toMinutes(block.start);

  for (let d = -35; d <= 14; d += 1) {
    const date = addDays(hoy, d);
    if (isHoliday(date)) continue;
    for (const prof of store.professionals) {
      const day = prof.schedule.find((s) => s.weekday === weekday(date));
      if (!day) continue;
      for (let t = toMinutes(day.start); t + 30 <= toMinutes(day.end); t += 30) {
        if (rnd() > (d < 0 ? 0.55 : 0.4)) continue; // ocupacion aproximada
        const offered = store.services.filter((s) => s.visible && s.professionalIds.includes(prof.id));
        const service = offered[Math.floor(rnd() * offered.length)];
        if (t + service.durationMin > toMinutes(day.end) || inBlock(prof.id, date, t, service.durationMin)) continue;
        const p = patients[Math.floor(rnd() * patients.length)];
        let status = 'confirmada';
        // Las inasistencias bajan en las semanas recientes (efecto de los recordatorios)
        const noShow = d < -21 ? 0.18 : 0.07;
        if (d < 0) { const r = rnd(); status = r < noShow ? 'no_asistio' : r < noShow + 0.08 ? 'cancelada' : 'atendida'; }
        const origin = rnd() < 0.25 ? 'telefono' : rnd() < 0.06 ? 'presencial' : 'en_linea';
        // Algunas citas telefónicas futuras quedan por confirmar (llamada de confirmación)
        if (d > 0 && origin === 'telefono' && rnd() < 0.4) status = 'por_confirmar';
        store.appointments.push({
          id: nextId('appointments'), patientId: null, patientName: p.name, patientPhone: p.phone,
          serviceId: service.id, professionalId: prof.id, date, start: fromMinutes(t), end: fromMinutes(t + service.durationMin),
          reason: reasons[Math.floor(rnd() * reasons.length)], notes: '', status, origin,
          reminderEmail: true, reminderWhatsapp: true, createdAt: new Date().toISOString(),
        });
        t += service.durationMin - 30;
      }
    }
  }
  // Citas de Andrea: una atendida hace un año y una próxima
  const findFree = (profId, fromDay) => {
    for (let d = fromDay; d < fromDay + 20; d += 1) {
      const date = addDays(hoy, d);
      const prof = store.professionals.find((p) => p.id === profId);
      const day = prof.schedule.find((s) => s.weekday === weekday(date));
      if (!day || isHoliday(date)) continue;
      for (let t = toMinutes(day.start); t + 30 <= toMinutes(day.end); t += 30) {
        const start = fromMinutes(t);
        if (inBlock(profId, date, t, 30)) continue;
        if (!store.appointments.some((a) => a.professionalId === profId && a.date === date && a.status !== 'cancelada' && a.start === start)) return { date, start, end: fromMinutes(t + 30) };
      }
    }
    return null;
  };
  const prox = findFree(1, 3);
  if (prox) {
    store.appointments.push({
      id: nextId('appointments'), patientId: andrea.id, patientName: andrea.fullName, patientPhone: andrea.phone, serviceId: 1, professionalId: 1,
      ...prox, reason: 'Cansancio visual', notes: 'Uso gafas hace 3 años. Me cuesta leer la pantalla al final del día.', status: 'confirmada', origin: 'en_linea',
      reminderEmail: true, reminderWhatsapp: true, createdAt: new Date().toISOString(),
    });
  }
  store.appointments.push({
    id: nextId('appointments'), patientId: andrea.id, patientName: andrea.fullName, patientPhone: andrea.phone, serviceId: 1, professionalId: 1,
    date: addDays(hoy, -360), start: '10:00', end: '10:30', reason: 'Control anual', notes: '', status: 'atendida', origin: 'en_linea',
    reminderEmail: true, reminderWhatsapp: false, createdAt: new Date().toISOString(),
  });

  store.professionals[0].blocks.push({ id: nextId('blocks'), ...block, reason: 'Capacitación' });
}

seed();

module.exports = { store, nextId, DEMO_PASSWORDS };
