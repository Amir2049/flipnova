// A short name for this exact source: two players only play online when it is the same on both sides (src/net/online.js).
import fs from 'fs'; import path from 'path'; import crypto from 'crypto';
export function sourceName() {
  const root = path.resolve(import.meta.dirname, '..'), h = crypto.createHash('sha256');
  for (const d of ['src', 'public']) for (const f of fs.readdirSync(path.join(root, d), { recursive: true }).map(String).sort()) { const p = path.join(root, d, f); if (fs.statSync(p).isFile()) { h.update(f); h.update(fs.readFileSync(p)); } }
  for (const f of ['tools/squeeze.mjs', 'tools/lite.mjs']) h.update(fs.readFileSync(path.join(root, f)));      // how the models are packed: everybody must have the same ones
  return h.digest('hex').slice(0, 12);
}
