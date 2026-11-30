const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const controller = require('./auth.controller');
const { verifyToken } = require('../../../core/middlewares/auth.middleware');

const router = Router();

// Freno a los intentos de adivinar contrasenas: 10 por IP cada 15 minutos
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos e intenta de nuevo.' },
});

router.post('/register', loginLimiter, controller.register);
router.post('/login', loginLimiter, controller.signIn);
router.get('/me', verifyToken, controller.me);

module.exports = router;
