import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vitrina y agendamiento del paciente
export default defineConfig({
  plugins: [react()],
  server: { port: 5284 },
});
