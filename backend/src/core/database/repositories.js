const { pickRepository } = require('./driver');

/**
 * Un solo juego de repositorios para toda la API (se crean la primera vez que se piden).
 * Los controladores toman de aqui el adaptador (memory o mysql) y lo inyectan en sus casos de uso.
 */
let cache = null;

function repositories() {
  if (cache) return cache;
  const pair = (mod) => require(`../../modules/${mod}`);
  cache = {
    accounts: pickRepository(pair('auth/infrastructure/adapters/memory-account.repository'), pair('auth/infrastructure/adapters/mysql-account.repository')),
    services: pickRepository(pair('catalog/infrastructure/adapters/memory-service.repository'), pair('catalog/infrastructure/adapters/mysql-service.repository')),
    professionals: pickRepository(pair('professionals/infrastructure/adapters/memory-professional.repository'), pair('professionals/infrastructure/adapters/mysql-professional.repository')),
    appointments: pickRepository(pair('appointments/infrastructure/adapters/memory-appointment.repository'), pair('appointments/infrastructure/adapters/mysql-appointment.repository')),
  };
  return cache;
}

module.exports = { repositories };
