// Pictures of the weapons (weapons.js): carried, lifted, landing. node mizan/armshot.mjs [--only bat,pan] [--lite 1] [--port 5195]
import { launch, ensureServer, OUT } from './lib.mjs';
const shot = (page, n) => page.screenshot({ path: `${OUT}/${n}.png` });
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const only = arg('only', 'hammer,bat,fish,pan,plunger,lolly,tube').split(','), lite = arg('lite', '0'), port = arg('port', '');
const url = (await ensureServer(+port || 5173)).url; const { browser, page, logs } = await launch({ width: 760, height: 520 });
await page.goto(`${url}?mizan=1&ode=1&quality=high&lite=${lite}&seed=5`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
await page.evaluate(async () => { MIZAN.manual(true); await MIZAN.game.assets.all(); });
for (const k of only) {
  const wind = await page.evaluate((k) => { const G = MIZAN.game; Object.assign(G.settings, { mode: 'elimination', kits: false, weapons: false, cards: false, moments: false, twists: false, lives: 3 }); G.forceStage = 'gran'; if (G.armsFx) G.armsFx.seen.any = 1; MIZAN.start([{ char: 'titan', dev: 'v0' }, { char: 'croco', dev: 'v1' }]); MIZAN.skipIntro(); MIZAN.step(2); for (const it of [...G.items.list]) G.items.remove(it); for (const f of G.fighters) f.invuln = 0;
    const far = ['plunger', 'tube'].includes(k); MIZAN.place(0, -1.2, 5.4, Math.PI / 2); MIZAN.place(1, far ? 2.6 : 0.15, 5.4, -Math.PI / 2); MIZAN.arm(0, k); MIZAN.cam({ pos: [far ? 0.6 : -0.6, 2.6, far ? 13 : 10.4], look: [far ? 0.6 : -0.6, 0.9, 5.4], fov: 30 }); MIZAN.step(70); return G.fighters[0].arm?.A.wind; }, k);
  if (!wind) { console.log(k, 'not in his hand'); continue; }
  await shot(page, `arm_${k}_0`); await page.evaluate(() => { MIZAN.input('v0', { punch: true }); MIZAN.step(1); MIZAN.input('v0', {}); });
  const at = [wind * 0.7, wind + 0.015, wind + 0.12]; let t = 1 / 60; for (let i = 0; i < 3; i++) { await page.evaluate((n) => MIZAN.step(n), Math.max(1, Math.round((at[i] - t) * 60))); t = at[i]; await shot(page, `arm_${k}_${i + 1}`); }
  console.log(k, JSON.stringify(await page.evaluate(() => MIZAN.events().filter((e) => /arm_|hit|ko/.test(e.type || e.t || e.ev || '')).slice(-4))));
}
console.log('page errors:', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 4)); await browser.close(); process.exit(0);
