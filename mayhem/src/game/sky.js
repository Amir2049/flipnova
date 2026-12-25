// SKY FIGHT: everybody has wings (Ballistica's flying arena, "Happy Thoughts": SetSpazFlying, DoFlyPress; MIT). One plane, seen
// from the side: JUMP beats the wings once, the stick leans, and the beat drives him along his own back. The real physics core
// does it itself (spaz_core.cpp, bsSpazFly); the second engine gets the same from beat() and keep(). Rules only, no drawing (skyFx.js).

export const SKY = {
  top: 10.4, side: 14.6, gust: 13,             // m: above this no beat lifts him; beyond this the wind blows back whoever is awake
  hold: 0.16, fast: 8.5, tilt: [0.62, 0.85],   // s between beats while JUMP is held down; m/s: no faster upwards; the stick in the air: so far to the side, and always this much up
  beat: 4.3, most: 6.8, lean: 2.6,             // m/s, second engine only: one beat upwards, never faster than this, and sideways with the stick
  bot: { react: 0.12, over: 1.15, reach: 1.25, bomb: [2.2, 7], wide: 1.1, fear: 2.6 },
};
const { abs, hypot, min, max, sign } = Math;
const at = (f) => (f.center ? f.center() : f.body.translation());

/** the beat goes along his back, so whoever lies flat sinks. In the original a player holds the stick up as well; here he may
 *  just hold it to the side: he leans, he does not lie down. Down is down */
export const stick = (mx, mz) => [mx * SKY.tilt[0], mz > 0.5 ? -mz : abs(mx) > 0.15 || mz < -0.15 ? max(SKY.tilt[1], -mz) : 0.3];

export class Sky {
  constructor(g) { this.g = g; }
  get on() { const g = this.g; return !!g.match && g.settings.mode === 'sky' && !g.training && !g.mini; }
  /** JUMP was pressed: one beat of the wings. false = he cannot fly here */
  beat(f, t, v) {
    if (!this.on || f.enemy) return false; if (f.stun > 0 || f.buffs.frozen > 0 || f.heldBy) return true;
    f.wingT = this.g.time; f.beats = (f.beats || 0) + 1; this.g.onSky?.('beat', f);
    if (t.y > SKY.top) return true;
    if (f.odeI !== undefined) { this.g.ode.fly(f.odeI); return true; }
    f.airT = 1; f.body.setLinvel({ x: v.x + SKY.lean * f.input.mx, y: min(SKY.most, max(v.y, -2.5) + SKY.beat), z: 0 }, true); return true;
  }
  /** once a step: wings on, nobody leaves the plane, the wind at the sides */
  step(dt) {
    const g = this.g, on = this.on;
    for (const f of g.fighters) {
      if (f.odeI !== undefined && !!f.wings !== on) g.ode.canFly(f.odeI, on); f.wings = on; if (!on || !f.alive || f.enemy) continue;
      const t = at(f), v = f.body.linvel(), awake = f.state === 'normal' && !(f.stun > 0) && !(f.buffs.frozen > 0); let x = v.x, y = v.y, z = v.z;
      if (f.odeI === undefined && !(f.ragdoll?.active && !f.ragdoll.pinned)) z = -t.z * 8;
      if (awake && f.input.jump && !f.grounded && g.match.state === 'fight' && g.time - (f.wingT ?? -9) >= SKY.hold) { this.beat(f, t, v); const w = f.body.linvel(); x = w.x; y = w.y; }
      if (f.celebrate) { const h = this.floor(t.x, t.y); x = max(-5, min(5, -t.x * 2)); y = h === null ? (t.y < 2.5 ? 5 : max(y, -3)) : max(y, -3); }      // he has won: his wings carry him home, over the meadow
      if (y > SKY.fast && awake) y = SKY.fast; if (awake && abs(t.x) > SKY.side) x -= sign(t.x) * SKY.gust * dt; if (t.y > SKY.top && y > 0) y -= 22 * dt;
      const u = f.body.linvel(); if (x !== u.x || y !== u.y || z !== u.z) f.body.setLinvel({ x, y, z }, true);
    }
    if (on) for (const it of g.items.list) { if (it.dead || it.heldBy || !it.body) continue; const p = it.body.translation(), v = it.body.linvel(); if (abs(p.z) > 0.02 || abs(v.z) > 0.05) it.body.setLinvel({ x: v.x, y: v.y, z: -p.z * 6 }, true); }
  }
  /** what holds him up at x: the highest floor under y, or null over the void */
  floor(x, y) {
    const A = this.g.arena; let best = null; for (const L of A.lands) if (abs(x - L.cx) < L.a - 0.25 && y > -0.3) best = 0;
    for (const e of A.layout.static) { const b = e.col.box; if (!b) continue; const top = e.pos[1] + 2 * b[1]; if (abs(x - e.pos[0]) < b[0] && y > top - 0.35 && (best === null || top > best)) best = top; } return best;
  }
}

/** a bot with wings: he wants to be a little above somebody, falls on him with his fists, drops bombs from high up, and beats
 *  his wings in time over the void. It writes the same buttons a person has */
