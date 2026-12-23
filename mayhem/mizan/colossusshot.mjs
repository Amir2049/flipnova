// COLOSSUS in pictures: a real bot match in the real camera, photographed when things happen (nothing is staged but the seed).
//   node mizan/colossusshot.mjs [--seed 2] [--phone 1] [--round 1] [--chars titan,croco,pulpo,yeti]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/colossus'), phone = arg('phone', '0') !== '0', tag = (phone ? 'phone_' : '') + 's' + arg('seed', 2); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=${arg('seed', 2)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([chars, round]) => {
  const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 3 }); MIZAN.start(chars.map((c, i) => ({ char: c, bot: true, skill: 0.7 }))); MIZAN.skipIntro();
  for (let r = 1; r < round; r++) { G.match.rules.clock = 0; G._nextParty(); MIZAN.skipIntro(); }
  for (let i = 0; i < 300 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false);
}, [arg('chars', 'titan,croco,pulpo,yeti').split(','), +arg('round', 1)]);
const shot = async (n) => { await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${tag}_${n}.png`) }); console.log('wrote', `${tag}_${n}.png`); };
const until = (what, max = 100) => page.evaluate(([what, max]) => { const G = MIZAN.game, from = G.events.length; for (let i = 0; i < max * 60; i++) { G.frame(1 / 60, false); if (G.events.slice(from).some((e) => e.type === what)) return true; if (G.match.state !== 'fight') return false; } return false; }, [what, max]);
const run = (s) => page.evaluate((n) => { for (let i = 0; i < n; i++) MIZAN.game.frame(1 / 60, false); }, Math.round(s * 60));
await run(0.4); await shot('0_start'); await run(8); await shot('1_fight');
if (await until('mode_rise')) { await run(0.7); await shot('2_rise'); } if (await until('mode_colossus')) { await run(0.12); await shot('3_roar'); await run(3); await shot('4_giant'); }
if (await until('mode_toppled', 20)) { await run(0.25); await shot('5_down'); await run(1); await shot('6_clay'); }
for (let i = 0; i < 4 && (await page.evaluate(() => MIZAN.game.match.state)) === 'fight'; i++) await until('round_end', 30); await run(0.6); await shot('7_won');
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
