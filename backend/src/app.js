require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./modules/auth/infrastructure/auth.routes');
const catalogRoutes = require('./modules/catalog/infrastructure/catalog.routes');
const professionalsRoutes = require('./modules/professionals/infrastructure/professionals.routes');
const appointmentsRoutes = require('./modules/appointments/infrastructure/appointments.routes');
const reportsRoutes = require('./modules/reports/infrastructure/reports.routes');
const settingsRoutes = require('./modules/settings/infrastructure/settings.routes');
const { GENERIC_MESSAGE } = require('./core/http/public-error');

const app = express();

// En Vercel la API va detras de un proxy: necesario para que el limite de intentos vea la IP real
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());

const allowed = (process.env.CORS_ORIGIN || 'http://localhost:5284,http://localhost:5283')
  .split(',').map((o) => o.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    // Sin origin = curl, Postman o la misma API
    if (!origin || allowed.includes(origin)) return cb(null, true);
    return cb(null, false);
  },
  exposedHeaders: ['Content-Disposition'],
}));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, driver: process.env.DB_DRIVER || 'memory' }));
app.use('/api/auth', authRoutes);
app.use('/api/services', catalogRoutes);
app.use('/api/professionals', professionalsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/clinic', settingsRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.get('/', (req, res) => res.json({ name: 'OptiCita API', health: '/api/health' }));

// JSON mal formado u otro error no capturado
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido' });
  console.error(err);
  return res.status(500).json({ error: GENERIC_MESSAGE });
});

module.exports = app;
