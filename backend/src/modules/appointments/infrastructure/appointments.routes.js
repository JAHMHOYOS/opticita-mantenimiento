const { Router } = require('express');
const controller = require('./appointments.controller');
const { verifyToken, requireRole } = require('../../../core/middlewares/auth.middleware');

const router = Router();
const staff = requireRole('admin', 'profesional');

// Publico: se puede ver la disponibilidad sin cuenta (la cuenta se pide al confirmar)
router.get('/availability', controller.availability);
router.get('/calendar', controller.calendar);

// Paciente o personal (la cita telefónica la registra el personal)
router.post('/', verifyToken, controller.book);
router.get('/mine', verifyToken, requireRole('paciente'), controller.mine);
router.patch('/:id/reschedule', verifyToken, controller.reschedule);
router.patch('/:id/cancel', verifyToken, controller.cancel);

// Panel
router.get('/agenda', verifyToken, staff, controller.agenda);
router.patch('/:id/status', verifyToken, staff, controller.setStatus);

module.exports = router;
