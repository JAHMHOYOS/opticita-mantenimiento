const { Router } = require('express');
const controller = require('./professionals.controller');
const { verifyToken, requireRole } = require('../../../core/middlewares/auth.middleware');

const router = Router();
const admin = [verifyToken, requireRole('admin')];

// Publico: datos basicos para el agendamiento
router.get('/', controller.listPublic);
// Panel
router.get('/all', verifyToken, requireRole('admin', 'profesional'), controller.listAll);
router.get('/:id', ...admin, controller.getOne);
router.post('/', ...admin, controller.create);
router.put('/:id/schedule', ...admin, controller.setSchedule);
router.post('/:id/blocks', ...admin, controller.createBlock);
router.delete('/:id/blocks/:blockId', ...admin, controller.deleteBlock);

module.exports = router;
