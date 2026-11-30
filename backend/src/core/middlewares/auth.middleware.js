// La firma y la verificacion viven en core/auth/access-token.js
const { verifyAccessToken } = require('../auth/access-token');

function readToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

/** Exige sesión: deja req.user = { sub, role, name, professionalId } */
function verifyToken(req, res, next) {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

/** Solo los roles indicados: requireRole('admin'), requireRole('admin', 'profesional') */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    return next();
  };
}

module.exports = { verifyToken, requireRole };
