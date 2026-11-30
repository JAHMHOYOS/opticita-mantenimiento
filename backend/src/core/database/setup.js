/**
 * Crea las tablas en MySQL y carga los mismos datos de demostración del modo memoria.
 * Uso: configurar DB_* en .env y ejecutar  npm run db:setup
 *
 * OJO: borra los datos existentes de OptiCita en esa base (solo para desarrollo / demo).
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { store, DEMO_PASSWORDS } = require('./memory-store');

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
    ...(process.env.DB_SSL === 'true' && { ssl: { rejectUnauthorized: true } }),
  });

  console.log('Creando tablas...');
  await conn.query('SET FOREIGN_KEY_CHECKS = 0; DROP TABLE IF EXISTS appointments, accounts, service_professionals, services, professional_blocks, professional_schedules, professionals; SET FOREIGN_KEY_CHECKS = 1;');
  await conn.query(fs.readFileSync(path.join(__dirname, '../../../db/schema.sql'), 'utf8'));

  console.log('Cargando datos de demostración...');
  const bulk = async (sql, rows) => { if (rows.length) await conn.query(sql, [rows]); };
  await bulk('INSERT INTO professionals (id, full_name, title, specialty, license, color, active) VALUES ?',
    store.professionals.map((p) => [p.id, p.fullName, p.title, p.specialty, p.license, p.color, p.active]));
  await bulk('INSERT INTO professional_schedules (professional_id, weekday, start_time, end_time) VALUES ?',
    store.professionals.flatMap((p) => p.schedule.map((s) => [p.id, s.weekday, s.start, s.end])));
  await bulk('INSERT INTO professional_blocks (professional_id, block_date, start_time, end_time, reason) VALUES ?',
    store.professionals.flatMap((p) => p.blocks.map((b) => [p.id, b.date, b.start, b.end, b.reason])));
  await bulk('INSERT INTO services (id, name, description, duration_min, price, icon, visible) VALUES ?',
    store.services.map((s) => [s.id, s.name, s.description, s.durationMin, s.price, s.icon, s.visible]));
  await bulk('INSERT INTO service_professionals (service_id, professional_id) VALUES ?',
    store.services.flatMap((s) => s.professionalIds.map((p) => [s.id, p])));
  await bulk('INSERT INTO accounts (id, email, password_hash, role, full_name, phone, document, professional_id, accepts_promos) VALUES ?',
    store.accounts.map((a) => [a.id, a.email, a.passwordHash, a.role, a.fullName, a.phone || null, a.document || null, a.professionalId || null, a.acceptsPromos]));
  await bulk(`INSERT INTO appointments (id, patient_id, patient_name, patient_phone, service_id, professional_id, appt_date, start_time, end_time,
      reason, notes, status, origin, reminder_email, reminder_whatsapp) VALUES ?`,
    store.appointments.map((a) => [a.id, a.patientId, a.patientName, a.patientPhone, a.serviceId, a.professionalId, a.date, a.start, a.end,
      a.reason, a.notes, a.status, a.origin, a.reminderEmail, a.reminderWhatsapp]));

  await conn.end();
  console.log(`Listo: ${store.appointments.length} citas de demostración.`);
  console.log(`Cuentas: admin@opticita.co / ${DEMO_PASSWORDS.admin} · laura@opticita.co / ${DEMO_PASSWORDS.profesional} · andrea@correo.com / ${DEMO_PASSWORDS.paciente}`);
}

main().catch((err) => {
  console.error('No se pudo preparar la base de datos:', err.message);
  process.exit(1);
});
