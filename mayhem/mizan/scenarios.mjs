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
    for (let i = 0; i < 70; i++) { S.run(1 / 60); const p = S.pos(0); maxY = Math.max(maxY, p[1]); if (p[1] > 0.85 && Math.abs(p[2] + 0.3) < 2.0) onRing++; }
    MIZAN.input('v0', {});
    return { ok: onRing > 8, detail: 'walked up the apron: frames standing on the mat ' + onRing + ', max centre height ' + maxY.toFixed(2) + ' (ground 0.65, mat 0.97)' };`,
  bridge_cross: `
    S.fresh(); S.place(0, -6.5, 0, -Math.PI / 2); S.place(1, 6, -4);
    S.hold(0, { mx: -1 }, 1.15); S.run(0.6);
    const p = S.pos(0), st = S.f(0).state;
    return { ok: p[0] < -11.5 && p[1] > 0.3 && st === 'normal', detail: 'reached ' + p.join(',') + ' state ' + st };`,
  edge_punch: `
    S.fresh(); S.place(1, -2, 5.3, Math.PI); S.place(0, -2, 1.0, 0);
    let elim = null;
    for (let k = 0; k < 10 && !elim; k++) {
      S.hold(0, { mz: 1 }, 0.25); S.hold(0, { mz: 1, punch: true }, 0.05); S.hold(0, { mz: 1 }, 0.3);
      elim = S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    }
    S.run(2.5);
    elim = elim || S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    return { ok: !!elim && elim.cause === 'fall' && elim.by === 'P1', detail: JSON.stringify(elim || S.f(1).state) };`,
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
    S.hold(0, { mz: 1 }, 0.3); S.hold(0, { mz: 1, grab: true }, 0.05); S.run(1.5);
    const p = S.pos(1), elim = S.events().find((e) => e.type === 'eliminated' && e.who === 'P2');
    return { ok: held && (p[2] > 5.5 || !!elim), detail: 'held ' + held + ' victim at ' + p.join(',') + (elim ? ' eliminated:' + elim.cause : '') };`,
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
    S.run(1.2);
    const r1 = sw.body.rotation(), d = Math.abs(r1.x - r0.x) + Math.abs(r1.z - r0.z) + Math.abs(r1.y - r0.y);
    return { ok: d > 0.05, detail: 'plank rotation change ' + d.toFixed(3) };`,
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
    const still = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]) < 0.15 || S.f(1).state === 'ko';
    return { ok: fr > 3.5 && still, detail: 'frozen for ' + fr.toFixed(2) + ' s; moved while frozen ' + Math.hypot(p2[0] - p1[0], p2[2] - p1[2]).toFixed(2) };`,
  sticky_sticks: `
    S.fresh(); S.place(0, -5, -3); S.place(1, 2, 3.0);
    MIZAN.throwBomb('sticky', [0.6, 1.0, 3.0], [6, 1.5, 0], 0); S.run(0.5);
    const b = MIZAN.bombs()[0] || {};
    const p0 = S.pos(1); S.hold(1, { mx: 1 }, 0.6); const p1 = S.pos(1); const b1 = MIZAN.bombs()[0] || {};
    const rode = b1.pos && Math.hypot(b1.pos[0] - p1[0], b1.pos[2] - p1[2]) < 0.8;
    S.run(3);
    return { ok: b.stuck === 'P2' && rode && S.audio().some((e) => e.event === 'explosion'), detail: 'stuck to ' + b.stuck + ', rode along ' + rode + ', bomb ' + JSON.stringify(b1.pos) + ' victim ' + p1.join(',') };`,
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
await page.goto(`${srv.url}?mizan=1&quality=low&seed=7`);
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
