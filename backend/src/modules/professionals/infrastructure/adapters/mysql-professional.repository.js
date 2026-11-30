const pool = require('../../../../core/database/connection');
const ProfessionalRepositoryPort = require('../../domain/professional.port');
const Professional = require('../../domain/professional.entity');

const hhmm = (t) => String(t).slice(0, 5); // TIME de MySQL viene como 'HH:MM:SS'

class MysqlProfessionalRepository extends ProfessionalRepositoryPort {
  /** Arma las entidades con su horario y sus bloqueos vigentes */
  async hydrate(rows) {
    if (!rows.length) return [];
    const ids = rows.map((r) => r.id);
    const [sched] = await pool.query('SELECT professional_id, weekday, start_time, end_time FROM professional_schedules WHERE professional_id IN (?)', [ids]);
    const [blocks] = await pool.query(
      'SELECT id, professional_id, block_date, start_time, end_time, reason FROM professional_blocks WHERE professional_id IN (?) AND block_date >= CURDATE() ORDER BY block_date, start_time',
      [ids],
    );
    return rows.map((r) => new Professional({
      id: r.id,
      fullName: r.full_name,
      title: r.title,
      specialty: r.specialty,
      license: r.license,
      color: r.color,
      active: !!r.active,
      schedule: sched.filter((s) => s.professional_id === r.id).map((s) => ({ weekday: s.weekday, start: hhmm(s.start_time), end: hhmm(s.end_time) })),
      blocks: blocks.filter((b) => b.professional_id === r.id).map((b) => ({ id: b.id, date: b.block_date, start: hhmm(b.start_time), end: hhmm(b.end_time), reason: b.reason })),
    }));
  }

  async listAll({ onlyActive = true } = {}) {
    const [rows] = await pool.query(`SELECT * FROM professionals ${onlyActive ? 'WHERE active = 1' : ''} ORDER BY id`);
    return this.hydrate(rows);
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM professionals WHERE id = ?', [id]);
    const [p] = await this.hydrate(rows);
    return p || null;
  }

  async create(p) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [r] = await conn.query(
        'INSERT INTO professionals (full_name, title, specialty, license, color, active) VALUES (?, ?, ?, ?, ?, ?)',
        [p.fullName, p.title, p.specialty, p.license, p.color, p.active],
      );
      if (p.schedule.length) {
        await conn.query('INSERT INTO professional_schedules (professional_id, weekday, start_time, end_time) VALUES ?', [p.schedule.map((s) => [r.insertId, s.weekday, s.start, s.end])]);
      }
      await conn.commit();
      return this.findById(r.insertId);
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async updateSchedule(id, schedule) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query('DELETE FROM professional_schedules WHERE professional_id = ?', [id]);
      if (schedule.length) {
        await conn.query('INSERT INTO professional_schedules (professional_id, weekday, start_time, end_time) VALUES ?', [schedule.map((s) => [id, s.weekday, s.start, s.end])]);
      }
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return this.findById(id);
  }

  async addBlock(id, b) {
    const [r] = await pool.query(
      'INSERT INTO professional_blocks (professional_id, block_date, start_time, end_time, reason) VALUES (?, ?, ?, ?, ?)',
      [id, b.date, b.start, b.end, b.reason],
    );
    return { id: r.insertId, ...b };
  }

  async removeBlock(id, blockId) {
    const [r] = await pool.query('DELETE FROM professional_blocks WHERE id = ? AND professional_id = ?', [blockId, id]);
    return r.affectedRows > 0;
  }
}

module.exports = MysqlProfessionalRepository;
