const test = require('node:test');
const assert = require('node:assert/strict');
const { availableSlots, validateSchedule } = require('../src/modules/appointments/domain/availability');
const Appointment = require('../src/modules/appointments/domain/appointment.entity');
const Service = require('../src/modules/catalog/domain/service.entity');
const Account = require('../src/modules/auth/domain/account.entity');
const { buildReport, toCsv } = require('../src/modules/reports/domain/report');
const { to12h, addDays, mondayOf } = require('../src/core/time/clinic-time');

const schedule = [{ weekday: 5, start: '08:00', end: '10:00' }]; // viernes

test('availableSlots: solo dentro del horario y sin cruces', () => {
  // 2026-11-20 es viernes
  const slots = availableSlots({ date: '2026-11-20', durationMin: 30, schedule, busy: [{ start: '08:30', end: '09:00' }] });
  assert.deepEqual(slots, ['08:00', '09:00', '09:30']);
});

test('availableSlots: un servicio de 45 min no se cruza con la cita siguiente', () => {
  const slots = availableSlots({ date: '2026-11-20', durationMin: 45, schedule, busy: [{ start: '09:00', end: '09:30' }] });
  assert.deepEqual(slots, ['08:00']);
});

test('availableSlots: respeta bloqueos, festivos y días sin atencion', () => {
  const blocks = [{ date: '2026-11-20', start: '08:00', end: '09:00' }];
  assert.deepEqual(availableSlots({ date: '2026-11-20', durationMin: 30, schedule, blocks }), ['09:00', '09:30']);
  assert.deepEqual(availableSlots({ date: '2026-11-16', durationMin: 30, schedule: [{ weekday: 1, start: '08:00', end: '10:00' }] }), []); // festivo
  assert.deepEqual(availableSlots({ date: '2026-11-21', durationMin: 30, schedule }), []); // sabado
});

test('availableSlots: hoy exige 60 minutos de anticipacion', () => {
  const slots = availableSlots({ date: '2026-11-20', durationMin: 30, schedule, nowMin: 8 * 60 + 10 });
  assert.deepEqual(slots, ['09:30']);
});

test('validateSchedule rechaza días repetidos y jornadas cortas', () => {
  assert.throws(() => validateSchedule([{ weekday: 1, start: '08:00', end: '09:00' }, { weekday: 1, start: '10:00', end: '11:00' }]));
  assert.throws(() => validateSchedule([{ weekday: 1, start: '08:00', end: '08:15' }]));
});

test('Appointment: código, hora de fin y reglas de estado', () => {
  const service = { id: 2, durationMin: 45 };
  const a = Appointment.fromBooking({ service, date: '2030-01-10', start: '09:00', professionalId: 1, patientName: 'Prueba' });
  assert.equal(a.end, '09:45');
  assert.equal(Appointment.codeFor(37), 'OPT-00037');
  assert.throws(() => a.setStatus('atendida'), /ya empezó/); // cita futura
  a.cancel('No puedo');
  assert.equal(a.status, 'cancelada');
  assert.throws(() => a.cancel());
});

test('Appointment: el paciente no cambia la cita a menos de 2 horas', () => {
  const now = new Date();
  const a = new Appointment({ id: 1, date: '2000-01-01', start: '08:00', serviceId: 1, professionalId: 1, patientName: 'X' });
  assert.equal(a.canPatientChange(now), false);
  assert.throws(() => a.assertPatientCanChange(now), /2 horas/);
});

test('Service y Account validan sus datos', () => {
  assert.throws(() => new Service({ name: 'Examen', durationMin: 20, price: 1, professionalIds: [1] }), /duración/);
  assert.throws(() => new Service({ name: 'Examen', durationMin: 30, price: 1, professionalIds: [] }), /profesional/);
  assert.throws(() => Account.checkPassword('abc'), /8 caracteres/);
  assert.doesNotThrow(() => Account.checkPassword('Clave2026*'));
  assert.throws(() => new Account({ email: 'x@y.co', fullName: 'Ana Ruiz', phone: '2001234567' }), /celular/);
});

test('Informe: tasa de inasistencia y CSV seguro', () => {
  const base = { serviceName: 'Examen', professionalName: 'Laura', origin: 'en_linea', price: 45000 };
  const list = [
    { ...base, date: '2026-11-02', status: 'atendida' },
    { ...base, date: '2026-11-03', status: 'atendida' },
    { ...base, date: '2026-11-04', status: 'atendida' },
    { ...base, date: '2026-11-05', status: 'no_asistio' },
    { ...base, date: '2026-11-06', status: 'cancelada' },
  ];
  const r = buildReport(list, { from: '2026-11-01', to: '2026-11-30' });
  assert.equal(r.totals.noShowRate, 25);
  assert.equal(r.totals.estimatedIncome, 135000);
  assert.equal(r.byWeek.length, 1);
  assert.match(toCsv([{ patientName: '=HYPERLINK("x")' }]), /'=HYPERLINK/);
});

test('HU-03: el CSV incluye la columna Precio después de Servicio', () => {
  const [cabecera, fila] = toCsv([{ code: 'OPT-00001', serviceName: 'Examen visual', price: 45000 }]).replace(/^﻿/, '').split('\r\n');
  const columnas = cabecera.split(';');
  assert.equal(columnas.indexOf('Precio'), columnas.indexOf('Servicio') + 1);
  assert.equal(fila.split(';')[columnas.indexOf('Precio')], '45000');
});

test('Hora de la óptica: formato de 12 horas y fechas', () => {
  assert.equal(to12h('15:00'), '3:00 p. m.');
  assert.equal(to12h('12:00'), '12:00 m.');
  assert.equal(to12h('08:30'), '8:30 a. m.');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(mondayOf('2026-11-15'), '2026-11-09'); // domingo -> lunes anterior
});
