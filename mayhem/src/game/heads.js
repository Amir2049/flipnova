// HEADS OFF: a blow that puts somebody on the ground can take his head off. It is up to three lumps of his clay, it flies,
// bounces and rolls, and until he has it again he feels his way with his arms and has no big move.
//   he touches it: it is back on.   Somebody else takes it: he wears it on top of his own (a headless one, where his own
//   should be), it counts as clay, and its owner's big move is his, ready at once, ONCE. Then the head flies home, clay and all.
//   So: strike with it, or keep it and be bigger?   Knock the wearer down and every head he wears comes off (his own stays
//   on: those were his helmets). A head that lies about, falls off or is worn too long goes home by itself.
//   A colossus that is brought down loses his head too, and in that one is his COLOSSAL move.
// Render-free and deterministic (tests/heads.test.mjs); the clay is counted in colossus.js, headsFx.js draws it.
export const HEAD = {
  clay: 3,                                   // lumps in a head, if he has that many to lose
  up: 6.2, out: 3.4, grav: 16, r: 0.27,      // how it flies
  mine: 0.9, grace: 0.4, take: 0.6, tall: 1.3,       // s before he may take it back, before others may; how near
  lie: 7, wear: 13, home: 11, glue: 9,       // s on the ground, s on somebody, m/s on the way back, s a mended neck holds
  max: 3, wait: 4,                           // heads on one neck; s until his own move after he used another one
};
const sizeOf = (f) => f.effects?.mod('size') ?? 1;
const same = (a, b) => a !== b && a.team !== undefined && a.team === b.team;

export class Heads {
  constructor(rules) { this.R = rules; this.list = []; this.id = 0; this.t = 0; for (const f of rules.fighters) this.clean(f); }
  clean(f) { f.headless = false; f.hats = []; f.neckT = 0; f.hatGo = false; f.redress = false; f.bigT = -9; if (f.sigKey && (f.bigMove || f.sigKey !== f.ownSig)) f.wearMove?.(null); }
  of(f) { return f.headless ? this.list.find((h) => h.owner === f) || null : null; }

  // ------------------------------------------------------------------ off
  /** he was knocked down by somebody: what he wears goes first, then his own */
  knock(f, by, dv) {
    if (!by || by === f || !this.R.clay.has(f)) return; const l = Math.hypot(dv?.x || 0, dv?.z || 0), a = l > 0.2 ? Math.atan2(dv.x, dv.z) : 6.2832 * this.R.rng.next();
    if (f.hats.length) return this.shower(f, by, a); if (this.t >= f.neckT) this.pop(f, by, a);
  }
  /** yaw: which way it flies. big: a giant's, with his colossal move in it */
  pop(f, by, yaw, big = false, most = this.R.headClay ?? HEAD.clay) {
    if (f.headless || this.of(f)) return null; const C = this.R.clay.get(f), k = Math.max(0, Math.min(most, C.base - this.R.least(f))), c = f.center(), r = this.R.rng;
    for (let i = 0; i < k; i++) C.pop(); f.headless = true;
    const s = HEAD.out * (0.8 + 0.5 * r.next()), h = { id: this.id++, owner: f, k, big, size: sizeOf(f), x: c.x, y: c.y + 0.7 * sizeOf(f), z: c.z, vx: Math.sin(yaw) * s, vy: HEAD.up * (0.9 + 0.25 * r.next()), vz: Math.cos(yaw) * s, landed: false, age: 0, lie: 0, on: null, t: 0, going: false, bumps: 0 };
    this.list.push(h); this.R._fit(f); if (f.stats) f.stats.headless = (f.stats.headless || 0) + 1; if (by?.stats && by !== f) by.stats.heads = (by.stats.heads || 0) + 1; this.R.events.push({ type: 'headoff', f, by: by && by !== f ? by : null, big, k }); return h;
  }
  shower(f, by, yaw) {
    const c = f.center(), n = f.hats.length, r = this.R.rng; for (const h of [...f.hats]) { this._leave(h, false); const a = yaw + (r.next() - 0.5) * 1.8, s = HEAD.out * (0.7 + 0.6 * r.next()); Object.assign(h, { x: c.x, y: c.y + 0.9 * sizeOf(f), z: c.z, vx: Math.sin(a) * s, vy: HEAD.up * (0.85 + 0.3 * r.next()), vz: Math.cos(a) * s, landed: false, age: 0, lie: 0, from: f }); }
    this.R.events.push({ type: 'hatsoff', f, by: by && by !== f ? by : null, n });
  }

