/**
 * Mensaje de error que se puede mostrar al cliente.
 *
 * Los errores de negocio (new Error('El horario ya está ocupado')) se muestran tal cual.
 * Los internos (MySQL, red, bugs de programacion) revelan tablas o detalles del servidor:
 * se registran en la consola y el cliente recibe un mensaje generico.
 */
const GENERIC_MESSAGE = 'Ocurrió un error inesperado. Intenta de nuevo en unos minutos.';

function isInternalError(err) {
  if (!err) return true;
  if (err.sqlState || err.sqlMessage) return true; // mysql2
  if (/^(ER_|ECONN|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|PROTOCOL_)/.test(String(err.code || ''))) return true;
  return err instanceof TypeError || err instanceof ReferenceError || err instanceof RangeError || err instanceof SyntaxError;
}

function publicMessage(err) {
  if (isInternalError(err)) {
    console.error('Error interno:', err);
    return GENERIC_MESSAGE;
  }
  return err.message || GENERIC_MESSAGE;
}

/** Error de negocio con código HTTP (404, 409...). Sin status responde 400. */
class BusinessError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

/** Respuesta de error uniforme para los controladores */
function sendError(res, err) {
  const status = err instanceof BusinessError ? err.status : (isInternalError(err) ? 500 : 400);
  res.status(status).json({ error: publicMessage(err) });
}

module.exports = { publicMessage, isInternalError, BusinessError, sendError, GENERIC_MESSAGE };
