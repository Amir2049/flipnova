// MIZAN: do the bots know how to play? Two against two in the arenas: side A against side B, places swapped every round, nothing staged.
//   node mizan/botiq.mjs [--a 0.8] [--b old:0.8] [--only ring,bull] [--rounds 4] [--lives 2] [--seed 1] [--port 5173] [--ref REV]
// a side = [old:]skill[:easy]. `old` = the brain of --ref (a git revision), written to out/ref/ai.js. One line an arena, then one line a side:
//   dmg = damage to the others, mate = damage to his own friend, hit% = punches that hurt somebody, still = share of the time he stands about, alone = falls nobody caused, all a bot and minute
import { execSync } from 'child_process'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT, OUT } from './lib.mjs';
const side = (s) => { const p = s.split(':'), old = p[0] === 'old'; if (old) p.shift(); return { old, skill: +(p[0] || 0.8), easy: +(p[1] || 0) }; };
const A = side(arg('a', '0.8')), B = side(arg('b', 'old:0.8')), rounds = +arg('rounds', 4), only = arg('only', 'ring,station,yard,pinball,bull,ship,factory,gran').split(',');
if (A.old || B.old) { fs.mkdirSync(`${OUT}/ref`, { recursive: true }); fs.writeFileSync(`${OUT}/ref/ai.js`, execSync(`git show ${arg('ref', 'bbdb390')}:mayhem/src/game/ai.js`, { cwd: ROOT }).toString().replace(/from '\.\//g, "from '../../src/game/").replace(/from '\.\.\/core/g, "from '../../src/core")); }
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 320, height: 180 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', 1)}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 }); await page.evaluate(() => { MIZAN.manual(true); return MIZAN.game.assets.all(); });
const T = [{ win: 0 }, { win: 0 }]; let draws = 0, len = 0, n = 0;
for (const id of only) {
  const r = await page.evaluate(async ([id, rounds, lives, S, S0]) => {
    const M = MIZAN, G = M.game, Old = S.some((s) => s.old) ? (await import('/out/ref/ai.js')).Bot : null, st = G.settings; st.party = false; st.mode = 'teambrawl'; st.lives = lives; st.roundsToWin = 99; st.twists = false; st.cards = false; st.moments = false; st.replays = false; st.weapons = true; G.forceStage = id;
    const C = [['titan', 'croco', 'robot', 'gallo'], ['yeti', 'hueso', 'buzo', 'pulpo'], ['cacto', 'hongo', 'faraon', 'calabaza'], ['relampago', 'titan', 'croco', 'yeti']], out = { win: [0, 0], draw: 0, len: [], s: [0, 1].map(() => ({ t: 0, dmg: 0, mate: 0, self: 0, punch: 0, land: 0, still: 0, alone: 0, lost: 0, mach: 0, traps: 0, arms: 0, armHits: 0, bombs: 0, bombHit: 0, throws: 0, sigs: 0 })) };
    for (let k = 0; k < rounds; k++) {
      const c = C[k >> 1 & 3], sw = k & 1, of = (f) => S[(f.team + sw) % 2]; M.start(c.map((char, i) => ({ bot: true, char, skill: S[(i % 2 + sw) % 2].skill, easy: S[(i % 2 + sw) % 2].easy })));
      G.fighters.forEach((f, i) => { const s = of(f); if (s.old) { const b = new Old(f, G, s.skill, i); b.easy = s.easy; G.bots.set(f, b); } const hit = f.takeHit.bind(f), me = out.s[(f.team + sw) % 2]; f.takeHit = (d, v, a, cause, o) => { const hp = f.hp; hit(d, v, a, cause, o); const q = hp - f.hp; if (!(q > 0)) return; if (cause === 'machine') me.mach += q; if (!a) return; const by = out.s[(a.team + sw) % 2]; const cu = by.cause ||= {}; if (a.team !== f.team || a === f) cu[(a === f ? 'SELF ' : '') + cause] = (cu[(a === f ? 'SELF ' : '') + cause] || 0) + q; if (a === f) by.self += q; else if (a.team === f.team) by.mate += q; else { by.dmg += q; if (cause === 'punch') by.land++; if (cause === 'blast') by.bombHit++; } }; });
      M.skipIntro(); M.clearLogs(); const t0 = G.time; let i = 0; while (!['roundEnd', 'matchEnd', 'results'].includes(G.match.state) && i++ < 60 * 150) { if (S0) G.simStep(1 / 60); else G.frame(1 / 60, false); for (const f of G.fighters) { if (!f.alive) continue; const q = out.s[(f.team + sw) % 2]; q.t += 1 / 60; const v = f.body.linvel(); if (f.state === 'normal' && !f.sig.phase && Math.hypot(v.x, v.z) < 0.4 && !(f.punchSteps > 0) && !f.swing) q.still += 1 / 60; } }
      out.len.push(+(G.time - t0).toFixed(0)); const w = G.match.result?.team; if (w === undefined) out.draw++; else out.win[(w + sw) % 2]++;
      for (const e of G.events) if (e.type === 'eliminated') { const f = G.fighters.find((x) => x.name === e.who); if (!f) continue; const q = out.s[(f.team + sw) % 2]; q.lost++; if (!e.by) q.alone++; }
      for (const f of G.fighters) { const q = out.s[(f.team + sw) % 2], z = f.stats; q.punch += z.punches; q.bombs += z.bombs; q.throws += z.throws; q.sigs += z.sigs; q.arms += z.arms; q.armHits += z.armHits; q.traps += z.traps || 0; }
    } return out;
  }, [id, rounds, +arg('lives', 2), [A, B], arg("draw", "0") !== "1"]);
  for (const j of [0, 1]) { T[j].win += r.win[j]; { const c = T[j].cause ||= {}, d = r.s[j].cause || {}; for (const k in d) c[k] = (c[k] || 0) + d[k]; delete r.s[j].cause; } for (const k in r.s[j]) T[j][k] = (T[j][k] || 0) + r.s[j][k]; } draws += r.draw; n += rounds; len += r.len.reduce((a, b) => a + b, 0);
  console.log(id.padEnd(8), `A ${r.win[0]} : ${r.win[1]} B  level ${r.draw}  len ${r.len.join(' ')}`);
}
console.log(`ALL      A ${T[0].win} : ${T[1].win} B  level ${draws}  mean length ${(len / n).toFixed(0)} s`);
T.forEach((q, j) => { const m = q.t / 60, p = (k, d = 1) => (q[k] / m).toFixed(d); console.log('AB'[j], arg('ab'[j], j ? 'old:0.8' : '0.8').padEnd(8), `dmg ${p('dmg', 0)} mate ${p('mate', 0)} self ${p('self', 0)} | punches ${p('punch')} hit ${(100 * q.land / (q.punch || 1)).toFixed(0)}% | still ${(100 * q.still / q.t).toFixed(0)}% | lost ${p('lost', 2)} alone ${p('alone', 2)} | bombs ${p('bombs')} hit ${p('bombHit')} | arms ${p('arms')}/${p('armHits')} throws ${p('throws')} sigs ${p('sigs')} | machine: used ${p('traps')} took ${p('mach', 0)}\n   hurt them with: ${Object.entries(q.cause).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / m).toFixed(0)).join(', ')}`); });
console.log('errors', logs.filter((l) => /\[error\]|pageerror/i.test(l)).slice(0, 3)); await browser.close(); srv.stop(); process.exit(0);
