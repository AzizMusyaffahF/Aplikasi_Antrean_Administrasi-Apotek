import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

// Plugin legacy membuat bundel tambahan untuk browser lama (Windows 7).
// Browser baru tetap memakai bundel modern yang ringan.
export default defineConfig({
  plugins: [
    react(),
    legacy({ targets: ['chrome >= 49', 'firefox >= 52', 'edge >= 79', 'safari >= 11'] }),
  ],
  build: { outDir: 'dist', chunkSizeWarningLimit: 900 },
});
