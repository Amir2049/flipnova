// Is every fighter worth picking in the main game (or --mode colossus)? Equal bots, a new line-up every round, one JSON line per fighter and round.
//   node mizan/castbalance.mjs [--rounds 8] [--seed 1] [--ode 1] [--mix 1: random mixes, counted part by part]      (run a few seeds side by side, then: node mizan/castbalance.mjs --sum file...)
import fs from 'fs'; import { ensureServer, launch, arg } from './lib.mjs';
if (process.argv[2] === '--sum') {
  const T = {}; for (const f of process.argv.slice(3)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) if (l[0] === '{') { const r = JSON.parse(l), t = (T[r.c] ||= { n: 0, win: 0, share: 0, stands: 0, chips: 0, lost: 0, lumps: 0, sigs: 0, sigHits: 0, falls: 0, min: 0, seat: [0, 0, 0, 0] }); t.n++; for (const k of ['win', 'share', 'stands', 'chips', 'lost', 'lumps', 'sigs', 'sigHits', 'falls', 'min']) t[k] += r[k]; }
  const f = (v, d = 1) => v.toFixed(d).padStart(7); console.log('fighter    rounds  wins%  share%  giant/r  per min: chips   lost  lumps   sigs  sig hits  falls  bites/r');
  for (const [c, t] of Object.entries(T).sort((a, b) => b[1].share / b[1].n - a[1].share / a[1].n)) console.log(c.padEnd(10), String(t.n).padStart(6), f(100 * t.win / t.n, 0), f(100 * t.share / t.n), f(t.stands / t.n, 2), '        ', f(t.chips / t.min), f(t.lost / t.min), f(t.lumps / t.min), f(t.sigs / t.min), f(t.sigHits / t.min), f(t.falls / t.min, 2), f((t.bites || 0) / t.n)); process.exit(0);
}
const MIX = arg('mix', '0') !== '0', PAL = ':0000';
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 640, height: 360 }); await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', '1')}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
const ALL = ['titan', 'relampago', 'cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza']; let bag = [], k = +arg('seed', 1) * 7919; const rnd = () => ((k = (k * 48271) % 2147483647) / 2147483647);
for (let r = 0; r < +arg('rounds', 8); r++) {
  const team = []; while (team.length < 4) { if (!bag.length) bag = ALL.slice().sort(() => rnd() - 0.5); const c = bag.pop(); if (!team.includes(c)) team.push(c); }
  if (MIX) { const q = () => ALL[Math.floor(rnd() * 13)]; for (let i = 0; i < 4; i++) team[i] = `mix:${team[i]}.${q()}.${q()}.${q()}${PAL}`; }
  const res = await page.evaluate(([team, r, mode]) => {
    const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode, party: false, roundsToWin: 9, replays: false, cards: false, moments: false }); MIZAN.start(team.map((c) => ({ char: c, bot: true, skill: 0.6 }))); G.match.rules.rng; if (r % 4) { G.match.round = r % 4; G._nextParty(); } MIZAN.skipIntro();
    for (let i = 0; i < 300 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false); const m = G.match, R = m.rules, sh = team.map(() => 0), lost = team.map(() => 0), hits = team.map(() => 0); let n = 0; const from = G.events.length;
    for (let i = 0; i < 60 * 150 && m.state === 'fight'; i++) { G.frame(1 / 60, false); if (i % 30 === 0) { const s = G.fighters.reduce((a, f) => a + R.n(f), 0); G.fighters.forEach((f, j) => { sh[j] += R.n(f) / s; }); n++; } }
    for (const e of G.events.slice(from)) { if (e.type === 'mode_chip') { const j = G.fighters.findIndex((f) => f.name === e.who); if (j >= 0) lost[j] += e.n; } if (e.type === 'sig_hit') { const j = G.fighters.findIndex((f) => f.name === e.who); if (j >= 0) hits[j]++; } }
    return G.fighters.map((f, j) => ({ c: team[j], seat: j, win: m.winner === f ? 1 : 0, share: sh[j] / n, stands: f.stats.giants, chips: f.stats.chips, lost: lost[j], lumps: f.stats.lumps, sigs: f.stats.sigs, sigHits: hits[j], falls: f.stats.falls, bites: R.bites?.get(f) || 0, min: R.clock / 60 }));
  }, [team, r, arg('mode', 'feast')]); for (const x of res) for (const c of MIX ? x.c.slice(4, -5).split('.').map((k, i) => 'hbal'[i] + ':' + k) : [x.c]) console.log(JSON.stringify({ ...x, c }));        // a mix counts once for each of his parts
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); if (bad.length) console.log('errors', bad.slice(0, 3)); await browser.close(); srv.stop?.(); process.exit(0);
