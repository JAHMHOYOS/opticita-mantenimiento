// Ejecuta todas las pruebas *.test.js con el runner nativo de Node (node --test)
const { readdirSync } = require('fs');
const { join } = require('path');
const { spawnSync } = require('child_process');

const files = readdirSync(__dirname).filter((f) => f.endsWith('.test.js')).map((f) => join(__dirname, f));
const result = spawnSync(process.execPath, ['--test', ...files], {
  stdio: 'inherit',
  env: { ...process.env, DB_DRIVER: 'memory', NODE_ENV: 'test' },
});
process.exit(result.status ?? 1);
