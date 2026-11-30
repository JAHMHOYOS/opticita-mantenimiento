const pool = require('../../../../core/database/connection');
const AccountRepositoryPort = require('../../domain/account.port');
const { EMAIL_TAKEN } = require('../../domain/account.port');
const Account = require('../../domain/account.entity');
const { BusinessError } = require('../../../../core/http/public-error');

function toEntity(r) {
  return new Account({
    id: r.id,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    fullName: r.full_name,
    phone: r.phone,
    document: r.document,
    professionalId: r.professional_id,
    acceptsPromos: !!r.accepts_promos,
    createdAt: r.created_at,
  });
}

class MysqlAccountRepository extends AccountRepositoryPort {
  async findByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM accounts WHERE email = ?', [email]);
    return rows.length ? toEntity(rows[0]) : null;
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM accounts WHERE id = ?', [id]);
    return rows.length ? toEntity(rows[0]) : null;
  }

  async create(a) {
    try {
      const [r] = await pool.query(
        `INSERT INTO accounts (email, password_hash, role, full_name, phone, document, professional_id, accepts_promos)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [a.email, a.passwordHash, a.role, a.fullName, a.phone || null, a.document || null, a.professionalId, a.acceptsPromos],
      );
      return this.findById(r.insertId);
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') throw new BusinessError(EMAIL_TAKEN, 409);
      throw err;
    }
  }
}

module.exports = MysqlAccountRepository;
