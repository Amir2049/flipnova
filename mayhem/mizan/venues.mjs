// MIZAN: the arenas of the fight (venues.js), played by bots with the normal rules. One line an arena.
//   node mizan/venues.mjs [--only ring,bull] [--rounds 3] [--lives 2] [--seed 1] [--port 5195] [--ode 1]
// len = round length; mach = hits by the arena's machine a round, `called` = those a fighter set off; ko = what lives were lost to; first = seconds to the first lost life
import { ensureServer, launch, arg } from './lib.mjs';
const srv = await ensureServer(+arg('port', 5173)), only = arg('only', 'ring,station,yard,pinball,bull,ship,factory').split(','), rounds = +arg('rounds', 3);
const { browser, page, logs } = await launch({ width: 320, height: 180 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', 1)}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); await page.evaluate(() => { MIZAN.manual(true); return MIZAN.game.assets.all(); });
for (const id of only) {
  const r = await page.evaluate(([id, rounds, lives]) => {
    const M = MIZAN, G = M.game; G.settings.party = false; G.settings.mode = 'elimination'; G.settings.lives = lives; G.settings.roundsToWin = 99; G.settings.twists = false; G.settings.cards = false; G.settings.moments = false; G.forceStage = id; const C = [['titan', 'gallo', 'buzo', 'yeti'], ['croco', 'hueso', 'pulpo', 'cacto'], ['robot', 'hongo', 'faraon', 'calabaza'], ['relampago', 'titan', 'croco', 'yeti']];
    const R = { len: [], first: [], mach: 0, called: 0, ko: {}, what: {}, sim: [], use: {} }; for (let k = 0; k < rounds; k++) {
      M.start(C[k % 4].map((char) => ({ bot: true, char, skill: 0.7 }))); M.skipIntro?.(); M.clearLogs(); const t0 = G.time; let n = 0, first = 0; while (G.match.state !== 'roundEnd' && G.match.state !== 'matchEnd' && n++ < 60 * 150) { const a = performance.now(); G.frame(1 / 60, false); R.sim.push(performance.now() - a); if (!first && G.events.some((e) => e.type === 'eliminated' || e.type === 'life_lost' || e.type === 'ko_out')) first = G.time - t0; }
      R.len.push(+(G.time - t0).toFixed(1)); R.first.push(+first.toFixed(1)); for (const e of G.events) { if (e.type === 'machine') { R.mach++; if (e.by) R.called++; R.what[e.what] = (R.what[e.what] || 0) + 1; } if (['rope', 'lariat', 'over_rope', 'train_call', 'ball_kick', 'bull_slap', 'cannon', 'stamp_call'].includes(e.type)) R.use[e.type] = (R.use[e.type] || 0) + 1; if (e.type === 'eliminated') { const c = `${e.cause}${e.by ? '/' + (e.how || '') : ''}`; R.ko[c] = (R.ko[c] || 0) + 1; } }
    } R.sim.sort((a, b) => a - b); R.sim = +R.sim[Math.floor(R.sim.length * 0.95)].toFixed(2); R.mach /= rounds; R.called /= rounds; return R;
  }, [id, rounds, +arg('lives', 2)]);
  console.log(id.padEnd(8), `len ${r.len.join(' ')}  first ${r.first.join(' ')}  mach ${r.mach.toFixed(1)} called ${r.called.toFixed(1)}  p95 ${r.sim} ms`, JSON.stringify(r.use), JSON.stringify(r.what), JSON.stringify(r.ko));
}
console.log('errors', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3)); await browser.close(); srv.stop(); process.exit(0);
