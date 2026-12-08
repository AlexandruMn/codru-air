import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// În dezvoltare, cererile /api sunt trimise la serverul Node.js de pe portul 4000
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
});
