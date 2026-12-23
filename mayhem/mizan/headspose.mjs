// How a headless fighter and a tower of heads look from close by (posed in the real game, real animation): a film strip.
//   node mizan/headspose.mjs [--chars titan,croco,gallo,pulpo] [--ode 1]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/heads'); fs.mkdirSync(out, { recursive: true }); const chars = arg('chars', 'titan,croco,gallo,pulpo').split(',');
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 900, height: 620 });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=${arg('ode', '1')}&seed=2`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate((chars) => { const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 9 }); MIZAN.start(chars.map((c) => ({ char: c }))); MIZAN.skipIntro(); for (let i = 0; i < 300 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false); document.querySelector('#ui')?.style.setProperty('display', 'none'); }, chars);
const shot = async (n, pos, look) => { await page.evaluate(([p, l]) => { MIZAN.cam({ pos: p, look: l }); MIZAN.step(1); }, [pos, look]); await page.screenshot({ path: path.join(out, `pose_${n}.png`) }); console.log(`wrote pose_${n}.png`); };
const run = (s, inp = {}) => page.evaluate(([n, inp]) => { for (let i = 0; i < n; i++) { for (const k in inp) MIZAN.input(+k, inp[k]); MIZAN.game.frame(1 / 60, false); } }, [Math.round(s * 60), inp]);
const at = (i) => page.evaluate((i) => { const c = MIZAN.game.fighters[i].center(); return [c.x, c.y, c.z]; }, i);
await page.evaluate(() => { const R = MIZAN.game.match.rules, F = MIZAN.game.fighters; [-1.9, -0.2, 1.6, 7].forEach((x, i) => MIZAN.place(i, x, i === 3 ? -6 : 3.2, 0)); R.heads.pop(F[0], F[3], 3.1); Object.assign(R.heads.list[0], { vx: 0.2, vz: 2.6, vy: 5 }); });
await run(1.6); let c = await at(0); await shot('1_blind', [c[0] + 1.4, c[1] + 1.2, c[2] + 4.6], [c[0] + 0.4, c[1] + 0.1, c[2] + 0.4]);
await run(0.5, { 0: { mx: 1, mz: 0 } }); c = await at(0); await shot('2_run', [c[0] + 0.6, c[1] + 1, c[2] + 3.6], [c[0], c[1] + 0.2, c[2]]);
await page.evaluate(() => { const R = MIZAN.game.match.rules, F = MIZAN.game.fighters, H = R.heads; for (let i = 0; i < 4; i++) MIZAN.input(i, { mx: 0, mz: 0 }); MIZAN.place(2, 1.6, 3.2, 0); MIZAN.place(0, -4, 0, 0); H.pop(F[1], F[3], 0); H.pop(F[3], F[2], 0); for (const h of [...H.list]) { Object.assign(h, { landed: true, age: 1, x: F[2].center().x, z: F[2].center().z, y: 0.3 }); } });
await run(0.6); c = await at(2); await shot('3_tower', [c[0] + 0.8, c[1] + 1.4, c[2] + 4.4], [c[0], c[1] + 0.9, c[2]]);
await run(0.45, { 2: { mx: 1, mz: 0.2 } }); c = await at(2); await shot('4_tower_run', [c[0] + 0.8, c[1] + 1.4, c[2] + 4.4], [c[0], c[1] + 0.9, c[2]]);
await page.evaluate(() => { const R = MIZAN.game.match.rules, F = MIZAN.game.fighters, H = R.heads; MIZAN.input(2, { mx: 0, mz: 0 }); H.shower(F[2], F[0], 0); for (const h of H.list) Object.assign(h, { landed: true, age: 0.5, x: F[1].center().x, z: F[1].center().z, y: 0.3 }); H.list.forEach((h) => { if (h.owner === F[1]) h.age = 0; }); });
await run(0.3); c = await at(1); await shot('5_wrong_head', [c[0] + 0.8, c[1] + 1.2, c[2] + 4.2], [c[0], c[1] + 0.6, c[2]]);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
