// The small details, looked at: bots play the older maps, one picture each with whatever flies there, and pictures of the
// little portraits when their fighter is down, hangs or is hit. Nothing is staged except who plays and where.
//   node mizan/bitsshot.mjs [--mode elimination] [--maps gran,…] [--port 5196] [--faces 1]
import path from 'path';
import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, 'out/bits'); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=${arg('seed', 3)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
for (const mode of arg('mode', 'elimination,keepaway,chosenone,hotclay,balloons').split(',')) {
  const r = await page.evaluate(([mode, stage]) => {
    const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = mode; G.forceStage = stage || null; MIZAN.start(['titan', 'gallo', 'pulpo', 'hueso'].map((c) => ({ char: c }))); MIZAN.skipIntro(); for (let i = 0; i < 40 && G.match.state !== 'fight'; i++) MIZAN.step(1);
    const B = G.arena.bits || G.arena.slabs.bits, on = B.actors.map(() => 0), v = G.stage.camera.position.clone(); let n = 0;
    for (let i = 0; i < 60; i++) { for (let j = 0; j < 30; j++) G.frame(1 / 60, false); G.stage.camera.updateMatrixWorld(); n++; B.actors.forEach((a, k) => { if (!a.m.visible) return; v.copy(a.m.position).project(G.stage.camera); if (Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z < 1) on[k]++; }); }
    MIZAN.step(1); return { mode, map: B.id, onScreen: on.map((x) => +(x / n).toFixed(2)).join(' '), dust: G.vfx.ground };      // the share of 30 s each creature is in the picture
  }, mode.split(':'));
  console.log(JSON.stringify(r)); await page.screenshot({ path: path.join(out, `map_${mode.replace(':', '_')}.png`) });
}
if (arg('faces', 0)) {
  await page.evaluate(() => { const G = MIZAN.game; G.settings.mode = 'colossus'; G.forceStage = null; MIZAN.start(['titan', 'gallo', 'pulpo', 'hueso'].map((c) => ({ char: c }))); MIZAN.skipIntro(); });
  const seen = {}; for (let i = 0; i < 400 && Object.keys(seen).length < 4; i++) { const st = await page.evaluate((seen) => { const G = MIZAN.game; for (let j = 0; j < 240; j++) { G.frame(1 / 60, false); const L = [...document.querySelectorAll('.card')].flatMap((c) => ['dizzy', 'hang', 'gone', 'ouch'].filter((k) => c.classList.contains(k))).filter((k) => !seen[k]); if (L.length) return L; } return []; }, seen); for (const k of st) if (!seen[k]) { seen[k] = 1; await page.screenshot({ path: path.join(out, `face_${k}.png`), clip: { x: 260, y: 0, width: 760, height: 110 } }); } }
  console.log('portraits seen: ' + Object.keys(seen).join(' '));
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
