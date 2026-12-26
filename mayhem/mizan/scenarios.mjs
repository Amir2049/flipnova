// MIZAN scenario tests: scripted, deterministic situations in the REAL game (physics + rules), pass/fail.
//   node mizan/scenarios.mjs [--only ring_climb,bomb_blast] [--shots 1]
// Each scenario starts a fresh 2-player match driven through virtual inputs (no bots unless stated).
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/scenarios')); fs.mkdirSync(out, { recursive: true });
const only = arg('only', '') ? arg('only', '').split(',') : null;
const shots = arg('shots', '1') === '1';

// Each scenario runs inside the page. `S` = helpers defined in setup().
const SCENARIOS = {
  ledge_catch: `
    // walk off the front rim: the hands catch it, nobody presses anything -> he slips and is out; JUMP -> back on top
    const R = {}; for (const how of ['nothing', 'jump', 'stick']) {
      S.fresh(); S.place(1, 6, -3); S.place(0, 0, 8.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (S.f(0).state !== 'ledge' && n++ < 180) S.run(1 / 60); MIZAN.input('v0', {}); const got = S.f(0).state === 'ledge';
      S.run(0.3); if (how === 'jump') S.hold(0, { jump: true }, 0.1); if (how === 'stick') S.hold(0, { mz: -1 }, 0.7); S.run(how === 'nothing' ? 5 : 1.2); const e = S.events().map((x) => x.type);
      R[how] = [got, S.f(0).lives, S.f(0).state, S.pos(0)[1], e.filter((t) => t.startsWith('ledge')).join('+')]; }
    return { ok: R.nothing[0] && R.nothing[1] === 1 && R.nothing[4].includes('ledge_off') && ['jump', 'stick'].every((k) => R[k][0] && R[k][1] === 2 && R[k][2] === 'normal' && R[k][3] > 0.4 && R[k][3] < 1), detail: JSON.stringify(R) };`,
  ledge_all: `
    // every fighter hangs facing the land with both hands on the rim, and climbs back
    S.fresh(); const bad = [], V = S.f(0).center().constructor; for (const c of ['titan', 'relampago', 'cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza']) {
      S.fresh({ chars: [c, 'titan'] }); S.place(1, 6, -3); S.place(0, 0, 8.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (S.f(0).state !== 'ledge' && n++ < 180) S.run(1 / 60); MIZAN.input('v0', {}); const f = S.f(0), E = f.edge; if (!E) { bad.push(c + ' no catch'); continue; }
      S.run(0.6); f.model.updateMatrixWorld(true); const d = f.model.getWorldDirection(new V()), far = Math.max(...['L', 'R'].map((s) => { const p = f.model.getObjectByName('hand' + s).getWorldPosition(new V()); return Math.hypot((p.x - E.x) * E.nx + (p.z - E.z) * E.nz, p.y - 0.05); }));
      if (d.x * E.nx + d.z * E.nz > -0.9) bad.push(c + ' faces away'); if (far > 0.2) bad.push(c + ' hand ' + far.toFixed(2) + ' m off the rim'); S.hold(0, { jump: true }, 0.1); S.run(0.9); if (S.f(0).state !== 'normal' || S.pos(0)[1] < 0.4) bad.push(c + ' did not get up'); }
    return { ok: !bad.length, detail: bad.join(', ') || 'all 13' };`,
  ledge_fingers: `
    // the other one punches the fingers: two punches and he drops, and the knock-out is his. A jump on them: one is enough
    const R = {}; for (const how of ['punch', 'stomp']) {
      S.fresh(); S.place(1, 0, 8.05, 0); S.place(0, 0.9, 8.3, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (S.f(0).state !== 'ledge' && n++ < 180) S.run(1 / 60); MIZAN.input('v0', {}); const E = S.f(0).edge; if (!E) { R[how] = ['no catch']; continue; }
      const x = E.x - E.nx * 0.75, z = E.z - E.nz * 0.75; MIZAN.place(1, x, z, Math.atan2(E.nx, E.nz)); let hits = 0, t = 0;
      if (how === 'punch') while (S.f(0).state === 'ledge' && t < 3) { S.hold(1, { punch: true }, 0.05); S.run(0.45); t += 0.5; }
      else { const f = S.f(1); f.body.setTranslation({ x: E.x - E.nx * 0.3, y: 1.9, z: E.z - E.nz * 0.3 }, true); f.body.setLinvel({ x: 0, y: -2, z: 0 }, true); S.run(1); }
      const ev = S.events(), hit = ev.filter((e) => e.type === (how === 'punch' ? 'ledge_fingers' : 'ledge_stomp')).length; S.run(2.5); const out = S.events().find((e) => e.type === 'eliminated'); R[how] = [hit, out?.who, out?.by, out?.how]; }
    return { ok: R.punch[0] >= 2 && R.stomp[0] === 1 && [R.punch, R.stomp].every((r) => r[1] && r[2]), detail: JSON.stringify(R) };`,
  ledge_yank: `
    // PUNCH while hanging pulls down whoever stands over you: he goes over, you come up
    S.fresh(); S.place(1, -4, 5.6); S.place(0, 0, 8.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (S.f(0).state !== 'ledge' && n++ < 180) S.run(1 / 60); MIZAN.input('v0', {}); const E = S.f(0).edge; if (!E) return { ok: false, detail: 'no catch' };
    MIZAN.place(1, E.x - E.nx * 0.8, E.z - E.nz * 0.8, Math.atan2(E.nx, E.nz)); S.run(0.15); S.hold(0, { punch: true }, 0.1); S.run(3); const out = S.events().find((e) => e.type === 'eliminated'), y = S.pos(0)[1];
    return { ok: !!S.events().find((e) => e.type === 'ledge_yank') && !!out && S.f(1).lives === 1 && S.f(0).lives === 2 && y > 0.4, detail: 'pulled ' + out?.who + ' by ' + out?.by + '; the hanger is at y ' + y + ', state ' + S.f(0).state };`,
  ledge_asleep: `
    // a knocked-out body catches nothing, and the fourth fall of one life is the last
    S.fresh(); S.place(1, 6, -3); S.place(0, 0, 8.5, 0); S.f(0).takeHit(50, { x: 0, y: 2.5, z: 5 }, S.f(1), 'punch', { ko: 1.5 }); S.run(3); const a = S.events().some((e) => e.type === 'ledge_grab'), la = S.f(0).lives;
    S.fresh({ lives: 3 }); S.place(1, 6, -3); let c = 0; for (let i = 0; i < 4; i++) { S.place(0, 0, 8.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (S.f(0).state !== 'ledge' && S.f(0).alive && n++ < 200) S.run(1 / 60); MIZAN.input('v0', {}); if (S.f(0).state !== 'ledge') break; c++; S.run(0.2); S.hold(0, { jump: true }, 0.1); S.run(1); if (S.f(0).state !== 'normal') { c = -9; break; } }
    return { ok: !a && la === 1 && c === 3, detail: 'asleep: caught ' + a + ', lives ' + la + '; catches in one life ' + c };`,
  // ---- COLOSSUS (colossus.js, colossusFx.js)
  colossus_chip: `
    // real punches knock clay off; running over it makes you bigger, the drawn body too
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(1, 3, 6, -1.57); S.place(0, 2.2, 6, 1.57); const s0 = a.anim.model.scale.y;
    for (let i = 0; i < 6 && a.stats.chips < 4; i++) { const p = S.pos(1); S.place(0, p[0] - 0.75, p[2], 1.57); S.hold(0, { punch: true }, 0.05); S.run(0.4); } const lost = a.stats.chips, fl = R.lumps.length; let n = 0;
    while (R.n(a) < 12 && n++ < 12) { const L = R.lumps.filter((l) => l.landed)[0]; if (!L) { S.run(0.3); continue; } S.walkTo(0, L.x, L.z, 1.5); } S.run(1);
    return { ok: lost >= 2 && R.n(a) >= 12 && a.effects.mod('size') > 1.05 && a.anim.model.scale.y / s0 > 1.04, detail: 'he lost ' + lost + ', lying ' + fl + '; I have ' + R.n(a) + ', size ' + a.effects.mod('size').toFixed(2) + ', drawn ' + (a.anim.model.scale.y / s0).toFixed(2) };`,
  colossus_rise: `
    // twenty lumps: he grows (nothing touches him), roars everyone away, is drawn twice the size and cannot be carried
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, 4.2, 6, -1.57); R.clay.get(a).own = 20; S.run(0.1); const rising = R.rising?.f === a, c0 = R.n(a); a.takeHit(300, { x: 3, y: 1, z: 0 }, b, 'punch', {}); S.run(0.6); const safe = R.n(a) === c0;
    const x0 = S.pos(1)[0]; S.run(0.85); const big = a.colossus; S.run(0.6); const far = S.pos(1)[0] - x0; S.run(0.8); S.place(0, 0, 6, 0); S.place(1, 0.9, 6, -1.57); S.hold(1, { grab: true }, 0.1); S.run(0.5); const held = b.holding?.ent === a;
    return { ok: rising && safe && big && far > 1 && !held && a.anim.model.scale.y > 1.8, detail: 'rising ' + rising + ', safe ' + safe + ', colossus ' + big + ', the other one flew ' + far.toFixed(1) + ' m, carried ' + held + ', drawn ' + a.anim.model.scale.y.toFixed(2) };`,
  colossus_topple: `
    // hits take a colossus apart; under the line he falls over, small again, and his clay is for everybody
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, 6, 6, -1.57); R.clay.get(a).own = 20; S.run(1.6); if (!a.colossus) return { ok: false, detail: 'no colossus' }; b.sig.cd = 5;
    let hits = 0; while (a.colossus && hits < 60) { a.takeHit(150, { x: 0.5, y: 0.5, z: 0 }, b, 'punch', {}); hits++; S.run(0.15); } S.run(0.2); const down = a.state !== 'normal', left = R.n(a), free = R.lumps.length; S.run(2);
    return { ok: !a.colossus && hits >= 5 && down && left === 8 && free >= 6 && b.stats.toppled === 1 && b.sig.cd <= 0 && a.anim.model.scale.y < 1.5, detail: hits + ' hits of 150; lying ' + down + ', he keeps ' + left + ', on the floor ' + free + '; slayer ' + b.stats.toppled + '; drawn ' + a.anim.model.scale.y.toFixed(2) };`,
  feast_bite: `
    // over the edge and he is eaten; the bite goes to whoever hit him last; then he is spat back out, onto the mark
    const R = {}; for (const st of ['cake', 'moon']) {
      S.fresh({ mode: 'feast', stage: st }); const G = MIZAN.game, r = G.match.rules, a = S.f(0), b = S.f(1); r.nextOpen = 99; a.gripN = 99; S.place(1, -2, 0); const x = r.rimAt(Math.PI / 2); S.place(0, x + 0.5, 0); a.lastHitBy = b; a.lastHitT = G.time; let n = 0; while (a.alive && n++ < 240) S.run(1 / 60); const bites = r.bites.get(b), t0 = G.time; const M = r.aims.get(a); if (M) { M.x = 1.5; M.z = 0.5; }
      const bot = a.isBot; n = 0; while (!a.alive && n++ < 240) { const m = r.aims.get(a); if (m) { m.x = 1.5; m.z = 0.5; } S.run(1 / 60); } const back = G.time - t0; n = 0; S.run(0.3); while (!a.grounded && n++ < 180) S.run(1 / 60); const p = S.pos(0); R[st] = [bites, +back.toFixed(2), +Math.hypot(p[0] - 1.5, p[2] - 0.5).toFixed(2), a.stats.eaten]; }
    return { ok: ['cake', 'moon'].every((k) => R[k][0] === 1 && R[k][1] > 1.9 && R[k][1] < 2.6 && R[k][2] < 1.6 && R[k][3] === 1), detail: JSON.stringify(R) + ' [bites, away s, metres from the mark, eaten]' };`,
  feast_wide: `
    // he opens wide: whoever stands in his breath is drawn in, and it counts double
    S.fresh({ mode: 'feast', stage: 'cake' }); const G = MIZAN.game, r = G.match.rules, a = S.f(0), b = S.f(1); r.nextOpen = 0; S.place(0, 0, 0.6); S.place(1, 0.8, 0.9); S.run(3); const M = r.B.mouth, wide = r.B.mode === 'wide' && !!M; if (!wide) return { ok: false, detail: 'he is ' + r.B.mode };
    const L = Math.hypot(M.x, M.z); S.place(0, M.x * (L - 2.2) / L, M.z * (L - 2.2) / L); S.run(0.2); const p0 = S.pos(0); a.lastHitBy = b; a.lastHitT = G.time; let n = 0; while (a.alive && n++ < 360) { a.lastHitBy = b; a.lastHitT = G.time; S.run(1 / 60); }
    return { ok: !a.alive && r.bites.get(b) === 2, detail: 'eaten ' + !a.alive + ' after ' + (n / 60).toFixed(1) + ' s in his breath, bites ' + r.bites.get(b) + ', mouth at z ' + M.z.toFixed(1) };`,
  feast_run: `
    // and whoever runs from him gets away
    S.fresh({ mode: 'feast', stage: 'cake' }); const G = MIZAN.game, r = G.match.rules, a = S.f(0); r.nextOpen = 0; S.place(0, 0, 0.6); S.place(1, 0.8, 0.9); S.run(3); const M = r.B.mouth, L = Math.hypot(M.x, M.z); S.place(0, M.x * (L - 2.2) / L, M.z * (L - 2.2) / L); S.hold(0, { mx: -M.x / L, mz: -M.z / L }, 0.9); const p = S.pos(0), d = Math.hypot(p[0] - M.x, p[2] - M.z), E = S.events().filter((e) => /mode_|elim|ledge/.test(e.type)).map((e) => e.type).join();
    return { ok: a.alive && d > 4, detail: 'after 0.9 s of running he is ' + d.toFixed(1) + ' m from the mouth, ' + a.state + ' at ' + p + ' ' + E };`,
  feast_nip: `
    // hanging by the fingers: he comes, looks, and snaps; climb at once and you are safe
    const R = {}; for (const how of ['nothing', 'jump']) { S.fresh({ mode: 'feast', stage: 'cake' }); const G = MIZAN.game, r = G.match.rules, a = S.f(0); r.nextOpen = 99; S.place(1, -2, 0); S.place(0, 0, r.rimAt(0) - 0.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (a.state !== 'ledge' && a.alive && n++ < 240) S.run(1 / 60); MIZAN.input('v0', {}); const got = a.state === 'ledge'; S.run(0.4); if (how === 'jump') S.hold(0, { jump: true }, 0.1); S.run(4.5); const E = S.events().map((e) => e.type); R[how] = [got, E.includes('mode_stare'), E.includes('mode_nip'), a.stats.eaten || 0]; }
    return { ok: R.nothing[0] && R.nothing[1] && R.nothing[2] && R.nothing[3] === 1 && R.jump[0] && !R.jump[2] && !R.jump[3], detail: JSON.stringify(R) + ' [hung, he looked, he snapped, eaten]' };`,
  feast_giant: `
    // twenty lumps: a giant for twelve seconds, then small again, and the round goes on
    S.fresh({ mode: 'feast', stage: 'cake' }); const G = MIZAN.game, r = G.match.rules, a = S.f(0); r.nextOpen = 99; S.place(0, 0, 0.8); S.place(1, -5, 0); S.f(1).invuln = 60; r.clay.get(a).own = 24; S.run(1.6); const big = !!a.colossus, t0 = G.time; let n = 0; while (a.colossus && n++ < 1200) S.run(1 / 60);
    const t = G.time - t0; S.run(0.5); return { ok: big && !a.colossus && t > 10 && t < 13 && G.match.state === 'fight' && a.anim.sizeK < 1.5, detail: 'giant ' + big + ' for ' + t.toFixed(1) + ' s; then ' + G.match.state + ', clay ' + r.n(a) };`,
  feast_win: `
    // the seventh bite is the last
    S.fresh({ mode: 'feast', stage: 'cake' }); const G = MIZAN.game, r = G.match.rules, a = S.f(0), b = S.f(1); r.nextOpen = 99; r.bites.set(b, 6); a.gripN = 99; S.place(1, -2, 0); S.place(0, r.rimAt(Math.PI / 2) + 0.5, 0); a.lastHitBy = b; a.lastHitT = G.time; S.run(1.2);
    return { ok: G.match.state === 'roundEnd' && G.match.winner === b && G.match.result.how === 'feast', detail: G.match.state + ', won by ' + G.match.winner?.name + ' (' + G.match.result?.how + ')' };`,
  // ---- BE THE BEAST (bebeast.js)
  beast_turn: `
    // whoever's turn it is leaps in by himself, is gone from the island, and comes back when the turn is over
    S.fresh({ mode: 'bebeast', stage: 'cake' }); const G = MIZAN.game, R = G.match.rules; S.run(0.1); const r = R.rider, o = S.f(0) === r ? S.f(1) : S.f(0); S.run(3); const E = S.events().map((e) => e.type), inside = !r.alive && R.phase === 'play' && o.alive; o.invuln = 99;
    R.t = R.T; let n = 0; while (!(R.rider === o && R.phase === 'play') && n++ < 400) S.run(1 / 60); S.run(1.2); return { ok: inside && E.includes('mode_leap') && E.includes('mode_go') && R.rider === o && r.alive && !o.alive, detail: 'inside ' + inside + ', then the other one rides ' + (R.rider === o) + ', the first is back ' + r.alive };`,
  beast_bite: `
    // hold PUNCH, let go: whoever stands on the stripe is eaten; whoever steps aside is not, the chin is stuck, and a fist on it is a tooth and a point
    S.fresh({ mode: 'bebeast', stage: 'cake' }); const G = MIZAN.game, R = G.match.rules; S.run(0.1); const r = R.rider, o = S.f(0) === r ? S.f(1) : S.f(0), i = o === S.f(0) ? 0 : 1; S.run(3); R.B.a = Math.PI; R.B.cool = 99; o.invuln = 0; const z = -R.rimAt(Math.PI); S.place(i, 0, z + 2.5, 0); S.run(0.1); S.hold(1 - i, { punch: true }, 0.6); S.run(0.6); const ate = R.pts.get(r);
    let n = 0; while (!(o.alive && o.grounded && R.B.mode === 'prowl') && n++ < 400) S.run(1 / 60); o.invuln = 0; S.place(i, 2.6, z + 3, 0); S.run(0.1); S.hold(1 - i, { punch: true }, 0.6); n = 0; while (R.B.mode !== 'stuck' && n++ < 60) S.run(1 / 60); const stuck = R.B.mode === 'stuck', safe = R.pts.get(r) === 1; const h = R.headAt(); S.place(i, h.x + 1.8, h.z, -1.57); S.hold(i, { punch: true }, 0.05); S.run(0.4);
    return { ok: ate === 1 && stuck && safe && R.teeth.get(o) === 1 && R.pts.get(o) === 1 && !r.alive, detail: 'ate ' + ate + ', the second bite missed ' + safe + ' and stuck ' + stuck + ', teeth ' + R.teeth.get(o) };`,
  beast_tricks: `
    // the six tricks: each finds whoever stands still, and each has its warning first
    const out = {}; for (const [st, d, off] of [['cake', 3, 0], ['volcano', 3, 0], ['jelly', 3, 0], ['ice', 2, 0], ['moon', 4, 0], ['desert', 4, 0]]) {
      S.fresh({ mode: 'bebeast', stage: st }); const G = MIZAN.game, R = G.match.rules; S.run(0.1); const r = R.rider, o = S.f(0) === r ? S.f(1) : S.f(0), i = o === S.f(0) ? 0 : 1; S.run(3.2); R.B.a = Math.PI; R.B.cool = 0; o.invuln = 0; o.gripN = 99; const q = R.biteAt(d); S.place(i, q.x, q.z, st === 'jelly' ? Math.PI : 0); const hp = o.hp; S.run(0.1); const p0 = S.pos(i); S.hold(1 - i, { grab: true }, 0.1); S.run(R.K.tell + R.K.t + 0.3); const E = S.events().map((e) => e.type), p = S.pos(i);
      out[st] = [R.K.name, E.includes('mode_tell') && E.includes('mode_trick'), R.pts.get(r) > 0 ? 'eaten' : o.dazed || o.state === 'ko' || E.includes('mode_dazed') ? 'dazed' : o.hp < hp ? 'hurt' : Math.hypot(p[0] - p0[0], p[2] - p0[2]) > 0.8 ? 'moved' : 'nothing']; }
    return { ok: Object.values(out).every((x) => x[1] && x[2] !== 'nothing'), detail: JSON.stringify(out) };`,
  raise_feed: `
    // clay is carried to your egg; it hatches; a fist gets some out of somebody else's
    S.fresh({ mode: 'raise', stage: 'cake' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1), N = R.nests.get(a), P = G.colo.feast.pets.get(a); S.place(1, 0, 0, 0); S.place(0, 0.8, 0.8, 0); R.fed.set(a, 0); R.clay.get(a).own = 15; S.run(0.2); const egg = P.egg.visible; S.place(0, N.x, N.z, 0); S.run(2); const fed = R.fed.get(a), born = P.born && !P.egg.visible;
    S.place(0, 0, 0, 0); const l = Math.hypot(N.ox, N.oz), k = 1.5; S.place(1, N.ox - N.ox / l * k, N.oz - N.oz / l * k, Math.atan2(N.ox, N.oz)); S.run(0.1); S.hold(1, { punch: true }, 0.05); S.run(0.6);
    return { ok: egg && fed >= 7 && born && R.fed.get(a) === fed - 2, detail: 'egg first ' + egg + ', fed ' + fed + ', hatched ' + born + ', after a fist ' + R.fed.get(a) };`,
  raise_ride: `
    // the bell: everybody on his own animal; PUNCH bites clay off whoever is in front; the biggest wins on time
    S.fresh({ mode: 'raise', stage: 'ice' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.run(0.1); R.fed.set(a, 14); R.fed.set(b, 10); R.t = 41.9; let n = 0; while (R.phase !== 'fight' && n++ < 400) S.run(1 / 60); const up = [a, b].every((f) => f.alive && G.colo.feast.pets.get(f).out), sat = a.model.position.y; S.run(0.3); a.invuln = b.invuln = 0;
    S.place(0, 0, -1, 0); S.place(1, 0, 1, Math.PI); S.run(0.1); const m = R.n(b); S.hold(0, { punch: true }, 0.05); S.run(0.4); const bit = m - R.n(b); R.t = 29.9; S.run(0.4);
    return { ok: up && sat > 0.5 && bit >= 2 && G.match.state === 'roundEnd' && G.match.winner === a, detail: 'mounted ' + up + ' at ' + sat.toFixed(2) + ' m, bit off ' + bit + ', won by ' + G.match.winner?.name };`,
  wishes_six: `
    // each beast pays for what he wants, in the real worlds
    const out = {}; const go = (st) => { S.fresh({ mode: 'wishes', stage: st }); S.run(0.1); const R = MIZAN.game.match.rules; S.place(1, 3, -1, 0); return R; }, a = () => S.f(0), wait = (f, k = 600) => { let n = 0; while (!f() && n++ < k) S.run(1 / 60); return n < k; };
    { const R = go('ice'); wait(() => R.things.some((o) => o.lies)); for (let i = 0; i < 40 && R.load(a()) < 1; i++) { const o = R.things.find((q) => q.lies && !q.on); if (o) S.place(0, o.x, o.z, 0); S.run(0.1); } out.fish = R.load(a()) > 0; }
    { const R = go('jelly'); for (let i = 0; i < 40 && R.lamp.on !== a(); i++) { S.place(0, R.lamp.x, R.lamp.z, 0); S.run(0.1); } S.run(2.2); out.lamp = R.lamp.on === a() && R.pts.get(a()) >= 2; }
    { const R = go('moon'); for (let i = 0; i < 25; i++) { S.place(1, R.spotL.x > 0 ? -4 : 4, 0, 0); S.place(0, R.spotL.x, R.spotL.z, 0); S.run(0.1); } out.dance = R.pts.get(a()) >= 2; }
    { const R = go('desert'); wait(() => R.things.length > 1); for (let i = 0; i < 40 && !R.pts.get(a()); i++) { const o = R.things[0]; if (o) S.place(0, o.x, o.z, 0); S.run(0.05); } out.flies = R.pts.get(a()) > 0; }
    { const R = go('cake'); R.wanted = S.f(1); const b = S.f(1); b.lastHitBy = a(); b.lastHitT = MIZAN.game.time; S.place(1, 0, 30, 0); wait(() => !b.alive, 300); S.run(0.2); out.face = R.pts.get(a()); }
    { const R = go('volcano'); const b = S.f(1); b.lastHitBy = a(); b.lastHitT = MIZAN.game.time; S.place(1, 0, 30, 0); wait(() => !b.alive, 300); S.run(0.2); out.people = R.pts.get(a()); }
    return { ok: out.fish && out.lamp && out.dance && out.flies && out.face === 3 && out.people === 1, detail: JSON.stringify(out) };`,
  colossus_stand: `
    // nobody brings him down: the round is his
    S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0); S.place(0, 3, 6, 0); S.place(1, -5, 5, 0); R.clay.get(a).own = 22; S.run(1.4); const t0 = G.time; let n = 0; while (G.match.state === 'fight' && n++ < 1200) S.run(1 / 60);
    return { ok: G.match.state === 'roundEnd' && G.match.winner === a && Math.abs(G.time - t0 - 14.9) < 0.6, detail: 'won by ' + G.match.winner?.name + ' (' + G.match.result?.how + ') after ' + (G.time - t0).toFixed(1) + ' s' };`,
  colossus_last: `
    // time is up: the biggest makes a last stand, and whoever brings him down takes the round
    S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, -5, 5, 0); R.clay.get(a).own = 14; R.clock = 89.9; S.run(0.3); const up = R.rising?.f === a && R.final; S.run(1.4); let hits = 0; while (G.match.state === 'fight' && hits < 60) { a.takeHit(150, { x: 0.5, y: 0.5, z: 0 }, b, 'punch', {}); hits++; S.run(0.1); }
    return { ok: up && G.match.winner === b && G.match.result?.how === 'slayer', detail: 'last stand ' + up + ', won by ' + G.match.winner?.name + ' (' + G.match.result?.how + ') with ' + hits + ' hits' };`,
  colossus_fall: `
    // over the edge: half of it splashes back onto the island, and he is back in two seconds
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0); a.gripN = 99; S.place(1, 6, -3); R.clay.get(a).own = 16; S.run(0.1); S.place(0, 0, 8.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (a.alive && n++ < 400) S.run(1 / 60); MIZAN.input('v0', {}); const kept = R.n(a), t0 = MIZAN.game.time; S.run(1.7); const ashore = R.lumps.filter((l) => l.landed && l.y > 0).length; n = 0; while (!a.alive && n++ < 400) S.run(1 / 60);
    return { ok: kept === 8 && ashore >= 6 && Math.abs(MIZAN.game.time - t0 - 2) < 0.2, detail: 'kept ' + kept + ' of 16, on the island again ' + ashore + ', back after ' + (MIZAN.game.time - t0).toFixed(1) + ' s' };`,
  road_front: `
    // the cactus: a fist from the front comes back at you, a bomb does not care
    S.road(2); const R = MIZAN.game.match.rules, B = R.boss, a = S.f(0), n0 = R.n(B); const c = B.center(), y = B.yaw; S.place(0, c.x + Math.sin(y) * 1.5, c.z + Math.cos(y) * 1.5, y + Math.PI); B.stun = 3; const hp = a.hp, m0 = R.n(a); B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'punch', {}); const front = R.n(B); S.run(0.3); const back = R.n(a) < m0 || a.hp < hp || a.state !== 'normal'; B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'blast', {}); S.run(0.1);
    return { ok: B.colossus && B.team !== a.team && front === n0 && back && R.n(B) < n0, detail: 'clay ' + n0 + ' -> front ' + front + ' -> bomb ' + R.n(B) + ', it hurt the fist ' + back };`,
  road_giants: `
    // twenty lumps: two giants on one island, and after ten seconds he is himself again
    S.road(2); const R = MIZAN.game.match.rules, B = R.boss, a = S.f(0), C = R.clay.get(a); S.place(0, -4, 4); S.place(1, 5, 5); while (C.n < 20) C.add(-1); B.stun = 1; S.run(1.2); const both = a.colossus && B.colossus, size = a.effects.mod('size'), n0 = R.n(B); S.run(0.5); const c = B.center(); S.place(0, c.x - 2, c.z, Math.PI / 2); B.stun = 1; for (let i = 0; i < 4; i++) { S.hold(0, { mx: 1, punch: true }, 0.1); S.run(0.35); } const took = n0 - R.n(B); S.run(9); 
    return { ok: both && size > 1.5 && took >= 2 && !a.colossus && MIZAN.game.match.state === 'fight', detail: 'both giants ' + both + ' (size ' + size.toFixed(2) + '), his fists took ' + took + ', small again ' + !a.colossus };`,
  road_edge: `
    // he can be thrown off: it costs him a tenth, he is back after 2.4 s, and the round goes on
    S.road(2); const G = MIZAN.game, R = G.match.rules, B = R.boss, a = S.f(0), n0 = R.n(B); S.place(0, -3, 3); S.place(1, -3, -3); B.lastHitBy = a; B.lastHitT = G.time; B.eliminate('fall'); const cost = n0 - R.n(B), t0 = G.time; let n = 0; while (!B.alive && n++ < 300) S.run(1 / 60); const back = G.time - t0; S.run(0.3); const p = S.posOf(B);
    return { ok: cost === 3 && back > 2.2 && back < 2.7 && B.colossus && R.env.inside(p[0], p[2], 0.5) && G.match.state === 'fight', detail: 'cost ' + cost + ', back after ' + back.toFixed(2) + ' s at ' + p + ', still the giant ' + B.colossus };`,
  road_ice: `
    // the Yeti: two real bombs break the shell, then he stands there dizzy
    S.road(3); const G = MIZAN.game, R = G.match.rules, B = R.boss, a = S.f(0), n0 = R.n(B); S.place(0, -5, 5); S.place(1, 5, 5); const seen = []; for (let i = 0; i < 4 && R.shell > 0; i++) { B.stun = 2; const c = B.center(); const b = G.items.spawnBomb(a, 'normal', { pos: [c.x + 0.8, 0.5, c.z] }); G.items.explode(b); S.run(0.4); seen.push(+R.shell.toFixed(2)); }
    return { ok: R.shell <= 0 && seen.length === 2 && R.n(B) === n0 && B.stun > 0.5, detail: 'shell ' + seen.join(' > ') + ', clay ' + n0 + ' -> ' + R.n(B) + ', dizzy ' + B.stun.toFixed(1) + ' s' };`,
  road_chick: `
    // the rooster's chick: small, real, takes his clay home, and one punch makes it drop everything
    S.road(0); const G = MIZAN.game, R = G.match.rules, B = R.boss, a = S.f(0); S.place(0, -6, 0); S.place(1, 6, 5); while (R.phase < 1 && G.match.t < 60) { B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'blast', {}); S.run(0.1); } let m = null, n = 0; while (!(m = R.env.mobs()[0]) && n++ < 600) S.run(1 / 60); if (!m) return { ok: false, detail: 'no chick' };
    n = 0; while (!m.load && m.alive && n++ < 900) S.run(1 / 60); m.invuln = 0; const load = m.load, k = R.lumps.length; m.takeHit(400, { x: 1, y: 2, z: 0 }, a, 'punch', {}); n = 0; while (!S.events().some((e) => e.type === 'mode_mobdown') && n++ < 300) S.run(1 / 60); const drop = S.events().filter((e) => e.type === 'mode_mobdown').length;
    return { ok: load > 0 && drop === 1 && G.match.state === 'fight', detail: 'carried ' + load + ' (' + m.state + ' ' + Math.round(m.hp) + ' hp), dropped it ' + drop + ' time, lumps ' + k + ' -> ' + R.lumps.length };`,
  road_end: `
    // down to nothing: the road remembers it, opens the next one, and the screen offers it
    localStorage.removeItem('mayhem.road'); localStorage.removeItem('mayhem.road.bak'); S.road(0); const G = MIZAN.game, R = G.match.rules, B = R.boss, a = S.f(0); for (let i = 0; i < 13; i++) G.road.d.medal[i] = 0; const shut = !G.road.open(1); S.place(0, -4, 4); S.place(1, 5, 5); let n = 0; while (G.match.state === 'fight' && n++ < 400) { B.takeHit(200, { x: 0, y: 0, z: 0 }, a, 'blast', {}); S.run(0.1); for (const l of R.lumps) l.age = 0; } const r = G.match.result; S.run(6);
    const btn = [...document.querySelectorAll('.results .btn')].map((b) => b.textContent), kept = JSON.parse(localStorage.getItem('mayhem.road') || '{}').medal?.[0];
    return { ok: shut && r.won && r.boss === 0 && r.medal === 3 && G.road.open(1) && kept === 3 && btn[0].startsWith('NEXT GIANT'), detail: 'won ' + r.won + ', medal ' + r.medal + ' with ' + r.left + ' s left, saved ' + kept + ', next one open ' + G.road.open(1) + ', buttons ' + btn.join(' | ') };`,
  climb_top: `
    // GRAB by a giant puts you on his back; you climb by yourself, and from the top one blow is two lumps
    S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, -5, 5, 0); R.clay.get(a).own = 25; S.run(1.5); if (!a.colossus) return { ok: false, detail: 'no colossus' }; S.run(0.8);
    { const p = S.pos(0); S.place(1, p[0], p[2] - 1.35, 0); } S.hold(1, { grab: true }, 0.1); S.run(0.15); const on = b.state === 'ride', y0 = S.pos(1)[1]; const n0 = R.n(a); S.run(1.3); const top = b.ride?.top, up = S.pos(1)[1] - y0; S.hold(1, { punch: true }, 0.1); S.run(0.25); const lost = n0 - R.n(a);
    S.hold(1, { jump: true }, 0.05); S.run(0.1); const off = b.state === 'normal'; S.run(1.2);
    return { ok: on && top && up > 1 && lost === 2 && off && S.pos(1)[1] > -1, detail: 'on ' + on + ', top ' + top + ' (' + up.toFixed(2) + ' m up), one blow took ' + lost + ', leapt off ' + off };`,
  climb_pluck: `
    // the giant's GRAB takes the rider off his back and throws him; seen in time, a JUMP gets away
    const one = (dodge) => { S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, -5, 5, 0); R.clay.get(a).own = 25; S.run(2.3); if (!a.colossus) return null;
      const p = S.pos(0); S.place(1, p[0], p[2] - 1.35, 0); S.hold(1, { grab: true }, 0.1); S.run(0.6); if (b.state !== 'ride') return null; S.hold(0, { grab: true }, 0.1); S.run(0.1); if (dodge) S.hold(1, { jump: true }, 0.05); S.run(0.25); const held = b.ride?.fist === true, x0 = S.pos(1); S.run(0.75); const x1 = S.pos(1); return { held, far: Math.hypot(x1[0] - x0[0], x1[2] - x0[2]), log: G.events.slice(-12).map((e) => e.type).join(' ') }; };
    const a = one(false), b = one(true); if (!a || !b) return { ok: false, detail: 'nobody got on' };
    return { ok: a.held && a.far > 2 && !b.held, detail: 'held ' + a.held + ', thrown ' + a.far.toFixed(1) + ' m; who jumped in time was held: ' + b.held };`,
  climb_spoil: `
    // a blow on the head spoils what he winds up; when he goes down everybody comes off him alive
    S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, -5, 5, 0); R.clay.get(a).own = 16; R.clay.get(a).skin = [1, 1, 1, 1]; S.run(2.3); if (!a.colossus) return { ok: false, detail: 'no colossus' };
    const p = S.pos(0); S.place(1, p[0], p[2] - 1.35, 0); S.hold(1, { grab: true }, 0.1); S.run(1.5); if (!b.ride?.top) return { ok: false, detail: 'not at the top: ' + b.state }; a.sig.cd = 0; MIZAN.input('v0', { punch: true }); S.run(0.45); const wind = a.sig.phase; S.hold(1, { punch: true }, 0.05); S.run(0.2); const after = a.sig.phase; MIZAN.input('v0', {});
    b.ride.left = 9; let n = 0; while (a.colossus && n++ < 40) { S.hold(1, { punch: true }, 0.05); S.run(0.4); if (b.ride) b.ride.left = 9; } S.run(0.3); return { ok: wind === 'charge' && after !== 'charge' && after !== 'go' && !a.colossus && b.state !== 'ride' && b.stats.toppled === 1, detail: 'winding up: ' + wind + ' -> ' + after + '; toppled by the rider ' + (b.stats.toppled === 1) + ' in ' + n + ' more blows; he is ' + b.state };`,
  catch_fist: `
    // GRAB just before the fist lands: no damage, he flies past, dazed, and two of his lumps are yours. Too early, and it is only a grab at nothing
    const one = (wait, press) => { S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 1.57); S.place(1, 4.15, 6, -1.57); S.run(0.3); if (press) S.hold(1, { grab: true }, 0.03); S.run(wait); S.hold(0, { punch: true }, 0.05); S.run(0.2); const c = b.stats.catches || 0, st = a.stun; S.run(0.6); return { c, st, a: R.n(a), b: R.n(b), hp: b.hp }; };
    const y = one(0.02, true), n = one(0.45, true), z = one(0.02, false); return { ok: y.c === 1 && y.st > 0.3 && y.a <= 8 && y.b >= 12 && n.c === 0 && z.c === 0 && z.b <= 10, detail: 'caught ' + y.c + ' (he ' + y.a + ', me ' + y.b + ', dazed ' + y.st.toFixed(2) + ' s); too early ' + n.c + '; no grab ' + z.c };`,
  crate_clay: `
    // two punches open a crate, and there is clay in it; a giant just walks through
    S.fresh({ mode: 'colossus' }); const G = MIZAN.game, R = G.match.rules; const it = G.items.spawnCrate([-4, 0.5, 5], 0, { x: -4, z: 5, rot: 0 }), jt = G.items.spawnBarrel([4, 0.5, 5], 0, { x: 4, z: 5, rot: 0 }); S.place(1, -6, -6); S.run(0.5); let hits = 0; const n0 = R.lumps.length; let most = 0;
    while (!it.dead && hits < 6) { const q = it.body.translation(); S.place(0, q.x, q.z - 0.78, 0); S.run(0.05); S.hold(0, { punch: true }, 0.05); hits++; S.run(0.2); S.run(0.2); } const lumps = R.events.length + R.lumps.length + R.n(S.f(0)) - 10 - n0; const q = jt.body.translation(), a = S.f(0); S.place(0, q.x * 0.6, q.z * 0.6); R.clay.get(a).own = 25; S.run(2.4); const w = jt.body.translation(); S.place(0, w.x, w.z); S.run(0.1);
    return { ok: hits <= 3 && lumps >= 1 && a.colossus && jt.dead, detail: hits + ' punches, ' + lumps + ' lumps on the ground; the giant walks through: ' + !!jt.dead };`,
  mega_jump: `
    // the giant's ring runs along the ground: who stands is hit, who jumps is not, and whoever rides him is safe
    const G = MIZAN.game; S.fresh({ mode: 'colossus', chars: ['cacto', 'titan', 'croco', 'gallo'] }); const R = MIZAN.game.match.rules, a = S.f(0); S.place(1, -6, 6); S.place(2, 6, 6); S.place(3, 6, -6); S.place(0, 0, 1.5, 0); R.clay.get(a).own = 25; S.run(3.4); if (!a.colossus) return { ok: false, detail: 'no colossus' };
    const q = S.pos(0); S.place(1, q[0] + 2.6, q[2], -1.57); S.place(2, q[0] - 2.6, q[2], 1.57); S.place(3, q[0], q[2] - 1.35, 0); S.run(0.2); S.hold(3, { grab: true }, 0.08); a.sig.cd = 0; const from = MIZAN.game.events.length; MIZAN.input('v0', { punch: true }); S.run(1.12); MIZAN.input('v0', {}); let n = 0; const T = S.f(2); while (n++ < 260) { const e = MIZAN.game.sigs.threat(T, MIZAN.game); MIZAN.input('v2', { jump: !!e?.jump && T.grounded && n % 4 < 2 }); /* one press: a second one in the air is a slam, down into the ring */ S.run(1 / 120); } MIZAN.input('v2', {});
    const H = MIZAN.game.events.slice(from).filter((e) => e.type === 'sig_hit').map((e) => e.on), c = (f) => H.filter((x) => x === f.name).length; return { ok: c(S.f(1)) >= 1 && c(T) === 0 && c(S.f(3)) === 0, detail: 'who stood was hit ' + c(S.f(1)) + ' times, who jumped ' + c(T) + ', who rode ' + c(S.f(3)) };`,
  // ---- HEADS OFF (heads.js) and mixed fighters (mix.js)
  head_off: `
    // a blow that floors him takes his head and three lumps: no big move without it; he runs to it and all of it is back
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, -4, 6, 1.57); S.place(1, 0, 6, -1.57); R.heads.t = 20; const n0 = R.n(b); b.takeHit(150, { x: 2, y: 2.5, z: 0 }, a, 'punch', { ko: 0.8 }); S.run(0.05); const off = b.headless, h = R.heads.of(b), k = h?.k, n1 = R.clay.get(b).base; for (const l of R.lumps) l.age = 99; R.lumps.length = 0;
    let n = 0; while (b.state !== 'normal' && n++ < 300) S.run(1 / 60); b.sig.cd = 0; S.hold(1, { punch: true }, 0.8); const sig = b.sig.phase === 'go' || b.stats.sigs > 0; S.run(0.4); if (h && !h.going) S.walkTo(1, h.x, h.z, 3); S.run(0.4);
    return { ok: off && k === 3 && !sig && !b.headless && R.n(b) === n1 + 3 && b.anim.bones.neck.scale.x > 0.5, detail: 'off ' + off + ' with ' + k + ' lumps (' + n0 + ' -> ' + n1 + '), big move without it ' + sig + '; back on ' + !b.headless + ', ' + R.n(b) };`,
  head_wear: `
    // somebody else's head on mine: its clay counts, its owner's big move is mine, once; then it flies home
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1), own = a.S.name; S.place(0, -4, 6, 1.57); S.place(1, 0, 6, -1.57); R.heads.t = 20; b.takeHit(150, { x: 2, y: 2.5, z: 0 }, a, 'punch', { ko: 3 }); S.run(1); const h = R.heads.of(b); R.lumps.length = 0; S.place(1, -6, -5); S.place(0, h.x - 2, h.z, 1.57); const n0 = R.n(a); let w = 0; while (!h.on && !h.going && w++ < 30) S.walkTo(0, h.x, h.z, 0.2);
    const on = h.on === a, n1 = R.n(a), move = a.S.name, ready = a.sig.ready; S.hold(0, { punch: true }, 0.75); S.run(0.1); const went = a.sig.phase === 'go' || a.stats.sigs > 0; let n = 0; while (b.headless && n++ < 420) S.run(1 / 60);
    return { ok: on && n1 === n0 + 3 && move === b.S.name && move !== own && ready && went && !b.headless && !a.hats.length && a.S.name === own, detail: own + ' -> ' + move + ', ready ' + ready + ', clay ' + n0 + ' -> ' + n1 + ', used ' + went + '; home ' + !b.headless + ', mine again ' + a.S.name };`,
  head_helmet: `
    // he who wears a head keeps his own when he is floored: the borrowed one flies off
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, -4, 6, 1.57); S.place(1, 0, 6, -1.57); R.heads.t = 20; const h = R.heads.pop(b, a, 1.57); S.run(1.2); S.place(1, -6, -5); S.place(0, h.x - 2, h.z, 1.57); let w = 0; while (!h.on && !h.going && w++ < 40) S.walkTo(0, h.x, h.z, 0.2); const on = h.on === a; a.takeHit(150, { x: -2, y: 2.5, z: 0 }, b, 'punch', { ko: 0.8 }); S.run(0.05);
    return { ok: on && !a.headless && !a.hats.length && !h.on && !h.going, detail: 'worn ' + on + '; after the blow: my own head on ' + !a.headless + ', heads on it ' + a.hats.length };`,
  head_giant: `
    // the head of a fallen colossus has his colossal move in it
    S.fresh({ mode: 'colossus' }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, 3, 6, 0); S.place(1, 0, 5, 1.57); R.clay.get(a).own = 20; S.run(1.6); if (!a.colossus) return { ok: false, detail: 'no colossus' }; let hits = 0; while (a.colossus && hits < 60) { a.takeHit(150, { x: 0.5, y: 0.5, z: 0 }, b, 'punch', {}); hits++; S.run(0.1); }
    const h = R.heads.of(a), big = h?.big; if (!h) return { ok: false, detail: 'no head came off' }; let n = 0; while (!h.on && !h.going && n++ < 40) S.walkTo(1, h.x, h.z, 0.2); const on = h.on === b, mega = b.isMega, name = b.S.name; S.hold(1, { punch: true }, 1.6); S.run(1.5); const used = b.bigT > 0;
    return { ok: !!big && on && mega && used && !b.hats.length && !b.isMega, detail: 'big ' + big + ', worn ' + on + ': ' + name + ', colossal ' + mega + ', used ' + used + ', still on him ' + b.hats.length };`,
  head_road: `
    // the last third of a road giant: his head comes off, and his own move hits him three times as hard
    S.road(0); const G = MIZAN.game, R = G.match.rules, B = R.boss, a = S.f(0); S.place(0, -6, 0); S.place(1, 6, 5); let n = 0; while (R.phase < 2 && n++ < 200) { B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'blast', {}); S.run(0.1); for (const l of R.lumps) l.age = 0; } n = 0; while (!R.heads.of(B) && n++ < 400) S.run(1 / 60); const h = R.heads.of(B); if (!h) return { ok: false, detail: 'phase ' + R.phase + ', his head is on' };
    a.bigT = -9; let m = R.n(B); B.stun = 2; B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'sig', {}); const plain = m - R.n(B); R.clay.get(B).loose = 0; S.run(0.2); a.bigT = R.heads.t + 3; m = R.n(B); B.takeHit(150, { x: 0, y: 0, z: 0 }, a, 'sig', {}); const own = m - R.n(B);
    return { ok: h.big && plain >= 1 && own >= 2 * plain, detail: 'his head lies there; a big move takes ' + plain + ' lumps, his own ' + own };`,
  mix_fight: `
    // a head, a body, arms and legs of four fighters: one model that hits, and the head brings the big move
    S.fresh({ mode: 'colossus', chars: ['mix:croco.titan.gallo.cacto:0123', 'titan'] }); const R = MIZAN.game.match.rules, a = S.f(0), b = S.f(1); S.place(0, -1, 6, 1.57); S.place(1, -0.2, 6, -1.57); const s0 = a.S.name; for (let i = 0; i < 4; i++) { const p = S.pos(1); S.place(0, p[0] - 0.75, p[2], 1.57); S.hold(0, { punch: true }, 0.05); S.run(0.4); } const hits = b.stats.taken, from = new Set(); a.model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) from.add(m.name.replace(/^clay_/, '').split('_')[0]); }); let nan = false; a.model.traverse((o) => { if (o.isBone && !isFinite(o.matrixWorld.elements[12])) nan = true; });
    S.run(1.5); if (a.headless) R.heads.mend(a); a.sig.cd = 0; const c = S.pos(1); S.place(0, c[0] - 1, c[2], 1.57); S.hold(0, { punch: true }, 0.8); S.run(0.2); const sig = a.stats.sigs > 0;
    return { ok: hits > 0 && from.size >= 4 && !nan && sig && /TAIL/.test(s0) && a.def.mass === 1.3 === (b.def.mass === 1.3), detail: a.def.name + ': clay of ' + [...from].join(', ') + '; damage ' + Math.round(hits) + ', move ' + s0 + ' ' + sig + ', weight ' + a.def.mass + ' like Titan ' + b.def.mass };`,
  // ---- the breaking floor (floor.js, slabWorld.js) and the six stages (stages.js)
  floor_break: `
    // a stomp cracks a slab, a bomb drops it: whoever stands there goes with it, and it is whoever broke it who gets the credit. The middle holds
    S.fresh({ mode: 'colossus', stage: 'cake' }); const G = MIZAN.game, W = G.arena.slabs, F = W.F, a = S.f(0), b = S.f(1), c = F.cells.filter((c) => !c.solid && c.nb.includes(-1)).sort((p, q) => p.cx - q.cx)[0]; S.place(1, c.cx, c.cz, 1.57); S.place(0, 0, 0.9); S.run(0.4); b.invuln = 0; const y0 = S.pos(1)[1];
    W.blow({ x: c.cx, y: 0, z: c.cz }, 'stomp', a); S.run(0.3); const one = c.state, stands = Math.abs(S.pos(1)[1] - y0) < 0.1; W.blow({ x: c.cx, y: 0, z: c.cz }, 'bomb', a); S.run(0.2); const two = c.state; S.run(1.4); const three = c.state, y = S.pos(1)[1], by = b.lastHitBy === a; for (let i = 0; i < 4; i++) W.blow({ x: 0, y: 0, z: 0.9 }, 'bomb', a); S.run(1.5);
    return { ok: one === 'crack' && stands && two === 'shake' && three === 'gone' && (y < y0 - 1 || b.state === 'ledge' || !b.alive) && by && S.pos(0)[1] > 0, detail: one + ' (he stands ' + stands + '), ' + two + ', ' + three + '; he is ' + (y - y0).toFixed(1) + ' m lower, ' + b.state + ', credited ' + by + '; in the middle ' + S.pos(0)[1].toFixed(2) };`,
  floor_run: `
    // the seams are not there for the feet: across the whole lump and back at a full run, on every stage
    const bad = [], seen = []; for (const st of MIZAN.stages) { S.fresh({ mode: 'colossus', stage: st }); const G = MIZAN.game; if (G.arena.slabs.S.life) G.arena.slabs.life.t = 1e9; S.place(1, 0, -4.6); S.place(0, -6.4, 0.9, 1.57); S.run(0.5); MIZAN.input('v0', { mx: 1 }); let lo = 9, hi = -9, slow = 9, n = 0; while (S.pos(0)[0] < 5.6 && n++ < 400) { S.run(1 / 60); const p = S.pos(0); if (p[0] > -4) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); slow = Math.min(slow, S.f(0).body.linvel().x); } } MIZAN.input('v0', {});
      seen.push(st + ' ' + (n / 60).toFixed(1) + ' s, slowest ' + slow.toFixed(1) + ', bump ' + (hi - lo).toFixed(2)); if (n >= 400 || slow < 2.4 || hi - lo > 0.12) bad.push(st); } return { ok: !bad.length, detail: seen.join('; ') };`,
  floor_giant: `
    // a colossus is born and the floor cracks around him. He is too heavy: whatever is not the middle cracks under his feet and drops him. When he falls apart the floor grows back
    S.fresh({ mode: 'colossus', stage: 'cake' }); const G = MIZAN.game, R = G.match.rules, F = G.arena.slabs.F, a = S.f(0), b = S.f(1); S.place(0, 0, 0.9); S.place(1, -5, 0); R.clay.get(a).own = 25; S.run(2.4); if (!a.colossus) return { ok: false, detail: 'no colossus' }; const y0 = S.pos(0)[1], h = F.cells.filter((c) => c.state !== 'ok').length; S.run(1); const held = Math.abs(S.pos(0)[1] - y0) < 0.1;
    const whole = F.left === 1, c = F.cells.filter((c) => !c.solid && c.nb.includes(-1)).sort((p, q) => q.cx - p.cx)[0]; S.place(0, c.cx - 0.3, c.cz); let n = 0; while (c.state !== 'gone' && n++ < 400) S.run(1 / 60); const t = n / 60; n = 0; while (a.colossus && n++ < 300) S.run(1 / 60); S.run(0.2); const up = F.cells.filter((c) => c.state === 'rise').length, gone = F.cells.filter((c) => c.state === 'gone').length; S.run(1.2);
    return { ok: held && h > 5 && whole && !F.cells.some((c) => c.state === 'crack') && t > 1 && t < 3.5 && !a.colossus && up > 0 && F.cells.filter((c) => c.state === 'gone').length === gone, detail: 'born: ' + h + ' slabs crack, none falls ' + whole + '; the middle holds ' + held + '; at the edge the slab went after ' + t.toFixed(1) + ' s; giant still ' + !!a.colossus + '; growing back ' + up + ', still missing ' + gone };`,
  floor_hang: `
    // hanging from a slab that falls: down with it. A slab that comes back is ground again
    S.fresh({ mode: 'colossus', stage: 'cake' }); const G = MIZAN.game, W = G.arena.slabs, F = W.F, a = S.f(0), c = F.cells.filter((c) => !c.solid && c.nb.includes(-1)).sort((p, q) => q.cz - p.cz)[0]; S.place(1, 0, 0); const E = F.shape.edgePoint(c.cx, 9); S.place(0, E.x, E.z - 0.4, 0); MIZAN.input('v0', { mz: 1 }); let n = 0; while (a.state !== 'ledge' && n++ < 180) S.run(1 / 60); MIZAN.input('v0', {}); const hung = a.state === 'ledge', k = hung && F.shape.cellAt(a.edge.x - a.edge.nx * 0.15, a.edge.z - a.edge.nz * 0.15);
    if (!k) return { ok: false, detail: 'no catch' }; W.blow({ x: k.cx, y: 0, z: k.cz }, 'bomb'); W.blow({ x: k.cx, y: 0, z: k.cz }, 'bomb'); n = 0; while (k.state !== 'gone' && n++ < 200) S.run(1 / 60); S.run(0.1); const off = a.state !== 'ledge'; for (const f of [a]) f.invuln = 9; S.run(0.5); F.grow(k); S.run(1.2); S.place(1, k.cx, k.cz); S.run(1); const y = S.pos(1)[1];
    return { ok: hung && off && k.state === 'ok' && y > 0.2, detail: 'hung ' + hung + ', let go ' + off + '; back ' + k.state + ', standing on it at ' + y.toFixed(2) };`,
  stage_rules: `
    // each stage plays by its own rule: how high a jump goes, how far a stop slides, what a jump off a jump gives; and who the volcano and the worm go for
    const R = {}; for (const st of ['cake', 'moon', 'ice', 'jelly']) { S.fresh({ mode: 'colossus', stage: st }); S.place(1, 0, -4.6); S.place(0, -3, 0.9, 1.57); S.run(0.5); const y0 = S.pos(0)[1]; let top = 0; S.hold(0, { jump: true }, 0.05); for (let i = 0; i < 110; i++) { S.run(1 / 60); top = Math.max(top, S.pos(0)[1] - y0); } let two = 0; S.place(0, -3, 0.9, 1.57); S.run(0.3); S.hold(0, { jump: true }, 0.05); S.run(0.2); MIZAN.input('v0', { jump: true }); for (let i = 0; i < 170; i++) { S.run(1 / 60); two = Math.max(two, S.pos(0)[1] - y0); } MIZAN.input('v0', {}); S.run(1.5);
      S.place(0, -5, 0.9, 1.57); S.run(0.3); MIZAN.input('v0', { mx: 1 }); S.run(0.8); MIZAN.input('v0', {}); const x = S.pos(0)[0]; S.run(1); R[st] = [top, S.pos(0)[0] - x, two]; }
    const L = {}; for (const st of ['volcano', 'desert']) { S.fresh({ mode: 'colossus', stage: st }); const G = MIZAN.game, C = G.match.rules.clay; C.get(S.f(0)).own = 15; S.place(0, 1.5, 1); S.place(1, -6, 0.5); G.arena.slabs.life.t = 0.1; let n = 0, from = G.events.length; while (n++ < 400 && !G.events.slice(from).some((e) => e.type === 'stage_hit')) S.run(1 / 60); L[st] = (G.events.slice(from).filter((e) => e.type === 'stage_hit').map((e) => e.who).join(',') || 'nobody') + (n > 90 ? '' : ' without a warning'); }
    const c = R.cake, f = (a) => a.map((v) => v.toFixed(1)).join('/'), A = S.f(0).name, B = S.f(1).name; return { ok: R.moon[0] > 1.5 * c[0] && R.ice[1] > 1.25 * c[1] && R.jelly[2] > 1.3 * c[2] && L.volcano === A && L.desert === B, detail: 'jump/slide/held jump: cake ' + f(c) + ', moon ' + f(R.moon) + ', ice ' + f(R.ice) + ', jelly ' + f(R.jelly) + '; volcano hits ' + L.volcano + ', worm ' + L.desert };`,
  colossus_well: `
    // the well gives back what was lost, on its beat, and the lumps lie on the floor of every map
    const bad = [], seen = []; for (const map of ['gran', ...MIZAN.stages]) {
      S.fresh({ mode: 'colossus', stage: map }); const G = MIZAN.game; S.run(0.2); for (const f of G.fighters) { f.invuln = 0; } const R = G.match.rules; S.place(0, R.well.x - 5.6, R.well.z); S.place(1, R.well.x + 5.6, R.well.z);
      R.lumps.length = 0; R.pot = 6; R.wellT = 0.05; S.run(2.2); const L = R.lumps, on = L.filter((l) => l.landed && l.y > -0.1).length; seen.push(map + ' ' + on + '/' + L.length + ' at ' + (L[0]?.y ?? 0).toFixed(2)); if (L.length !== 4 || on !== 4 || R.pot !== 3) bad.push(map); }
    return { ok: !bad.length, detail: seen.join(', ') };`,
  ice_mash: `
    S.fresh(); const t = []; for (const mash of [0, 1]) { S.place(0, 0, 5.6, 0); S.place(1, 6, -3); S.f(0).buffs.frozen = 0; S.f(0).freeze(5); let n = 0; while (S.f(0).buffs.frozen > 0 && n < 400) { MIZAN.input('v0', { jump: !!mash && n % 12 < 6 }); S.run(1 / 60); n++; } MIZAN.input('v0', {}); t.push(n / 60); S.run(0.5); }
    S.f(0).freeze(999); for (let n = 0; n < 60; n++) { MIZAN.input('v0', { jump: n % 12 < 6 }); S.run(1 / 60); } const tag = S.f(0).buffs.frozen; MIZAN.input('v0', {}); S.f(0).buffs.frozen = 0;
    return { ok: t[0] > 4.8 && t[1] < 2.2 && t[1] > 0.8 && tag > 990, detail: 'frozen ' + t[0].toFixed(1) + ' s, mashing ' + t[1].toFixed(1) + ' s; freeze tag ice after a second of mashing: ' + tag.toFixed(0) };`,
  // ---- ghosts, twists, crown, replay (ghosts.js, twists.js, hype.js, replay.js)
  ghost_pies: `
    S.fresh({ chars: ['titan', 'gallo', 'buzo'] }); const g = MIZAN.game, f = S.f(0); g.settings.mode = 'elimination'; S.place(0, 6, -3); S.place(1, 0, 5.6, 0); S.place(2, -6, -3); f.lives = 1; f.eliminate('ko'); S.run(1.2);
    const G = f.ghost; if (!G) return { ok: false, detail: 'no ghost: state ' + f.state + ' lives ' + f.lives }; const x0 = G.x; MIZAN.input('v0', { mx: -1 }); S.run(0.4); const flew = x0 - G.x; let hp = S.f(1).hp, slow = false, push = 0, n = 0;
    for (let k = 0; k < 8 && !f.alive; k++) { S.place(1, 0, 5.6, 0); S.f(1).invuln = 0; MIZAN.input('v0', {}); G.x = -0.5; G.z = 5.6; G.vx = 4; G.vz = 0; G.cd = 0; MIZAN.input('v0', { mx: 1, punch: true }); S.run(0.1); MIZAN.input('v0', {}); const x = S.pos(1)[0]; S.run(0.7); slow ||= S.f(1).effects.has('pie'); push = Math.max(push, S.pos(1)[0] - x); n = k + 1; }
    return { ok: flew > 1 && f.alive && f.lives === 1 && n >= 4 && S.f(1).hp === hp && push > 0.2 && S.events().some((e) => e.type === 'ghost_back'), detail: 'flew ' + flew.toFixed(1) + ' m, pies ' + n + ', pushed ' + push.toFixed(2) + ' m, damage ' + (hp - S.f(1).hp) + ', slowed ' + slow + ', back with ' + f.lives + ' life' };`,
  ghost_once: `
    S.fresh({ chars: ['titan', 'gallo', 'buzo'] }); const g = MIZAN.game, f = S.f(0); f.lives = 1; f.eliminate('ko'); S.run(1.2); const G = f.ghost; g.ghosts.back.add(f); S.place(1, 0, 5.6, 0); S.place(2, -6, -3);
    for (let k = 0; k < 6; k++) { S.place(1, 0, 5.6, 0); G.x = 0; G.z = 5.6; G.vx = G.vz = 0; G.cd = 0; MIZAN.input('v0', { punch: true }); S.run(0.05); MIZAN.input('v0', {}); S.run(0.6); }
    return { ok: G.hits >= 4 && !f.alive && !!f.ghost, detail: 'second time out: ' + G.hits + ' hits, still a ghost ' + !!f.ghost };`,
  twist_moon: `
    S.fresh(); const h = []; for (const on of [0, 1]) { MIZAN.game.match.twist = on ? 'moon' : null; S.place(0, 0, 5.6, 0); S.place(1, 6, -3); S.run(0.6); let y = 0, t = 0; MIZAN.input('v0', { jump: true }); for (let i = 0; i < 130; i++) { S.run(1 / 60); if (i === 5) MIZAN.input('v0', {}); const p = S.pos(0)[1]; y = Math.max(y, p); if (p > 0.95) t += 1 / 60; } h.push(y, t); }
    return { ok: h[2] > h[0] + 0.3 && h[3] > h[1] * 1.3 && h[3] < 2.2, detail: 'jump ' + h[0].toFixed(2) + ' m, ' + h[1].toFixed(2) + ' s in the air; on the moon ' + h[2].toFixed(2) + ' m, ' + h[3].toFixed(2) + ' s' };`,
  twist_pick: `
    S.fresh({ chars: ['titan', 'gallo', 'buzo'] }); const g = MIZAN.game, m = g.match; g.settings.twists = true; g.settings.cards = false; m.wins.set(S.f(1), 1); m.wins.set(S.f(2), 1); g.startRound(); const P = m.pick; if (!P) return { ok: false, detail: 'no cards' };
    S.run(0.4); const t0 = m.t; MIZAN.input('v0', { mx: 1 }); S.run(0.1); MIZAN.input('v0', {}); S.run(0.1); const i = P.i; MIZAN.input('v0', { punch: true }); S.run(0.1); MIZAN.input('v0', {}); S.run(1.3); const tw = m.twist; S.run(3);
    return { ok: P.who === S.f(0) && t0 === 0 && i === 2 && tw === P.cards[2] && m.state === 'fight' && !m.pick, detail: P.who.name + ' picked from ' + P.cards + ': ' + tw + ', then ' + m.state };`,
  twist_swap: `
    S.fresh({ chars: ['titan', 'yeti'] }); const g = MIZAN.game; g._twist('swap', S.f(0)); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 1, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0; S.hold(0, { punch: true }, 0.8); S.run(1); const e = S.events().find((x) => x.type === 'sig'), slow = S.f(1).effects.has('snow'); S.f(0).borrowMove(null);
    return { ok: !!e && e.move === 'yeti' && slow && S.f(0).sigKey === 'titan', detail: 'titan did ' + (e && e.move) + ', slowed ' + slow + ', gives it back ' + (S.f(0).sigKey === 'titan') };`,
  crown_falls: `
    S.fresh({ chars: ['titan', 'gallo', 'buzo'] }); const g = MIZAN.game; S.run(0.1); for (const i of [1, 2, 1]) { S.f(i).lastHitBy = S.f(0); S.f(i).lastHitT = g.time; S.f(i).lives = 5; S.f(i).eliminate('ko'); S.run(3.4); } const wore = g.hype.crown, seen = g.crown.group.visible;
    S.f(1).hp = 300; S.f(1).sig.cd = 7; S.f(0).lives = 5; S.f(0).lastHitBy = S.f(1); S.f(0).lastHitT = g.time; S.f(0).eliminate('ko'); S.run(0.1);
    return { ok: wore === 0 && seen && g.hype.crown === null && S.f(1).sig.cd <= 0 && S.f(1).hp === 600, detail: 'crown on ' + wore + ' (drawn ' + seen + '), then ' + g.hype.crown + '; signature wait ' + S.f(1).sig.cd + ', hp ' + S.f(1).hp };`,
  replay_clean: `
    S.fresh(); const g = MIZAN.game; g.settings.replays = true; S.place(0, 0, 5.6, Math.PI / 2); S.place(1, 0.85, 5.6, -Math.PI / 2); S.run(1.5); S.f(1).lives = 1; S.f(1).hp = 1; S.hold(0, { punch: true }, 0.05); let t = 0; while (!g.replay.playing && t < 5) { S.run(1 / 60); t += 1 / 60; }
    if (!g.replay.playing) return { ok: false, detail: 'no replay; state ' + g.match.state }; const time = g.time, p0 = S.f(0).body.translation(), nm = S.events().length; let n = 0; while (g.replay.playing && n < 600) { g.frame(1 / 60, false); n++; } const p1 = S.f(0).body.translation();
    return { ok: n > 60 && n < 480 && g.time === time && p0.x === p1.x && g.ghosts.group.visible && g.match.state === 'roundEnd', detail: 'started ' + t.toFixed(1) + ' s after the hit, ran ' + (n / 60).toFixed(1) + ' s, the round clock did not move ' + (g.time === time) };`,
  // ---- signature moves, combo, taunt (signature.js, moves.js)
  sig_croco_jump: `
    S.fresh({ chars: ['croco', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.8, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const hp = S.f(1).hp; MIZAN.input('v0', {}); MIZAN.input('v1', { jump: true });      // he jumps the moment the tail starts
    let y = 0, at = ''; for (let i = 0; i < 45; i++) { S.run(1 / 60); y = Math.max(y, S.pos(1)[1]); if (i % 4 === 0) at += S.pos(1)[1] + ' '; if (i === 6) MIZAN.input('v1', {}); }
    return { ok: S.events().some((e) => e.type === 'sig') && S.f(1).hp === hp, detail: 'jumped to y ' + y + ', damage ' + Math.round(hp - S.f(1).hp) + ' (' + at + ')' };`,
  combo_finisher: `
    S.fresh(); S.place(0, 0, 5.6, Math.PI / 2); S.place(1, 0.8, 5.6, -Math.PI / 2);
    const hp = [S.f(1).hp]; let ko = 0;
    // played as a person would: keep walking at him and punch again as soon as the arm is back
    for (let k = 0; k < 3; k++) { S.hold(0, { mx: 0.5, punch: true }, 0.05); for (let i = 0; i < 24; i++) { S.hold(0, { mx: S.pos(1)[0] - S.pos(0)[0] > 0.75 ? 1 : 0.05 }, 1 / 60); if (S.f(1).state === 'ko' && !ko) ko = k + 1; } hp.push(S.f(1).hp); }
    const d = hp.slice(1).map((h, i) => Math.round(hp[i] - h)), c = S.events().find((e) => e.type === 'combo');
    return { ok: !!c && c.fin === 'uppercut' && ko === 3 && d[2] > Math.max(d[0], d[1]) * 1.2, detail: 'damage ' + d + ' finisher ' + (c && c.fin) + ' knocked out on punch ' + ko };`,
  sig_cancel: `
    S.fresh(); S.place(0, 0, 5.6, Math.PI / 2); S.place(1, 0.85, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.65); const was = S.f(0).sig.phase; S.f(0).takeHit(150, { x: -2, y: 1, z: 0 }, S.f(1), 'punch', {}); S.run(0.1);
    const ph = S.f(0).sig.phase, cd = S.f(0).sig.cd; MIZAN.input('v0', {}); S.run(0.6);
    return { ok: was === 'charge' && ph === null && cd > 1 && !S.events().some((e) => e.type === 'sig'), detail: 'phase ' + was + ' -> ' + ph + ', wait ' + cd.toFixed(2) };`,
  taunt_hype: `
    S.fresh(); S.place(0, -3, 5.6, 0); S.place(1, 6, -3); S.f(0).sig.reset(6);
    S.hold(0, { taunt: true }, 0.05); const T = S.f(0).P.taunt.dur; S.run(T + 0.1); const done = S.events().some((e) => e.type === 'taunt_done'), cd = S.f(0).sig.cd;
    S.f(0).sig.reset(6); S.hold(0, { taunt: true }, 0.05); S.run(0.3); S.hold(0, { mx: 1 }, 0.1); const off = S.f(0).taunt, n = S.events().filter((e) => e.type === 'taunt_done').length;
    return { ok: done && cd < 6 - T - 2.5 && !off && n === 1, detail: 'finished: wait ' + cd.toFixed(2) + ' (from 6, ' + T + ' s taunt); moving breaks it: ' + !off };`,
  bubble_mash: `
    S.fresh({ chars: ['buzo', 'titan'] }); const t = [];
    for (const mash of [false, true]) { S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 0, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0; S.f(1).bubbleT = -9; MIZAN.input('v0', { punch: true }); S.run(0.8); MIZAN.input('v0', {});
      let n = 0, y = 0; for (let i = 0; i < 260; i++) { if (S.f(1).bubble) { n++; y = Math.max(y, S.pos(1)[1]); } MIZAN.input('v1', { punch: mash && i % 12 < 6 }); S.run(1 / 60); } t.push(n / 60, y); MIZAN.input('v1', {}); S.run(0.5); }
    return { ok: t[0] > 1.8 && t[1] > 1.4 && t[2] > 0.3 && t[2] < t[0] - 0.4, detail: 'floating ' + t[0].toFixed(2) + ' s up to y ' + t[1].toFixed(2) + '; mashing ' + t[2].toFixed(2) + ' s' };`,
  bonerang_catch: `
    S.fresh({ chars: ['hueso', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 6, -3); S.f(0).sig.cd = 0;
    S.hold(0, { punch: true }, 0.9); S.run(2.2); const c = S.events().some((e) => e.type === 'bone_caught');
    return { ok: c && S.f(0).sig.cd < 4.2, detail: 'caught ' + c + ', wait left ' + S.f(0).sig.cd.toFixed(2) };`,
  fire_lights_bomb: `
    S.fresh({ chars: ['calabaza', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 7, -3); S.f(0).sig.cd = 0;
    const b = MIZAN.game.items.spawnBomb(S.f(1), 'normal', { pos: [-0.6, 0.5, 5.6] }); const f0 = b.fuse; S.hold(0, { punch: true }, 0.8); let t = 0; while (!S.audio().some((a) => a.event === 'explosion') && t < 3) { S.run(1 / 60); t += 1 / 60; }
    return { ok: f0 > 2 && t < 1.0, detail: 'fuse ' + f0.toFixed(1) + ' s, blew up ' + t.toFixed(2) + ' s after the breath began' };`,
  sig_titan: `
    S.fresh({ chars: ['titan', 'relampago'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.2, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'titan'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_relampago: `
    S.fresh({ chars: ['relampago', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 0.4, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'relampago'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_cacto: `
    S.fresh({ chars: ['cacto', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.6, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'cacto'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_yeti: `
    S.fresh({ chars: ['yeti', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 1.0, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'yeti'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    ok = ok && slow; det += ', slowed ' + slow;
    return { ok, detail: det };`,
  sig_robot: `
    S.fresh({ chars: ['robot', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 1.0, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'robot'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_hueso: `
    S.fresh({ chars: ['hueso', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 0.8, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'hueso'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_croco: `
    S.fresh({ chars: ['croco', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.8, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'croco'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_gallo: `
    S.fresh({ chars: ['gallo', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -1.0, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'gallo'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    
    return { ok, detail: det };`,
  sig_hongo: `
    S.fresh({ chars: ['hongo', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.8, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'hongo'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    const x0 = S.pos(1)[0]; S.hold(1, { mx: 1 }, 0.4); const dx = S.pos(1)[0] - x0; ok = ok && dx < -0.1; det += ', pushes right, goes ' + dx.toFixed(2);
    return { ok, detail: det };`,
  sig_pulpo: `
    S.fresh({ chars: ['pulpo', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 1.2, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'pulpo'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    const gap = S.pos(1)[0] - S.pos(0)[0]; ok = ok && gap < 1.6; det += ', pulled from 3.2 to ' + gap.toFixed(2) + ' m';
    return { ok, detail: det };`,
  sig_buzo: `
    S.fresh({ chars: ['buzo', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 0.4, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'buzo'); let ok = tell && fired && true, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    ok = bub; det += ', in a bubble ' + bub;
    return { ok, detail: det };`,
  sig_faraon: `
    S.fresh({ chars: ['faraon', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, 1.0, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'faraon'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    ok = ok && S.pos(0)[0] > -0.6 && !S.f(0).sunk; det += ', came up at x ' + S.pos(0)[0];
    return { ok, detail: det };`,
  sig_calabaza: `
    S.fresh({ chars: ['calabaza', 'titan'] }); S.place(0, -2, 5.6, Math.PI / 2); S.place(1, -0.4, 5.6, -Math.PI / 2); S.f(0).sig.cd = 0;
    MIZAN.input('v0', { punch: true }); S.run(0.75); const tell = S.f(0).sig.phase === 'charge', hp = S.f(1).hp; MIZAN.input('v0', {});
    let slow = false, burn = false, bub = false; for (let i = 0; i < 84; i++) { S.run(1 / 60); slow ||= S.f(1).effects.has('snow'); burn ||= S.f(1).effects.has('burn'); bub ||= !!S.f(1).bubble; }
    const dmg = Math.round(hp - S.f(1).hp), fired = S.events().some((e) => e.type === 'sig' && e.move === 'calabaza'); let ok = tell && fired && dmg > 20, det = 'wind-up ' + tell + ', fired ' + fired + ', damage ' + dmg;
    ok = ok && burn; det += ', on fire ' + burn;
    return { ok, detail: det };`,
  ring_climb: `
    S.fresh(); S.place(0, 0, 4.6, Math.PI); S.place(1, -7, -4);
    let maxY = 0, onRing = 0;
    MIZAN.input('v0', { mz: -1 });
    for (let i = 0; i < 110; i++) { S.run(1 / 60); const p = S.pos(0); maxY = Math.max(maxY, p[1]); if (p[1] > 0.85 && Math.abs(p[2] + 0.3) < 2.0) onRing++; }
    MIZAN.input('v0', {});
    return { ok: onRing > 8, detail: 'walked up the apron: frames standing on the mat ' + onRing + ', max centre height ' + maxY.toFixed(2) + ' (ground 0.65, mat 0.97)' };`,
  bridge_cross: `
    S.fresh(); S.place(0, -6.5, 0, -Math.PI / 2); S.place(1, 6, -4);
    S.hold(0, { mx: -1 }, 1.7); S.run(0.6);
    const p = S.pos(0), st = S.f(0).state;
    return { ok: p[0] < -11.5 && p[1] > 0.3 && st === 'normal', detail: 'reached ' + p.join(',') + ' state ' + st };`,
  edge_punch: `
    // Ballistica punches get their force from momentum: run at them, then punch
    // (a clear lane along the front of the island; the victim stands near the right edge)
    S.fresh(); S.place(1, 10.0, 6.4, -Math.PI / 2); S.place(0, -1.9, 6.4, Math.PI / 2);
    let elim = null;
    S.hold(0, { mx: 1 }, 1.8);
    for (let k = 0; k < 16 && !elim; k++) {
      S.hold(0, { mx: 1 }, 0.15); S.hold(0, { mx: 1, punch: true }, 0.05);
      elim = S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    }
    S.run(2.5);
    elim = elim || S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    return { ok: !!elim && elim.cause === 'fall' && elim.by === 'P1', detail: JSON.stringify(elim || { state: S.f(1).state, hp: Math.round(S.f(1).hp), p2: S.pos(1), p1: S.pos(0), lastPunch: S.f(0).lastPunch }) };`,
  bomb_blast: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 2, 3.6);
    const hp0 = S.f(1).hp;
    MIZAN.bomb(2.7, 3.6, 0.4);
    S.run(0.7);
    const f = S.f(1), heard = S.audio().some((e) => e.event === 'explosion');
    return { ok: heard && (f.hp < hp0 || f.state === 'ko'), detail: 'hp ' + hp0 + '->' + Math.round(f.hp) + ' state ' + f.state + ' explosionSound ' + heard };`,
  grab_throw: `
    S.fresh(); S.place(0, -1, 4.0, 0); S.place(1, -1, 4.9, 0);
    S.f(1).knockout({ x: 0, y: 0, z: 0 }, 4);
    S.run(0.4);
    S.hold(0, { grab: true }, 0.05); S.run(0.25);
    const held = !!S.f(0).holding;
    S.hold(0, { mz: 1 }, 0.7); const pb = S.pos(1); S.hold(0, { mz: 1, grab: true }, 0.05); const lt = S.f(0).lastThrow, pa = S.pos(1); S.run(0.3); const pc = S.pos(1); S.run(1.2);
    const p = S.pos(1), elim = S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    return { ok: held && (p[2] > 5.5 || !!elim), detail: 'held ' + held + ' before ' + pb + ' at throw ' + pa + ' +0.3 ' + pc + ' throw ' + JSON.stringify(lt) + ' victim at ' + p.join(',') + (elim ? ' eliminated:' + elim.cause : '') };`,
  bounce_pad: `
    S.fresh(); S.place(1, -6, -3);
    const b = MIZAN.game.arena.bouncers[0];
    S.f(0).body.setTranslation({ x: b.pos[0], y: 3.0, z: b.pos[2] }, true);
    let maxY = 0, bounced = false;
    for (let i = 0; i < 120; i++) { S.run(1 / 60); const y = S.pos(0)[1]; if (i > 20) maxY = Math.max(maxY, y); }
    bounced = S.events().some((e) => e.type === 'bounce');
    return { ok: bounced && maxY > 3.0, detail: 'bounce event ' + bounced + ' max height after contact ' + maxY.toFixed(2) };`,
  seesaw_moves: `
    S.fresh(); S.place(1, 6, -4);
    const sw = MIZAN.game.arena.seesaws[0], r0 = sw.body.rotation();
    const lay = MIZAN.game.arena.layout.seesaws[0];
    const ex = lay.pos[0] + Math.cos(lay.rot) * 1.3, ez = lay.pos[2] - Math.sin(lay.rot) * 1.3;
    S.f(0).body.setTranslation({ x: ex, y: 2.5, z: ez }, true);
    let d = 0, trace = [];
    for (let i = 0; i < 72; i++) { S.run(1 / 60); const r1 = sw.body.rotation(); const di = Math.abs(r1.x - r0.x) + Math.abs(r1.z - r0.z) + Math.abs(r1.y - r0.y); d = Math.max(d, di); if (i % 12 === 0) trace.push(di.toFixed(3) + '@y' + S.pos(0)[1]); }
    return { ok: d > 0.05, detail: 'max plank rotation change ' + d.toFixed(3) + ' trace ' + trace.join(' ') };`,
  fall_eliminates: `
    S.fresh(); S.f(0).gripN = 99; S.place(0, 0, 9.5); S.place(1, -5, -3);      // hands too tired to catch the rim (ledge.js); ledge_catch covers the catch
    S.run(3.0);
    const e = S.events().find((e) => e.type === 'eliminated' && e.who === 'P1');
    const f = S.f(0);
    return { ok: !!e && e.cause === 'fall' && f.lives === MIZAN.game.settings.lives - 1, detail: JSON.stringify(e) + ' lives ' + f.lives };`,
  round_flow_bots: `
    S.fresh({ bots: true, lives: 1 });
    let st = null;
    for (let k = 0; k < 150 && !st; k++) { S.run(1.0); const m = MIZAN.game.match.state; if (m === 'roundEnd' || m === 'results' || MIZAN.game.match.round > 1) st = m; }
    const ev = S.events().find((e) => e.type === 'round_end');
    return { ok: !!ev, detail: 'round_end ' + JSON.stringify(ev) + ' after ' + MIZAN.game.time.toFixed(1) + 's sim' };`,
  ice_freezes: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 2, 3.6);
    MIZAN.bomb(2.6, 3.6, 0.3, 'ice'); S.run(0.5);
    const fr = S.f(1).buffs.frozen;
    MIZAN.input('v1', { mx: 1 }); S.run(1.0); const p1 = S.pos(1); S.run(0.5); const p2 = S.pos(1); MIZAN.input('v1', {});
    // ODE spaz: freezing zeroes balance, so the statue topples (spaz_node.cc); what must hold is
    // that the stick cannot drive it (the roller motor gets no force and no direction)
    const os = S.f(1).os;
    const still = MIZAN.game.ode ? os.balance === 0 && Math.abs(os.lrNorm) < 0.01 && Math.abs(os.udNorm) < 0.01
      : Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) < 0.15 || S.f(1).state === 'ko';
    return { ok: fr > 3.5 && still, detail: 'frozen for ' + fr.toFixed(2) + ' s; moved while frozen ' + Math.hypot(p2[0] - p1[0], p2[2] - p1[2]).toFixed(2) };`,
  sticky_sticks: `
    S.fresh(); S.place(0, -5, -6.5); S.place(1, 2, 6.4);
    const pv = S.pos(1);
    MIZAN.throwBomb('sticky', [0.6, 1.0, 6.4], [6, 1.5, 0], 0); S.run(0.5);
    const b = MIZAN.bombs()[0] || {}; b.victimAtThrow = pv;
    const p0 = S.pos(1); S.hold(1, { mx: 1 }, 0.6); const p1 = S.pos(1); const b1 = MIZAN.bombs()[0] || {};
    const rode = b1.pos && Math.hypot(b1.pos[0] - p1[0], b1.pos[2] - p1[2]) < 0.8;
    S.run(3);
    return { ok: b.stuck === 'P2' && rode && S.audio().some((e) => e.event === 'explosion'), detail: 'victim at throw ' + b.victimAtThrow + ' stuck to ' + b.stuck + ', rode along ' + rode + ', bomb ' + JSON.stringify(b1.pos) + ' victim ' + p1.join(',') };`,
  impact_on_contact: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 4, -3);
    MIZAN.throwBomb('impact', [-1, 2.5, 2], [2, 2, 0], 0);
    let t = 0; while (t < 2 && !S.audio().some((e) => e.event === 'explosion')) { S.run(1 / 60); t += 1 / 60; }
    return { ok: t < 1.5, detail: 'exploded ' + t.toFixed(2) + ' s after the throw (fuse would be 20 s)' };`,
  land_mine_trigger: `
    S.fresh(); S.place(0, -5, -3); S.place(1, -1, 3.8, Math.PI / 2);
    MIZAN.bomb(1.5, 3.8, null, 'land_mine', 0.2); S.run(1.0);
    const early = MIZAN.bombs()[0]?.armed; S.run(1.0); const armed = MIZAN.bombs()[0]?.armed;
    const hp0 = S.f(1).hp; S.hold(1, { mx: 1 }, 1.0); S.run(0.5);
    const boom = S.audio().some((e) => e.event === 'explosion');
    return { ok: !early && armed && boom && (S.f(1).hp < hp0 || S.f(1).state !== 'normal'), detail: 'armed@1s ' + early + ' armed@2s ' + armed + ' boom ' + boom + ' hp ' + hp0 + '->' + Math.round(S.f(1).hp) + ' ' + S.f(1).state };`,
  shield_absorbs: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 2, 3.6);
    MIZAN.give(1, 'shield');
    MIZAN.bomb(2.7, 3.6, 0.3); S.run(0.6);
    const f = S.f(1);
    return { ok: f.hp === 1000 && f.state === 'normal' && f.buffs.shield < 650, detail: 'hp ' + Math.round(f.hp) + ' shield left ' + Math.round(f.buffs.shield) + ' state ' + f.state };`,
  curse_explodes: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 3, 3);
    MIZAN.give(1, 'curse'); S.run(4.5);
    const before = S.audio().some((e) => e.event === 'explosion'); S.run(1.0);
    const after = S.audio().some((e) => e.event === 'explosion');
    return { ok: !before && after && S.f(1).state !== 'normal', detail: 'boom before 5 s ' + before + ', after ' + after + ', victim ' + S.f(1).state + ' hp ' + Math.round(S.f(1).hp) };`,
  powerup_dist: `
    const R = MIZAN.game.rng, c = {}; let last = null;
    for (let i = 0; i < 2100; i++) { const k = MIZAN.pick(last); last = k; c[k] = (c[k] || 0) + 1; }
    const ok = Object.keys(c).length === 9 && c.health < c.ice && c.mines < c.ice;
    return { ok, detail: JSON.stringify(c) };`,
  jump_height: `
    S.fresh(); S.place(1, 6, -6.5); S.place(0, -6.5, -2);
    S.run(0.3); const y0 = S.pos(0)[1]; let top = y0, air = 0;
    S.hold(0, { jump: true }, 1 / 60);
    for (let i = 0; i < 90; i++) { S.run(1 / 60); const y = S.pos(0)[1]; top = Math.max(top, y); if (y > y0 + 0.02) air++; }
    const rise = top - y0;
    // Rapier capsule: the 1-D spring estimate (tools/port/sim_jump.py) 0.60-0.72. ODE spaz: the real
    // multi-body port gives 0.45 m on a flat plane (head and pelvis hang on soft joints, so less
    // than the rigid 1-D estimate); here we check the game reproduces it.
    const [lo, hi, src] = MIZAN.game.ode ? [0.4, 0.6, 'ODE spaz on a plane: 0.45'] : [0.55, 0.8, 'Ballistica 1-D sim: 0.60-0.72'];
    return { ok: rise > lo && rise < hi, detail: 'centre rise ' + rise.toFixed(3) + ' m (' + src + '), airtime ' + (air / 60).toFixed(2) + ' s' };`,
  jump_late_press: `
    S.fresh(); S.place(1, 6, -4); S.place(0, -4.5, 2.5);
    S.f(0).body.setTranslation({ x: -4.5, y: 2.6, z: 2.5 }, true); S.f(0).body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    let landed = -1; for (let i = 0; i < 80 && landed < 0; i++) { S.run(1 / 60); if (S.f(0).grounded) landed = i; }
    S.run(0.6);                                   // standing (landing bounce settled): press now must jump
    const y0 = S.pos(0)[1]; S.hold(0, { jump: true }, 1 / 60); S.run(0.15); const y1 = S.pos(0)[1], ok1 = y1 > y0 + 0.2;
    // jump buffer (game-feel pass): a press 0.1 s before touching down jumps on landing; a press 0.3 s
    // before is still ignored. Compared with the same drop and no press (the landing itself can bounce).
    const drop = () => { S.run(1.0); S.f(0).body.setTranslation({ x: -4.5, y: 1.4, z: 2.5 }, true); S.f(0).body.setLinvel({ x: 0, y: 0, z: 0 }, true); S.run(2 / 60); };      // (two steps: until then his feet still remember the ground he was lifted from)
    const settle = () => { let k = 0; while (!S.f(0).grounded && k++ < 120) S.run(1 / 60); const yl = S.pos(0)[1]; let top = yl; for (let i = 0; i < 40; i++) { S.run(1 / 60); top = Math.max(top, S.pos(0)[1]); } return top - yl; };
    // reference drop without a press: the height at each frame, and the frame it lands on
    drop(); const traj = []; let landF = -1;
    for (let i = 0; i < 120 && landF < 0; i++) { S.run(1 / 60); traj.push(S.pos(0)[1]); if (S.f(0).grounded) landF = i; }
    const topNo = settle();
    // same drop, press once the body is as low as it was lead seconds before the reference landing
    const pressAt = (lead) => {
      const yPress = traj[Math.max(0, landF - Math.round(lead * 60))]; drop();
      for (let i = 0; i < 120 && S.pos(0)[1] > yPress; i++) S.run(1 / 60);
      MIZAN.input('v0', { jump: true }); S.run(1 / 60); MIZAN.input('v0', {}); return settle();
    };
    const lead = MIZAN.game.ode ? 0.1 : 0.03;   // ODE buffer 0.18 s, Rapier 0.056 s
    const topEarly = pressAt(0.3), topBuf = pressAt(lead);
    const ok2 = topEarly < topNo + 0.15, ok3 = topBuf > topNo + 0.2;
    return { ok: ok1 && ok2 && ok3, detail: 'ground press jumps ' + ok1 + ' (' + y0 + '->' + y1 + '); press 0.3 s early ignored ' + ok2 + ' (' + topEarly.toFixed(2) + '), press ' + lead + ' s early buffered ' + ok3 + ' (' + topBuf.toFixed(2) + '); no press ' + topNo.toFixed(2) };`,
  bomb_two_press: `
    S.fresh(); S.place(1, 6, -4); S.place(0, -3, 2.5);
    S.hold(0, { bomb: true }, 0.1); S.run(0.4);
    const stillHolding = !!S.f(0).holding;
    S.hold(0, { bomb: true }, 0.05); S.run(0.1);
    const thrown = !S.f(0).holding && !!S.f(0).lastThrow;
    return { ok: stillHolding && thrown, detail: 'after first press+release holding=' + stillHolding + ', second press threw=' + thrown + ' ' + JSON.stringify(S.f(0).lastThrow) };`,
  throw_aim: `
    S.fresh(); S.place(1, 6, -4); S.place(0, -3, 2.5, 0);           // facing +z (towards camera)
    S.hold(0, { bomb: true }, 0.05); S.run(0.7);
    MIZAN.input('v0', { mx: 1, punch: true }); S.run(1 / 60); MIZAN.input('v0', {});
    const lt = S.f(0).lastThrow; S.run(0.05); const b = MIZAN.bombs()[0];
    const v = lt.vel;
    return { ok: v[0] > 3 && Math.abs(v[2]) < Math.abs(v[0]) && lt.dv[1] > 0, detail: 'aimed right while facing +z: launch ' + JSON.stringify(v) + ' power ' + lt.power };`,
  throw_run_vs_stand: `
    const land = (run) => {
      S.fresh(); S.place(1, 6, -6.5); S.place(0, -6, 6.4, Math.PI / 2);
      S.hold(0, { bomb: true }, 0.05); S.run(0.7);
      if (run) S.hold(0, { mx: 1 }, 0.9);
      const x0 = S.pos(0)[0];
      MIZAN.input('v0', { mx: run ? 1 : 0, bomb: true }); S.run(1 / 60); MIZAN.input('v0', {});
      for (let i = 0; i < 120; i++) { S.run(1 / 60); const b = MIZAN.bombs()[0]; if (b && b.pos[1] < 0.35) return +(b.pos[0] - x0).toFixed(2); }
      const b = MIZAN.bombs()[0]; return b ? +(b.pos[0] - x0).toFixed(2) : null;
    };
    const stand = land(false), run = land(true);
    return { ok: stand != null && run != null && run > stand + 2 && stand < 2, detail: 'bomb landed ' + stand + ' m ahead standing still, ' + run + ' m ahead when running' };`,
  pro_trick_back: `
    S.fresh(); S.place(1, 6, -4); S.place(0, -3, 2.5, 0);
    MIZAN.input('v0', { bomb: true }); S.run(0.7);                         // pull a bomb out and keep the button down...
    MIZAN.input('v0', { mz: 1, bomb: true }); S.run(0.05);
    MIZAN.input('v0', { mz: 1, bomb: true, grab: true }); S.run(1 / 60);   // ...then throw with grab
    MIZAN.input('v0', {}); const lt = S.f(0).lastThrow;
    return { ok: lt && lt.pro && lt.dv[2] < 0, detail: JSON.stringify(lt) };`,
  run_buildup: `
    S.fresh(); S.place(0, -7.0, -4.6, Math.PI / 2); S.place(1, 7, 4);
    const sp = (i) => { const v = S.f(i).body.linvel(); return Math.hypot(v.x, v.z); };
    const curve = [];
    for (let k = 0; k < 11; k++) { S.hold(0, { mx: 1 }, 0.25); curve.push(sp(0).toFixed(2)); }
    const top = 6.45 * S.f(0).def.speed, early = +curve[0], late = +curve[10], xEnd = S.pos(0)[0];
    S.fresh(); S.place(0, -6, -4.6, Math.PI / 2); S.place(1, 7, 4);
    S.hold(0, { mx: 1, walk: true }, 1.2); const walk = sp(0);
    return { ok: early < 3.6 && late > top * 0.8 && late < top * 1.1 && walk < 2.8, detail: 'speed every 0.25 s [' + curve.join(' ') + '] top ' + top.toFixed(2) + ' (end x ' + xEnd.toFixed(1) + '), walk button ' + walk.toFixed(2) };`,
  grab_delay_cooldown: `
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.75, Math.PI);
    MIZAN.input('v0', { grab: true }); S.run(1 / 60); MIZAN.input('v0', {});
    const instant = !!S.f(0).holding; S.run(0.1); const after = !!S.f(0).holding;
    return { ok: !instant && after && S.f(0).holding.kind === 'fighter', detail: 'held on press frame ' + instant + ', held 0.1 s later ' + after };`,
  carry_walks: `
    S.fresh(); S.place(0, -6, -5, Math.PI / 2); S.place(1, -5.3, -5, -Math.PI / 2);
    S.f(1).knockout({ x: 0, y: 0, z: 0 }, 6); S.run(0.4);
    S.hold(0, { grab: true }, 0.05); S.run(0.2);
    const held = !!S.f(0).holding;
    S.hold(0, { mx: 1 }, 1.5); const v = S.f(0).body.linvel(), sp = Math.hypot(v.x, v.z);
    return { ok: held && sp < 2.9, detail: 'holding ' + held + ', speed while carrying ' + sp.toFixed(2) + ' m/s (walk pace ' + (0.3 * 7.68 * S.f(0).def.speed).toFixed(2) + ')' };`,
  carry_limp: `
    // picked up while standing: the victim goes limp, arms and legs dangle and swing (ODE: Ballistica's
    // split, core bodies in ODE and the limbs on a display ragdoll); set down and up again: animated
    S.fresh(); S.place(0, -6, -5, Math.PI / 2); S.place(1, -5.3, -5, -Math.PI / 2); S.run(0.3);
    const v = S.f(1), B = v.anim.bones, W = () => B.handL.getWorldPosition(new MIZAN.THREE.Vector3()).sub(B.spine.getWorldPosition(new MIZAN.THREE.Vector3()));
    S.hold(0, { grab: true }, 0.05); S.run(0.25);
    const held = !!S.f(0).holding, limp = v.ragdoll.active;
    let swing = 0; const h0 = W();
    for (let i = 0; i < 40; i++) { S.hold(0, { mx: i % 20 < 10 ? 1 : -1 }, 1 / 30); swing = Math.max(swing, W().distanceTo(h0)); }
    const c = v.center(); MIZAN.cam({ pos: [c.x + 1.6, c.y + 1.2, c.z + 3.2], look: [c.x, c.y, c.z], fov: 40 });
    return { ok: held && limp && swing > 0.08, detail: 'holding ' + held + ', victim limbs on ragdoll ' + limp + (v.ragdoll.pinned ? ' (pinned to ODE core)' : '') + ', hand swung ' + swing.toFixed(2) + ' m relative to the chest while carried' };`,
  carry_limp_recover: `
    // dropped: once standing again the ragdoll limbs are gone and the animator has them back
    S.fresh(); S.place(0, -6, -5, Math.PI / 2); S.place(1, -5.3, -5, -Math.PI / 2); S.run(0.3);
    const v = S.f(1);
    S.hold(0, { grab: true }, 0.05); S.run(0.5);
    const was = v.ragdoll.active;
    S.f(0).dropHeld(); S.run(4);
    return { ok: was && !v.ragdoll.active && v.state === 'normal', detail: 'limp while held ' + was + ', 4 s after the drop: ragdoll ' + v.ragdoll.active + ', state ' + v.state };`,
  held_punch_escape: `
    S.fresh(); S.place(0, 2, -5, 0); S.place(1, 2, -4.3, Math.PI);
    S.hold(0, { grab: true }, 0.05); S.run(0.2);
    const held = S.f(0).holding?.kind === 'fighter';
    const hp0 = S.f(0).hp;
    S.hold(1, { punch: true }, 0.05); S.run(0.3);
    const free = !S.f(0).holding;
    return { ok: held && free && S.f(0).hp < hp0, detail: 'grabbed awake ' + held + ', escaped by punching ' + free + ', holder hp ' + hp0 + '->' + S.f(0).hp };`,
  held_overhead: `
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.75, Math.PI);
    S.hold(0, { grab: true }, 0.05);
    const tr = []; let low = 0;
    for (let k = 0; k < 12; k++) { S.run(0.15); const d = S.pos(1)[1] - S.pos(0)[1]; tr.push(d.toFixed(2)); if (k >= 2 && S.f(0).holding && d < 0.5) low++; }
    return { ok: !!S.f(0).holding && low === 0, detail: 'victim centre above holder every 0.15 s [' + tr.join(' ') + '] holding ' + !!S.f(0).holding + ' victim ' + S.f(1).state + ' koT ' + S.f(1).koT.toFixed(2) };`,
  crate_carry_throw: `
    S.fresh(); S.place(1, -7, -4); S.place(0, 0, 3.6, 0);
    const G = MIZAN.game, it = G.items.spawnCrate([0, 0.45, 4.45], 0); S.run(0.5);
    S.hold(0, { grab: true }, 0.05); S.run(0.1);
    const held = !!S.f(0).holding && S.f(0).holding.ent === it, tr = []; let low = 0;
    for (let k = 0; k < 8; k++) { S.run(0.15); const p = it.body.translation(), d = p.y - S.pos(0)[1]; tr.push(d.toFixed(2)); if (k >= 2 && d < 0.6) low++; }
    S.hold(0, { mx: 1 }, 0.5);                                  // carry it a few steps
    const c0 = it.body.translation(), carried = !!S.f(0).holding;
    S.hold(0, { mx: 1, punch: true }, 0.05); S.run(2.5);                   // thrown further since the game-feel run assist: give it time to settle
    const c1 = it.body.translation(), dx = c1.x - c0.x, v = it.body.linvel();
    return { ok: held && carried && low === 0 && dx > 0.8 && Math.hypot(v.x, v.y, v.z) < 1, detail: 'held ' + held + ', crate centre above carrier every 0.15 s [' + tr.join(' ') + '], still carried after walking ' + carried + ', thrown ' + dx.toFixed(2) + ' m along the stick, rests at y ' + c1.y.toFixed(2) + ' speed ' + Math.hypot(v.x, v.y, v.z).toFixed(2) + ' (mass ' + it.body.mass().toFixed(2) + ')' };`,
  barrel_punch_roll: `
    // punches take their force from momentum: run at the barrel and punch when close; the
    // control run stops the same way without the punch (bumping it with the body)
    const G = MIZAN.game, go = (punch) => {
      S.fresh(); S.place(1, 7, -6.5); S.place(0, -4.0, 6.6, Math.PI / 2);
      const it = G.items.spawnBarrel([0, 0.5, 6.6], 0); S.run(0.4);
      const b0 = it.body.translation(); let k = 0;
      while (k++ < 200 && it.body.translation().x - S.pos(0)[0] > 1.1) S.hold(0, { mx: 1 }, 1 / 60);
      S.hold(0, { mx: 1, punch }, 0.05); S.hold(0, {}, 0.05); S.run(1.2);
      return { d: it.body.translation().x - b0.x, y: it.body.translation().y, hit: S.f(0).punchHit?.has(it) };
    };
    const a = go(true), b = go(false);
    return { ok: a.hit && a.d > 1.0 && a.d > b.d + 0.5, detail: 'barrel knocked ' + a.d.toFixed(2) + ' m by a running punch (fist hit it: ' + a.hit + '), ' + b.d.toFixed(2) + ' m by the same run without punching; rests at y ' + a.y.toFixed(2) };`,
  crate_footing: `
    S.fresh(); S.place(1, -7, -4); S.place(0, 0, 5.4, 0);
    const G = MIZAN.game, it = G.items.spawnCrate([0, 0.45, 6.6], 0); S.run(0.4);
    S.f(0).body.setTranslation({ x: 0, y: 2.4, z: 6.6 }, true); S.run(1.5);   // dropped onto it
    const p = S.pos(0), c = it.body.translation();
    return { ok: p[1] > 1.2 && Math.hypot(p[0] - c.x, p[2] - c.z) < 0.6 && S.f(0).grounded, detail: 'dropped onto the crate: wrestler centre y ' + p[1] + ' over crate at ' + [c.x, c.y, c.z].map((v) => v.toFixed(2)).join(',') + ' grounded ' + S.f(0).grounded };`,
  clay_dent_punch: `
    // a landed punch presses a dent into the victim's clay where the fist hit; a health pack smooths it out
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI);
    const v = S.f(1), hp0 = v.hp;
    S.hold(0, { punch: true }, 0.05); S.run(0.5);
    const c1 = MIZAN.clay(1), hp1 = v.hp, d0 = c1.dents[0] || {};
    MIZAN.give(1, 'health'); S.run(1.5);
    const c2 = MIZAN.clay(1);
    return { ok: hp1 < hp0 && c1.dents.length >= 1 && d0.depth > 0.012 && d0.p[1] < v.clay.neckY && c2.dents.length === 0, detail: 'hp ' + Math.round(hp0) + '->' + Math.round(hp1) + ', dents after the punch ' + JSON.stringify(c1.dents) + ' (neck at ' + v.clay.neckY.toFixed(2) + '), after healing ' + c2.dents.length };`,
  flatten_drop: `
    // a hard landing squashes the wrestler flat: stunned while flat, then springs back and walks again
    S.fresh(); S.place(1, 7, 4); S.place(0, -3, 3.5, 0);
    const f = S.f(0); MIZAN.clearLogs();
    f.body.setTranslation({ x: -3, y: 4.6, z: 3.5 }, true); f.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    let flatAt = null, minFlat = 1;
    for (let i = 0; i < 90 && !flatAt; i++) { S.run(1 / 60); const e = S.events().find((x) => x.type === 'flatten'); if (e) flatAt = e; }
    const during = MIZAN.clay(0), x0 = S.pos(0)[0];
    S.hold(0, { mx: 1 }, 0.25); const movedWhileFlat = S.pos(0)[0] - x0;
    S.run(1.6); const after = MIZAN.clay(0), x1 = S.pos(0)[0];   // control is back after the hold; the wobble lasts ~1.3 s
    S.hold(0, { mx: 1 }, 0.6); const movedAfter = S.pos(0)[0] - x1;
    return { ok: !!flatAt && during.flat > 0.5 && movedWhileFlat < 0.15 && Math.abs(after.flat) < 0.05 && movedAfter > 0.6 && f.state === 'normal', detail: 'event ' + JSON.stringify(flatAt) + ', squash while flat ' + during.flat + ' (hold ' + during.hold + ' s), moved ' + movedWhileFlat.toFixed(2) + ' m while flat, ' + movedAfter.toFixed(2) + ' m after springing back (squash ' + after.flat + ')' };`,
  blast_crater: `
    // a bomb going off on the grass leaves a crater in the ground clay; a new match starts clean
    S.fresh(); S.place(0, -8, -4); S.place(1, 8, -4);
    const before = MIZAN.craters().length;
    MIZAN.bomb(-3, 3.2, 0.05, 'normal', 0.3, 0); S.run(0.4);
    const cr = MIZAN.craters();
    S.fresh();
    return { ok: before === 0 && cr.length === 1 && Math.hypot(cr[0][0] + 3, cr[0][1] - 3.2) < 0.6 && MIZAN.craters().length === 0, detail: 'craters before ' + before + ', after the blast ' + JSON.stringify(cr) + ', after a new match ' + MIZAN.craters().length };`,
  punch_timing_hand: `
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI);
    const f = S.f(0); f.anim.stepFps = 0;            // continuous pose so the drawn hand can be compared every frame
    const hp0 = S.f(1).hp; let maxGap = 0, gapAtHit = null, t = 0;
    MIZAN.input('v0', { punch: true });
    for (let i = 0; i < 20; i++) {
      S.run(1 / 60); t += 1 / 60; if (i === 1) MIZAN.input('v0', {});
      if (f.punchMs * 1000 >= 88 && f.punchSteps > 0) {
        const h = f.anim.bones[f.punchRight ? 'handR' : 'handL'].getWorldPosition(new MIZAN.THREE.Vector3());
        const gap = h.distanceTo(f.fist); maxGap = Math.max(maxGap, gap);
        if (f.lastPunch && gapAtHit === null) gapAtHit = gap;
      }
    }
    const lp = f.lastPunch || {};
    // the drawn fist must sit on the hitbox, at the hit and in flight (every fighter: mizan/castpunch.mjs)
    return { ok: lp.ms >= 80 && lp.ms <= 200 && gapAtHit !== null && gapAtHit < 0.04 && maxGap < 0.06 && S.f(1).hp < hp0, detail: 'hit at ' + lp.ms + ' ms ' + JSON.stringify(lp) + ', drawn hand to fist/hitbox: max ' + maxGap.toFixed(3) + ' m, at the hit ' + (gapAtHit ?? NaN).toFixed(3) + ' m; victim hp ' + hp0 + '->' + Math.round(S.f(1).hp) };`,
  punch_stand_vs_run: `
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI);
    S.run(1.0); S.hold(0, { punch: true }, 0.05); S.run(0.4);
    const stand = S.f(0).lastPunch || {}, standHp = 1000 - S.f(1).hp;
    S.fresh(); S.place(0, -7.0, -4.6, Math.PI / 2); S.place(1, 7, 4);
    S.hold(0, { mx: 1 }, 2.4);
    const p = S.pos(0); S.place(1, p[0] + 1.5, p[2], -Math.PI / 2);
    S.hold(0, { mx: 1, punch: true }, 0.05); S.hold(0, { mx: 1 }, 0.3);
    const run = S.f(0).lastPunch || {}, runHp = 1000 - S.f(1).hp, st = S.f(1).state;
    return { ok: standHp > 0 && runHp > standHp * 3, detail: 'standing punch ' + Math.round(standHp) + ' HP ' + JSON.stringify(stand) + ' | running punch ' + Math.round(runHp) + ' HP, victim ' + st + ' ' + JSON.stringify(run) };`,
  hand_steady_run: `
    S.fresh(); S.place(0, -7.0, -4.6, Math.PI / 2); S.place(1, 7, 4);
    const f = S.f(0); f.anim.stepFps = 0;
    const V = MIZAN.THREE.Vector3, loc = (w) => { const t = f.body.translation(), c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = w.x - t.x, dz = w.z - t.z; return new V(dx * c - dz * s, w.y - t.y, dx * s + dz * c); };
    const path = [];
    for (let i = 0; i < 150; i++) { MIZAN.input('v0', { mx: 1 }); S.run(1 / 60); path.push(loc(f.anim.bones.handL.getWorldPosition(new V()))); }
    MIZAN.input('v0', {});
    let maxStep = 0, jerk = 0; const tail = path.slice(60);
    for (let i = 1; i < tail.length; i++) maxStep = Math.max(maxStep, tail[i].distanceTo(tail[i - 1]));
    for (let i = 2; i < tail.length; i++) jerk += tail[i].clone().sub(tail[i - 1]).sub(tail[i - 1].clone().sub(tail[i - 2])).lengthSq();
    jerk = Math.sqrt(jerk / (tail.length - 2));
    const ys = tail.map((p) => p.y), zs = tail.map((p) => p.z);
    return { ok: maxStep < 0.12, detail: 'left hand in the body frame while running 1-2.5 s: max move per frame ' + maxStep.toFixed(3) + ' m, rms frame-to-frame change of motion ' + jerk.toFixed(4) + ' m, swing y ' + (Math.max(...ys) - Math.min(...ys)).toFixed(2) + ' z ' + (Math.max(...zs) - Math.min(...zs)).toFixed(2) + ' m' };`,
  no_nans_4bots: `
    S.fresh({ bots: true, four: true });
    let bad = null;
    for (let k = 0; k < 60 && !bad; k++) {
      S.run(0.5);
      for (const f of MIZAN.game.fighters) { const p = S.posOf(f); if (!p.every(Number.isFinite)) bad = f.name + ' ' + p; }
      for (const it of MIZAN.game.items.list) { const t = it.body.translation(); if (![t.x, t.y, t.z].every(Number.isFinite)) bad = it.kind; }
    }
    return { ok: !bad, detail: bad || '30s of 4-bot chaos, every body finite' };`,
  rope_run: `
    // running at the ropes: they stretch and fling you back into the ring
    S.fresh(); S.place(1, -8, 5); S.place(0, -1.2, -0.4, Math.PI / 2);
    S.f(0).body.setTranslation({ x: -1.2, y: 1.3, z: -0.4 }, true); S.run(0.4);
    S.hold(0, { mx: 1 }, 1.4); S.run(0.8);
    const r = S.events().filter((e) => e.type === 'rope'), p = S.pos(0);
    return { ok: r.length > 0 && p[0] < 2.7 && p[1] > 0.8, detail: 'rope hits ' + JSON.stringify(r) + ', ended at ' + p.join(',') + ' (posts at x 2.7)' };`,
  rope_walk: `
    // walking slowly you slip between the ropes and climb out of the ring
    S.fresh(); S.place(1, -8, 5); S.place(0, 0, -0.4, Math.PI / 2);
    S.f(0).body.setTranslation({ x: 0, y: 1.3, z: -0.4 }, true); S.run(0.4);
    S.hold(0, { mx: 1, walk: true }, 3.5);
    const r = S.events().filter((e) => e.type === 'rope'), p = S.pos(0);
    return { ok: r.length === 0 && p[0] > 3.3, detail: 'rope hits ' + r.length + ', ended at ' + p.join(',') };`,
  rope_fling: `
    // knocked flying at the ropes: the limp body bounces back in instead of leaving the ring
    S.fresh(); S.place(0, -8, 5); S.place(1, 0.5, -0.4, Math.PI / 2);
    S.f(1).body.setTranslation({ x: 0.5, y: 1.3, z: -0.4 }, true); S.run(0.4);
    S.f(1).knockout({ x: 9, y: 2.5, z: 0 }, 2.5); S.run(1.6);
    const r = S.events().filter((e) => e.type === 'rope'), p = S.pos(1);
    return { ok: r.length > 0 && p[0] < 2.9, detail: 'rope hits ' + JSON.stringify(r) + ', ended at ' + p.join(',') };`,
  clay_slam_spring: `
    // jump, press jump again in the air: you dive; landing on a clay bed packs it into a spring
    S.fresh(); const C = MIZAN.game.arena.clay; S.place(1, 8, -3); S.place(0, -5.8, 6.0);
    S.hold(0, { jump: true }, 0.05); S.run(0.25); S.hold(0, { jump: true }, 0.05); S.run(0.5);
    const st = C.snapshot()[0].state, slam = S.events().find((e) => e.type === 'slam');
    // now step off and back on: the spring launches you
    S.run(1.0); let top = 0; for (let i = 0; i < 90; i++) { S.run(1 / 60); top = Math.max(top, S.pos(0)[1]); }
    const sp = S.events().filter((e) => e.type === 'spring');
    return { ok: st === 'spring' && slam?.shaped && sp.length > 0 && top > 2.5, detail: 'bed ' + st + ', slam ' + JSON.stringify(slam) + ', spring launches ' + sp.length + ', peak centre y ' + top.toFixed(2) };`,
  clay_blast_mud: `
    // a bomb going off on a bed splatters it into mud: walking through is half speed, no running
    S.fresh(); const C = MIZAN.game.arena.clay; S.place(1, 8, -3); S.place(0, 0, 8.0, Math.PI / 2);
    MIZAN.throwBomb('normal', [-5.8, 0.4, 6.0], [0, 0, 0], 0); S.run(3.4);
    const st = C.snapshot()[0];
    const speed = (x, z) => { S.place(0, x, z, Math.PI / 2); S.hold(0, { mx: 1 }, 0.6); const a = S.pos(0)[0]; S.hold(0, { mx: 1 }, 0.5); return (S.pos(0)[0] - a) / 0.5; };
    const inMud = speed(-7.3, 6.0), outMud = speed(-2.0, 8.0);
    return { ok: st.state === 'mud' && st.r > 1.6 && inMud < outMud * 0.65, detail: 'bed ' + JSON.stringify(st) + ', speed in mud ' + inMud.toFixed(2) + ' m/s vs ' + outMud.toFixed(2) + ' outside' };`,
  clay_slam_knock: `
    // the slam landing pushes people near you away (anywhere, not only on beds)
    S.fresh(); S.place(0, -2, 8.0, Math.PI / 2); S.place(1, -0.9, 8.0, -Math.PI / 2);
    const p0 = S.pos(1);
    S.hold(0, { jump: true }, 0.05); S.run(0.25); S.hold(0, { jump: true }, 0.05); S.run(0.6);
    const slam = S.events().find((e) => e.type === 'slam'), p1 = S.pos(1);
    return { ok: slam?.hits === 1 && p1[0] - p0[0] > 0.8, detail: 'slam ' + JSON.stringify(slam) + ', victim moved ' + (p1[0] - p0[0]).toFixed(2) + ' m' };`,
  clay_revert: `
    // shapes are temporary: the spring slumps back to soft clay after its time
    S.fresh(); const C = MIZAN.game.arena.clay; S.place(1, 8, -3); S.place(0, -5.8, 6.0);
    S.hold(0, { jump: true }, 0.05); S.run(0.25); S.hold(0, { jump: true }, 0.05); S.run(0.3);
    const a = C.snapshot()[0].state; S.place(0, -2, 8); S.run(9.5); const b = C.snapshot()[0].state;
    return { ok: a === 'spring' && b === 'soft', detail: 'after slam ' + a + ', 9.8 s later ' + b + '; events ' + JSON.stringify(S.events().filter((e) => e.type === 'clay')) };`,
  theft_steal: `
    // Titan (HEAVY) grabs and throws Relámpago (RUBBER): RUBBER pops out; Titan walks over and steals it
    S.fresh(); S.place(0, -4, 6.2, Math.PI / 2); S.place(1, -3.3, 6.2, -Math.PI / 2);
    S.f(1).knockout({ x: 0, y: 0, z: 0 }, 3); S.run(0.3);
    S.hold(0, { grab: true }, 0.05); S.run(0.6);
    const held = !!S.f(0).holding;
    S.hold(0, { mx: 1, grab: true }, 0.05); S.run(0.5);
    const T = MIZAN.game.traits, blob = T.snapshot().blobs[0];
    if (blob) S.walkTo(0, blob.pos[0], blob.pos[2], 3);
    const snap = T.snapshot(), ev = S.events().filter((e) => e.type.startsWith('trait'));
    const p0 = snap.fighters.find((x) => x.who === 'P1'), p1 = snap.fighters.find((x) => x.who === 'P2');
    return { ok: held && !!blob && p0.stolen === 'rubber' && p1.lost && S.f(0).effects.has('rubber') && S.f(0).effects.has('heavy'),
      detail: 'held ' + held + '; events ' + JSON.stringify(ev) + '; P1 ' + JSON.stringify(p0) + '; P2 ' + JSON.stringify(p1) };`,
  theft_reclaim: `
    // the victim runs to their own blob first and takes it back
    S.fresh(); S.place(0, -4, 6.2, Math.PI / 2); S.place(1, -3.3, 6.2, -Math.PI / 2);
    S.f(1).knockout({ x: 0, y: 0, z: 0 }, 0.6); S.run(0.2);
    S.hold(0, { grab: true }, 0.05); S.run(0.4);
    S.hold(0, { mx: 1, grab: true }, 0.05); S.run(0.5);
    S.place(0, -9, 2.5); S.run(1.2);                       // the thrower is elsewhere; the victim gets up (the blob lands meanwhile)
    const T = MIZAN.game.traits, blob = T.snapshot().blobs[0];
    if (blob) S.walkTo(1, blob.pos[0], blob.pos[2], 4);
    const ev = S.events().filter((e) => e.type === 'trait_back'), me = T.snapshot().fighters.find((x) => x.who === 'P2');
    return { ok: !!blob && ev.some((e) => e.cause === 'reclaim') && !me.lost, detail: 'blob ' + JSON.stringify(blob) + ' back ' + JSON.stringify(ev) + ' P2 ' + JSON.stringify(me) };`,
  theft_combo_slam: `
    // HEAVY + stolen RUBBER = BOUNCE QUAKE: a wide heavy slam that bounces you back up
    S.fresh(); S.place(0, -2, 6.4, Math.PI / 2); S.place(1, -0.6, 6.4, -Math.PI / 2);
    const T = MIZAN.game.traits, L = T.L;
    const slam = () => { S.hold(0, { jump: true }, 1 / 60); S.run(0.3); S.hold(0, { jump: true }, 1 / 60);
      let e = null, peak = 0, vmax = 0;
      for (let i = 0; i < 80; i++) { S.run(1 / 60); if (!e) { e = S.events().filter((x) => x.type === 'slam').pop() || null; continue; }
        peak = Math.max(peak, S.pos(0)[1]); vmax = Math.max(vmax, S.f(0).body.linvel().y); }
      return { e, rise: +(peak - 0.65).toFixed(2), vUp: +vmax.toFixed(2) }; };
    const plain = slam();
    S.run(1.5); S.place(0, -2, 6.4, Math.PI / 2); S.place(1, -0.6, 6.4, -Math.PI / 2);
    const b = L.drop(S.f(1), { x: -2, y: 0.7, z: 6.4 }); b.landed = true; L.step(0.5); L.touch(S.f(0), b); S.run(0.1);
    MIZAN.clearLogs();
    const combo = slam();
    return { ok: plain.e && combo.e && combo.e.bounce && !plain.e.bounce && combo.e.push > 8 && combo.e.r > 2.4 && combo.rise > 0.5 && combo.rise > plain.rise + 0.25,
      detail: 'heavy slam ' + JSON.stringify(plain) + ' | heavy+rubber slam ' + JSON.stringify(combo) };`,
  theft_timeout: `
    // a stolen trait lasts 12 s, then goes home
    S.fresh(); S.place(0, -6, 6.4); S.place(1, 6, 6.4);
    const L = MIZAN.game.traits.L, b = L.drop(S.f(1), { x: -6, y: 0.7, z: 6.4 }); b.landed = true; L.step(0.5); L.touch(S.f(0), b);
    S.run(11.5); const mid = L.traitsOf(S.f(0)).join('+');
    S.run(1); const after = L.traitsOf(S.f(0)).join('+'), back = L.traitsOf(S.f(1)).join('+');
    return { ok: mid === 'heavy+rubber' && after === 'heavy' && back === 'rubber', detail: 'at 11.5 s ' + mid + ', at 12.5 s ' + after + ', owner ' + back };`,
  mode_deathmatch: `
    // deathmatch.py: a kill scores 1 for the killer, the victim respawns (3 s for a team of one), own-goal costs 1
    S.fresh({ mode: 'deathmatch' }); S.place(0, -5, 2); S.place(1, 5, 2);
    S.f(1).lastHitBy = S.f(0); S.f(1).lastHitT = MIZAN.game.time; S.f(1).eliminate('fall');
    const a = MIZAN.rules().score.slice(), t0 = MIZAN.game.time;
    let back = null; for (let i = 0; i < 300 && back === null; i++) { S.run(1 / 60); if (S.f(1).alive) back = MIZAN.game.time - t0; }
    S.f(0).takeHit(50, { x: 0, y: 0, z: 0 }, S.f(0), 'blast'); S.f(0).eliminate('fall');
    const b = MIZAN.rules().score.slice();
    S.run(0.2);
    const st = MIZAN.state().match.state;
    return { ok: a[0] === 1 && a[1] === 0 && back !== null && back > 2.9 && back < 3.3 && b[0] === 0 && st === 'fight' && S.f(1).lives > 50,
      detail: 'after kill ' + a + ', P2 back after ' + (back && back.toFixed(2)) + ' s, after own-goal ' + b + ', match ' + st };`,
  mode_koth: `
    S.fresh({ mode: 'koth' }); S.place(1, -8, 4);
    S.f(0).body.setTranslation({ x: 0, y: 1.8, z: -0.4 }, true); S.run(1.0);
    MIZAN.clearLogs();
    S.run(3.05);
    const r1 = MIZAN.rules(), ticks = S.audio().filter((e) => e.event === 'countdown_tick').length;
    // P2 climbs in too: contested, the clock stops
    S.f(1).body.setTranslation({ x: 0.9, y: 1.8, z: -0.4 }, true); S.run(1.0);
    const c0 = MIZAN.rules().remaining[0]; S.run(2.0); const r2 = MIZAN.rules();
    return { ok: r1.holder === 'P1' && r1.remaining[0] <= 28 && r1.remaining[0] >= 26 && ticks >= 2 && r2.flag === 'contested' && r2.remaining[0] === c0,
      detail: 'alone 3 s: ' + r1.remaining[0] + ' s left, ' + ticks + ' ticks; both in: ' + r2.flag + ' ' + c0 + '->' + r2.remaining[0] };`,
  mode_meteor: `
    S.fresh({ mode: 'meteor' }); S.place(0, -5, 2); S.place(1, 5, 2);
    S.hold(0, { punch: true }, 0.1); S.hold(0, { bomb: true }, 0.1);
    const punched = S.f(0).stats.punches, bombsOut = S.f(0).bombsOut;
    let res = null;
    for (let i = 0; i < 14 * 4 && !res; i++) { S.run(0.25); }
    const ev = S.events(), meteors = ev.filter((e) => e.type === 'meteor').length, booms = S.audio().filter((e) => e.event === 'explosion').length;
    return { ok: punched === 0 && bombsOut === 0 && meteors >= 4 && booms >= 3 && MIZAN.rules().meteorTime < 2.0,
      detail: 'punches ' + punched + ', own bombs ' + bombsOut + ', meteors ' + meteors + ', explosions ' + booms + ', meteor_time ' + MIZAN.rules().meteorTime.toFixed(2) };`,
  curse_any_damage: `
    // spaz.py: if we're cursed, *any* damage blows us up
    S.fresh(); S.place(0, -5, 2); S.place(1, 5, 2);
    MIZAN.give(1, 'curse'); MIZAN.clearLogs();
    S.f(1).takeHit(10, { x: 0, y: 0, z: 0 }, S.f(0), 'punch'); S.run(0.2);
    const boom = S.audio().some((e) => e.event === 'explosion');
    return { ok: boom && S.f(1).buffs.curseT === 0, detail: 'explosion ' + boom + ' curseT ' + S.f(1).buffs.curseT };`,
  impact_soften: `
    // spaz.py: an impact that would kill leaves 10 hp, unless it is more than 200 over
    S.fresh(); S.place(0, -5, 2); S.place(1, 5, 2);
    S.f(1).hp = 150; S.f(1).takeHit(250, { x: 0, y: 0, z: 0 }, null, 'impact');
    const a = Math.round(S.f(1).hp), sa = S.f(1).state;
    S.f(0).hp = 100; S.f(0).takeHit(400, { x: 0, y: 0, z: 0 }, null, 'impact');
    return { ok: a === 10 && sa !== 'ko' && S.f(0).hp <= 0, detail: '150 hp - 250 impact -> ' + a + ' (' + sa + '); 100 hp - 400 impact -> ' + Math.round(S.f(0).hp) };`,
  damage_count: `
    // show_damage_count: a punch hit of 350+ shows '-X%'
    S.fresh(); S.place(1, 3.0, 6.0, -Math.PI / 2); S.place(0, -4.0, 6.0, Math.PI / 2); MIZAN.give(0, 'gloves');
    const seen = []; const orig = MIZAN.ui.damageCount.bind(MIZAN.ui); MIZAN.ui.damageCount = (t, ...r) => { seen.push(t); return orig(t, ...r); };
    let maxHp = 0;
    S.hold(0, { mx: 1 }, 1.0);
    for (let k = 0; k < 10; k++) { S.hold(0, { mx: 1 }, 0.12); S.hold(0, { mx: 1, punch: true }, 0.05); S.run(0.1); maxHp = Math.max(maxHp, S.f(0).lastPunch?.hp || 0); }
    MIZAN.ui.damageCount = orig;
    const dom = document.querySelectorAll('.dmgcount').length;
    return { ok: maxHp > 0 && (maxHp >= 350) === (seen.length > 0), detail: 'max punch ' + maxHp + ' hp, counts shown ' + JSON.stringify(seen) + ', on screen now ' + dom };`,
  // ---- 9.0: the arenas' machines (machines.js) and the weapons (weapons.js), with real bodies on both engines
  venue_ropes: `
    const G = MIZAN.game; S.fresh({ stage: 'ring' }); const X = G.arena.venue.machine.M.x; S.place(1, -5, -3); S.place(0, X - 2.6, 0, Math.PI / 2); MIZAN.input('v0', { mx: 1 }); let back = 0, x = 0;
    for (let k = 0; k < 90; k++) { S.run(1 / 60); x = Math.max(x, S.pos(0)[0]); back = Math.min(back, S.f(0).body.linvel().x); } MIZAN.input('v0', {});
    return { ok: back < -5 && S.f(0).alive && x < X + 1.1 && S.events().some((e) => e.type === 'rope'), detail: 'reached x ' + x.toFixed(2) + ', thrown back at ' + back.toFixed(1) + ' m/s, alive ' + S.f(0).alive };`,
  venue_train: `
    const G = MIZAN.game; S.fresh({ stage: 'station' }); const M = G.arena.venue.machine, b = M.M.buttons[0]; S.place(1, 1.5, -0.3); S.place(0, b[0], b[1] + 1.2); S.walkTo(0, b[0], b[1], 1.5); let up = 0; for (let k = 0; k < 220; k++) { S.run(1 / 60); up = Math.max(up, Math.hypot(S.f(1).body.linvel().x, S.f(1).body.linvel().z)); }
    const hit = S.f(1).hp < 1000 || !S.f(1).alive || S.f(1).lives < 2; return { ok: hit && S.f(1).lastWhat === 'train' && S.f(0).hp === 1000, detail: 'hp ' + Math.round(S.f(1).hp) + ', lives ' + S.f(1).lives + ', by ' + S.f(1).lastWhat + ', caller hp ' + Math.round(S.f(0).hp) };`,
  venue_ball: `
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(1, 2.6, 0); S.place(0, -1.75, 0, Math.PI / 2); let v = 0; for (let n = 0; n < 4 && S.f(1).hp === 1000; n++) { S.hold(0, { punch: true, mx: 0.3 }, 0.08); S.run(0.7); v = Math.max(v, Math.hypot(G.arena.venue.machine.vx, G.arena.venue.machine.vz)); }
    return { ok: S.f(1).hp < 1000 && S.f(1).lastWhat === 'ball', detail: 'ball at ' + v.toFixed(1) + ' m/s, hp ' + Math.round(S.f(1).hp) + ' ' + S.f(1).lastWhat };`,
  venue_bull: `
    const G = MIZAN.game; S.fresh({ stage: 'bull' }); const M = G.arena.venue.machine; S.place(1, M.x, M.z + 5); S.place(0, M.x, M.z - 1.55, 0); S.hold(0, { punch: true, mz: 0.3 }, 0.08); S.run(2.6);
    return { ok: (S.f(1).hp < 1000 || S.f(1).lives < 2) && S.f(1).lastWhat === 'bull', detail: 'phase ' + M.phase + ', hp ' + Math.round(S.f(1).hp) + ' ' + S.f(1).lastWhat };`,
  venue_cannon: `
    const G = MIZAN.game; S.fresh({ stage: 'ship' }); const M = G.arena.venue.machine, q = M.guns[0]; const s = Math.sin(q.yaw), c = Math.cos(q.yaw); S.place(1, q.x + s * 6, q.z + c * 6); S.place(0, q.x - s * 1.2, q.z - c * 1.2, q.yaw); if (!G.arena.inside(q.x - s * 1.2, q.z - c * 1.2)) S.place(0, q.x + c * 1.15, q.z - s * 1.15, Math.atan2(-c, s)); S.hold(0, { punch: true }, 0.08); S.run(1.6);
    return { ok: S.events().some((e) => e.type === 'cannon' || e.what === 'cannon') && S.f(1).hp < 1000, detail: 'fuse/cool ' + q.fuse.toFixed(2) + '/' + q.cool.toFixed(1) + ', hp ' + Math.round(S.f(1).hp) + ' ' + S.f(1).lastWhat + ' ' + S.events().map((e) => e.type).slice(0, 8).join() };`,
  venue_stamp: `
    const G = MIZAN.game; S.fresh({ stage: 'factory' }); const M = G.arena.venue.machine, b = M.M.buttons[0], t = M.M.stamps[0]; S.place(1, t.x, t.z); S.place(0, b[0], b[1] + 1.3); S.walkTo(0, b[0], b[1], 1.5); S.run(1.2);
    return { ok: S.f(1).hp < 1000 && S.f(1).lastWhat === 'stamp', detail: 'hp ' + Math.round(S.f(1).hp) + ' ' + S.f(1).lastWhat };`,
  venue_bumper: `
    const G = MIZAN.game; S.fresh({ stage: 'pinball' }); const b = G.arena.venue.machine.M.bumpers[2]; S.place(1, -5, 4); S.place(0, b[0] - 2.4, b[1], Math.PI / 2); MIZAN.input('v0', { mx: 1 }); let back = 0; for (let k = 0; k < 60; k++) { S.run(1 / 60); back = Math.min(back, S.f(0).body.linvel().x); } MIZAN.input('v0', {});
    return { ok: back < -3 && S.f(0).alive && S.f(0).hp > 990, detail: 'thrown back at ' + back.toFixed(1) + ' m/s, hp ' + Math.round(S.f(0).hp) };`,
  kit_attacks: `
    // PUNCH is thirteen different things: each lands at its own distance, and not from much further away
    const K = { titan: 0.85, relampago: 2.2, cacto: 4, yeti: 4, robot: 2.7, hueso: 4, croco: 1.2, gallo: 1.2, hongo: 3.8, pulpo: 2.1, buzo: 2.4, faraon: 2.6, calabaza: 2 }, bad = [], R = []; for (const c in K) {
      const go = (far) => { S.kit(c, c === 'titan' ? 'yeti' : 'titan', far); S.f(1).body.setLinvel({ x: 0, y: 0, z: 0 }, true); S.hold(0, { punch: true }, 0.08); S.run(1.1); return Math.round(1000 - S.f(1).hp); }; const near = go(K[c]), away = go(c === 'hongo' || c === 'buzo' ? 9 : K[c] + 3.2); R.push(c + ' ' + near); if (!(near > 15)) bad.push(c + ' does not land'); if (away > 0) bad.push(c + ' lands from too far: ' + away); }
    return { ok: !bad.length, detail: (bad.join(', ') || 'all 13') + ' | ' + R.join(' ') };`,
  kit_ammo: `
    // three spines and then an empty hand; they grow back
    S.kit('cacto', 'titan', 9); const f = S.f(0), n = () => S.events().filter((e) => e.type === 'kit_hit').length; let shot = 0; for (let i = 0; i < 6; i++) { const a = f.ammo; S.hold(0, { punch: true }, 0.06); S.run(0.42); if (f.ammo < a - 0.5) shot++; } const low = f.ammo; S.run(5); return { ok: shot >= 3 && shot <= 5 && low < 1.6 && f.ammo === 3, detail: 'shots ' + shot + ' of 6 presses, left ' + low.toFixed(1) + ', later ' + f.ammo };`,
  kit_quicks: `
    // TAUNT is thirteen different things, and then it needs time
    const bad = [], K = { titan: [2.2, (a, b) => b.hp < 1000 || 'nobody bumped'], relampago: [1.6, (a, b) => S.posOf(a)[0] > S.posOf(b)[0] || 'not behind him: ' + S.posOf(a) + ' ' + S.posOf(b)], cacto: [3.5, (a, b) => b.hp < 1000 || 'the little one does not shoot'], yeti: [2.4, (a, b, G) => G.kits.zones.some((z) => z.kind === 'ice') || 'no ice'], robot: [4, (a) => a.effects.mod('rate') > 1.5 || 'not faster'], hueso: [1.2, (a, b) => a.hp === 1000 && b.hp < 1000 || 'hp ' + a.hp + ' ' + b.hp],
      croco: [1.8, (a, b) => b.hp < 950 || 'no roll'], gallo: [2, (a, b) => S.posOf(b)[0] > 1.55 || 'not blown away: ' + S.posOf(b)], hongo: [4, (a, b, G) => a.hp > 520 || 'not healed: ' + a.hp], pulpo: [1.4, (a, b, G) => (S.posOf(a)[0] < -1.8 && G.kits.zones.some((z) => z.kind === 'ink')) || 'no jet'], buzo: [2.5, (a) => !!a.coat || 'no coat'], faraon: [3, (a, b) => b.hp < 1000 || 'not wrapped'], calabaza: [1.4, (a, b, G) => (S.posOf(a)[0] < -1.3 && G.kits.puts.some((p) => p.kind === 'scare') || b.hp < 1000) || 'no straw man'] };
    const G = MIZAN.game; for (const c in K) { S.kit(c, c === 'titan' ? 'yeti' : 'titan', K[c][0]); const [a, b] = G.fighters; if (c === 'hongo') a.hp = 500; S.hold(0, { taunt: true }, 0.08); S.run(c === 'cacto' || c === 'hongo' ? 2 : c === 'hueso' ? 1.3 : c === 'robot' || c === 'yeti' ? 0.5 : 0.8); const r = K[c][1](a, b, G); if (r !== true) bad.push(c + ': ' + r); if (!(a.kitCd > 3)) bad.push(c + ' may do it again at once'); if (S.events().filter((e) => e.type === 'quick').length !== 1) bad.push(c + ' not logged'); }
    return { ok: !bad.length, detail: bad.join(', ') || 'all 13' };`,
  kit_mates: `
    // 2 VS 2: what he throws goes past his friend, and TAUNT side by side is still the high five
    const G = MIZAN.game; S.kit('yeti', 'titan', 3, { mode: 'teambrawl', chars: ['yeti', 'titan', 'hueso', 'cacto'] }); const F = G.fighters, m = F.find((f) => f !== F[0] && f.team === F[0].team), e = F.filter((f) => f.team !== F[0].team); S.place(0, -3, 0, Math.PI / 2); S.place(F.indexOf(m), -1.4, 0, Math.PI / 2); S.place(F.indexOf(e[0]), 0.6, 0, -Math.PI / 2); S.place(F.indexOf(e[1]), 6, 3); for (const f of F) { f.invuln = 0; f.kitCd = 0; } S.hold(0, { punch: true }, 0.08); S.run(1); const a = [m.hp, Math.round(e[0].hp)];
    S.place(F.indexOf(e[0]), 6, -3); S.place(0, -4, 0); S.place(F.indexOf(m), -2.9, 0); S.hold(0, { taunt: true }, 0.08); S.hold(F.indexOf(m), { taunt: true }, 0.08); S.run(1.6); const five = S.events().some((x) => x.type === 'high_five'); return { ok: a[0] === 1000 && a[1] < 1000 && five, detail: 'friend ' + a[0] + ', enemy ' + a[1] + ', high five ' + five };`,
  kit_traits: `
    // what only one can do: thorns, the brass helmet, wings, the tomb, fur on ice
    const G = MIZAN.game, bad = [], R = []; S.kit('titan', 'cacto', 0.85); S.hold(0, { punch: true }, 0.08); S.run(0.6); if (!(S.f(0).hp < 1000)) bad.push('no thorns'); R.push('thorns ' + Math.round(1000 - S.f(0).hp));
    const shot = (v) => { S.kit('yeti', v, 3.5); S.hold(0, { punch: true }, 0.08); S.run(1); return 1000 - S.f(1).hp; }; const t = shot('hueso'), h = shot('buzo'); R.push('snowball ' + Math.round(t) + ', on brass ' + Math.round(h)); if (!(h > 0 && h < t * 0.7)) bad.push('the helmet does nothing');
    const up = (c) => { S.kit(c, 'titan', 6); let y = 0; const st = (inp, n) => { MIZAN.input('v0', inp); for (let k = 0; k < n; k++) { S.run(1 / 60); y = Math.max(y, S.pos(0)[1]); } }; st({ jump: true }, 8); st({}, 12); st({ jump: true }, 6); st({}, 60); return y; }; const a = up('hueso'), b = up('gallo'); R.push('jump ' + a.toFixed(1) + ', with wings ' + b.toFixed(1)); if (!(b > a + 0.4)) bad.push('no wings');
    S.kit('titan', 'faraon', 0.85); const f = S.f(1); f.hp = 30; S.hold(0, { punch: true }, 0.08); S.run(0.7); R.push('the mummy ' + (f.alive ? 'lives, hp ' + Math.round(f.hp) : 'is out')); if (!f.alive) bad.push('no tomb');
    return { ok: !bad.length, detail: (bad.join(', ') || 'ok') + ' | ' + R.join('; ') };`,
  kit_ice_ink: `
    // ice: they slide on it, he runs. Ink: slow
    const G = MIZAN.game, run = (zone, who) => { S.kit(who, 'gallo', 9); S.place(0, -3, 0, Math.PI / 2); if (zone) G.kits.zones.push({ id: 99, kind: zone, f: S.f(1), x: 0, y: S.pos(0)[1] - 0.62, z: 0, r: 3.4, t: 9, life: 9 }); S.hold(0, { mx: 1 }, 1); const x = S.pos(0)[0]; S.run(0.5); return [x, S.pos(0)[0] - x]; }; const a = run(null, 'hueso'), i = run('ice', 'hueso'), k = run('ink', 'hueso'), y = run('ink', 'yeti'), y0 = run(null, 'yeti');
    return { ok: i[1] > a[1] + 0.25 && k[0] < a[0] - 0.4 && Math.abs(y[0] - y0[0]) < 0.35, detail: 'slides on ' + i[1].toFixed(2) + ' m (floor ' + a[1].toFixed(2) + '); a second in ink ' + (k[0] + 3).toFixed(2) + ' m (floor ' + (a[0] + 3).toFixed(2) + ', fur in ink ' + (y[0] + 3).toFixed(2) + ')' };`,
  kit_mix: `
    // a fighter made of parts: the punch of the arms, the quick move of the legs, the trait of the body
    const key = 'mix:titan.gallo.yeti.robot:0000'; S.kit(key, 'titan', 3.4); const f = S.f(0), K = f.kit; S.hold(0, { punch: true }, 0.08); S.run(1); const hit = S.f(1).hp < 1000; S.hold(0, { taunt: true }, 0.08); S.run(0.3); return { ok: K.atk.name === 'SNOWBALLS' && K.quick.name === 'TURBO' && K.trait === 'wings' && hit && f.effects.mod('rate') > 1.5 && MIZAN.game.kits.has(f, 'wings'), detail: [K.atk.name, K.quick.name, K.trait, 'hit ' + hit].join(', ') };`,
  slap_fly: `// a few blows, stars, and the next one throws him; what throws him is any blow, and he goes up as well as away
    S.fresh({ slapstick: true, four: true, stage: 'ring' }); const [a, b, c, d] = MIZAN.game.fighters; S.place(0, -1, 0, Math.PI / 2); S.place(1, 0, 0, -Math.PI / 2); S.place(2, 6, 5, 0); S.place(3, -6, 5, 0); S.run(0.4); for (const f of [a, b, c, d]) f.invuln = 0; const x0 = S.posOf(b)[0], y0 = S.posOf(b)[1]; let stars = 0, up = 0, n = 0, one = 0;
    for (let i = 0; i < 3; i++) { b.takeHit(95, { x: 1, y: 0, z: 0 }, a, 'punch', { ko: 0 }); n++; if (i === 0) { S.run(0.1); one = S.posOf(b)[0] - x0; } if (i === 1) stars = MIZAN.game.slap.dizzy(b) ? 1 : 0; S.run(0.1); } for (let i = 0; i < 60; i++) { S.run(1 / 60); up = Math.max(up, S.posOf(b)[1] - y0); }
    const far = S.posOf(b)[0] - x0; return { ok: stars === 1 && one < 1 && far > 3 && up > 0.7, detail: 'first blow ' + (one.toFixed(2)) + ' m, stars ' + (stars) + ', then ' + (far.toFixed(1)) + ' m away and ' + (up.toFixed(1)) + ' m up' };
  `,
  slap_bowl: `// whoever stands in the way of a flying body goes down too
    S.fresh({ slapstick: true, four: true, stage: 'ring' }); const [a, b, c, d] = MIZAN.game.fighters; for (const f of [c, d]) { f.isBot = false; MIZAN.game.bots.delete(f); } S.place(0, -1, 0, Math.PI / 2); S.place(1, 0, 0, -Math.PI / 2); S.place(2, 2.1, 0, -Math.PI / 2); S.place(3, -6, 5, 0); S.run(0.4); for (const f of [a, b, c, d]) f.invuln = 0; const hp = c.hp; for (let i = 0; i < 2; i++) b.takeHit(150, { x: 1, y: 0, z: 0 }, a, 'punch', { ko: 0 }); let ko = false; for (let i = 0; i < 50; i++) { S.run(1 / 60); ko ||= c.state === 'ko'; }
    return { ok: ko && c.hp < hp, detail: 'the man behind him: ' + (ko ? 'down' : 'stands') + ', health ' + (Math.round(c.hp)) + '' };
  `,
  slap_first: `// the very first fight: no weapons, no cards, no surprises, the ring; with everything open they are there
    const G = MIZAN.game, on = () => [G.arms.on, G.cards.on, G.moments.on, G.kits.on, G.slap.on].map(Number).join(''); S.fresh({ slapstick: true, kits: true }); Object.assign(G.settings, { cards: true, moments: true, weapons: true, step: 0 }); const none = on(); G.settings.step = 4; const all = on(); G.settings.step = undefined; Object.assign(G.settings, { cards: false, moments: false, weapons: false });
    return { ok: none === '00011' && all === '11111', detail: 'first ' + (none) + ', later ' + (all) + '' };
  `,
  feel_tumble: `// sent flying, he turns head over heels on the way (angle his hips turn through, frame by frame, while he is in the air); a scream starts and the floor cuts it
    S.fresh({ slapstick: true, four: true, stage: 'ring' }); const G = MIZAN.game, [a, b, c, d] = G.fighters; S.place(0, -4, 0, Math.PI / 2); S.place(1, -3, 0, -Math.PI / 2); S.place(2, 6, 5, 0); S.place(3, -6, 5, 0); S.run(0.4); for (const f of [a, b, c, d]) f.invuln = 0; G.audio.log.length = 0; const B = b.anim.bones.hips, q = B.quaternion.clone(), p = q.clone(); let turn = 0, air = 0, out = null; for (let i = 0; i < 2; i++) b.takeHit(150, { x: 1, y: 0, z: 0 }, a, 'punch', { ko: 0 });
    for (let i = 0; i < 110; i++) { S.run(1 / 60); B.getWorldQuaternion(q); if (i > 1 && S.posOf(b)[1] > 0.5 && b.state === 'ko') { turn += p.angleTo(q) / 6.2832; air++; } p.copy(q); } const cry = G.audio.log.find((e) => e.event === 'scream_' + b.charKey);
    return { ok: turn > 0.45 && !!cry && cry.end !== undefined, detail: turn.toFixed(2) + ' turns in ' + (air / 60).toFixed(2) + ' s of air; ' + (cry ? cry.event + (cry.end !== undefined ? ', cut after ' + (cry.end - cry.rt).toFixed(2) + ' s' : ', not cut') : 'no scream') };
  `,
  feel_bump: `// whoever comes down on his head is hurt by it, but it never finishes him
    S.fresh({ slapstick: true, stage: 'ring' }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, -4, 0, Math.PI / 2); S.place(1, 0, 0, 0); S.run(0.3); b.invuln = 0; const hp = b.hp; b._bump(4); const lost = hp - b.hp, ko = b.state === 'ko'; S.run(3); b.invuln = 0; b.hp = 8; b._bump(9); const left = b.hp, alive = b.alive; G.settings.slapstick = false; S.run(1); b.hp = 500; b._bump(9); const other = b.hp; G.settings.slapstick = true;
    return { ok: lost > 40 && lost <= 110 && ko && alive && left > 0 && other === 500, detail: 'a jolt of 4 costs ' + Math.round(lost) + ' and ' + (ko ? 'puts him down' : 'does nothing') + '; with 8 health left he keeps ' + left.toFixed(0) + '; in other modes ' + (500 - other) };
  `,
  feel_tnt: `// a red barrel: fists do nothing to it; a bomb beside it sets it off a moment later, and that one reaches the next barrel
    S.fresh({ slapstick: true, stage: 'ring' }); const G = MIZAN.game, [a, b] = G.fighters, kegs = () => G.items.list.filter((i) => i.kind === 'barrel').length; for (const i of [...G.items.list]) G.items.remove(i); S.place(0, -1.1, 0, Math.PI / 2); S.place(1, -5, -4, 0); const k = G.items.spawnBarrel([0, 0.5, 0]); S.run(0.5); for (let i = 0; i < 3; i++) { S.hold(0, { mx: 0.4, punch: true }, 0.08); S.run(0.5); } const fists = kegs(); S.place(0, -5, 3, 0); a.invuln = 0; const p = k.body.translation(); G.items.spawnBarrel([p.x + 2.9, 0.5, p.z + 0.3]); S.run(0.3); const B = G.items.spawnBomb(a, 'normal', { pos: [p.x - 0.9, 1.4, p.z], vel: [0, 0, 0] }); B.fuse = 0.3; let t0 = 0, one = 0, two = 0; for (let i = 0; i < 90; i++) { S.run(1 / 60); if (!t0 && B.dead) t0 = i; if (!one && t0 && kegs() < 2) one = i; if (!two && kegs() < 1) two = i; }
    const back = G.items.respawns.filter((r) => r.kind === 'barrel').length; return { ok: fists === 1 && one > t0 && two > one && back === 2, detail: 'after three punches ' + (fists ? 'it still stands' : 'it is gone') + '; bomb, ' + ((one - t0) / 60).toFixed(2) + ' s, first barrel, ' + ((two - one) / 60).toFixed(2) + ' s, second; ' + back + ' on their way back' };
  `,
  feel_burst: `// the last blow is a big blast: he comes apart (which joints give is chance, one blast in fourteen gives fewer than two of these: three blasts at most), and the next life has him whole
    let out; for (let go = 1; go <= 3; go++) { S.fresh({ slapstick: true, stage: 'ring', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, -5, 0, Math.PI / 2); S.place(1, 0, 0, 0); S.run(0.3); b.invuln = 0; b.hp = 300; const B = b.anim.bones, at = (n) => B[n].getWorldPosition(b.body && new G.camera.target.constructor()), gap = () => { const h = at('hips'); return ['neck', 'spine', 'upperarmL', 'upperarmR', 'thighR'].map((n) => at(n).distanceTo(h)); }, g0 = gap(); const c = b.center(); const bomb = G.items.spawnBomb(a, 'normal', { pos: [c.x - 0.4, c.y + 0.8, c.z], vel: [0, 0, 0] }); bomb.fuse = 0.02; let g1 = [0, 0, 0, 0, 0]; for (let i = 0; i < 60; i++) { S.run(1 / 60); const g = gap(); g1 = g1.map((v, k) => Math.max(v, g[k])); } for (let i = 0; i < 400 && !(b.alive && b.state === 'normal'); i++) S.run(1 / 60); S.run(0.3); const g2 = gap();
      out = { ok: g1.slice(0, 5).filter((v, i) => v > g0[i] + 0.7).length >= 2 && g2.every((v, i) => Math.abs(v - g0[i]) < 0.2) && b.alive, detail: 'head, chest, arms, leg from his hips: ' + g0.map((v) => v.toFixed(1)) + ' m, then ' + g1.map((v) => v.toFixed(1)) + ', next life ' + g2.map((v) => v.toFixed(1)) + ', blast ' + go }; if (out.ok || !b.alive || g2.some((v, i) => Math.abs(v - g0[i]) >= 0.2)) break; }
    return out;
  `,
  ice_shatter: `// frozen, a light tap does nothing much, a real blow breaks him; whoever struck gets the credit
    S.fresh({ slapstick: true, stage: 'ring', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, -5, 0, Math.PI / 2); S.place(1, 0, 0, 0); S.run(0.4); b.invuln = 0; b.freeze(5); S.run(0.5); const stands = b.alive && b.buffs.frozen > 0; b.takeHit(60, { x: 1, y: 0, z: 0 }, a, 'punch', { ko: 0 }); S.run(0.2); const tap = b.alive && b.hp > 0; if (!(b.buffs.frozen > 0)) b.freeze(5); b.invuln = 0; b.takeHit(260, { x: 5, y: 1, z: 0 }, a, 'punch', { ko: 0.5 }); const gone = b.hp <= 0; S.run(2.6); const E = S.events();
    return { ok: stands && tap && gone && a.stats.kos === 1 && E.some((e) => e.type === 'ice_shatter' && e.by === a.name) && E.some((e) => e.type === 'burst' && e.how === 'ice') && b.lives === 2, detail: 'stands in the ice ' + stands + ', a tap: ' + (tap ? 'still there' : 'broken') + ', a blow of 260: ' + (gone ? 'broken' : 'still there') + ', K.O.s of the other ' + a.stats.kos + ', lives left ' + b.lives };
  `,
  ice_slam: `// frozen and thrown high, he breaks where he lands; frozen and left alone he thaws whole
    S.fresh({ slapstick: true, stage: 'ring', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, -5, 0, Math.PI / 2); S.place(1, 0, 0, 0); S.run(0.4); b.invuln = 0; b.freeze(3); S.run(3.4); const whole = b.alive && !(b.buffs.frozen > 0) && !S.events().some((e) => e.type === 'ice_shatter'); S.place(1, 0, 0, 0); S.run(0.3); b.invuln = 0; b.freeze(5); S.run(1.9); const q = b.body.translation(); b.body.setTranslation({ x: q.x, y: q.y + 5, z: q.z }, true); S.run(2);
    return { ok: whole && S.events().some((e) => e.type === 'ice_shatter'), detail: 'left alone: ' + (whole ? 'thaws whole' : 'broke') + '; from five metres: ' + (S.events().some((e) => e.type === 'ice_shatter') ? 'broke' : 'whole') };
  `,
  box_waves: `// boxes come three at a time, apart from each other, blink and go; a blast takes them, a curse is followed by a cure
    S.fresh({ slapstick: true, stage: 'ring', mode: 'classic' }); const G = MIZAN.game, [a, b] = G.fighters, L = () => G.items.list.filter((i) => i.kind === 'powerup'); a.lives = b.lives = 9; S.place(0, -7, 4, 0); S.place(1, 7, 4, 0); for (const i of [...G.items.list]) G.items.remove(i); G.match.puT = 0.05; MIZAN.clearLogs(); S.run(1.4); const n = S.events().filter((e) => e.type === 'powerup').length, P = L().map((i) => i.body.translation()); let near = 99; for (let i = 0; i < P.length; i++) for (let k = 0; k < i; k++) near = Math.min(near, Math.hypot(P[i].x - P[k].x, P[i].z - P[k].z)); S.run(1.2); const T = L()[0], p = T.body.translation(), B = G.items.spawnBomb(null, 'normal', { pos: [p.x + 0.6, 0.6, p.z], vel: [0, 0, 0] }); B.fuse = 0.05; S.run(0.3); const hit = T.dead, m = L().length; for (const f of [a, b]) f.state === 'normal' && (f.invuln = 9); G.match.puT = 99; S.run(7.5); const left = L().length;
    return { ok: n === 3 && near > 1.5 && hit && m < 3 && left === 0, detail: n + ' boxes, nearest two ' + near.toFixed(1) + ' m apart; the blast ' + (hit ? 'took' : 'left') + ' its neighbour; after nine seconds ' + left + ' left' };
  `,
  curse_boom: `// the curse takes whoever carries it, and whoever stands beside him is hurt; a health box lifts it
    S.fresh({ slapstick: true, stage: 'ring', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, 0, 0, 0); S.place(1, 2.4, 0, 0); S.run(0.4); a.invuln = b.invuln = 0; a.buffs.curseT = 5; S.run(1); G.audio.log.length = 0; S.run(3.6); b.invuln = 0; const ticks = G.audio.log.filter((e) => e.event === 'countdown_tick').length, hp = b.hp; S.run(1.2); const gone = a.hp <= 0 || !a.alive, hurt = hp - b.hp;
    return { ok: gone && hurt > 50 && ticks > 6, detail: 'he ' + (gone ? 'is gone' : 'lives') + ', the neighbour lost ' + Math.round(hurt) + ', ' + ticks + ' ticks before' };
  `,
  poke_bomb: `// a mine or an impact bomb that is punched goes off at once, and it counts for whoever punched it
    S.fresh({ slapstick: true, stage: 'ring' }); const G = MIZAN.game, [a, b] = G.fighters; for (const i of [...G.items.list]) G.items.remove(i); S.place(0, 0, 0, Math.PI / 2); S.place(1, 6, 0, 0); S.run(0.4); let B = null; const t0 = S.posOf(a); S.hold(0, { mx: 0.3, punch: true }, 0.05); B = G.items.spawnBomb(b, 'impact', { pos: [t0[0] + 0.75, 1.05, 0], vel: [0, 1.2, 0] }); B.armed = false; B.age = -9; const there = !B.dead; let t = 0; for (; t < 60 && !B.dead; t++) S.run(1 / 60);
    return { ok: there && B.dead && B.owner === a, detail: there ? (B.dead ? 'went off ' + (t / 60).toFixed(2) + ' s after the punch, owner ' + B.owner.name : 'still lies there') : 'went off by itself' };
  `,
  shield_leak: `// a shield leaks away by itself, and says so when it is gone
    S.fresh({ slapstick: true, stage: 'ring' }); const G = MIZAN.game, [a] = G.fighters; a.buffs.shield = 650; S.run(5); const s = a.buffs.shield; a.buffs.shield = 8; let said = 0; const old = G.onFeel; G.onFeel = (...x) => { if (x[0] === 'shieldDown') said++; old(...x); }; S.run(1); G.onFeel = old;
    return { ok: Math.abs(s - 550) < 12 && a.buffs.shield === 0 && said === 1, detail: 'after five seconds ' + Math.round(s) + ' of 650; at the end heard ' + said + ' time' };
  `,
  fight_plain: `// OLD SCHOOL: fists, bombs and boxes, nothing else; SLOW MOTION runs at half the speed
    S.fresh({ slapstick: true, kits: true, mode: 'classic', four: true }); const G = MIZAN.game; Object.assign(G.settings, { cards: true, moments: true, weapons: true, twists: true, step: undefined }); const on = [G.arms.on, G.cards.on, G.moments.on, G.kits.on, G.slap.on].map(Number).join(''); G.match.round = 2; G.startRound(); const pick = !!G.match.pick; S.fresh({ slapstick: true, mode: 'epic' }); G.match.state = 'fight'; const t0 = G.time; MIZAN.step(60); const t = G.time - t0; Object.assign(G.settings, { cards: false, moments: false, weapons: false });
    return { ok: on === '00001' && !pick && Math.abs(t - 0.5) < 0.03, detail: 'arms, cards, surprises, kits, flying: ' + on + '; a rule to pick: ' + pick + '; a second of slow motion is ' + t.toFixed(2) + ' s of fight' };
  `,
  belt_for_two: `// 2 VS 2 with a friend is a title fight: the one with more knock-outs wears the belt afterwards; lost, the bot keeps it (the ends of the rounds are forced)
    const G = MIZAN.game, B = G.belt, had = JSON.stringify(B.d), kept = B.save; B.save = () => {}; const run = (team, kos) => { B.d = B._clean({}); const T = { rival: B.foe, mine: false, n: 0, level: 0.4, easy: 0 }; S.fresh({ mode: 'teambrawl', four: true }); G.settings.roundsToWin = 1; G.startMatch(G.match.players.map((p, i) => (i === 2 ? { ...p, charKey: 'croco', name: 'CROCO', belt: 0 } : p)), { two: T }); MIZAN.skipIntro(); S.run(0.3); const on0 = G.beltMesh.f?.slot; G.fighters[1].stats.kos = kos; for (const f of G.fighters) if (f.team !== team) { f.lives = 1; f.invuln = 0; f.takeHit(5000, { x: 1, y: 1, z: 0 }, null, 'punch', { ko: 0.5 }); } for (let i = 0; i < 60 * 12 && !G.match.beltNews; i++) S.run(1 / 60); return [on0, G.match.beltNews?.kind, G.beltMesh.f?.slot, B.mine]; };
    const w = run(0, 2), l = run(1, 0); B.d = JSON.parse(had); B.save = kept; return { ok: String(w) === '2,won,1,true' && String(l) === '2,missed,2,false', detail: 'worn by, news, worn after, mine: won ' + w + ' | lost ' + l };
  `,
  slow_switch: `// SLOW MOTION is a switch on any fight, not a mode: half the clock, the same rules; a mini game does not know it
    S.fresh({ mode: 'deathmatch' }); const G = MIZAN.game, sec = () => { G.match.state = 'fight'; const t0 = G.time; MIZAN.step(60); return G.time - t0; }, full = sec(); G.settings.slow = true; const half = sec(); G.mini = { arms: false }; const mini = G.slowMo; G.mini = null; G.settings.slow = false; const back = G.slowMo;
    return { ok: Math.abs(full - 1) < 0.05 && Math.abs(half - 0.5) < 0.03 && mini === 1 && back === 1, detail: 'a second is ' + full.toFixed(2) + ' s of fight, with the switch ' + half.toFixed(2) + ', in a mini game x' + mini };
  `,
  stand_friends: `// LAST STAND: three lives each, a friend's fist does nothing to me, a bot's does, and the keg at the back of the hill is TNT
    S.fresh({ slapstick: true, mode: 'laststand' }); const G = MIZAN.game, [a, b] = G.fighters; G.startRound(); const keg = G.items.list.filter((i) => i.kind === 'barrel').length; MIZAN.skipIntro(); S.place(0, -1, 3, 0); S.place(1, 1, 3, 0); S.run(0.3); a.invuln = b.invuln = 0; const hp = b.hp; b.takeHit(200, { x: 2, y: 1, z: 0 }, a, 'punch', { ko: 0 }); const mate = hp - b.hp; let n = 0; while (!G.fighters.some((f) => f.enemy && f.alive) && n++ < 60 * 8) S.run(1 / 60); const E = G.fighters.find((f) => f.enemy && f.alive); b.invuln = 0; const h2 = b.hp; if (E) b.takeHit(100, { x: 2, y: 1, z: 0 }, E, 'punch', { ko: 0 }); const foe = h2 - b.hp, l0 = b.lives; b.invuln = 0; b.takeHit(5000, { x: 2, y: 1, z: 0 }, E, 'punch', { ko: 0.5 }); for (let i = 0; i < 240 && b.alive; i++) S.run(1 / 60); const down = !b.alive; for (let i = 0; i < 60 * 6 && !b.alive; i++) S.run(1 / 60);
    return { ok: l0 === 3 && mate === 0 && foe > 0 && keg === 1 && down && b.alive && b.lives === 2 && G.match.state === 'fight', detail: 'lives ' + l0 + ' then ' + b.lives + ', a friend costs ' + mate + ' health, a bot ' + foe.toFixed(0) + ', kegs ' + keg + ', back on his feet: ' + b.alive };
  `,
  runaround_goes: `// RUNAROUND could not begin (its gate had the name of a hook): bots come in at the gate and walk to the end
    S.fresh({ mode: 'runaround' }); const G = MIZAN.game; let n = 0; while (!G.fighters.some((f) => f.enemy && f.alive) && n++ < 60 * 12) S.run(1 / 60); const E = G.fighters.find((f) => f.enemy && f.alive), x0 = E ? S.posOf(E)[0] : 0; S.run(3); const x1 = E ? S.posOf(E)[0] : 0;
    return { ok: !!E && x1 - x0 > 1, detail: 'first bot after ' + (n / 60).toFixed(1) + ' s, 3 s later ' + (x1 - x0).toFixed(1) + ' m on' };
  `,
  sky_under: `// a bot under the big land gets out at its end and up again (one beat his wings there for a minute and a half)
    S.fresh({ slapstick: true, mode: 'sky', lives: 3, four: true }); const G = MIZAN.game, c = G.fighters[2]; S.place(0, 0, 0, 0); S.run(0.3); c.body.setTranslation({ x: 0.4, y: -1.6, z: 0 }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); let n = 0, low = 0; while (n++ < 60 * 8 && c.alive && S.posOf(c)[1] < 1) { S.run(1 / 60); low = Math.min(low, S.posOf(c)[1]); }
    return { ok: c.alive && S.posOf(c)[1] >= 1, detail: 'up after ' + (n / 60).toFixed(1) + ' s, lowest ' + low.toFixed(1) + ' m' };
  `,
  opt_health: `// HEALTH: the same blow costs less of a bigger bar, and twice as much of half a one; everybody still flies as before
    const R = [1, 2.6, 0.5].map((health) => { S.fresh({ slapstick: true, stage: 'ring', opt: { health } }); const [a, b] = MIZAN.game.fighters; S.place(0, -1, 0, 0); S.place(1, 1, 0, 0); S.run(0.3); b.invuln = 0; const h = b.hp; b.takeHit(260, { x: 2, y: 1, z: 0 }, a, 'punch', { ko: 0 }); return h - b.hp; });
    return { ok: Math.abs(R[0] / R[1] - 2.6) < 0.05 && Math.abs(R[2] / R[0] - 2) < 0.05, detail: 'one blow costs ' + R.map((v) => v.toFixed(0)).join(' (normal), ') };
  `,
  opt_fly: `// FLYING: the blow that sends somebody flying sends him farther, or less far
    const R = [0.7, 1, 1.75].map((fly) => { S.fresh({ slapstick: true, stage: 'ring', opt: { fly } }); const G = MIZAN.game, [a, b] = G.fighters; S.place(0, -7, 0, Math.PI / 2); S.place(1, -6, 0, 0); S.run(0.3); b.invuln = 0; b.wobN = 9; b.wob = 9999; b.takeHit(60, { x: 2, y: 1, z: 0 }, a, 'punch', { ko: 0 }); let far = 0; for (let i = 0; i < 40; i++) { S.run(1 / 60); far = Math.max(far, S.posOf(b)[0] + 6); } return far; });
    return { ok: R[0] < R[1] * 0.85 && R[2] > R[1] * 1.3, detail: 'metres in the first 0.7 s: ' + R.map((v) => v.toFixed(1)).join(' / ') };
  `,
  opt_bombs: `// BOMBS: so many lit at once, or none at all
    const R = [0, 1, 3].map((bombs) => { S.fresh({ slapstick: true, stage: 'ring', opt: { bombs } }); const G = MIZAN.game, a = G.fighters[0]; S.place(1, 8, 4, 0); S.place(0, -6, 0, Math.PI / 2); S.run(0.3); a.invuln = 99; let most = 0; for (let i = 0; i < 14; i++) { S.hold(0, { mx: 0.2, bomb: true }, 0.05); S.run(0.1); most = Math.max(most, G.items.list.filter((t) => t.owner === a && !t.dead).length); } return most; });
    return { ok: R[0] === 0 && R[1] === 1 && R[2] >= 2 && R[2] <= 3, detail: 'lit at once with 0, 1, 3 allowed: ' + R.join(', ') };
  `,
  opt_friendly: `// HIT YOUR FRIEND: off as always in 2 VS 2; with it a fist costs a friend his health too
    const R = [false, true].map((friendly) => { S.fresh({ slapstick: true, mode: 'teambrawl', four: true, opt: { friendly } }); const F = MIZAN.game.fighters, a = F[0], b = F.find((f) => f !== a && f.team === a.team); S.run(0.2); b.invuln = 0; const h = b.hp; b.takeHit(200, { x: 2, y: 1, z: 0 }, a, 'punch', { ko: 0 }); return h - b.hp; });
    return { ok: R[0] === 0 && R[1] > 100, detail: 'a friend costs ' + R.map((v) => v.toFixed(0)).join(', with the option ') };
  `,
  opt_boxes: `// BOXES: none, as usual, many; WEAPONS: raining. Half a minute of a round nobody plays
    const box = [0, 1, 2.5].map((boxes) => { S.fresh({ slapstick: true, stage: 'ring', opt: { boxes } }); const G = MIZAN.game, seen = new Set(); for (const f of G.fighters) f.invuln = 99; for (let i = 0; i < 120; i++) { S.run(0.25); for (const t of G.items.list) if (/power|box/.test(t.kind)) seen.add(t); } return seen.size; });
    const arm = ['auto', 3, 0].map((arms) => { S.fresh({ slapstick: true, stage: 'ring', opt: { arms } }); const G = MIZAN.game; G.settings.weapons = arms !== 0; for (const f of G.fighters) f.invuln = 99; let n = 0; const old = G.arms.drop.bind(G.arms); G.arms.drop = (...x) => { n++; return old(...x); }; for (let i = 0; i < 120; i++) S.run(0.25); delete G.arms.drop; return n; }); MIZAN.game.settings.weapons = false;
    return { ok: box[0] === 0 && box[1] > 0 && box[2] > box[1] * 1.5 && arm[2] === 0 && arm[1] > arm[0] * 1.5, detail: 'boxes in 30 s: ' + box.join(', ') + '; weapons: ' + arm.join(', ') };
  `,
  opt_arena: `// ARENA: the chosen one in every round; another every round when asked for, also on a device where they have not opened yet; the ring until then
    const G = MIZAN.game, go = (arena, round) => { S.fresh({ slapstick: true, opt: { arena } }); G.forceStage = null; G.settings.step = 0; G.startMatch(G.match.players, { carry: { round, wins: new Map(), tot: new Map(), lastKos: new Map() } }); return G.arena.mapId; }, R = [go('bull', 0), go('bull', 1), go('any', 0), go('any', 1), go('mix', 0), go('mix', 1)]; G.settings.step = undefined;
    return { ok: R[0] === 'bull' && R[1] === 'bull' && R[2] === 'ring' && R[3] === 'ring' && R[4] !== R[5], detail: R.join(', ') };
  `,
  opt_level: `// BOTS: whoever starts without saying how good he is gets the chosen level; a mini game knows no other option
    const G = MIZAN.game, R = ['easy', 'hard', 'insane', null].map((level) => { S.fresh({ slapstick: true, four: true, level }); const b = [...G.bots.values()][0]; return [b.skill, b.sharp, b.easy, b.f.grit?.hit || 1].join(':'); });
    return { ok: R[0] === '0.4:0:0.35:1' && R[1] === '0.92:0.85:0:1' && R[2] === '1:1:0:1.45' && R[3].startsWith(String(G.settings.botSkill) + ':0:0'), detail: R.join('  ') };
  `,
  bot_blast: `// a good bot next to a bomb that is about to go off walks out of the blast, also with a lit one of his own in his hand (there he forgot it: 5 of 12)
    const R = [0, 1].map((sharp) => { let hit = 0, n = 12; for (let k = 0; k < n; k++) { S.fresh({ slapstick: true, stage: 'ring' }); const G = MIZAN.game; MIZAN.start([{ char: 'titan', dev: 'v0' }, { char: 'relampago', bot: true, skill: 0.9, sharp }]); MIZAN.skipIntro(); MIZAN.step(2); for (const it of [...G.items.list]) G.items.remove(it); const [a, c] = G.fighters; S.place(0, 0, -6, 0); S.place(1, 0, 2, Math.PI); S.run(0.2 + k * 0.03); a.invuln = 99; c.invuln = 0; const p = S.posOf(c), w = k * 0.9, B = G.items.spawnBomb(a, 'bomb', { pos: [p[0] + Math.sin(w) * 1.3, 0.5, p[2] + Math.cos(w) * 1.3], vel: [0, 0, 0] }); B.fuse = 1.25; const h = c.hp; S.run(1.4); if (h - c.hp > 40) hit++; } return hit; });
    return { ok: R[1] <= 1, detail: 'of 12 bombs caught by: without ' + R[0] + ', with ' + R[1] };
  `,
  sky_fly: `// with wings: ten presses of JUMP carry him to the high island, he comes to stand on it; without a press he falls; he never leaves the line
    S.fresh({ slapstick: true, mode: 'sky', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.place(1, -4, 0, 0); S.place(0, 3, 0, 0); S.run(0.4); b.invuln = a.invuln = 0; let top = 0, z = 0; for (let i = 0; i < 60 && S.posOf(a)[1] < 7.4; i++) { MIZAN.input('v0', { mx: S.posOf(a)[1] > 4.2 ? -0.35 : -0.05, jump: i % 2 === 0 }); S.run(0.09); top = Math.max(top, S.posOf(a)[1]); z = Math.max(z, Math.abs(S.posOf(a)[2])); } const x = S.posOf(a)[0]; for (let i = 0; i < 40 && !a.grounded; i++) { MIZAN.input('v0', { mx: Math.max(-1, Math.min(1, -S.posOf(a)[0])), jump: false }); S.run(0.06); } const p = S.posOf(a);
    return { ok: top > 6.5 && z < 0.05 && a.grounded && a.alive, detail: 'top ' + top.toFixed(1) + ' m after ' + a.beats + ' beats, off the line by ' + z.toFixed(2) + ' m, came down at ' + p.map((v) => v.toFixed(1)).join(', ') };
  `,
  sky_save: `// pushed out over the gap he beats his way back; whoever does nothing falls
    S.fresh({ slapstick: true, mode: 'sky', lives: 3 }); const G = MIZAN.game, [a, b] = G.fighters; S.run(0.3); S.place(0, 8.2, 0.3, 0); S.place(1, -8.2, 0.3, 0); a.invuln = b.invuln = 0; for (let i = 0; i < 30; i++) { const y = S.posOf(a)[1]; MIZAN.input('v0', { mx: -1, jump: i % 2 === 0 && y < 2 }); S.run(0.09); } MIZAN.input('v0', { mx: 0, jump: false }); S.run(1.2); const gone = S.events().filter((e) => e.type === 'eliminated');
    return { ok: a.lives === 3 && b.lives === 2 && S.posOf(a)[1] > -0.5, detail: 'he flew back to ' + S.posOf(a).map((v) => v.toFixed(1)).join(', ') + ' with ' + a.lives + ' lives; the other one has ' + b.lives };
  `,
  kit_not_here: `
    // the mini games and the lessons keep the fists everybody knows
    const G = MIZAN.game; S.fresh({ chars: ['cacto', 'titan'], kits: true, mode: 'deathmatch', stage: 'ring' }); const a = G.kits.on; S.place(0, 0, 0, Math.PI / 2); S.place(1, 1.1, 0, -Math.PI / 2); S.hold(0, { mx: 1 }, 0.15); S.hold(0, { mx: 1, punch: true }, 0.2); S.run(0.3); return { ok: !a && G.kits.shots.length === 0 && S.f(1).hp < 1000, detail: 'kits ' + a + ', hp ' + Math.round(S.f(1).hp) };`,
  arm_bat: `
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(0, -4, 3.4, Math.PI / 2); S.place(1, -2.8, 3.4); MIZAN.arm(0, 'bat'); const x0 = S.pos(1)[0]; S.hold(0, { punch: true }, 0.05); let far = 0, up = 0; for (let k = 0; k < 70; k++) { S.run(1 / 60); const p = S.pos(1); far = Math.max(far, p[0] - x0); up = Math.max(up, p[1]); }
    return { ok: far > 3 && S.f(0).arm?.uses === 4, detail: 'flew ' + far.toFixed(1) + ' m, up to ' + up.toFixed(1) + ' m, uses left ' + S.f(0).arm?.uses };`,
  arm_plunger: `
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(0, -4, 3.4, Math.PI / 2); S.place(1, 0.6, 3.4); MIZAN.arm(0, 'plunger'); const d0 = S.pos(1)[0] - S.pos(0)[0]; S.hold(0, { punch: true }, 0.05); S.run(1.2); const d1 = Math.abs(S.pos(1)[0] - S.pos(0)[0]);
    return { ok: d1 < d0 - 2, detail: d0.toFixed(1) + ' m apart, then ' + d1.toFixed(1) };`,
  arm_tube: `
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(0, -3, 3.4, Math.PI / 2); S.place(1, 1.5, 3.4); MIZAN.arm(0, 'tube'); const x0 = S.pos(0)[0]; S.hold(0, { punch: true }, 0.05); let kick = 0; for (let k = 0; k < 90; k++) { S.run(1 / 60); kick = Math.min(kick, S.pos(0)[0] - x0); }
    return { ok: S.f(1).hp < 1000 && kick < -0.4, detail: 'target hp ' + Math.round(S.f(1).hp) + ', kicked back ' + kick.toFixed(2) + ' m' };`,
  arm_drop_toss: `
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(0, -4, 3.4, Math.PI / 2); S.place(1, 0, 3.4); MIZAN.arm(0, 'pan'); S.hold(0, { grab: true }, 0.05); S.run(0.8); const hit = S.f(1).hp < 1000, free = !S.f(0).arm; MIZAN.arm(0, 'fish'); S.f(0).takeHit(600, { x: 0, y: 4, z: 0 }, S.f(1), 'punch', { ko: 1 }); S.run(0.3);
    return { ok: hit && free && !S.f(0).arm && MIZAN.arms().length > 0, detail: 'thrown pan hit ' + hit + ', a knock-out drops the fish: ' + !S.f(0).arm };`,
  arm_hold_punch: `
    // a full signature with something in his hands: PUNCH still swings, and nothing breaks
    const G = MIZAN.game; S.fresh({ stage: 'yard' }); S.place(0, -4, 3.4, Math.PI / 2); S.place(1, 3, 3.4); MIZAN.arm(0, 'hammer'); S.f(0).sig.cd = 0; S.hold(0, { punch: true }, 1.4); S.run(1); const st = S.f(0).state;
    return { ok: S.f(0).stats.punches > 0 && st === 'normal' && [...S.pos(0)].every(Number.isFinite), detail: 'punches ' + S.f(0).stats.punches + ', state ' + st + ', arm ' + S.f(0).arm?.kind };`,
  team_brawl: `
    const G = MIZAN.game; S.fresh({ stage: 'ring', mode: 'teambrawl', chars: ['titan', 'relampago', 'croco', 'gallo'], lives: 1 }); const T = G.fighters.map((f) => f.team); S.place(0, -2, 0, Math.PI / 2); S.place(2, -0.8, 0); S.hold(0, { punch: true }, 0.08); S.run(0.4); const mate = S.f(2).hp;
    for (const i of [1, 3]) S.f(i).body.setTranslation({ x: 14, y: -4, z: 0 }, true); S.run(1.5); const R = G.match.result;
    return { ok: T.join() === '0,1,0,1' && G.match.state !== 'fight' && R?.team === 0, detail: 'teams ' + T.join() + ', ended ' + G.match.state + ' for team ' + R?.team + ', a punch at his mate leaves hp ' + Math.round(mate) };`,
  sudden_ropes: `
    const G = MIZAN.game; S.fresh({ stage: 'ring' }); G.arena.venue.sudden(G); S.place(1, -4, 0); S.place(0, G.arena.venue.machine.M.x - 2.6, 0, Math.PI / 2); MIZAN.input('v0', { mx: 1 }); S.run(1.6); MIZAN.input('v0', {}); return { ok: S.pos(0)[1] < 0 || !S.f(0).alive || S.f(0).state === 'ledge' || S.f(0).lives < 2, detail: 'the ropes are down: at ' + S.pos(0) + ' ' + S.f(0).state };`,
  // ---- 10.0: clay cards (cards.js), stunts (stunts.js), moments (moments.js), with real bodies on both engines
  card_draft: `
    const G = MIZAN.game; S.fresh({ stage: 'ring', bots: true, chars: ['titan', 'gallo', 'croco'] }); G.settings.cards = true; G.startRound(); const P = G.match.pick, n = P?.hands?.length; let k = 0; while (G.match.pick && k++ < 700) S.run(1 / 60); const H = G.fighters.map((f) => (G.match.hand.get(f.slot) || []).length); k = 0; while (G.match.state !== 'fight' && k++ < 600) S.run(1 / 60);
    return { ok: n === 3 && H.every((x) => x === 1) && G.match.state === 'fight', detail: n + ' hands, each took ' + H.join() + ', then ' + G.match.state };`,
  card_bounce: `
    const G = MIZAN.game; S.cards({ 0: ['bounce'] }, { stage: 'ship' }); const [hx, hz] = [0, 0], a = 0.4; let r = 6; while (G.arena.inside(Math.sin(a) * r, Math.cos(a) * r, 0)) r += 0.2; S.place(0, Math.sin(a) * (r + 1), Math.cos(a) * (r + 1)); let up = 0, home = false; for (let k = 0; k < 200; k++) { S.run(1 / 60); const p = S.pos(0); up = Math.max(up, S.f(0).body.linvel().y); if (S.f(0).grounded && p[1] > 0) home = true; }
    return { ok: home && S.f(0).lives === 2 && up > 8, detail: 'back at ' + S.pos(0) + ', thrown up at ' + up.toFixed(1) + ' m/s, lives ' + S.f(0).lives };`,
  card_double: `
    const top = (L) => { S.cards({ 0: L }, { stage: 'ring' }); S.place(0, 0, 0); let y = 0; const st = (inp, n) => { MIZAN.input('v0', inp); for (let k = 0; k < n; k++) { S.run(1 / 60); y = Math.max(y, S.pos(0)[1]); } }; st({ jump: true }, 8); st({}, 12); st({ jump: true }, 6); st({}, 60); return y; }; const a = top([]), b = top(['double']); return { ok: b > a + 0.5, detail: 'highest ' + a.toFixed(2) + ' m, with the card ' + b.toFixed(2) };`,
  card_glide: `
    const fall = (L) => { S.cards({ 0: L }, { stage: 'ring' }); S.place(0, 0, 0); S.f(0).body.setTranslation({ x: 0, y: 5, z: 0 }, true); MIZAN.input('v0', { jump: true }); S.run(0.1); let k = 6; while (!S.f(0).grounded && k++ < 300) S.run(1 / 60); MIZAN.input('v0', {}); return k / 60; }; const a = fall([]), b = fall(['glide']); return { ok: b > a * 1.5, detail: 'falls ' + a.toFixed(2) + ' s, with the hat ' + b.toFixed(2) };`,
  card_size: `
    S.cards({ 0: ['chunky', 'chunky'], 1: ['peanut'] }, { stage: 'ring' }); S.place(0, -2, 0); S.place(1, 2, 0); S.run(1); const a = S.f(0).anim.sizeK, b = S.f(1).anim.sizeK; return { ok: a > 1.25 && b < 0.9 && S.f(0).grounded && S.f(1).grounded, detail: 'drawn ' + a.toFixed(2) + ' and ' + b.toFixed(2) + ' times' };`,
  card_moons: `
    S.cards({ 0: ['moons', 'cold'] }, { stage: 'ring' }); S.place(0, 0, 0); S.place(1, 1.15, 0); S.run(1.2); return { ok: S.f(1).hp < 1000 && S.f(1).lastHow === 'moon', detail: 'hp ' + Math.round(S.f(1).hp) + ', by ' + S.f(1).lastHow + ', cold ' + S.f(1).effects.has('cold') };`,
  card_ram: `
    S.cards({ 0: ['ram', 'feet'] }, { stage: 'ring' }); S.place(0, -5, 0, Math.PI / 2); S.place(1, 1, 0); MIZAN.input('v0', { mx: 1 }); let v = 0; for (let k = 0; k < 120; k++) { S.run(1 / 60); v = Math.max(v, S.pos(1)[0]); } MIZAN.input('v0', {}); return { ok: S.f(1).hp < 1000 && v > 3, detail: 'hp ' + Math.round(S.f(1).hp) + ', from x 1 to ' + v.toFixed(1) + ' by ' + S.f(1).lastHow };`,
  card_boom: `
    const go = (L) => { S.cards({ 0: L }, { stage: 'ring' }); S.place(0, 0, 0, Math.PI / 2); S.place(1, 1, 0); S.f(1).hp = 1000; MIZAN.game.cards.touch(S.f(0), S.f(1), 1); S.run(0.5); return [S.f(0).hp, S.f(1).hp, S.pos(1)[0]]; }; const a = go([]), b = go(['boom']); return { ok: a[1] === 1000 && b[1] < 1000 && b[0] === 1000 && b[2] > a[2] + 0.4, detail: JSON.stringify([a, b]) };`,
  card_statue: `
    const go = (L) => { S.cards({ 0: L }, { stage: 'ring' }); S.place(0, 0, 0); S.run(1); S.f(0).takeHit(100, { x: 6, y: 1, z: 0 }, S.f(1), 'punch'); S.run(0.6); return [Math.round(1000 - S.f(0).hp), S.pos(0)[0]]; }; const a = go([]), b = go(['statue']); return { ok: b[0] < a[0] && b[1] < a[1] * 0.5, detail: 'blow of ' + a[0] + ' moves him ' + a[1] + ' m; as a statue ' + b[0] + ' and ' + b[1] };`,
  card_babies: `
    const G = MIZAN.game; S.cards({ 0: ['cluster'] }, { stage: 'ring' }); S.place(0, -8, 0); S.place(1, 8, 0); const b = G.items.spawnBomb(null, 'normal', { pos: [0, 0.5, 0] }); b.owner = S.f(0); b.fuse = 0.1; S.f(0).bombsOut = 1; S.run(0.3); const n = G.items.list.filter((x) => x.baby).length; S.run(2.5); return { ok: n === 3 && !G.items.list.some((x) => x.kind === 'bomb') && S.f(0).bombsOut === 0, detail: n + ' babies, all gone after, bombs still counted ' + S.f(0).bombsOut };`,
  kick_hit: `
    S.fresh({ stage: 'ring' }); S.place(0, -4, 0, Math.PI / 2); S.place(1, 0.6, 0); S.kick(); let v = 0; for (let k = 0; k < 40; k++) { S.run(1 / 60); v = Math.max(v, S.f(1).body.linvel().x); } return { ok: S.f(1).hp < 1000 && S.f(1).lastHow === 'kick' && S.f(0).stun <= 0, detail: 'hp ' + Math.round(S.f(1).hp) + ' ' + S.f(1).lastHow + ', kicker stun ' + S.f(0).stun.toFixed(2) };`,
  kick_miss: `
    S.fresh({ stage: 'ring' }); S.place(0, -4, 0, Math.PI / 2); S.place(1, -4, -5); S.kick(); let st = 0; for (let k = 0; k < 80; k++) { S.run(1 / 60); st = Math.max(st, S.f(0).flat); } S.run(1); return { ok: st > 0.3 && S.f(0).stun <= 0 && S.f(0).state === 'normal', detail: 'flat for ' + st.toFixed(2) + ' s, then on his feet, at ' + S.pos(0) };`,
  mate_throw: `
    const G = MIZAN.game; S.fresh({ stage: 'ring', mode: 'teambrawl', chars: ['titan', 'relampago', 'croco', 'gallo'] }); S.place(0, -2, 0, Math.PI / 2); S.place(2, -1.1, 0); S.place(1, 2.2, 0); S.place(3, 6, 5); S.hold(0, { grab: true }, 0.08); S.run(0.8); const held = S.f(0).holding?.ent === S.f(2); S.hold(0, { mx: 1, grab: true }, 0.08); MIZAN.input('v0', {}); S.run(1.4); return { ok: held && S.f(1).lastHow === 'cannon' && S.f(2).hp === 1000, detail: 'held ' + held + ', hit by ' + S.f(1).lastHow + ', hp ' + Math.round(S.f(1).hp) + ', the mate ' + Math.round(S.f(2).hp) + ' ' + S.f(2).state };`,
  mate_five: `
    const G = MIZAN.game; S.fresh({ stage: 'ring', mode: 'teambrawl', chars: ['titan', 'relampago', 'croco', 'gallo'] }); S.place(0, -0.7, 0); S.place(2, 0.7, 0); S.place(1, 6, 4); S.place(3, 6, -4); S.f(0).hp = 400; MIZAN.input('v0', { taunt: true }); MIZAN.input('v2', { taunt: true }); S.run(0.2); MIZAN.input('v0', {}); MIZAN.input('v2', {}); return { ok: S.f(0).hp > 600 && S.f(2).effects.has('five'), detail: 'hp ' + Math.round(S.f(0).hp) + ', strong ' + S.f(2).effects.has('five') };`,
  moment_pinata: `
    const G = MIZAN.game; S.moment('pinata'); S.place(0, -1.2, 0, Math.PI / 2); let n = 0; while (G.moments.now && n++ < 30) { const N = G.moments.now; S.place(0, N.x + N.sx - 0.85, N.z + N.sz, Math.PI / 2); S.hold(0, { mx: 0.3, punch: true }, 0.06); S.run(0.28); } const e = S.events().find((x) => x.type === 'moment_end'); return { ok: e?.how === 'open' && G.items.list.filter((i) => i.kind === 'powerup').length >= 2, detail: n + ' punches, ' + JSON.stringify(e) + ', presents ' + G.items.list.filter((i) => i.kind === 'powerup').length };`,
  moment_gold: `
    const G = MIZAN.game; S.moment('gold'); S.place(0, 0, 0); S.run(0.6); const big = S.f(0).anim.sizeK; S.f(0).takeHit(100, { x: 6, y: 1, z: 0 }, S.f(1), 'punch'); S.run(0.4); const moved = Math.abs(S.pos(0)[0]); S.run(10.5); return { ok: big > 1.4 && S.f(0).anim.sizeK < 1.1 && !S.f(0).gold, detail: 'grew to ' + big.toFixed(2) + ', a blow moved him ' + moved.toFixed(2) + ' m, back to ' + S.f(0).anim.sizeK.toFixed(2) };`,
  moment_heart: `
    S.moment('heart'); S.place(0, 0.5, 0); S.place(1, -0.7, 0); S.run(2.4); const two = S.f(0).lives; S.place(1, 7, 0); S.run(2.6); return { ok: two === 2 && S.f(0).lives === 3, detail: 'two of them: ' + two + ' lives, alone: ' + S.f(0).lives };`,
  moment_chicken: `
    const G = MIZAN.game; S.moment('chicken'); G.settings.cards = true; S.place(0, -4, 0); let k = 0; while (G.moments.now && k++ < 60 * 15) { const N = G.moments.now, p = S.pos(0), dx = N.x + N.vx * 0.3 - p[0], dz = N.z + N.vz * 0.3 - p[2], d = Math.hypot(dx, dz) || 1; MIZAN.input('v0', { mx: dx / d, mz: dz / d }); S.run(1 / 60); } MIZAN.input('v0', {}); const L = G.match.hand?.get(0) || []; return { ok: L.length === 1, detail: 'caught after ' + (k / 60).toFixed(1) + ' s: ' + L };`,
  moment_bomber: `
    const G = MIZAN.game; S.moment('bomber'); S.place(1, 4, 0); S.place(0, -1.4, 0, Math.PI / 2); S.hold(0, { mx: 0.3, punch: true }, 0.08); S.run(0.4); const x = G.moments.now?.x; S.run(7.5); return { ok: x > 0.8 && !G.moments.now && S.f(1).hp < 1000 && S.f(0).alive, detail: 'punched to x ' + x?.toFixed(1) + ', hp of the one it reached ' + Math.round(S.f(1).hp) + ', lives ' + S.f(1).lives };`,
  moment_gifts: `
    const G = MIZAN.game; S.moment('gifts'); const B = G.moments.now.box, bad = B.find((b) => b.bad), good = B.find((b) => !b.bad); S.place(0, good.x, good.z); S.run(0.3); const a = S.f(0).hp; const got = !!S.f(0).arm || G.items.list.some((i) => i.kind === 'powerup') || S.f(0).buffs; S.place(1, bad.x, bad.z); S.run(1.6); return { ok: a === 1000 && !!got && (S.f(1).hp < 1000 || S.f(1).lives < 2), detail: 'the good one hp ' + a + ', the bad one hp ' + Math.round(S.f(1).hp) };`,
};

const setup = () => {
  const G = MIZAN.game;
  const S = window.S = {
    f: (i) => G.fighters[i],
    posOf: (f) => { const c = f.center(); return [c.x, c.y, c.z].map((v) => +v.toFixed(2)); },
    pos: (i) => S.posOf(G.fighters[i]),
    events: () => MIZAN.events(), audio: () => MIZAN.audioLog(),
    fresh({ bots = false, lives = 2, four = false, mode = 'elimination', chars = ['titan', 'relampago'], stage = 'gran', kits = false, slapstick = false, opt = null, level = null } = {}) {
      G.settings.opt = opt && { ...MIZAN.options.DEFAULTS, ...opt }; G.settings.bots = level;      // what friends can change (options.js): nothing, unless a check asks
      G.settings.slapstick = slapstick; G.settings.step = undefined; G.settings.kits = kits;      // everybody's own attack (kits.js) has scenarios of its own; everything else is measured with fists
      G.settings.solid = false; MIZAN.game.forceStage = stage;       // the rules of the clay are checked on the first map, where there is room; the stages have scenarios of their own
      G.settings.lives = lives; G.settings.mode = mode; G.settings.weapons = false;      // nothing falls from the sky by itself while something else is measured
      const ps = [{ char: chars[0], bot: bots, dev: 'v0' }, { char: chars[1], bot: bots, dev: 'v1' }];
      chars.slice(2).forEach((char, i) => ps.push({ char, dev: 'v' + (i + 2) }));
      if (four) ps.push({ char: 'titan', bot: true, pal: 1 }, { char: 'relampago', bot: true, pal: 1 });
      MIZAN.manual(true); G.settings.twists = false; G.settings.cards = false; G.settings.moments = false; G.settings.replays = false; MIZAN.start(ps); MIZAN.skipIntro(); MIZAN.step(2);
      for (const it of [...G.items.list]) if (it.kind !== 'bomb') G.items.remove(it);   // clean stage for physics tests
      for (const f of G.fighters) f.invuln = 0;                                           // no spawn protection in tests
      MIZAN.clearLogs();
      MIZAN.input('v0', {}); MIZAN.input('v1', {});
    },
    /** hands of cards by seat, on a clean floor */
    cards(H, o) { S.fresh(o); G.settings.cards = true; G.match.hand = new Map(Object.entries(H).map(([k, L]) => [+k, L])); G.cards.reset(); },
    /** two of the thirteen with what is theirs, `far` apart on a clean floor, looking at each other; the quick move is ready */
    kit(a, b = 'titan', far = 1.2, o = {}) { S.fresh({ stage: 'ring', chars: [a, b], kits: true, ...o }); S.place(0, -far / 2, 0, Math.PI / 2); S.place(1, far / 2, 0, -Math.PI / 2); for (const f of G.fighters) { f.kitCd = 0; f.invuln = 0; } },
    /** one moment, landed in the middle */
    moment(k) { S.fresh({ stage: 'ring' }); G.settings.moments = true; S.place(0, -7, 0); S.place(1, 7, 0); G.moments.next = 1e9; G.moments.start(k, { x: 0, z: 0 }); S.run(1.6); },
    /** run right, jump, PUNCH in the air */
    kick() { S.hold(0, { mx: 1 }, 0.45); S.hold(0, { mx: 1, jump: true }, 0.15); S.hold(0, { mx: 1, punch: true }, 0.08); MIZAN.input('v0', { mx: 1 }); },
    /** a giant of the road (road.js) against two who stand still; he does nothing by himself */
    road(boss) { G.settings.boss = boss; S.fresh({ mode: 'giantroad' }); const B = G.match.rules.boss; B.isBot = false; G.bots.delete(B); B.invuln = 0; for (const it of [...G.items.list]) if (it.kind === 'bomb') G.items.remove(it); S.run(0.2); },
    place(i, x, z, yaw = 0) { MIZAN.place(i, x, z, yaw); S.run(0.1); },
    run(sec) { const n = Math.max(1, Math.round(sec * 60)); for (let k = 0; k < n; k++) G.frame(1 / 60, false); },
    hold(i, inp, sec) { MIZAN.input('v' + i, inp); S.run(sec); MIZAN.input('v' + i, {}); },
    walkTo(i, x, z, sec) { for (let k = 0; k < sec * 60; k++) { const p = S.pos(i), dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz); if (d < 0.3) break; MIZAN.input('v' + i, { mx: dx / d, mz: dz / d }); S.run(1 / 60); } MIZAN.input('v' + i, {}); S.run(0.1); },
  };
};

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=7${+arg("ode", 0) ? "&ode=1" : ""}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(setup);
const results = [];
for (const [name, body] of Object.entries(SCENARIOS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now();
  let r;
  try { r = await page.evaluate(`(() => { ${body} })()`); } catch (e) { r = { ok: false, detail: 'threw: ' + String(e).slice(0, 300) }; }
  if (shots) { await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${name}.png`) }); }
  results.push({ name, ...r, ms: Date.now() - t0 });
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${name.padEnd(16)} ${r.detail}`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l));
fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify({ when: new Date().toISOString(), results, consoleErrors: errs }, null, 1));
console.log(`\n${results.filter((r) => r.ok).length}/${results.length} passed; console errors: ${errs.length}`);
errs.slice(0, 8).forEach((e) => console.log('  ', e.slice(0, 240)));
await browser.close(); srv.stop();
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