export function skyBot(B, dt, o, rng) {
  const f = B.f, g = B.g, K = SKY.bot, S = (B.sky ||= { t: 0, press: false, want: null, goal: null, held: 0 }), p = at(f), v = f.body.linvel(), px = p.x, py = p.y; o.walk = false; o.taunt = false; o.grab = false; o.mz = 0;
  if (f.state !== 'normal') { S.t -= dt; o.mx = 0; o.jump = o.bomb = false; o.punch = false; if (S.t <= 0) { S.t = 0.14; o.punch = true; } return o; }
  S.t -= dt; const T = (o2) => { const q = at(o2); return { x: q.x, y: q.y }; };
  if (S.t <= 0) {      // whom, and what for
    S.t = K.react * (1.9 - B.skill) + 0.05 * rng.next(); let foe = null, bs = 1e9;
    for (const e of g.fighters) { if (e === f || !e.alive || (f.team !== undefined && e.team === f.team)) continue; const q = T(e); const s = (q.y < -2 ? 9 : 0) + hypot(q.x - px, q.y - py) * (e.state === 'ko' ? 0.8 : 1) * (e === S.foe ? 0.75 : 1) + (e.invuln > 0 ? 6 : 0); if (s < bs) { bs = s; foe = e; } }
    S.foe = foe; S.box = null; let bd = 5.5; for (const it of g.items.list) { if (it.dead || it.kind !== 'powerup' || it.type === 'curse') continue; const q = it.body.translation(), d = hypot(q.x - px, q.y - py); if (d < bd && d < bs + 1.5) { bd = d; S.box = it; } }
    S.run = null; for (const it of g.items.list) { if (it.dead || it.kind !== 'bomb' || it === f.holding?.ent || (it.fuse > 1.1 && !it.T?.impact)) continue; const q = it.body.translation(), d = hypot(q.x - px, q.y - py); if (d < K.fear && rng.next() < 0.35 + 0.6 * B.skill) S.run = { x: px + (px >= q.x ? 3 : -3), y: py + 1.5 }; }
    S.side = rng.next() < 0.5 ? -1 : 1; S.miss = (rng.next() - 0.5) * 1.6 * (1 - B.skill);
  }
  const e = S.foe?.alive ? S.foe : null, q = e ? T(e) : null, hot = !!f.holding, ev = e ? e.body.linvel() : null; let X, Y;
  if (S.run && !hot) { X = S.run.x; Y = S.run.y; }
  else if (hot && q) { X = q.x + ev.x * 0.35 + S.miss; Y = min(q.y + 3.6, SKY.top - 1); }                      // a bomb in his hands: over the head of the other one
  else if (S.box && !S.box.dead) { const b = S.box.body.translation(); X = b.x; Y = b.y + 0.4; }
  else if (q) { const d = abs(q.x - px); X = q.x + S.miss * 0.4; Y = q.y + (d < 2 ? 0.1 : K.over); }
  else { X = 0; Y = 3; }
  X = max(-SKY.side + 2, min(SKY.side - 2, X)); const dx = X - px, floor = g.sky.floor(px, py), over = floor === null; let up = false;
  o.mx = abs(dx) < 0.25 ? 0 : max(-1, min(1, dx * 0.9)); if (over && py < 1.2) { o.mx = px > 0 ? -1 : 1; Y = max(Y, 3); }      // home first
  if (py + v.y * 0.28 < Y - 0.15 || (over && py + v.y * 0.4 < 0.9)) up = true; if (floor !== null && f.grounded && Y - py < 1 && abs(dx) < 3) up = false;
  // under the big land: out at the nearer end first, only then up
  const roof = over && py < 0.2 ? g.arena.lands.find((L) => abs(px - L.cx) < L.a + 0.55) : null; if (roof) o.mx = px >= roof.cx ? 1 : -1;
  // an island over his head: round its edge, not through it
  if (up) for (const s of g.arena.layout.static) { const b = s.col.box; if (b && s.pos[1] > py && s.pos[1] - py < 2.2 && abs(px - s.pos[0]) < b[0] + 0.5) { o.mx = px >= s.pos[0] ? 1 : -1; if (s.pos[1] - py < 1.5 && !over) up = false; } }
  o.mz = up && over && py < 0 && !roof ? -1 : 0; S.w = (S.w || 0) - dt; o.jump = false; if (up && S.w <= 0) { o.jump = true; S.w = 0.15 + 0.05 * rng.next() * (1.5 - B.skill); }
  o.punch = false; o.bomb = false; S.hit = (S.hit || 0) - dt; S.held = hot ? S.held + dt : 0;
  if (q && !hot) {
    const ex = q.x - px, ey = q.y - py, d = hypot(ex, ey); if (d < K.reach && S.hit <= 0 && f.punchCD <= 0) { if (abs(ex) > 0.1) o.mx = sign(ex) * max(0.6, abs(o.mx)); o.punch = true; S.hit = 0.22 + 0.4 * rng.next() * (1.3 - B.skill); }
    else if (e.state === 'ko' && d < 1.1 && S.hit <= 0 && rng.next() < 0.1) { o.grab = true; S.hit = 0.5; }
    else if (py - q.y > 1.4 && abs(ex) < 4.5 && f.bombsOut < f.bombCap && S.hit <= 0 && !S.pressed && rng.next() < dt * (0.8 + 1.8 * B.skill)) o.bomb = true;
  } else if (hot && f.holding.kind === 'item') { const ex = q ? q.x + ev.x * 0.4 - px : 0, ey = q ? py - q.y : 9; if (!S.pressed && ((abs(ex) < K.wide && ey > 1) || S.held > 1.6)) { o.bomb = true; S.hit = 0.4; } }
  else if (hot && S.held > 0.35) o.punch = !S.pressed;
  S.pressed = o.bomb || o.punch; return o;
}
