// MIZAN quick look: start a match, step, save screenshots at given frames.
// node mizan/shot.mjs --players bot:titan,bot:relampago --at 60,300,600 --tag look [--post 0] [--preset studio]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.resolve(ROOT, arg('out', 'out/look')); fs.mkdirSync(out, { recursive: true });
const players = arg('players', 'bot:titan,bot:relampago').split(',').map((s, i) => { const [k, c, pal] = s.split(':'); return { bot: k === 'bot', char: c, pal: +(pal || (i >> 1)), skill: 0.8 }; });
const at = arg('at', '90,400').split(',').map(Number), tag = arg('tag', 'look');
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: +arg('w', 960), height: +arg('h', 540) });
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'high')}&seed=${arg('seed', 1234)}${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([p, post, preset, ev]) => { MIZAN.manual(true); if (preset) MIZAN.setPreset(preset); MIZAN.setPost(post !== '0'); MIZAN.start(p); if (ev) (0, eval)(ev); }, [players, arg('post', '1'), arg('preset', ''), arg('eval', '')]);
let f = 0;
for (const a of at) {
  const st = await page.evaluate((n) => MIZAN.step(n), Math.max(1, a - f)); f = a;
  const cam = await page.evaluate(() => { const c = MIZAN.game.stage.camera; return { fov: +c.fov.toFixed(1), pos: c.position.toArray().map((v) => +v.toFixed(1)) }; });
  await page.screenshot({ path: path.join(out, `${tag}_${String(a).padStart(5, '0')}.png`) });
  console.log(a, st.match?.state, st.fighters.map((x) => `${x.name}:${x.state}/${x.hp}@${x.pos.join(',')}`).join(' '), JSON.stringify(cam));
}
const errs = logs.filter((l) => /error/i.test(l) && !/ReadPixels|GPU stall/.test(l)); console.log('errors:', errs.length); errs.slice(0, 8).forEach((e) => console.log('  ', e.slice(0, 300)));
await browser.close(); srv.stop();