  // ------------------------------------------------------------------ on
  _wear(f, h) {
    h.on = f; h.t = 0; h.from = null; if (!f.hats.length) f.sigWas = f.sig?.cd ?? 0; f.hats.push(h); const C = this.R.clay.get(f); C.hats += h.k; this.R._fit(f); this._dress(f, true);
    if (f.stats) f.stats.worn = Math.max(f.stats.worn || 0, f.hats.length); this.R.events.push({ type: 'wear', f, owner: h.owner, big: h.big, n: f.hats.length });
  }
  /** it is not on him any more */
  _leave(h, used) {
    const f = h.on; if (!f) return; h.on = null; f.hats.splice(f.hats.indexOf(h), 1); this.R.clay.get(f).hats -= h.k; f.hatGo = false; this.R._fit(f); this._dress(f, false);
    if (!f.hats.length && f.sig) f.sig.cd = used ? HEAD.wait : Math.max(0, f.sigWas ?? 3);
  }
  /** the topmost head says which big move he has. Never in the middle of one */
  _dress(f, now) { if (f.sig?.phase) { f.redress = true; return; } f.redress = false; const h = f.hats[f.hats.length - 1]; f.wearMove?.(h ? h.owner.ownSig ?? h.owner.charKey : null, !!h?.big); if (h && now && f.sig) f.sig.cd = 0; }
  /** back on his own neck */
  _back(h, how) {
    if (h.on) this._leave(h, false); const f = h.owner, i = this.list.indexOf(h); if (i >= 0) this.list.splice(i, 1);
    f.headless = false; f.neckT = this.t + HEAD.glue; this.R.clay.get(f).own += h.k; this.R._fit(f); this.R.events.push({ type: 'headon', f, how, by: how === 'friend' ? h.by : null });
  }
  /** his head is his again at once: he grew, or he is gone (the next one has his own) */
  mend(f, how = 'grown') { const h = this.of(f); if (h) this._back(h, how); }
  /** he is out: what he wore goes home, and his own is on the new one */
  died(f) { for (const h of [...f.hats]) { const c = f.lastPos || f.center(); this._leave(h, false); Object.assign(h, { going: true, x: c.x, y: Math.max(c.y, -3), z: c.z }); } this.mend(f, 'died'); f.neckT = this.t + HEAD.glue; }

  // ------------------------------------------------------------------ the world
  /** a blast or a stamp near it sends it on its way */
  kick(x, z, r, push = 4) { for (const h of this.list) { if (h.on || h.going) continue; const dx = h.x - x, dz = h.z - z, d = Math.hypot(dx, dz); if (d > r) continue; const k = push * (1 - 0.6 * d / r), n = d > 0.05 ? d : 1; h.vx += dx / n * k; h.vz += dz / n * k; h.vy = Math.max(h.vy, 3 + k * 0.6); h.landed = false; } }

