// Pictures of the MINI GAMES from the real game, HUD and all: the card before each game and the game itself, or one whole match from the title on.
//   node mizan/minishot.mjs [--only gems,hunt] [--at 8] [--phone 1] [--lite 1] [--port 5195]        the card and the middle of each game, bots play, one sits in your seat
//   node mizan/minishot.mjs --flow 1 [--phone 1]                                                     title, PLAY, card, fight, star, the pick, next card, results, the other screens
import { ensureServer, launch, arg, OUT } from './lib.mjs';
import fs from 'fs'; import path from 'path';
const phone = arg('phone', '0') === '1', dir = path.join(OUT, 'minis'), srv = await ensureServer(+arg('port', 5173)); fs.mkdirSync(dir, { recursive: true });
const { browser, page, logs } = await launch({ width: phone ? 844 : 1280, height: phone ? 390 : 720 }), tag = phone ? '_phone' : '', flow = arg('flow', '0') === '1', shot = async (n) => { await page.waitForTimeout(650); const f = path.join(dir, n + tag + '.png'); await page.screenshot({ path: f }); console.log(f); };
await page.goto(`${srv.url}?mizan=${flow ? 2 : 1}&quality=${arg('quality', 'medium')}&ode=1&seed=${arg('seed', 1)}&lite=${arg('lite', phone ? '1' : '0')}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
if (phone) await page.evaluate(() => { document.documentElement.classList.add('touchdev'); });
const run = (sec) => page.evaluate((s) => { const G = MIZAN.game; for (let i = 0; i < s * 60; i++) G.frame(1 / 60, i > s * 60 - 3); G.ui.update(1 / 60); }, sec);
if (!flow) {
  const all = await page.evaluate(() => Object.keys(MIZAN.game.constructor.MINIS)), only = arg('only', '') ? arg('only', '').split(',') : all;
  for (const k of only) {
    await page.evaluate(([k]) => { const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { party: true, mini: k, roundsToWin: 3, replays: false }); G.party = [k]; G.practice = false; MIZAN.start(['titan', 'croco', 'pulpo', 'hueso'].map((char, i) => ({ char, bot: true, skill: 0.6, name: i ? undefined : 'YOU' }))); G.bots.keys().next().value.isBot = true; }, [k]);
    await run(1.2); await shot(k + '_card'); await run(+arg('at', 8) + 2.5); await shot(k + '_play');
  }
} else {
  await page.evaluate(() => { const G = MIZAN.game; MIZAN.manual(true); G.attract = false; G.ui.title(); for (let i = 0; i < 90; i++) G.frame(1 / 60, i > 87); }); await shot('f1_title');
  await page.click('.btn.hero'); await page.evaluate(() => { const G = MIZAN.game, f = G.fighters[0]; G.settings.roundsToWin = 2; window.__me = f; }); await run(1.5); await shot('f2_card');
  const until = (what, max) => page.evaluate(([what, max]) => { const G = MIZAN.game, on = { fight: () => G.match.state === 'fight' && G.match.roundT > 6, end: () => G.match.state === 'roundEnd' && G.match.endT < 1.6, pick: () => !!G.match.pick && (G.match.pick.t > 0.3), card: () => G.match.state === 'intro' && G.match.t > 1.2, results: () => G.match.state === 'results' }; let i = 0; for (; i < max * 60 && !on[what](); i++) G.frame(1 / 60, false); for (let k = 0; k < 2; k++) G.frame(1 / 60, true); return `${what} after ${(i / 60).toFixed(0)} s: ${G.settings.mini} round ${G.match.round} stars ${[...G.match.wins.values()]}`; }, [what, max]);
  for (const [w, n] of [['fight', 'f3_fight'], ['end', 'f4_star'], ['pick', 'f5_pick'], ['card', 'f6_card'], ['fight', 'f7_fight'], ['end', 'f8_star'], ['results', 'f9_results']]) { console.log(await until(w, w === 'results' ? 500 : 90)); if (w === 'results') await page.waitForTimeout(1700); await shot(n); }
  for (const [fn, n] of [['more', 'g1_more'], ['gamesScreen', 'g2_games'], ['help', 'g3_help'], ['fighterScreen', 'g4_me'], ['friends', 'g5_friends'], ['lobby', 'g6_lobby'], ['onlineRoom', 'g7_online']]) { await page.evaluate(async (fn) => { const G = MIZAN.game; await G.assets.all(); G.match = null; G.ui.title(); G.ui[fn](); for (let i = 0; i < 4; i++) G.frame(1 / 60, true); }, fn); await page.waitForTimeout(400); await shot(n); }
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors', bad.length, bad.slice(0, 4).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
