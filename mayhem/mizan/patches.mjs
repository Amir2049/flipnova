// Other people's clay on a body, close up: 0, 4, 9 lumps and the colossus, four fighters.   node mizan/patches.mjs   → out/colossus/patches.png
import path from 'path'; import { ensureServer, launch, arg, OUT } from './lib.mjs';
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=2`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
await page.evaluate((chars) => {
  const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = 'colossus'; MIZAN.start(chars.map((c, i) => ({ char: c, dev: 'v' + i }))); MIZAN.skipIntro(); MIZAN.step(3); const R = G.match.rules;
  for (const it of [...G.items.list]) G.items.remove(it); G.fighters.forEach((f, i) => { f.invuln = 0; const C = R.clay.get(f); for (let k = 0; k < [0, 4, 9, 9][i]; k++) C.skin.push(k % 3 === 2 ? -1 : (i + 1 + (k & 1)) % 4); if (i === 3) C.own = 12; R._fit(f); G.colo.skin(f); });
  R.wellT = 99; [[-3.4, 6], [-1.7, 6], [0.2, 6], [3, 5.4]].forEach(([x, z], i) => MIZAN.place(i, x, z, 0.15)); R.rising = null; for (let i = 0; i < 105; i++) { G.frame(1 / 60, false); } [[-3.4, 6], [-1.7, 6], [0.2, 6], [3, 5.4]].forEach(([x, z], i) => MIZAN.place(i, x, z, 0.15)); for (let i = 0; i < 40; i++) G.frame(1 / 60, false);
  document.querySelector('.layer.hud').style.display = 'none'; MIZAN.cam({ pos: [0, 2.3, 13.2], look: [0, 0.95, 5.6], fov: 32 }); MIZAN.step(2);
}, arg('chars', 'titan,croco,hueso,yeti').split(',')); await page.screenshot({ path: path.join(OUT, 'colossus', 'patches.png') }); console.log(logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3)); await browser.close(); srv.stop?.(); process.exit(0);
