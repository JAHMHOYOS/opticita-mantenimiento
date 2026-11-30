// Prueba de punta a punta de la API con los datos en memoria
process.env.DB_DRIVER = 'memory';
const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { DEMO_PASSWORDS } = require('../src/core/database/memory-store');
const { today, addDays } = require('../src/core/time/clinic-time');

let server;
let base;

test.before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
test.after(() => server.close());

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, data: type.includes('json') ? await res.json() : await res.text() };
}

const login = async (email, password) => (await api('/auth/login', { method: 'POST', body: { email, password } })).data.token;

/** Primer día con horas libres para un servicio */
async function firstFreeDay(serviceId) {
  const cal = (await api(`/appointments/calendar?serviceId=${serviceId}&professionalId=any`)).data;
  const day = cal.find((d) => d.free > 0 && d.date > today());
  const av = (await api(`/appointments/availability?serviceId=${serviceId}&professionalId=any&date=${day.date}`)).data;
  return { date: day.date, slot: av.slots[0] };
}

test('vitrina publica: solo servicios visibles', async () => {
  const { status, data } = await api('/services');
  assert.equal(status, 200);
  assert.equal(data.length, 4);
  assert.ok(data.every((s) => s.visible));
});

test('login detecta el rol y rechaza claves erradas', async () => {
  const bad = await api('/auth/login', { method: 'POST', body: { email: 'admin@opticita.co', password: 'x' } });
  assert.equal(bad.status, 401);
  const ok = await api('/auth/login', { method: 'POST', body: { email: 'ADMIN@opticita.co', password: DEMO_PASSWORDS.admin } });
  assert.equal(ok.data.user.role, 'admin');
  assert.equal(ok.data.user.passwordHash, undefined);
});

test('registro, agendamiento sin doble reserva, reprogramar y cancelar', async () => {
  const reg = await api('/auth/register', {
    method: 'POST',
    body: { fullName: 'Paciente Prueba', phone: '3011112233', email: 'prueba@correo.com', password: 'Clave2026*', acceptsData: true },
  });
  assert.equal(reg.status, 201);
  const token = reg.data.token;
  const other = await login('andrea@correo.com', DEMO_PASSWORDS.paciente);

  const { date, slot } = await firstFreeDay(1);
  const body = { serviceId: 1, professionalId: slot.professionalId, date, start: slot.time, reason: 'Control anual' };
  const booked = await api('/appointments', { method: 'POST', token, body });
  assert.equal(booked.status, 201);
  assert.match(booked.data.code, /^OPT-\d{5}$/);
  assert.equal(booked.data.status, 'confirmada');

  const dup = await api('/appointments', { method: 'POST', token: other, body });
  assert.equal(dup.status, 409);

  // Otro paciente no puede tocar la cita
  const steal = await api(`/appointments/${booked.data.id}/cancel`, { method: 'PATCH', token: other, body: {} });
  assert.equal(steal.status, 404);

  const av = (await api(`/appointments/availability?serviceId=1&professionalId=${slot.professionalId}&date=${date}&exceptId=${booked.data.id}`)).data;
  const newTime = av.slots.find((s) => s.time !== slot.time);
  if (newTime) {
    const moved = await api(`/appointments/${booked.data.id}/reschedule`, { method: 'PATCH', token, body: { date, start: newTime.time } });
    assert.equal(moved.status, 200);
    assert.equal(moved.data.code, booked.data.code);
  }

  const mine = (await api('/appointments/mine', { token })).data;
  assert.equal(mine.upcoming.length, 1);

  const cancelled = await api(`/appointments/${booked.data.id}/cancel`, { method: 'PATCH', token, body: { reason: 'Viaje' } });
  assert.equal(cancelled.data.status, 'cancelada');
});

test('cita telefónica del personal y permisos del panel', async () => {
  const admin = await login('admin@opticita.co', DEMO_PASSWORDS.admin);
  const patient = await login('andrea@correo.com', DEMO_PASSWORDS.paciente);
  const { date, slot } = await firstFreeDay(4);
  const phoneBooking = await api('/appointments', {
    method: 'POST', token: admin,
    body: { serviceId: 4, professionalId: 'any', date, start: slot.time, patientName: 'Don Ramiro', patientPhone: '300 555 1234', origin: 'telefono' },
  });
  assert.equal(phoneBooking.status, 201);
  assert.equal(phoneBooking.data.origin, 'telefono');

  assert.equal((await api('/appointments/agenda', { token: patient })).status, 403);
  assert.equal((await api('/services/all', { token: patient })).status, 403);
  assert.equal((await api('/services/all')).status, 401);
});

test('el profesional solo ve su agenda', async () => {
  const laura = await login('laura@opticita.co', DEMO_PASSWORDS.profesional);
  const agenda = (await api(`/appointments/agenda?professionalId=2&from=${addDays(today(), -7)}&to=${addDays(today(), 7)}`, { token: laura })).data;
  assert.ok(agenda.appointments.length > 0);
  assert.ok(agenda.appointments.every((a) => a.professionalId === 1));
});

test('bloqueo con citas en el rango se rechaza; informe y CSV', async () => {
  const admin = await login('admin@opticita.co', DEMO_PASSWORDS.admin);
  const agenda = (await api(`/appointments/agenda?professionalId=2&from=${addDays(today(), 1)}&to=${addDays(today(), 14)}`, { token: admin })).data;
  const busy = agenda.appointments.find((a) => a.isActive);
  if (busy) {
    const r = await api('/professionals/2/blocks', { method: 'POST', token: admin, body: { date: busy.date, start: busy.start, end: busy.end, reason: 'Vacaciones' } });
    assert.equal(r.status, 409);
  }
  const report = (await api('/reports/summary', { token: admin })).data;
  assert.ok(report.totals.appointments > 50);
  assert.ok(report.byWeek.length >= 5);
  const csv = await api('/reports/export.csv', { token: admin });
  assert.equal(csv.status, 200);
  assert.match(csv.data, /Código;Fecha/);
});
