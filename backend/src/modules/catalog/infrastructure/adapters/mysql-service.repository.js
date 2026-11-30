const pool = require('../../../../core/database/connection');
const ServiceRepositoryPort = require('../../domain/service.port');
const Service = require('../../domain/service.entity');

function toEntity(row) {
  return new Service({
    id: row.id,
    name: row.name,
    description: row.description,
    durationMin: row.duration_min,
    price: row.price,
    icon: row.icon,
    visible: !!row.visible,
    professionalIds: row.professional_ids ? String(row.professional_ids).split(',').map(Number) : [],
  });
}

const SELECT = `SELECT s.*, GROUP_CONCAT(sp.professional_id) AS professional_ids
  FROM services s LEFT JOIN service_professionals sp ON sp.service_id = s.id`;

class MysqlServiceRepository extends ServiceRepositoryPort {
  async listAll({ onlyVisible = true } = {}) {
    const [rows] = await pool.query(`${SELECT} ${onlyVisible ? 'WHERE s.visible = 1' : ''} GROUP BY s.id ORDER BY s.id`);
    return rows.map(toEntity);
  }

  async findById(id) {
    const [rows] = await pool.query(`${SELECT} WHERE s.id = ? GROUP BY s.id`, [id]);
    return rows.length ? toEntity(rows[0]) : null;
  }

  /** Servicio y profesionales en una sola transaccion */
  async save(service, insert) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const values = [service.name, service.description, service.durationMin, service.price, service.icon, service.visible];
      if (insert) {
        const [r] = await conn.query('INSERT INTO services (name, description, duration_min, price, icon, visible) VALUES (?, ?, ?, ?, ?, ?)', values);
        service.id = r.insertId;
      } else {
        await conn.query('UPDATE services SET name = ?, description = ?, duration_min = ?, price = ?, icon = ?, visible = ? WHERE id = ?', [...values, service.id]);
        await conn.query('DELETE FROM service_professionals WHERE service_id = ?', [service.id]);
      }
      if (service.professionalIds.length) {
        await conn.query('INSERT INTO service_professionals (service_id, professional_id) VALUES ?', [service.professionalIds.map((p) => [service.id, p])]);
      }
      await conn.commit();
      return service;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  }

  async create(service) { return this.save(service, true); }

  async update(service) { return this.save(service, false); }

  async setVisible(id, visible) {
    await pool.query('UPDATE services SET visible = ? WHERE id = ?', [visible, id]);
    return this.findById(id);
  }
}

module.exports = MysqlServiceRepository;
