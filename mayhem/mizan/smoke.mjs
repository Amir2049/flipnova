// MIZAN smoke run: boot the real game, start a match, step deterministically, capture frames + state.
// node mizan/smoke.mjs --players bot:titan,bot:relampago,bot:titan,bot:relampago --frames 600 --every 120 --tag smoke
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.resolve(ROOT, arg('out', 'out/smoke')); fs.mkdirSync(out, { recursive: true });
const players = arg('players', 'bot:titan,bot:relampago,bot:titan,bot:relampago').split(',').map((s, i) => { const [k, c, pal] = s.split(':'); return { bot: k === 'bot', char: c, pal: +(pal || (i >> 1)), skill: 0.8 }; });
const frames = +arg('frames', 600), every = +arg('every', 120), tag = arg('tag', 'smoke');
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: +arg('w', 1280), height: +arg('h', 720) });
const t0 = Date.now();
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'high')}&seed=${arg('seed', 1234)}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
console.log('boot ms', Date.now() - t0);
await page.evaluate((p) => { MIZAN.manual(true); MIZAN.start(p); }, players);
for (let f = 0; f <= frames; f += every) {
  const st = await page.evaluate((n) => MIZAN.step(n), f === 0 ? 1 : every);
  const file = path.join(out, `${tag}_${String(f).padStart(5, '0')}.png`);
  await page.screenshot({ path: file });
  console.log(f, st.match?.state, st.fighters.map((x) => `${x.name}:${x.state}/${x.hp}/${x.lives}`).join(' '), 'items', st.items.length);
}
console.log('events', JSON.stringify((await page.evaluate(() => MIZAN.events())).slice(-12)));
const al = await page.evaluate(() => { const L = MIZAN.audioLog(); const c = {}; L.forEach((e) => { c[e.event] = (c[e.event] || 0) + 1; }); return { info: MIZAN.audioInfo(), counts: c }; });
console.log('audio', JSON.stringify(al));
console.log('perf', JSON.stringify(await page.evaluate(() => MIZAN.perf())));
const errs = logs.filter((l) => /error|warn/i.test(l));
console.log('console issues:', errs.length); errs.slice(0, 15).forEach((e) => console.log('  ', e.slice(0, 300)));
await browser.close(); srv.stop();
