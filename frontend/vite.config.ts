import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
    // Uploaded pictures. On Vercel, api/image.js does this.
    proxy: {
      '/images': {
        target:
          loadEnv(mode, process.cwd()).VITE_API_URL ?? 'http://localhost:4000',
        changeOrigin: true,
        rewrite: (path) => `/api${path}`,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
}));
