// MIZAN fun meter: plays real bot matches with the normal rules and reports where a player would be bored.
//   node mizan/fun.mjs [--mode elimination|party] [--rounds 6] [--seed 3] [--chars titan,gallo,buzo,yeti]
// round length, how long a knocked-out player waits with nothing to do, and the longest gaps between big moments.
import { ensureServer, launch, arg } from './lib.mjs';
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 320, height: 180 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=${arg('seed', 3)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const r = await page.evaluate(([mode, rounds, chars]) => {
  const M = window.MIZAN, G = M.game; M.manual(true); G.settings.roundsToWin = 99;
  if (mode === 'party') { G.settings.party = true; G.settings.mode = 'gemrush'; } else G.settings.mode = mode;
  M.start(chars.map((char) => ({ bot: true, char, skill: 0.7 }))); M.clearLogs();
  const big = new Set(['eliminated', 'sig_hit', 'combo', 'theft', 'kiln', 'ghost_hit', 'ghost_back', 'hype', 'twist', 'sudden', 'mode_frozen', 'mode_thaw', 'mode_pass', 'mode_boom', 'mode_pop', 'mode_splash', 'mode_swallowed', 'mode_popout', 'mode_spill', 'mode_flat', 'mode_claim', 'mode_melt', 'explosion_hit']);
  const out = []; let cur = null, n = 0, t0 = G.time, lastRound = -1;
  while (out.length < rounds && n++ < 60 * 60 * 14) {
    G.frame(1 / 60, false); const m = G.match;
    if (m.round !== lastRound) { lastRound = m.round; cur = { mode: G.settings.mode, len: 0, wait: 0, between: 0, evs: [], ev0: G.events.length }; }
    if (!cur) continue;
    if (m.state === 'fight') { cur.len += 1 / 60; cur.start ??= G.time; for (const f of G.fighters) if (!f.alive && f.lives <= 0 && !f.ghost) cur.wait += 1 / 60; } else cur.between += 1 / 60;
    if (m.state === 'roundEnd' && !cur.done) { cur.done = 1; const ev = G.events.filter((e) => e.t >= cur.start); const ts = [cur.start, ...ev.filter((e) => big.has(e.type)).map((e) => e.t), G.time]; cur.gap = Math.max(...ts.slice(1).map((t, i) => t - ts[i])); const c = {}; for (const e of ev) c[e.type] = (c[e.type] || 0) + 1; cur.c = c; out.push(cur); }
  }
  return out.map((o) => ({ mode: o.mode, len: +o.len.toFixed(1), wait: +o.wait.toFixed(1), gap: +o.gap.toFixed(1), c: o.c }));
}, [arg('mode', 'elimination'), +arg('rounds', 6), arg('chars', 'titan,gallo,buzo,yeti').split(',')]);
for (const o of r) console.log(o.mode.padEnd(12), `length ${o.len}s  waiting ${o.wait}s  longest quiet ${o.gap}s `, JSON.stringify(o.c).slice(0, +arg('w', 330)));
const a = (k) => (r.reduce((s, o) => s + o[k], 0) / r.length).toFixed(1); console.log(`MEAN length ${a('len')}s, dead players waiting ${a('wait')}s a round, longest quiet ${a('gap')}s`);
const e = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors:', e.length, e.slice(0, 2).join(' ').slice(0, 400));
await browser.close(); srv.stop(); process.exit(0);
