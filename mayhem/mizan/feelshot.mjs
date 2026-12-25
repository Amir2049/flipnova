// MIZAN: pictures of what 11.2 does to a body, staged in the real game and taken with its own camera, one strip each.
//   node mizan/feelshot.mjs [--what tumble,tnt,burst,keg] [--phone 1] [--stage yard] [--port 5195]   -> out/feel/<what>_<0..>.png
import fs from 'fs'; import path from 'path'; import { ensureServer, launch, arg, OUT } from './lib.mjs';
const phone = arg('phone', '0') === '1', dir = path.join(OUT, 'feel'), srv = await ensureServer(+arg('port', 5195)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 960, height: 540 }); fs.mkdirSync(dir, { recursive: true });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=3${phone ? '&lite=1' : ''}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
const near = arg('near', '1') === '1', set = async (what) => page.evaluate(async ([what, stage, near]) => {
  const G = MIZAN.game; MIZAN.manual(true); await G.assets.all(); Object.assign(G.settings, { party: false, mode: 'elimination', lives: 5, roundsToWin: 9, replays: false, cards: false, twists: false, moments: false, weapons: false, slapstick: true, kits: true, step: undefined }); G.forceStage = stage; MIZAN.start([{ char: 'titan' }, { char: 'croco' }, { char: 'gallo' }, { char: 'calabaza' }]); MIZAN.skipIntro(); MIZAN.step(2);
  const F = G.fighters, up = 0; MIZAN.place(0, -1.2, up, 0.6, Math.PI / 2); MIZAN.place(1, 0, up, 0.6, -Math.PI / 2); MIZAN.place(2, -4.5, up, -2.5, 1); MIZAN.place(3, 4.5, up, -2.5, -1); for (let i = 0; i < 30; i++) G.frame(1 / 60, false); for (const f of F) f.invuln = 0;
  if (near) MIZAN.cam({ pos: [1, 5.2, 9.5], look: [1, 1.1, 0] }); else MIZAN.cam(null);
  if (what === 'tumble') for (let i = 0; i < 2; i++) F[1].takeHit(150, { x: 1, y: 0, z: 0 }, F[0], 'punch', { ko: 0 });
  if (what === 'burst') { F[1].hp = 200; const c = F[1].center(), b = G.items.spawnBomb(F[0], 'normal', { pos: [c.x - 0.45, c.y + 0.9, c.z], vel: [0, 0, 0] }); b.fuse = 0.02; F[0].invuln = 9; }
  if (what === 'tnt' || what === 'keg') { const k = G.items.spawnBarrel([1.6, 0.5, 0.2], 0.3); for (let i = 0; i < 30; i++) G.frame(1 / 60, false); if (what === 'tnt') G.items.light(k, F[0]); }
}, [what, arg('stage', 'yard'), near]);
for (const what of arg('what', 'tumble,burst,tnt,keg').split(',')) { await set(what); for (let k = 0; k < (what === 'keg' ? 1 : 8); k++) { await page.evaluate((s) => MIZAN.step(s), what === 'tnt' ? [9, 4, 6, 8, 8, 10, 12, 14][k] : [4, 6, 7, 8, 9, 10, 12, 16][k]); await page.waitForTimeout(50); await page.screenshot({ path: path.join(dir, `${what}_${k}.png`) }); } }
console.log('errors', JSON.stringify(logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3))); await browser.close(); srv.stop?.(); process.exit(0);