  step(dt) {
    this.t += dt; const R = this.R;
    for (const f of R.fighters) {
      if (f.redress && !f.sig?.phase) this._dress(f, f.hats.length > 0);
      if (!f.hats?.length) continue; const go = f.sig?.phase === 'go';
      if (go && !f.hatGo && !f.redress) { f.hatGo = true; if (f.bigMove) f.bigT = this.t + 3; }
      else if (!go && f.hatGo) { const h = f.hats[f.hats.length - 1]; this._leave(h, true); this._send(h, f, 'used'); }
    }
    for (const h of [...this.list]) {
      const o = h.owner;
      if (h.going) {
        if (!o.alive) { h.y += (1.5 - h.y) * Math.min(1, dt * 3); continue; }                       // it waits for him
        const c = o.center(), ty = c.y + 0.75 * sizeOf(o), dx = c.x - h.x, dy = ty - h.y, dz = c.z - h.z, d = Math.hypot(dx, dy, dz), s = HEAD.home * dt; if (d < 0.35 + s) { this._back(h, h.how || 'home'); continue; }
        h.x += dx / d * s; h.y += dy / d * s; h.z += dz / d * s; continue;
      }
      if (h.on) { h.t += dt; const c = h.on.center(); h.x = c.x; h.y = c.y + 0.9; h.z = c.z; if (h.t > HEAD.wear && !h.on.sig?.phase) { const f = h.on; this._leave(h, false); this._send(h, f, 'bored'); } continue; }
      h.age += dt; this._fly(h, dt); if (h.going) continue;
      let best = null, bd = 1e9;
      for (const f of R.fighters) {
        if (!f.alive || f.state !== 'normal' || f.heldBy || f.parked || f.enemy || !R.clay.has(f)) continue;
        if (f === o ? h.age < HEAD.mine : h.age < (f === h.from ? HEAD.mine : HEAD.grace) || f.colossus || R.rising?.f === f || f.hats.length >= HEAD.max || R.noHats?.(f)) continue;
        const c = f.center(), d = Math.hypot(c.x - h.x, c.z - h.z); if (d < HEAD.take + 0.22 * sizeOf(f) && Math.abs(c.y - 0.2 - h.y) < HEAD.tall && d < bd) { bd = d; best = f; }
      }
      if (best) { if (best === o) this._back(h, 'fetch'); else if (same(best, o)) { h.by = best; this._send(h, best, 'friend'); } else this._wear(best, h); }
      else if (h.landed && (h.lie += dt) > HEAD.lie) this._send(h, null, 'alone');
    }
  }
  _send(h, f, how) { h.going = true; h.how = how; this.R.events.push({ type: 'headgoes', f: h.owner, from: f, how, x: h.x, y: h.y, z: h.z }); }
  _fly(h, dt) {
    if (h.landed) return; const e = this.R.env; h.vy -= HEAD.grav * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
    if (h.vy > 0) return; const y = e.floor(h.x, h.y + 0.3, h.z, 0.62 - h.vy * dt), r = HEAD.r * h.size;
    if (y === null) { if (h.y < -5) this._send(h, null, 'fell'); return; }
    if (h.y > y + r) return; h.y = y + r;
    if (h.big && !e.inside(h.x + h.vx * 0.5, h.z + h.vz * 0.5, 1.6)) { const c = e.home?.(h.x, h.z) || [0, 0], dx = c[0] - h.x, dz = c[1] - h.z, d = Math.hypot(dx, dz) || 1; h.vx = dx / d * 2.6; h.vz = dz / d * 2.6; }      // a giant's head stays on the island: everybody is after it
    if (h.vy < -1.8) { h.vy *= -0.46; h.vx *= 0.72; h.vz *= 0.72; h.bumps++; this.R.events.push({ type: 'headbump', f: h.owner, x: h.x, y: h.y, z: h.z, k: h.bumps }); return; }
    h.vy = 0; const q = 1 - Math.min(1, 1.9 * dt); h.vx *= q; h.vz *= q; if (Math.hypot(h.vx, h.vz) < 0.3) { h.landed = true; h.vx = h.vz = 0; }
  }

  // ------------------------------------------------------------------ bots
  /** worth running for: his own head, somebody else's, or whoever has it on. cost: metres, roughly */
  goal(f, c) {
    const own = this.of(f); let best = null, bc = 7;
    for (const h of this.list) {
      if (h.going) continue; const d = Math.hypot(h.x - c.x, h.z - c.z), on = this.R.env.inside(h.x, h.z, 0.4) ? 0 : 3;
      if (h === own) { if (h.on) { if (d * 0.8 < bc) { bc = d * 0.8; best = { chase: h.on, cost: bc }; } } else if (d * 0.55 + on < bc) { bc = d * 0.55 + on; best = { to: { x: h.x, z: h.z }, speed: 1, cost: bc }; } }
      else if (!h.on && f.hats.length < HEAD.max && !this.R.noHats?.(f) && d * 0.9 + on + (h.big ? -3 : 0) < bc) { bc = d * 0.9 + on - (h.big ? 3 : 0); best = { to: { x: h.x, z: h.z }, speed: 1, cost: bc }; }
    }
    return best;
  }
}
