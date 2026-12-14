// MIZAN shared helpers: dev-server management + headless Chromium (WebGL2 via ANGLE/SwiftShader or GPU).
import { createRequire } from 'module';
import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require('/opt/node-tools/node_modules/playwright'); }
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const OUT = path.join(ROOT, 'out');
fs.mkdirSync(OUT, { recursive: true });

export async function ensureServer(port = 5173) {
  const url = `http://127.0.0.1:${port}/`;
  const ok = async () => { try { const r = await fetch(url); return r.ok; } catch { return false; } };
  if (await ok()) return { url, stop: () => {} };
  const p = spawn('npx', ['vite', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore', detached: true });
  for (let i = 0; i < 100; i++) { if (await ok()) return { url, stop: () => { try { process.kill(-p.pid); } catch {} } }; await new Promise((r) => setTimeout(r, 200)); }
  throw new Error('vite did not start');
}

export async function launch({ width = 1280, height = 720, video = null, scale = 1 } = {}) {
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: scale, ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}) });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', (m) => logs.push(`[${m.type()}] ${m.text()}`));
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`));
  return { browser, ctx, page, logs };
}

export function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 ? process.argv[i + 1] : def;
}
