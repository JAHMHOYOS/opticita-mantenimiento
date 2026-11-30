const { Router } = require('express');
const controller = require('./catalog.controller');
const { verifyToken, requireRole } = require('../../../core/middlewares/auth.middleware');

const router = Router();

// Vitrina (publico): solo servicios visibles
router.get('/', controller.listPublic);
// Panel
router.get('/all', verifyToken, requireRole('admin'), controller.listAll);
router.post('/', verifyToken, requireRole('admin'), controller.create);
router.put('/:id', verifyToken, requireRole('admin'), controller.update);
router.patch('/:id/visible', verifyToken, requireRole('admin'), controller.toggle);

module.exports = router;
