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
    // (a clear lane along the back of the island; the victim stands near the right edge)
    S.fresh(); S.place(1, 6.4, -4.6, -Math.PI / 2); S.place(0, -5.5, -4.6, Math.PI / 2);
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
    S.fresh(); S.place(0, 0, 9.5); S.place(1, -5, -3);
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
    S.fresh(); S.place(0, -5, -3); S.place(1, 2, 3.0);
    const pv = S.pos(1);
    MIZAN.throwBomb('sticky', [0.6, 1.0, 3.0], [6, 1.5, 0], 0); S.run(0.5);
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
    S.fresh(); S.place(1, 6, -4); S.place(0, -3, 2.5);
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
    // press 0.2 s before touching down: too early for the 56 ms leg push, must NOT jump on landing.
    // Compared with the same drop and no press (the landing itself can bounce).
    const drop = () => { S.f(0).body.setTranslation({ x: -4.5, y: 3.2, z: 2.5 }, true); S.f(0).body.setLinvel({ x: 0, y: 0, z: 0 }, true); S.run(3 / 60); };
    const afterLanding = () => { let top = 0; S.run(0.25); for (let i = 0; i < 30; i++) { S.run(1 / 60); top = Math.max(top, S.pos(0)[1]); } return top; };
    S.run(1.0); drop();
    let t = 0; while (!S.f(0).grounded && t < 2) { S.run(1 / 60); t += 1 / 60; }
    const tLand = t; S.run(1.0); drop();
    S.run(Math.max(1 / 60, tLand - 0.2)); const topNo = afterLanding();
    S.run(1.0); drop();
    S.run(Math.max(1 / 60, tLand - 0.2)); MIZAN.input('v0', { jump: true }); S.run(1 / 60); MIZAN.input('v0', {});
    const top = afterLanding();
    const ok2 = top < topNo + 0.1;
    return { ok: ok1 && ok2, detail: 'ground press jumps ' + ok1 + ' (' + y0 + '->' + y1 + '); early press (0.2 s before landing) ignored ' + ok2 + ' (max y after landing ' + top.toFixed(2) + ', same drop without a press ' + topNo.toFixed(2) + ')' };`,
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
      S.fresh(); S.place(1, 6, -4); S.place(0, -4.5, -1.5, Math.PI / 2);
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
  clay_sizes: `
    // how far apart the sizes read: clay 1.9 next to clay 0.45 (a posed shot, for the eye)
    S.fresh(); S.place(0, -1.0, 3.2, 0.5); S.place(1, 1.0, 3.2, -0.5);
    S.f(0).setMass(1.9); S.f(1).setMass(0.45); S.run(0.6);
    MIZAN.cam({ pos: [0, 2.0, 7.6], look: [0, 0.9, 3.2], fov: 34 });
    const a = S.f(0).anim.baseScale / S.f(0).scale, b = S.f(1).anim.baseScale / S.f(1).scale;
    return { ok: a / b > 2, detail: 'size x' + a.toFixed(2) + ' vs x' + b.toFixed(2) + ' (' + (a / b).toFixed(2) + ' times as big)' };`,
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
    S.hold(0, { mx: 1, punch: true }, 0.05); S.run(1.5);
    const c1 = it.body.translation(), dx = c1.x - c0.x, v = it.body.linvel();
    return { ok: held && carried && low === 0 && dx > 0.8 && Math.hypot(v.x, v.y, v.z) < 1, detail: 'held ' + held + ', crate centre above carrier every 0.15 s [' + tr.join(' ') + '], still carried after walking ' + carried + ', thrown ' + dx.toFixed(2) + ' m along the stick, rests at y ' + c1.y.toFixed(2) + ' (mass ' + it.body.mass().toFixed(2) + ')' };`,
  barrel_punch_roll: `
    // punches take their force from momentum: run at the barrel and punch when close; the
    // control run stops the same way without the punch (bumping it with the body)
    const G = MIZAN.game, go = (punch) => {
      S.fresh(); S.place(1, 7, 4); S.place(0, -7.0, -4.6, Math.PI / 2);
      const it = G.items.spawnBarrel([-3.0, 0.5, -4.6], 0); S.run(0.4);
      const b0 = it.body.translation(); let k = 0;
      while (k++ < 200 && it.body.translation().x - S.pos(0)[0] > 1.1) S.hold(0, { mx: 1 }, 1 / 60);
      S.hold(0, { mx: 1, punch }, 0.05); S.hold(0, {}, 0.05); S.run(1.2);
      return { d: it.body.translation().x - b0.x, y: it.body.translation().y, hit: S.f(0).punchHit?.has(it) };
    };
    const a = go(true), b = go(false);
    return { ok: a.hit && a.d > 1.0 && a.d > b.d + 0.5, detail: 'barrel knocked ' + a.d.toFixed(2) + ' m by a running punch (fist hit it: ' + a.hit + '), ' + b.d.toFixed(2) + ' m by the same run without punching; rests at y ' + a.y.toFixed(2) };`,
  crate_footing: `
    S.fresh(); S.place(1, -7, -4); S.place(0, 0, 3.0, 0);
    const G = MIZAN.game, it = G.items.spawnCrate([0, 0.45, 4.2], 0); S.run(0.4);
    S.f(0).body.setTranslation({ x: 0, y: 2.4, z: 4.2 }, true); S.run(1.5);   // dropped onto it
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
  clay_lumps_absorb: `
    // health is clay: punches knock lumps off the victim; whoever walks over a lump absorbs it and grows
    const G = MIZAN.game;
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI); MIZAN.clearLogs();
    const a = S.f(0), v = S.f(1), m0 = v.mass, am0 = a.mass;
    for (let i = 0; i < 4; i++) { S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI); S.hold(0, { punch: true }, 0.05); S.run(0.9); }
    const lumps = S.events().filter((e) => e.type === 'lump'), m1 = v.mass;
    const live = G.items.list.filter((it) => it.kind === 'lump' && !it.dead).reduce((s, it) => s + it.m, 0);
    const total = a.mass + v.mass + live;   // clay is conserved: two wrestlers + loose lumps
    S.run(0.6);
    const l = G.items.list.find((it) => it.kind === 'lump' && !it.dead && it.body.translation().y > -0.3);
    let absorbed = null;
    if (l) {
      const p = l.body.translation(); S.place(1, 7, -4); S.place(0, p.x, p.z - 0.6, 0);
      for (let i = 0; i < 25 && !l.dead; i++) { const q = l.body.translation(), c = a.center(); const dx = q.x - c.x, dz = q.z - c.z, d = Math.hypot(dx, dz) || 1; S.hold(0, { mx: dx / d, mz: dz / d }, 0.1); }
    }
    absorbed = S.events().find((e) => e.type === 'absorb' && e.who === a.name) || null;
    return { ok: m1 < m0 - 0.05 && lumps.length >= 2 && Math.abs(total - m0 - am0) < 0.01 && !!absorbed && absorbed.who === a.name && a.mass > am0 + 0.01,
      detail: 'victim clay ' + m0.toFixed(2) + '->' + m1.toFixed(2) + ', ' + lumps.length + ' lumps knocked off, clay in play ' + total.toFixed(3) + ', absorb ' + JSON.stringify(absorbed) + ', attacker clay ' + am0.toFixed(2) + '->' + a.mass.toFixed(3) + ' (scale ' + a.anim.baseScale.toFixed(3) + ')' };`,
  clay_crumble: `
    // out of clay: the next hit crumbles the wrestler into lumps and knocks them out for good
    const G = MIZAN.game;
    S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI); MIZAN.clearLogs();
    const v = S.f(1); v.setMass(0.28);
    for (let i = 0; i < 3 && v.state === 'normal'; i++) { S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI); S.hold(0, { punch: true }, 0.05); S.run(0.7); }
    const cr = S.events().find((e) => e.type === 'crumble');
    const lumps = S.events().filter((e) => e.type === 'lump').length;
    return { ok: !!cr && lumps >= 4 && v.mass <= 0.11 && v.state !== 'normal', detail: 'crumble ' + JSON.stringify(cr) + ', lumps ' + lumps + ', clay left ' + v.mass.toFixed(2) + ', state ' + v.state };`,
  clay_heavy_light: `
    // bigger clay is harder to knock back and hits harder; small clay flies
    const shove = (vm, am) => { let r; for (let k = 0; k < 3; k++) { r = shove1(vm, am); if (r.dmg > 0) break; } return r; };   // an ODE punch can whiff; retry
    const shove1 = (vm, am) => {
      S.fresh(); S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI);
      S.f(1).setMass(vm); S.f(0).setMass(am); S.run(0.3);
      S.place(0, 0, 4.0, 0); S.place(1, 0, 4.85, Math.PI);
      const hp0 = S.f(1).hp; let peak = 0;
      S.hold(0, { punch: true }, 0.05);
      for (let i = 0; i < 48; i++) { S.run(1 / 60); const v = S.f(1).body.linvel(); peak = Math.max(peak, Math.hypot(v.x, v.z)); }
      return { peakSpeed: +peak.toFixed(2), dmg: Math.round(hp0 - S.f(1).hp) };
    };
    const light = shove(0.6, 1), heavy = shove(1.7, 1), bigFist = shove(1, 1.7), smallFist = shove(1, 0.6);
    return { ok: light.peakSpeed > heavy.peakSpeed && bigFist.dmg > smallFist.dmg, detail: 'victim 0.6: ' + JSON.stringify(light) + ', victim 1.7: ' + JSON.stringify(heavy) + ', puncher 1.7: ' + JSON.stringify(bigFist) + ', puncher 0.6: ' + JSON.stringify(smallFist) };`,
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
    return { ok: lp.ms >= 80 && lp.ms <= 200 && maxGap < 0.06 && S.f(1).hp < hp0, detail: 'hit at ' + lp.ms + ' ms ' + JSON.stringify(lp) + ', drawn hand to fist/hitbox: max ' + maxGap.toFixed(3) + ' m, at the hit ' + (gapAtHit ?? NaN).toFixed(3) + ' m; victim hp ' + hp0 + '->' + Math.round(S.f(1).hp) };`,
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
};

