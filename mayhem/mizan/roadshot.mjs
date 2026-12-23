// The Giant Road photographed: the road, the lobby, the card, a fight against any giant, and both endings. Real game, real HUD.
//   node mizan/roadshot.mjs [--boss 3] [--at 14] [--phone 1] [--menus 0|1] [--end 0|1] [--scale 2]       -> out/road/
import path from 'path'; import fs from 'fs'; import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const phone = arg('phone', '0') !== '0', at = arg('at', '10,18,26').split(',').map(Number), list = arg('boss', '3').split(',').map(Number), menus = arg('menus', '0') !== '0', end = arg('end', '0') !== '0';
const out = path.join(ROOT, 'out/road'); fs.mkdirSync(out, { recursive: true }); const tag = phone ? 'phone_' : '', errs = [];
const srv = await ensureServer(+arg('port', 5173)), { browser, page } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720, scale: +arg('scale', 1) }); page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`${srv.url}?mizan=1&quality=high&ode=1&seed=${arg('seed', 4)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
const snap = async (n) => { await page.waitForTimeout(700); return page.screenshot({ path: path.join(out, tag + n + '.png'), animations: 'disabled' }); };
if (menus) {
  await page.evaluate(() => { const U = MIZAN.game.ui, B = MIZAN.game.road; [3, 2, 1, 2].forEach((m, i) => { B.d.medal[i] = m; B.d.left[i] = m * 14; }); MIZAN.manual(true); U.title(); }); await snap('title');
  await page.evaluate(() => MIZAN.game.ui.roadScreen()); await page.waitForTimeout(900); await snap('road'); await page.evaluate(() => { const U = MIZAN.game.ui; U.nav.i = 0; U._focus(); }); await page.waitForTimeout(300); await snap('road_beaten');
  await page.evaluate(() => { const U = MIZAN.game.ui; U.slots[0] = { dev: 'kbA', char: 0, pal: 0, ready: false }; U.roadLobby(4); }); await page.waitForTimeout(400); await snap('lobby');
}
for (const b of list) {
  await page.evaluate((b) => { const G = MIZAN.game, U = G.ui, C = Object.keys(U.g.assets.chars); MIZAN.manual(true); Object.assign(G.settings, { mode: 'giantroad', boss: b, party: false, roundsToWin: 1, replays: false }); G.attract = false; U.show('hud'); U.mode = 'match';
    G.startMatch([{ name: 'P1', charKey: b === 12 ? 'croco' : 'titan', color: 0xff4a3d, isBot: true, skill: 0.75, pal: 0 }, { name: 'P2', charKey: b === 9 ? 'yeti' : 'pulpo', color: 0x3d8bff, isBot: true, skill: 0.7, pal: 0 }]); for (let i = 0; i < 135; i++) G.frame(1 / 60, false); G.frame(1 / 60, true); }, b); await page.waitForTimeout(450); if (menus) await snap('card_' + b);
  let t = 0;
  for (const T of at) { await page.evaluate(([dt]) => { const G = MIZAN.game, R = G.match.rules; let i = 0; while (R.clock < dt && G.match.state !== 'roundEnd' && i++ < 60 * 100) G.frame(1 / 60, false); for (let k = 0; k < 3; k++) G.frame(1 / 60, true); }, [T]); await snap(`boss${b}_${T}`); t = T; }
  if (end) for (const won of [true, false]) {
    await page.evaluate((won) => { const G = MIZAN.game, R = G.match.rules; if (G.match.state !== 'fight') { G.startMatch(G.match.players); for (let i = 0; i < 60 * 5; i++) G.frame(1 / 60, false); } const Q = G.match.rules; if (won) { Q.last = G.fighters[0]; Q.upAgain = true; Q.clay.get(Q.boss).own = 0; } else Q.hold = 0.01; for (let i = 0; i < 60 * 5; i++) G.frame(1 / 60, false); G.frame(1 / 60, true); }, won); await page.waitForTimeout(1900); await snap(won ? 'won' : 'lost');
  }
}
console.log('page errors: ' + errs.length + ' ' + [...new Set(errs)].slice(0, 3).join(' | ')); await browser.close(); srv.close?.(); process.exit(0);
