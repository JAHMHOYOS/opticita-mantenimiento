const jwt = require('jsonwebtoken');

/**
 * Firma y verificacion del access token (JWT).
 * El token lleva: sub (id de la cuenta), role (paciente | profesional | admin),
 * name y, si es profesional, professionalId.
 */
const JWT_ALGORITHM = 'HS256';
const DEV_SECRET = 'opticita-solo-para-desarrollo-local';

function secret() {
  const s = process.env.JWT_ACCESS_SECRET;
  if (s && s !== 'reemplaza_con_un_secreto_largo') return s;
  if (process.env.NODE_ENV === 'production') throw new Error('Falta JWT_ACCESS_SECRET en producción');
  return DEV_SECRET;
}

function signAccessToken(payload) {
  return jwt.sign(payload, secret(), { algorithm: JWT_ALGORITHM, expiresIn: process.env.JWT_ACCESS_EXPIRES || '8h' });
}

/** Lanza si el token no es válido o vencio. Solo se acepta el algoritmo con el que firmamos. */
function verifyAccessToken(token) {
  return jwt.verify(token, secret(), { algorithms: [JWT_ALGORITHM] });
}

module.exports = { signAccessToken, verifyAccessToken, JWT_ALGORITHM };
