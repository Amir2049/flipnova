// The phone's buttons say what they do right now. A real touch page, six moments of the real game, words checked and photographed.
//   node mizan/touchwords.mjs [--port 5173]      -> out/touch/*.png
import path from 'path'; import fs from 'fs'; import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/touch'); fs.mkdirSync(out, { recursive: true }); const srv = await ensureServer(+arg('port', 5173)), { browser } = await launch({ width: 64, height: 64 });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), page = await ctx.newPage(), bad = []; page.on('pageerror', (e) => bad.push(e.message));
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=3`); await page.waitForFunction(() => window.MIZAN?.ready && window.MIZAN.game.input?.touch.active, null, { timeout: 90000 });
await page.evaluate(() => {
  const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode: 'colossus', roundsToWin: 1 }); G.startMatch(['titan', 'hueso', 'croco'].map((c, i) => ({ name: 'P' + (i + 1), charKey: c, color: [0xff4a3d, 0x3f8cff, 0x4fd35a][i], device: i ? 'v' + i : 'touch', isBot: false }))); G.attract = false; G.ui.show('hud'); G.ui.mode = 'match'; MIZAN.skipIntro?.();
  window.T = { run: (s) => { for (let i = 0; i < Math.round(s * 60); i++) G.frame(1 / 60, false); G.frame(1 / 60, true); }, put: (i, x, z, yaw = 0) => MIZAN.place(i, x, z, yaw), words: () => ['grab', 'punch', 'jump'].map((k) => { const b = document.querySelector('.tb.' + k); return b.classList.contains('off') ? '-' : b.querySelector('b').textContent; }).join(' ') };
  T.run(0.5); for (const f of G.fighters) f.invuln = 0; T.put(1, 4, 3); T.put(2, -5, 4); T.put(0, 0, 4); T.run(0.3);
});
let ok = true; const see = async (name, want) => { const w = await page.evaluate(() => T.words()); await page.screenshot({ path: path.join(out, name + '.png'), animations: 'disabled' }); const good = w === want; ok &&= good; console.log(good ? 'ok  ' : 'FAIL', name.padEnd(8), w, good ? '' : '(wanted ' + want + ')'); };
await see('plain', 'GRAB PUNCH JUMP');
await page.evaluate(() => { const G = MIZAN.game, H = G.match.rules.heads, [a, b] = G.fighters; H.t = 20; const h = H.pop(b, a, 0, false, 0); h.x = 0; h.y = 0.3; h.z = 4.5; h.vx = h.vy = h.vz = 0; h.landed = true; h.age = 1; T.run(0.3); }); await see('hat', 'GRAB HOLD! JUMP');
await page.evaluate(() => { const G = MIZAN.game, H = G.match.rules.heads; H.died(G.fighters[0]); H.mend(G.fighters[1]); G.match.rules.clay.get(G.fighters[1]).own = 25; T.run(3.4); const p = G.fighters[1].body.translation(); T.put(0, p.x, p.z + 1.5, Math.PI); T.run(0.1); }); await see('giant', 'CLIMB PUNCH JUMP');
await page.evaluate(() => { const G = MIZAN.game; G.input.touch.grab = true; T.run(0.1); G.input.touch.grab = false; T.run(0.4); }); await see('ride', '- HIT LEAP');
await page.evaluate(() => { const G = MIZAN.game; G.input.touch.jump = true; T.run(0.1); G.input.touch.jump = false; T.run(1.5); const f = G.fighters[0], L = G.arena.layout; T.put(0, 0, 8.4); f.stun = 0; G.input.touch.mz = 1; T.run(0.7); G.input.touch.mz = 0; T.run(0.05); }); await see('rim', '- PULL CLIMB');
console.log(ok && !bad.length ? 'PASS' : 'FAIL', bad.slice(0, 2)); await browser.close(); srv.stop?.(); process.exit(ok && !bad.length ? 0 : 1);
