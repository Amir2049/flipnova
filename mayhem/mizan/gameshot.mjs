// MIZAN game shot: a real match with the given characters, a few seconds of bot play, then a screenshot
// from the game's own camera. Nothing is staged except who plays.
//   node mizan/gameshot.mjs [--chars relampago,titan,doble,sonrisa,casco] [--secs 4] [--out out/gameshot.png]
import path from 'path';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/gameshot.png'));
const chars = arg('chars', 'relampago,titan,doble,sonrisa,casco').split(',');
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=3`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([chars]) => {
  const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = 'elimination'; G.settings.roundTime = 120;
  MIZAN.start(chars.map((c) => ({ char: c }))); MIZAN.skipIntro();
  for (let i = 0; i < 40 && G.match.state !== 'fight'; i++) MIZAN.step(1);
}, [chars]);
await page.evaluate((n) => MIZAN.step(n), +arg('secs', 4) * 60);
await page.screenshot({ path: out });
console.log('wrote ' + out);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
