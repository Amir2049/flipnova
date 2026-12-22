// MIZAN Kiln Jar probe: a real elimination round with 4 bots; screenshots a landed jar and the first gift,
// then counts jars dropped and opened and which gifts came out.  node mizan/kilnprobe.mjs [--seed 3] [--cap 90] [--mode elimination]
import fs from 'fs'; import path from 'path';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'high')}&seed=${arg('seed', 3)}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const out = path.resolve(ROOT, 'out/kiln'); fs.mkdirSync(out, { recursive: true });
await page.evaluate((mode) => {
  const G = MIZAN.game; G.settings.mode = mode; if (mode === 'meteor') G.settings.party = false; G.settings.lives = 3; G.settings.roundTime = 180; MIZAN.manual(true);
  MIZAN.start(['titan', 'relampago', 'hueso', 'calabaza'].map((char) => ({ bot: true, char, skill: 0.8 })));
  MIZAN.skipIntro(); for (let i = 0; i < 30 && G.match.state !== 'fight'; i++) MIZAN.step(1); MIZAN.clearLogs();
}, arg('mode', 'elimination'));
const run = (until, cap) => page.evaluate(({ until, cap }) => {
  const G = MIZAN.game; let t = 0;
  const f = new Function('G', 'return ' + until);
  while (t < cap && G.match.state === 'fight' && !f(G)) { G.frame(1 / 60, false); t += 1 / 60; }
  return +t.toFixed(1);
}, { until, cap });
const t1 = await run('G.kiln.jars.some((j) => j.landed)', 40);
await page.evaluate(() => { const j = MIZAN.game.kiln.jars[0]; if (j) MIZAN.game.camera.focusOverride = null; MIZAN.step(1); });
await page.screenshot({ path: path.join(out, 'jar.png') });
const t2 = await run('G.kiln.opened > 0', 40);
await run('false', 0.6);
await page.evaluate(() => MIZAN.step(1));
await page.screenshot({ path: path.join(out, 'gift.png') });
const t3 = await run('false', +arg('cap', 90));
const r = await page.evaluate(() => {
  const ev = MIZAN.events();
  return { drops: ev.filter((e) => e.type === 'kiln').length, opens: ev.filter((e) => e.type === 'kiln_open').map((e) => e.gift + ':' + e.who), map: MIZAN.game.arena.mapId };
});
console.log(JSON.stringify({ firstLandS: t1, firstOpenAfterS: t2, thenS: t3, ...r }));
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l));
console.log('console errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); process.exit(0);
