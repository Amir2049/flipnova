import { defineConfig } from 'vite';
import { resolve } from 'path'; import { existsSync } from 'fs';
import { sourceName } from './tools/source_name.mjs';
import { squeezeDir } from './tools/squeeze.mjs';
process.env.VITE_SOURCE ||= sourceName();
/** the built models are packed (tools/squeeze.mjs), the ones in public/ stay as they are */
function squeezed() { let out = null; return { name: 'squeeze', apply: 'build', configResolved(c) { if (c.build.write !== false) out = resolve(c.root, c.build.outDir, 'models'); }, async closeBundle() { if (out && existsSync(out)) console.log('squeezed ' + await squeezeDir(out)); } }; }
export default defineConfig({
  base: './',
  plugins: [squeezed()],
  server: { host: '127.0.0.1', port: 5173 },
  build: {
    target: 'es2022', chunkSizeWarningLimit: 4000,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), lookdev: resolve(import.meta.dirname, 'lookdev.html') } },
  },
});