const setup = () => {
  const G = MIZAN.game;
  const S = window.S = {
    f: (i) => G.fighters[i],
    posOf: (f) => { const c = f.center(); return [c.x, c.y, c.z].map((v) => +v.toFixed(2)); },
    pos: (i) => S.posOf(G.fighters[i]),
    events: () => MIZAN.events(), audio: () => MIZAN.audioLog(),
    fresh({ bots = false, lives = 2, four = false } = {}) {
      G.settings.lives = lives;
      const ps = [{ char: 'titan', bot: bots, dev: 'v0' }, { char: 'relampago', bot: bots, dev: 'v1' }];
      if (four) ps.push({ char: 'titan', bot: true, pal: 1 }, { char: 'relampago', bot: true, pal: 1 });
      MIZAN.manual(true); MIZAN.start(ps); MIZAN.skipIntro(); MIZAN.step(2);
      for (const it of [...G.items.list]) if (it.kind !== 'bomb') G.items.remove(it);   // clean stage for physics tests
      for (const f of G.fighters) f.invuln = 0;                                           // no spawn protection in tests
      MIZAN.clearLogs();
      MIZAN.input('v0', {}); MIZAN.input('v1', {});
    },
    place(i, x, z, yaw = 0) { MIZAN.place(i, x, z, yaw); S.run(0.1); },
    run(sec) { const n = Math.max(1, Math.round(sec * 60)); for (let k = 0; k < n; k++) G.frame(1 / 60, false); },
    hold(i, inp, sec) { MIZAN.input('v' + i, inp); S.run(sec); MIZAN.input('v' + i, {}); },
  };
};

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=7${arg("ode", "") ? "&ode=1" : ""}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(setup);
const results = [];
for (const [name, body] of Object.entries(SCENARIOS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now();
  let r;
  try { r = await page.evaluate(`(() => { ${body} })()`); } catch (e) { r = { ok: false, detail: "threw: " + String(e.stack || e).slice(0, 700) }; }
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
