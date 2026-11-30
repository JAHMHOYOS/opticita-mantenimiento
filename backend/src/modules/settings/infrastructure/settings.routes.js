const { Router } = require('express');
const { today } = require('../../../core/time/clinic-time');

/**
 * Datos publicos de la óptica (encabezado, pie, mensajes de confirmacion).
 * Vienen de variables de entorno: no hace falta base de datos para cambiarlos.
 */
const router = Router();

router.get('/', (req, res) => {
  res.json({
    name: process.env.CLINIC_NAME || 'Óptica Sinú Visión',
    address: process.env.CLINIC_ADDRESS || 'Calle 27 # 5-40, Centro, Montería',
    phone: process.env.CLINIC_PHONE || '(604) 789 1234',
    whatsapp: process.env.CLINIC_WHATSAPP || '573001112233',
    hours: 'Lunes a viernes 8:00 a. m. - 6:00 p. m. · Sábados 2:00 - 6:00 p. m.',
    patientChangeLimitHours: 2,
    today: today(),
    demo: (process.env.DB_DRIVER || 'memory') !== 'mysql',
  });
});

module.exports = router;
