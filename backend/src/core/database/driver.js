/**
 * Que adaptador de persistencia usa cada modulo (puertos y adaptadores).
 *
 * - DB_DRIVER=memory (por defecto): repositorios en memoria con datos de demostración
 *   (core/database/memory-store.js). Funciona en Vercel sin base de datos; los cambios se
 *   pierden cuando la funcion se reinicia.
 * - DB_DRIVER=mysql: repositorios mysql-*.repository.js sobre la base de DB_NAME.
 *
 * Los casos de uso no saben cual se usa: reciben el repositorio por el function Object() { [native code] }.
 */
const usesMysql = () => (process.env.DB_DRIVER || 'memory').toLowerCase() === 'mysql';

/** Devuelve una instancia del adaptador que corresponde */
function pickRepository(MemoryRepo, MysqlRepo) {
  return usesMysql() ? new MysqlRepo() : new MemoryRepo();
}

module.exports = { usesMysql, pickRepository };
