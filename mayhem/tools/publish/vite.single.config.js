// One-chunk build of the game only (no lookdev page), for tools/publish/single_html.py.
import { defineConfig } from 'vite';
import { resolve } from 'path';
export default defineConfig({
  base: './',
  build: { target: 'es2022', outDir: 'dist-single', emptyOutDir: true, chunkSizeWarningLimit: 10000, assetsInlineLimit: 0,
    rollupOptions: { input: resolve(import.meta.dirname, '../../index.html') } },
});
