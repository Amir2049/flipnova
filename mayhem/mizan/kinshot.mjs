// Pictures of the sister games of FEED THE BEAST (BE THE BEAST ...) from the real game, HUD and all, one at each thing the first time it happens.
//   node mizan/kinshot.mjs --mode bebeast [--stage cake] [--what aim,strike,stuck,tooth,tell,trick,gulp,turn,end] [--human 1] [--phone 1] [--port 5195] [--players 4]
import { ensureServer, launch, arg, OUT } from './lib.mjs';
import fs from 'fs'; import path from 'path';
const phone = arg('phone', '0') === '1', mode = arg('mode', 'bebeast'), dir = path.join(OUT, mode), srv = await ensureServer(+arg('port', 5173)); fs.mkdirSync(dir, { recursive: true });
const { browser, page, logs } = await launch({ width: phone ? 844 : 1280, height: phone ? 390 : 720 }), human = arg('human', '0') === '1';
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'medium')}&ode=${arg('ode', 1)}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const stages = arg('stage', 'cake').split(','), W = arg('what', 'turn,leap,aim,strike,stuck,tooth,tell,trick,gulp').split(','); let n = 0; const missing = [];
for (const stage of stages) {
  await page.evaluate(([stage, human, mode, k]) => { const G = MIZAN.game; MIZAN.manual(true); G.forceStage = stage; Object.assign(G.settings, { mode, party: false, roundsToWin: 99, replays: false }); G.ui.buildHUD && 0; MIZAN.start(['titan', 'croco', 'yeti', 'gallo'].slice(0, k).map((c, i) => ({ char: c, bot: !(human && i === 0), skill: 0.7, easy: 0, name: ['Sam', 'BOT 1', 'BOT 2', 'BOT 3'][i], device: 'all' }))); }, [stage, human, mode, +arg('players', 4)]);
  const want = new Set(W), t0 = Date.now();
  while (want.size && Date.now() - t0 < +arg('secs', 60) * 1000) {
    const hit = await page.evaluate((want) => {
      const G = MIZAN.game, on = { intro: (m) => m.state === 'intro' && m.t > 1, turn: (m, R) => R.phase === 'change' && R.t > 0.25 && R.t < 0.6, leap: (m, R) => R.phase === 'change' && R.jumped && !R.gone && R.t > 0.65, hat: (m, R, B) => R.phase === 'play' && B.mode === 'prowl' && B.z < -2 && B.t > 0.3, front: (m, R, B) => R.phase === 'play' && B.z > 4 && B.mode === 'aim' && B.c > 0.3, aim: (m, R, B) => B.mode === 'aim' && B.c > 0.45 && B.z < 3, strike: (m, R, B) => B.mode === 'strike' && B.t > B.dur * 0.75 && B.to > 3, stuck: (m, R, B) => B.mode === 'stuck' && B.t > 0.25 && B.ext > 3.4 && B.z < 3, tooth: (m, R, B) => B.mode === 'hurt' && B.t > 0.08 && B.t < 0.2, tell: (m, R, B) => B.mode === 'tell' && B.t > R.K.tell * 0.8, trick: (m, R, B) => B.mode === 'trick' && B.t > Math.min(0.12, R.K.t * 0.6), gulp: (m, R, B, F) => F.eat && F.eat.who && F.eat.t > 0.1 && F.eat.t < 0.4 && B.mode === 'eat', late: (m, R) => R.no === R.fighters.length && R.phase === 'play' && R.t > 12, end: (m) => m.state === 'roundEnd' && m.endT < 2.6, results: (m) => m.state === 'results' };
      for (let i = 0; i < 60; i++) { G.frame(1 / 60, false); const m = G.match, R = m.rules, F = G.colo?.feast; if (!F) continue; for (const k of want) { let ok = false; try { ok = on[k]?.(m, R, R.B, F); } catch { ok = false; } if (ok) { G.frame(1 / 240, true); return [k, +R.clock.toFixed(1), R.B?.mode]; } } } return null;
    }, [...want]); if (!hit) continue; want.delete(hit[0]); const f = path.join(dir, `${stage}_${hit[0]}${phone ? '_phone' : ''}.png`); await page.screenshot({ path: f }); n++; console.log(hit.join(' '), f);
  } missing.push(...[...want].map((w) => stage + ':' + w));
}
console.log(`${n} pictures, missing: ${missing}`, logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 5).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
