const { Router } = require('express');
const controller = require('./reports.controller');
const { verifyToken, requireRole } = require('../../../core/middlewares/auth.middleware');

const router = Router();

router.get('/summary', verifyToken, requireRole('admin', 'profesional'), controller.summary);
router.get('/export.csv', verifyToken, requireRole('admin'), controller.exportCsv);

module.exports = router;
