// MIZAN: the clay cards, the moments and the stunts of 10.0, played by bots with the normal rules. Numbers from real matches.
//   node mizan/cards.mjs [--rounds 40] [--mode elimination|teambrawl] [--seed 1] [--port 5195] [--ode 1] [--give 3] [--skill 0.7] [--cards 1] [--moments 1]
// Every round four bots get --give random cards each; win% of a card = how often whoever held it won the round (25% = no better than chance)
import { ensureServer, launch, arg } from './lib.mjs';
import fs from 'fs';
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 320, height: 180 }), out = arg('out', '');
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', 1)}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); await page.evaluate(() => { MIZAN.manual(true); return MIZAN.game.assets.all(); });
const T = { rounds: 0, len: [], card: {}, log: {}, mom: {}, end: {}, ko: {}, sim: [], first: [] }, A = ['ring', 'station', 'yard', 'pinball', 'bull', 'ship', 'factory', 'gran'];
for (let k = 0; k < +arg('rounds', 40); k++) {
  const r = await page.evaluate(([k, stage, mode, give, skill, cards, moments]) => {
    const M = MIZAN, G = M.game, C = ['titan', 'gallo', 'buzo', 'yeti', 'croco', 'hueso', 'relampago', 'hongo', 'pulpo', 'cacto', 'robot', 'faraon', 'calabaza']; Object.assign(G.settings, { party: false, mode, lives: 2, roundsToWin: 99, replays: false, twists: false, cards: false, moments: !!moments }); G.forceStage = stage;
    M.start([0, 1, 2, 3].map((i) => ({ bot: true, char: C[(k * 5 + i * 3) % 13], skill }))); M.skipIntro?.(); G.settings.cards = !!cards; if (cards) { G.match.hand = new Map(); for (const f of G.fighters) for (let i = 0; i < give; i++) { const L = G.cards.constructor.deal(G, f); G.match.hand.set(f.slot, [...(G.match.hand.get(f.slot) || []), L]); } G.cards.reset(); }
    M.clearLogs(); const t0 = G.time, sim = []; let n = 0; while (!['roundEnd', 'results'].includes(G.match.state) && n++ < 60 * 150) { const a = performance.now(); G.frame(1 / 60, false); sim.push(performance.now() - a); }
    const w = G.match.result, W = G.match.winner ?? w?.winner, L = {}, mom = {}, end = {}, ko = {}; for (const e of G.events) { L[e.type] = (L[e.type] || 0) + 1; if (e.type === 'moment') mom[e.kind] = (mom[e.kind] || 0) + 1; if (e.type === 'moment_end') end[e.kind + ':' + e.how] = (end[e.kind + ':' + e.how] || 0) + 1; if (e.type === 'eliminated') { const f = G.fighters.find((x) => x.name === e.who); const c = f?.lastHow || e.cause; ko[c] = (ko[c] || 0) + 1; } }
    const won = G.fighters.map((f) => (w?.team !== undefined ? f.team === w.team : f === W)); sim.sort((a, b) => a - b); return { len: G.time - t0, L, mom, end, ko, hands: G.fighters.map((f, i) => [G.match.hand.get(f.slot) || [], won[i]]), sim: sim[Math.floor(sim.length * 0.95)], res: Object.keys(w || {}) };
  }, [k + 100 * +arg('seed', 1), A[k % 8], arg('mode', 'elimination'), +arg('give', 3), +arg('skill', 0.7), +arg('cards', 1), +arg('moments', 1)]);
  T.rounds++; T.len.push(r.len); T.sim.push(r.sim); const add = (o, p) => { for (const q in p) o[q] = (o[q] || 0) + p[q]; }; add(T.log, r.L); add(T.mom, r.mom); add(T.end, r.end); add(T.ko, r.ko); for (const [h, w] of r.hands) for (const c of new Set(h)) { const x = (T.card[c] ||= [0, 0]); x[0]++; if (w) x[1]++; }
  if (out) fs.writeFileSync(out, JSON.stringify(T));
}
const q = (L, p) => +[...L].sort((a, b) => a - b)[Math.floor(L.length * p)].toFixed(1);
console.log(`rounds ${T.rounds}  length median ${q(T.len, 0.5)} s (${q(T.len, 0.1)} to ${q(T.len, 0.9)})  sim p95 ${q(T.sim, 0.5)} ms`);
console.log('cards', Object.entries(T.card).map(([c, [n, w]]) => [c, n, Math.round(100 * w / n)]).sort((a, b) => b[2] - a[2]).map(([c, n, p]) => `${c} ${p}% (${n})`).join('  '));
for (const n of ['mom', 'end', 'ko']) console.log(n, JSON.stringify(T[n])); console.log('a round:', Object.entries(T.log).map(([k, n]) => `${k} ${(n / T.rounds).toFixed(1)}`).join('  '));
console.log('errors', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 5)); await browser.close(); srv.stop(); process.exit(0);
