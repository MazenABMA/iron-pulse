import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the Vite server proxies API + media requests to the Express backend,
// so the session cookie is first-party (same origin) and no secrets ever reach the browser bundle.
const API = process.env.VITE_DEV_API_TARGET || 'http://localhost:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API, changeOrigin: false },
      '/uploads': { target: API },
      '/static': { target: API },
    },
  },
  preview: {
    port: 4173,
    proxy: {
      '/api': { target: API },
      '/uploads': { target: API },
      '/static': { target: API },
    },
  },
});
