// MIZAN: how much of a fight is bodies flying? Bots, normal rules; every blow is followed until the body has come to rest.
//   node mizan/laughs.mjs [--s 45] [--seed 1] [--kits 1] [--step 0..4] [--slap 0] [--mode elimination] [--port 5195] > a.txt      then: --sum a.txt b.txt
// flight = a body carried 2.5 m or more, or 1.3 m up, by a blow. double = two or more people flying from blows less than 0.4 s apart. limp = share of the time somebody lies or flies limp.
import fs from 'fs'; import { ensureServer, launch, arg } from './lib.mjs';
if (process.argv[2] === '--sum') {
  const R = { n: 0, min: 0, limp: 0, dbl: 0, bombs: 0, own: 0, bump: 0, burst: 0, tnt: 0, turn: 0, airT: 0, how: {} }; for (const f of process.argv.slice(3)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { if (l[0] === '!') console.log(l); if (l[0] !== '{') continue; const r = JSON.parse(l); R.n++; for (const k of ['min', 'limp', 'dbl', 'bombs', 'own', 'bump', 'burst', 'tnt', 'turn', 'airT']) R[k] += r[k] || 0; for (const [h, d, up] of r.fl) (R.how[h] ||= []).push([d, up]); }
  const all = Object.values(R.how).flat(), big = (L) => L.filter(([d, u]) => d >= 2.5 || u >= 1.3), med = (L, i) => (L.length ? [...L.map((x) => x[i])].sort((a, b) => a - b)[L.length >> 1].toFixed(1) : '-');
  console.log(`rounds ${R.n}, ${R.min.toFixed(1)} min | a minute: blows ${(all.length / R.min).toFixed(1)}  FLIGHTS ${(big(all).length / R.min).toFixed(1)}  doubles ${(R.dbl / R.min).toFixed(1)}  bombs thrown ${(R.bombs / R.min).toFixed(1)} | half the flights go ${med(big(all), 0)} m and ${med(big(all), 1)} m up | limp ${(100 * R.limp / R.min).toFixed(0)}% | flew from his own bomb ${(R.own / R.min).toFixed(2)}\n  a minute: heads bumped ${(R.bump / R.min).toFixed(1)}  TNT ${(R.tnt / R.min).toFixed(2)}  came apart ${(R.burst / R.min).toFixed(2)} | turns a second of air ${(R.turn / (R.airT || 1)).toFixed(2)}`);
  for (const [h, L] of Object.entries(R.how).sort((a, b) => b[1].length - a[1].length)) console.log(h.padEnd(16), `${(L.length / R.min).toFixed(1)} a min`.padStart(12), `  half go ${med(L, 0)} m, ${med(L, 1)} m up`, `  flights ${Math.round(100 * big(L).length / L.length)}%`); process.exit(0);
}
const t0 = Date.now(), srv = await ensureServer(+arg('port', 5195)), { browser, page, logs } = await launch({ width: 320, height: 180 }); await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', 1)}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); await page.evaluate(() => { MIZAN.manual(true); return MIZAN.game.assets.all(); });
const ALL = ['titan', 'relampago', 'cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza'], A = ['ring', 'station', 'yard', 'pinball', 'bull', 'ship', 'factory', 'gran'];
for (let r = 0; Date.now() - t0 < +arg('s', 45) * 1000; r++) {
  const s = +arg('seed', 1) * 5 + r * 4, team = [0, 1, 2, 3].map((i) => ALL[(s + i * 3) % 13]);
  const o = await page.evaluate(([team, stage, mode, kits, step, slap]) => {
    const M = MIZAN, G = M.game; Object.assign(G.settings, { party: false, mode, lives: 2, roundsToWin: 99, replays: false, twists: false, cards: false, moments: true, kits: !!kits, step, slapstick: !!slap }); G.forceStage = step > 1 ? stage : null; M.start(team.map((char) => ({ bot: true, char, skill: 0.7 }))); M.skipIntro?.(); M.clearLogs(); const t0 = G.time, fl = [], S = new Map(); let n = 0, limp = 0, dbl = 0, own = 0, last = [-9, null];
    const end = (f, q) => { S.delete(f); fl.push([q.how, +q.d.toFixed(2), +q.up.toFixed(2)]); if (q.d >= 2.5 || q.up >= 1.3) { if (q.t - last[0] < 0.4 && last[1] !== f) dbl++; last = [q.t, f]; if (q.own) own++; } };
    const ev = { bump: 0, burst: 0, tnt: 0 }, seen = new Set(); let turn = 0, airT = 0, e0 = G.events.length;
    while (!['roundEnd', 'results'].includes(G.match.state) && n++ < 60 * 150) {
      G.frame(1 / 60, false); let any = false;
      for (const f of G.fighters) {
        if (f.os && f.state === 'ko' && f.alive && !f.heldBy && !(f.os.footing > 0)) { turn += Math.hypot(...f.os.avel) / 60 / 6.2832; airT += 1 / 60; }
        const q = S.get(f); if (!f.alive) { if (q) end(f, q); continue; } const c = f.center(), v = f.body.linvel(); if (f.state === 'ko') any = true;
        const hit = Math.max(f.lastHitT || -9, f.lastSelfHitT || -9);
        if (!q && hit > (f._lt || -9)) { f._lt = hit; const self = f.lastSelfHitT === hit; S.set(f, { t: G.time, x: c.x, y: c.y, z: c.z, d: 0, up: 0, own: self, how: self ? 'own bomb' : (/punch|shot|crow/.test(f.lastHow) && f.lastKit) || f.lastHow }); }
        else if (q) { q.d = Math.max(q.d, Math.hypot(c.x - q.x, c.z - q.z)); q.up = Math.max(q.up, c.y - q.y); if (G.time - q.t > 0.3 && (Math.hypot(v.x, v.z) < 1.5 && Math.abs(v.y) < 1 || (f.state !== 'ko' && f.grounded) || G.time - q.t > 3)) end(f, q); }
      }
      if (any) limp++;
    }
    for (const e of G.events.slice(e0)) if (e.type in ev) ev[e.type]++;
    return { turn, airT, ...ev, min: (G.time - t0) / 60, limp: limp / 3600, dbl, own, bombs: G.fighters.reduce((a, f) => a + (f.stats.bombs || 0), 0), fl };
  }, [team, arg('stage', A[(r + +arg('seed', 1)) % 8]), arg('mode', 'elimination'), +arg('kits', 1), +arg('step', 4), +arg('slap', 1)]);
  console.log(JSON.stringify(o));
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); if (bad.length) console.log('! errors', bad.slice(0, 3)); await browser.close(); srv.stop?.(); process.exit(0);
