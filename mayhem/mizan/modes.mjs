// MIZAN: every mode of the game under one ruler. Bots, the rules a player gets, one line a round.
//   node mizan/modes.mjs [--only elimination,ctf | --part 0/3] [--minis 1] [--n 2] [--seed 1] [--max 150] [--port 5195] > a.txt      then: --sum a.txt b.txt …
// s = a round; blows, flights (2.5 m or 1.3 m up), outs a minute; quiet = share of the time in which nobody was hit for 4 s; gap = longest such stretch;
// wait = share of the time of the players who are out for good (or wait for a new life); self = outs without anybody's help; late = the clock ended it
import fs from 'fs'; import { ensureServer, launch, arg } from './lib.mjs';
if (process.argv[2] === '--sum') {
  const M = {}; for (const f of process.argv.slice(3)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (l[0] === '!') console.log(l); if (l[0] !== '{') continue; const o = JSON.parse(l); (M[o.mode] ||= []).push(o); }
  const S = (L, k) => L.reduce((a, o) => a + o[k], 0); console.log('mode           n    s   blows flights  outs  quiet  gap  wait  self  late  no winner');
  for (const [k, L] of Object.entries(M).sort((a, b) => S(b[1], 'fly') / S(b[1], 's') - S(a[1], 'fly') / S(a[1], 's'))) { const m = S(L, 's') / 60, p = (x) => String(Math.round(100 * x) + '%').padStart(5); console.log(k.padEnd(13), String(L.length).padStart(2), (60 * m / L.length).toFixed(0).padStart(4), (S(L, 'hits') / m).toFixed(1).padStart(7), (S(L, 'fly') / m).toFixed(1).padStart(7), (S(L, 'outs') / m).toFixed(1).padStart(5), p(S(L, 'quiet') / m / 60), Math.max(...L.map((o) => o.gap)).toFixed(0).padStart(4), p(S(L, 'wait') / S(L, 'all')), p(S(L, 'self') / Math.max(1, S(L, 'outs'))), String(S(L, 'late')).padStart(4), String(L.filter((o) => !o.won).length).padStart(5)); }
  process.exit(0);
}
const srv = await ensureServer(+arg('port', 5195)), { browser, page, logs } = await launch({ width: 320, height: 180 }); await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
await page.evaluate(async () => { MIZAN.manual(true); await MIZAN.game.assets.all(); }); const all = await page.evaluate((minis) => (minis ? Object.keys(MIZAN.game.constructor.MINIS).map((k) => 'mini:' + k) : MIZAN.game.modeKeys()), arg('minis', '')), [a, b] = arg('part', '0/1').split('/').map(Number), list = arg('only', '') ? arg('only', '').split(',') : all.filter((_, i) => i % b === a);
for (const mode of list) for (let r = 0; r < +arg('n', 2); r++) {
  const o = await page.evaluate(([mode, r, max]) => {
    const G = MIZAN.game, C = ['titan', 'croco', 'pulpo', 'yeti', 'gallo', 'robot', 'hueso', 'buzo', 'cacto'], k = r * 3; Object.assign(G.settings, { party: false, mini: null, mode, lives: 2, roundsToWin: 99, replays: false, twists: false, cards: false, moments: true, kits: true, step: undefined, boss: r }); G.forceStage = null; G.settings.tour = r * 3; if (mode.startsWith('mini:')) { const k = mode.slice(5); Object.assign(G.settings, { party: true, mini: k, mode: G.constructor.MINIS[k].mode }); G.party = [k]; }
    MIZAN.start(C.slice(k % 6, k % 6 + 4).slice(0, mode === 'giantroad' ? 2 : 4).map((char) => ({ char, bot: true, skill: 0.7 }))); MIZAN.skipIntro(); const m = G.match, t0 = G.time, from = G.events.length, S = new Map(), P = G.fighters.filter((f) => !f.enemy && !f.boss); let hits = 0, fly = 0, quiet = 0, gap = 0, last = G.time, wait = 0, all = 0, n = 0;
    const end = (f, q) => { S.delete(f); if (q.d >= 2.5 || q.up >= 1.3) fly++; };
    for (; n < 60 * max && !['roundEnd', 'results'].includes(m.state); n++) {
      G.frame(1 / 60, false); for (const f of P) { all++; if (!f.alive) wait++; }
      for (const f of G.fighters) { const q = S.get(f); if (!f.alive) { if (q) end(f, q); continue; } const h = Math.max(f.lastHitT || -9, f.lastSelfHitT || -9), c = f.center(), v = f.body.linvel(); if (!q && h > (f._lt || -9) && h >= t0) { f._lt = h; hits++; last = G.time; S.set(f, { t: G.time, x: c.x, y: c.y, z: c.z, d: 0, up: 0 }); } else if (q) { q.d = Math.max(q.d, Math.hypot(c.x - q.x, c.z - q.z)); q.up = Math.max(q.up, c.y - q.y); if (G.time - q.t > 0.3 && (Math.hypot(v.x, v.z) < 1.5 && Math.abs(v.y) < 1 || G.time - q.t > 3)) end(f, q); } }
      const g = G.time - last; if (g > 4) { quiet += 1 / 60; gap = Math.max(gap, g); }
    }
    const E = G.events.slice(from).filter((e) => e.type === 'eliminated'), R = m.result || {}; return { mode, map: G.arena.mapId, s: G.time - t0, hits, fly, outs: E.length, self: E.filter((e) => e.self || !e.by).length, quiet, gap, wait, all, late: n >= 60 * max ? 1 : 0, won: !!(m.winner || R.team !== undefined || R.winners || R.coop) };
  }, [mode, r + (+arg('seed', 1) - 1) * +arg('n', 2), +arg('max', 150)]).catch((e) => ({ mode, err: String(e).slice(0, 200) })); console.log(o.err ? '! ' + mode + ' ' + o.err : JSON.stringify(o));
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); if (bad.length) console.log('! errors', bad.slice(0, 3)); await browser.close(); srv.stop?.(); process.exit(0);
