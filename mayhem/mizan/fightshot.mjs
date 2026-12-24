// Pictures of THE FIGHT from the real game, the whole way: title, arena card, the fight, the end of a round, the pick, results, and the screens around it. Bots play every seat.
//   node mizan/fightshot.mjs [--phone 1] [--port 5195] [--screens 1 (only the screens)] [--play 1 (only the match)]
import { ensureServer, launch, arg, OUT } from './lib.mjs';
import fs from 'fs'; import path from 'path';
const phone = arg('phone', '0') === '1', dir = path.join(OUT, 'fight'), srv = await ensureServer(+arg('port', 5173)); fs.mkdirSync(dir, { recursive: true });
const { browser, page, logs } = await launch({ width: phone ? 844 : 1280, height: phone ? 390 : 720 }), tag = phone ? '_phone' : '';
const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(dir, n + tag + '.png') }); };
await page.goto(`${srv.url}?mizan=2&quality=medium&ode=1&seed=${arg('seed', 1)}&lite=${arg('lite', phone ? '1' : '0')}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
if (phone) await page.evaluate(() => document.documentElement.classList.add('touchdev'));
await page.evaluate(() => { const G = MIZAN.game; MIZAN.manual(true); G.attract = false; G.ui.title(); for (let i = 0; i < 150; i++) G.frame(1 / 60, i > 147); });
if (arg('play', '0') !== '1') { await shot('s0_title'); for (const [fn, n] of [['fightsScreen', 's1_fights'], ['more', 's2_more'], ['help', 's3_help'], ['lobby', 's4_lobby'], ['onlineRoom', 's5_online']]) { await page.evaluate(async (fn) => { const G = MIZAN.game; for (const L of Object.values(G.ui.layers)) L.classList.remove('on'); if (fn === 'onlineRoom') { G.net.state = 'room'; } await G.ui[fn](); for (let i = 0; i < 6; i++) G.frame(1 / 60, i > 3); }, fn).catch((e) => console.log(fn, String(e).slice(0, 200))); await shot(n); } }
if (arg('screens', '0') !== '1') {
  await page.evaluate(() => { const G = MIZAN.game; G.net.state = 'off'; G.attract = false; G.ui.title(); }); await page.click('.btn.hero'); await page.waitForFunction(() => MIZAN.game.match && !MIZAN.game.attract, null, { timeout: 60000 });
  await page.evaluate(() => { const G = MIZAN.game; G.settings.roundsToWin = 2; for (const f of G.fighters) { f.isBot = true; f.device = null; } });
  const until = (what, max) => page.evaluate(([what, max]) => { const G = MIZAN.game, on = { card: () => G.match.state === 'intro' && !G.match.pick && G.match.t > 0.9, fight: () => G.match.state === 'fight' && G.match.roundT > 9, late: () => G.match.state !== 'fight' || G.match.roundT > 24, end: () => G.match.state === 'roundEnd' && G.match.endT < 1.9, pick: () => !!G.match.pick, results: () => G.ui.mode === 'results' }[what]; let i = 0;
    for (; i < max * 60 && !on(); i++) { for (const f of G.fighters) f.isBot = true; G.frame(1 / 60, false); } for (let k = 0; k < 2; k++) G.frame(1 / 60, true); return `${what} ${(i / 60).toFixed(1)}s ${G.arena.mapId} round ${G.match?.round} ${G.match?.state} ${G.settings.mode} lives ${G.settings.lives}`; }, [what, max]);
  for (const [w, n] of [['card', 'm1_card'], ['fight', 'm2_fight'], ['late', 'm3_late'], ['end', 'm4_end'], ['pick', 'm5_pick'], ['card', 'm6_card'], ['fight', 'm7_fight'], ['end', 'm8_end'], ['results', 'm9_results']]) { console.log(await until(w, w === 'results' ? 400 : 120)); if (w === 'results') await page.waitForTimeout(1500); await shot(n); }
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors', bad.length, bad.slice(0, 4).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
