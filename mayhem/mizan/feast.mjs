// FEED THE BEAST measured: bots play whole rounds of the real game, and what a player would feel comes out as numbers.
//   node mizan/feast.mjs [--rounds 4] [--seed 1] [--players 3] [--skills .6,.6,.6] [--easy 0,.4,.4] [--stage ice] [--ode 1] [--port 5195]
import { ensureServer, launch, arg } from './lib.mjs';
const rounds = +arg('rounds', 4), seed = +arg('seed', 1), n = +arg('players', 3), L = (k) => arg(k, '').split(',').filter(Boolean).map(Number), srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', '1')}&seed=${seed}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([n, skills, easy, stage, chars]) => { const G = MIZAN.game; MIZAN.manual(true); G.forceStage = stage; Object.assign(G.settings, { mode: 'feast', party: false, roundsToWin: 99, replays: false }); MIZAN.start(chars.slice(0, n).map((c, i) => ({ char: c, bot: true, skill: skills[i] ?? 0.6, easy: easy[i] || 0 }))); MIZAN.skipIntro(); }, [n, L('skills'), L('easy'), arg('stage', ''), arg('chars', 'titan,croco,yeti,gallo').split(',')]);
const rows = [];
for (let r = 0; r < rounds; r++) {
  const o = await page.evaluate(() => {
    const G = MIZAN.game; for (let i = 0; i < 400 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false); const m = G.match, R = m.rules, B = [], at = {}, E = {}, ev0 = G.events.length; let seen = ev0, gap = 0, last = 0, out = 0; const T = new Map(); let hang = 0;
    for (let i = 0; i < 60 * 150 && G.match === m && m.state === 'fight'; i++) { G.frame(1 / 60, false); for (; seen < G.events.length; seen++) { const e = G.events[seen]; if (e.type.startsWith('mode_')) { const k = e.type.slice(5); E[k] = (E[k] || 0) + 1; if (k === 'bite' || k === 'snack') { B.push([+R.clock.toFixed(1), k === 'bite' ? G.fighters.find((f) => f.name === e.who).slot : -1, e.how || '']); gap = Math.max(gap, R.clock - last); last = R.clock; } } }
      for (const f of G.fighters) { const v = f.alive ? 0 : (T.get(f) || 0) + 1 / 60; T.set(f, v); out = Math.max(out, v); } }
    return { map: G.arena.mapId, dur: +R.clock.toFixed(1), win: m.winner?.slot, how: m.result?.how, score: G.fighters.map((f) => R.bites.get(f)), tops: R.tops, B, E, gap: +gap.toFixed(1), out: +out.toFixed(2), left: +(G.arena.slabs?.F.left ?? 1).toFixed(2), self: B.filter((b) => b[1] < 0).length };
  });
  rows.push(o); console.log(`${o.map.padEnd(8)} ${String(o.dur).padStart(5)} s  won by ${o.win} (${o.how}) ${o.score.join('-')}  lead changed ${o.tops}×  ` + o.B.map((b) => `${b[0]}:${b[1] < 0 ? '·' : b[1]}${{ wide: 'W', giant: 'G', starving: 'S' }[b[2]] || ''}`).join(' ') + `  gap ${o.gap}  out ${o.out}  floor ${o.left}`);
  await page.evaluate(() => { const G = MIZAN.game, m = G.match, r = m.round; for (let i = 0; i < 700 && !(G.match.round !== r && G.match.state !== 'roundEnd'); i++) G.frame(1 / 60, false); });
}
const avg = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length, S = {}; for (const r of rows) for (const k in r.E) S[k] = (S[k] || 0) + r.E[k];
const half = rows.filter((r) => { const c = {}; for (const b of r.B) if (b[0] < r.dur / 2 && b[1] >= 0) c[b[1]] = (c[b[1]] || 0) + 1; const k = Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return k !== undefined && +k === r.win; }).length;
console.log(`round ${avg((r) => r.dur).toFixed(0)} s (${Math.min(...rows.map((r) => r.dur))}-${Math.max(...rows.map((r) => r.dur))}) | meals a minute ${(60 * avg((r) => r.B.length) / avg((r) => r.dur)).toFixed(1)}, nobody's ${avg((r) => r.self).toFixed(1)} a round | first at ${avg((r) => r.B[0]?.[0] ?? 99).toFixed(0)} s | longest gap ${Math.max(...rows.map((r) => r.gap))} s | who led at half time won ${half}/${rows.length} | lead changes ${avg((r) => r.tops).toFixed(1)} | wins ${JSON.stringify(rows.reduce((a, r) => ({ ...a, [r.win]: (a[r.win] || 0) + 1 }), {}))}`);
console.log(['wide', 'colossus', 'toppled', 'shrunk', 'lunge', 'missed', 'stare', 'nip', 'splat', 'headoff'].map((k) => `${k} ${((S[k] || 0) / rows.length).toFixed(1)}`).join('  '));
const e = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors ' + e.length, e.slice(0, 3).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
