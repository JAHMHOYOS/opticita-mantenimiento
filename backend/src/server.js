const app = require('./app');

const PORT = Number(process.env.PORT) || 4200;

app.listen(PORT, () => {
  console.log(`OptiCita API en http://localhost:${PORT}/api (datos: ${process.env.DB_DRIVER || 'memory'})`);
});
