import { defineConfig } from 'vite';
import { resolve } from 'path';
import { sourceName } from './tools/source_name.mjs';
process.env.VITE_SOURCE ||= sourceName();
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5173 },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 4000,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), lookdev: resolve(import.meta.dirname, 'lookdev.html') } },
  },
});
