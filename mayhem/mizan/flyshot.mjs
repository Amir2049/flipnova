// MIZAN: pictures of people flying, from a normal bot fight and the game's own camera: every time somebody is sent off, five pictures of the next second.
//   node mizan/flyshot.mjs [--n 3] [--step 0] [--phone 1] [--seed 1] [--boom 1 (blasts only)] [--port 5195]   -> out/fly/<n>_<0..4>.png
import fs from 'fs'; import path from 'path'; import { ensureServer, launch, arg, OUT } from './lib.mjs';
const phone = arg('phone', '0') === '1', dir = path.join(OUT, 'fly'), srv = await ensureServer(+arg('port', 5195)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 960, height: 540 }); fs.mkdirSync(dir, { recursive: true });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
await page.evaluate(async (step) => { const G = MIZAN.game; MIZAN.manual(true); await G.assets.all(); Object.assign(G.settings, { party: false, mode: 'elimination', lives: 9, roundsToWin: 9, replays: false, cards: false, twists: false, step }); MIZAN.start(['titan', 'relampago', 'hueso', 'gallo'].map((char) => ({ bot: true, char, skill: 0.7 }))); MIZAN.skipIntro(); MIZAN.clearLogs(); }, +arg('step', 0));
for (let n = 0; n < +arg('n', 3); n++) {
  const what = await page.evaluate((boom) => { const G = MIZAN.game; for (let i = 0; i < 260; i++) G.frame(1 / 60, false); for (let i = 0; i < 3000; i++) { const l = G.events.length, t = G.stunts.fly.length; G.frame(1 / 60, false); if (boom ? G.stunts.fly.length > t && G.fighters.some((f) => f.lastHow === 'blast' && G.time - f.lastHitT < 0.1) : G.events.slice(l).some((e) => e.type === 'fly')) return JSON.stringify(G.events.slice(l).filter((e) => e.type === 'fly')); } return 'nothing'; }, arg('boom', '0') === '1');
  for (let k = 0; k < 5; k++) { await page.evaluate((s) => MIZAN.step(s), k ? 12 : 3); await page.waitForTimeout(60); await page.screenshot({ path: path.join(dir, `${n}_${k}.png`) }); } console.log(n, what);
}
console.log('errors', JSON.stringify(logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3))); await browser.close(); srv.stop?.(); process.exit(0);
