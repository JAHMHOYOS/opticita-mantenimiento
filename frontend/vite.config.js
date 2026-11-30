import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Panel de la optica (administradora y profesionales)
export default defineConfig({
  plugins: [react()],
  server: { port: 5283 },
});
