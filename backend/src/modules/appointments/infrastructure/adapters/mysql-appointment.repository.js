const pool = require('../../../../core/database/connection');
const AppointmentRepositoryPort = require('../../domain/appointment.port');
const { SLOT_TAKEN } = require('../../domain/appointment.port');
const Appointment = require('../../domain/appointment.entity');
const { BusinessError } = require('../../../../core/http/public-error');

const hhmm = (t) => String(t).slice(0, 5);
const ACTIVE_SQL = "status IN ('por_confirmar', 'confirmada')";

function toEntity(r) {
  return new Appointment({
    id: r.id,
    patientId: r.patient_id,
    patientName: r.patient_name,
    patientPhone: r.patient_phone,
    serviceId: r.service_id,
    professionalId: r.professional_id,
    date: r.appt_date,
    start: hhmm(r.start_time),
    end: hhmm(r.end_time),
    reason: r.reason || '',
    notes: r.notes || '',
    status: r.status,
    origin: r.origin,
    reminderEmail: !!r.reminder_email,
    reminderWhatsapp: !!r.reminder_whatsapp,
    cancelReason: r.cancel_reason,
    createdAt: r.created_at,
  });
}

/**
 * Sin doble reserva (RF-06): dentro de una transaccion se bloquean con FOR UPDATE las citas
 * activas del profesional ese día; si alguna se cruza, se cancela la operacion. Dos pacientes
 * que intentan la misma hora quedan en fila y el segundo recibe "horario ocupado".
 */
async function withFreeSlot(appt, exceptId, write) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT id FROM appointments WHERE professional_id = ? AND appt_date = ? AND ${ACTIVE_SQL}
         AND start_time < ? AND end_time > ? AND id <> ? FOR UPDATE`,
      [appt.professionalId, appt.date, appt.end, appt.start, exceptId || 0],
    );
    if (rows.length) throw new BusinessError(SLOT_TAKEN, 409);
    const id = await write(conn);
    await conn.commit();
    return id;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

class MysqlAppointmentRepository extends AppointmentRepositoryPort {
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [id]);
    return rows.length ? toEntity(rows[0]) : null;
  }

  async listBusy(professionalId, date, exceptId = null) {
    const [rows] = await pool.query(
      `SELECT start_time, end_time FROM appointments WHERE professional_id = ? AND appt_date = ? AND ${ACTIVE_SQL} AND id <> ?`,
      [professionalId, date, exceptId || 0],
    );
    return rows.map((r) => ({ start: hhmm(r.start_time), end: hhmm(r.end_time) }));
  }

  async listBusyRange(professionalId, from, to) {
    const [rows] = await pool.query(
      `SELECT appt_date, start_time, end_time FROM appointments WHERE professional_id = ? AND appt_date BETWEEN ? AND ? AND ${ACTIVE_SQL}`,
      [professionalId, from, to],
    );
    return rows.map((r) => ({ date: r.appt_date, start: hhmm(r.start_time), end: hhmm(r.end_time) }));
  }

  async createIfFree(a) {
    const id = await withFreeSlot(a, null, async (conn) => {
      const [r] = await conn.query(
        `INSERT INTO appointments (patient_id, patient_name, patient_phone, service_id, professional_id, appt_date, start_time, end_time,
           reason, notes, status, origin, reminder_email, reminder_whatsapp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.patientId, a.patientName, a.patientPhone, a.serviceId, a.professionalId, a.date, a.start, a.end,
          a.reason, a.notes, a.status, a.origin, a.reminderEmail, a.reminderWhatsapp],
      );
      return r.insertId;
    });
    return this.findById(id);
  }

  async rescheduleIfFree(a) {
    await withFreeSlot(a, a.id, (conn) => conn.query(
      'UPDATE appointments SET appt_date = ?, start_time = ?, end_time = ?, professional_id = ? WHERE id = ?',
      [a.date, a.start, a.end, a.professionalId, a.id],
    ));
    return this.findById(a.id);
  }

  async updateStatus(a) {
    await pool.query('UPDATE appointments SET status = ?, cancel_reason = ? WHERE id = ?', [a.status, a.cancelReason, a.id]);
    return this.findById(a.id);
  }

  async listByPatient(patientId) {
    const [rows] = await pool.query('SELECT * FROM appointments WHERE patient_id = ? ORDER BY appt_date DESC, start_time DESC', [patientId]);
    return rows.map(toEntity);
  }

  async listAgenda({ from, to, professionalId = null }) {
    const params = [from, to];
    let sql = 'SELECT * FROM appointments WHERE appt_date BETWEEN ? AND ?';
    if (professionalId) { sql += ' AND professional_id = ?'; params.push(professionalId); }
    const [rows] = await pool.query(`${sql} ORDER BY appt_date, start_time`, params);
    return rows.map(toEntity);
  }
}

module.exports = MysqlAppointmentRepository;
