const mysql = require('mysql2/promise');
require('dotenv').config();

/**
 * Pool de MySQL que usan los repositorios mysql-*.repository.js (query y getConnection).
 * Se crea solo la primera vez que se usa: en modo memory nunca se abre una conexion.
 */
let pool = null;

function getPool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT || 3306,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 5, // en serverless conviene un pool pequeño
      queueLimit: 0,
      dateStrings: true,
      ...(process.env.DB_SSL === 'true' && { ssl: { rejectUnauthorized: true } }),
    });
  }
  return pool;
}

module.exports = {
  query: (...args) => getPool().query(...args),
  getConnection: () => getPool().getConnection(),
  async end() {
    if (pool) { const p = pool; pool = null; await p.end(); }
  },
};
