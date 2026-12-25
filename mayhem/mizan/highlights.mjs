// MIZAN highlights: an all-bot match runs unfilmed until something worth showing begins, then the camera rolls with the
// HUD on. Nothing is staged: no placed fighters, no set health. Two parts, made to be run at the same time:
//   node mizan/highlights.mjs --part ghost   a ghost with two hits, until he is back on his feet (or 14 s)
//   node mizan/highlights.mjs --part replay  the replay of the winning blow, the twist being picked, the start of the next round
//   node mizan/highlights.mjs --part yank|stomp|fingers|save   the first time it happens at the ledge: played once to find it, then again (same seed) to film it
//   [--seed 3] [--chars titan,gallo,buzo,yeti] [--out out/highlights] → <part>.mp4 (24 fps, no sound)
import path from 'path'; import fs from 'fs'; import { spawn } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.resolve(ROOT, arg('out', 'out/highlights')); fs.mkdirSync(out, { recursive: true });
const part = arg('part', 'replay'), chars = arg('chars', 'titan,gallo,buzo,yeti').split(','), srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=${arg('seed', 3)}&ode=1`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
// both playings must be the same match: one seeded stream for the game's rng and for Math.random, from the first tick
const SEED = `(() => { const g = window.MIZAN.game; let s = ${+arg('seed', 3)} * 7919 + 1; Math.random = () => { let t = (s = (s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; g.rng.s = ${+arg('seed', 3)}; g._acc = 0; g.time = 0; g.clock = 0; })()`;
const LEDGE = { yank: ['ledge_yank'], stomp: ['ledge_stomp'], fingers: ['ledge_fingers', 'off'], save: ['ledge_up', 'close'] }[part];
if (LEDGE) await page.evaluate('MIZAN.manual(true)').then(() => page.evaluate(SEED));
const found = await page.evaluate(([chars, part, L]) => {
  const M = window.MIZAN, g = M.game; M.manual(true); M.setPost(false); g.settings.cards = false; g.settings.moments = false; g.settings.roundsToWin = 5; g.settings.mode = 'elimination';
  M.start(chars.map((char) => ({ char, bot: true, skill: 0.75 })));
  window.tick = () => { for (const s of [1 / 60, 1 / 60, 1 / 120]) g.frame(s, false); }; window.has = (t) => g.events.some((e) => e.type === t);
  const now = () => (part === 'ghost' ? g.fighters.some((f) => f.ghost?.hits === 2 && !g.ghosts.back.has(f)) : !!g.replay.playing);
  if (L) { const hit = () => g.events.findLast?.((e) => e.type === L[0] && (!L[1] || e[L[1]]));
    let k = 0; while (!hit() && k++ < 24 * 300) { window.tick(); } return hit() ? k : 0; }
  let n = 0; while (!now() && n++ < 24 * 300) window.tick(); g.events.length = 0; return now() && +g.time.toFixed(1);
}, [chars, part, LEDGE]);
if (!found) { console.log('that moment did not happen with this seed'); process.exit(1); }
if (LEDGE) {     // the same match again from a fresh page, up to three seconds before it
  await page.reload(); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
  await page.evaluate('MIZAN.manual(true)'); await page.evaluate(SEED);
  await page.evaluate(([chars, k]) => { const M = window.MIZAN, g = M.game; M.manual(true); M.setPost(false); g.settings.cards = false; g.settings.moments = false; g.settings.roundsToWin = 5; g.settings.mode = 'elimination'; M.start(chars.map((char) => ({ char, bot: true, skill: 0.75 }))); window.tick = () => { for (const s of [1 / 60, 1 / 60, 1 / 120]) g.frame(s, false); }; window.has = (t) => g.events.some((e) => e.type === t); for (let i = 0; i < k; i++) window.tick(); g.events.length = 0; }, [chars, Math.max(0, found - 72)]);
}
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', path.join(out, part + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
let left = 24 * (LEDGE ? 7 : part === 'ghost' ? 14 : 24), cut = !!LEDGE;
while (left-- > 0) {
  const done = await page.evaluate((k) => { window.tick(); const g = window.MIZAN.game; g.render(1 / 24); return window.has(k); }, part === 'ghost' ? 'ghost_back' : 'twist');
  if (done && !cut) { cut = true; left = 24 * (part === 'ghost' ? 3 : 8.5); }
  if (!ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 90 }))) await new Promise((r) => ff.stdin.once('drain', r));
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
console.log(part, 'from', found, 's', JSON.stringify(await page.evaluate(() => window.MIZAN.game.events.filter((e) => /hype|ghost_back|twist|sudden|ledge|elim/.test(e.type)).map((e) => [e.t?.toFixed?.(1), e.type, e.key || e.who]))).slice(0, 900), 'errors', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 2));
await browser.close(); srv.stop(); process.exit(0);
