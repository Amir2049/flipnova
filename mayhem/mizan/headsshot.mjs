// HEADS OFF in pictures and numbers: a real bot match (COLOSSUS), photographed when a head comes off, lies there, is worn, is used.
//   node mizan/headsshot.mjs [--seed 2] [--phone 1] [--chars titan,croco,mix:…] [--close 1] [--n 8]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/heads'), phone = arg('phone', '0') !== '0', close = arg('close', '0') !== '0', tag = (phone ? 'phone_' : '') + (close ? 'close_' : '') + 's' + arg('seed', 2); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=${arg('seed', 2)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([chars]) => {
  const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 9 }); MIZAN.start(chars.map((c) => ({ char: c, bot: true, skill: 0.8 }))); MIZAN.skipIntro();
  for (let i = 0; i < 300 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false);
}, [arg('chars', 'titan,croco,gallo,mix:hongo.titan.yeti.robot:0000').split(',')]);
const kinds = { headoff: 0.32, headbump: 0.5, wear: 0.25, hatsoff: 0.3 }, max = +arg('n', 8); let n = 0, seen = {};
for (let guard = 0; n < max && guard < 40; guard++) {
  const t = await page.evaluate(([kinds, seen]) => { const G = MIZAN.game, from = G.events.length; for (let i = 0; i < 2400; i++) { G.frame(1 / 60, false); if (G.match.state !== 'fight') { G.match.t = 99; continue; } const e = G.events.slice(from).find((e) => kinds.includes(e.type.replace('mode_', '')) && (seen[e.type.replace('mode_', '')] || 0) < 3); if (e) return e.type.replace('mode_', ''); } return null; }, [Object.keys(kinds), seen]);
  if (!t) break; seen[t] = (seen[t] || 0) + 1;
  await page.evaluate(([s, close]) => { const G = MIZAN.game; for (let i = 0; i < Math.round(s * 60); i++) G.frame(1 / 60, false); if (close) { const R = G.match.rules, h = R.heads.list[R.heads.list.length - 1]; if (h) { const c = h.on ? h.on.center() : h, k = h.on ? 4.6 : 3.4; MIZAN.cam({ pos: [c.x + 0.8, c.y + 1.7, c.z + k], look: [c.x, c.y + (h.on ? 0.6 : 0.1), c.z] }); } } MIZAN.step(1); }, [kinds[t], close]);
  await page.screenshot({ path: path.join(out, `${tag}_${n}_${t}.png`) }); console.log('wrote', `${tag}_${n}_${t}.png`); n++; if (close) await page.evaluate(() => MIZAN.cam(null));
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
