// MIZAN: what one player really sees on a phone or a computer: a human's camera, his level of the picture, the real dots of his screen.
//   node mizan/seen.mjs [--phone 1|0] [--levels medium,lowest] [--stages ring,ship] [--at 6] [--mode teambrawl] [--full 1] [--port 5173] [--out out/v91/now]
import { launch, arg, ensureServer } from './lib.mjs';
const phone = arg('phone', '1') === '1', dpr = +arg('dpr', phone ? 2.6 : 1), srv = await ensureServer(+arg('port', 5173)), out = arg('out', 'out/v91/now');
const { browser, page, logs } = await launch({ width: phone ? 844 : 1600, height: phone ? 390 : 900, scale: dpr });
await page.goto(`${srv.url}?mizan=1&ode=1&lite=${arg('full', phone ? '0' : '1') === '1' ? 0 : 1}&seed=${arg('seed', 7)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); await page.evaluate(async () => { MIZAN.manual(true); await MIZAN.game.assets.all(); });
const at = arg('at', '6').split(',').map(Number);
for (const s of arg('stages', 'ring').split(',')) {
  await page.evaluate(([s, mode]) => { const G = MIZAN.game; G.settings.mode = mode; G.settings.party = false; G.forceStage = s; G.settings.lives = 3; MIZAN.start(['titan', 'yeti', 'croco', 'gallo'].map((c, i) => ({ char: c, bot: i > 0 }))); MIZAN.skipIntro(); }, [s, arg('mode', 'elimination')]); let t = 0;
  for (const x of at) { await page.evaluate((n) => MIZAN.step(n), Math.round((x - t) * 60)); t = x; for (const l of arg('levels', 'medium').split(',')) { await page.evaluate((l) => { MIZAN.game.setGraphics(l, false); MIZAN.step(2); }, l); await page.screenshot({ path: `${out}_${s}_${x}_${l}.png` }); } }
}
console.log('errors', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3)); await browser.close(); srv.stop(); process.exit(0);
