// Pure geometry of the playable ground: union of superellipse land pieces + straight plank bridges.
// No three.js / physics imports so it is unit-testable in node and shared by AI, spawns and scatter.
export function superellipse(a, b, n, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)];
}

export class ArenaShape {
  constructor(layout) {
    this.lands = [...(layout.island ? [{ cx: 0, cz: 0, ...layout.island }] : []), ...(layout.islets || []).map((i) => ({ cx: i.c[0], cz: i.c[1], ...i }))];
    this.bridges = (layout.bridges || []).map((b) => {
      const dx = b.to[0] - b.from[0], dz = b.to[1] - b.from[1], len = Math.hypot(dx, dz);
      return { x0: b.from[0], z0: b.from[1], dx: dx / len, dz: dz / len, len, hw: b.hw };
    });
  }
  /** approx. distance to the nearest drop (positive = on solid ground) */
  edgeDistance(x, z) {
    let best = -1e9;
    for (const L of this.lands) {
      const v = Math.pow(Math.pow(Math.abs((x - L.cx) / L.a), L.n) + Math.pow(Math.abs((z - L.cz) / L.b), L.n), 1 / L.n);
      best = Math.max(best, (1 - v) * Math.min(L.a, L.b));
    }
    for (const br of this.bridges) {
      const px = x - br.x0, pz = z - br.z0;
      const t = px * br.dx + pz * br.dz, side = Math.abs(-px * br.dz + pz * br.dx);
      if (t >= -0.2 && t <= br.len + 0.2) best = Math.max(best, br.hw - side);
    }
    return best;
  }
  /** nearest point of the rim: { x, z, nx, nz (outward), d (edgeDistance where you asked) } */
  edgePoint(x, z) {
    const d0 = this.edgeDistance(x, z), h = 0.02; let px = x, pz = z, nx = 0, nz = 1;
    for (let i = 0; i < 10; i++) {
      const d = this.edgeDistance(px, pz), gx = (this.edgeDistance(px + h, pz) - this.edgeDistance(px - h, pz)) / (2 * h), gz = (this.edgeDistance(px, pz + h) - this.edgeDistance(px, pz - h)) / (2 * h), l2 = gx * gx + gz * gz;
      if (l2 < 1e-6) break; const l = Math.sqrt(l2); nx = -gx / l; nz = -gz / l;
      if (Math.abs(d) < 1e-3) break; const s = Math.max(-0.6, Math.min(0.6, d / l)); px += nx * s; pz += nz * s;
    }
    return { x: px, z: pz, nx, nz, d: d0 };
  }
  /** on solid ground with `margin` metres to spare */
  inside(x, z, margin = 0) { return this.edgeDistance(x, z) >= margin; }
  /** on a plank bridge with a drop on both sides: the stick turned along the planks and back to their middle; null anywhere else */
  onPlanks(x, z, sx, sz) {
    for (const b of this.bridges) {
      const px = x - b.x0, pz = z - b.z0, t = px * b.dx + pz * b.dz, side = -px * b.dz + pz * b.dx;
      if (t < 0.1 || t > b.len - 0.1 || Math.abs(side) > b.hw + 0.2 || this.landAt(x, z, 0.93) >= 0) continue;
      const k = sx * b.dx + sz * b.dz >= 0 ? 1 : -1, m = Math.hypot(sx, sz), c = -Math.max(-0.7, Math.min(0.7, side * 1.6)), x1 = b.dx * k - b.dz * c, z1 = b.dz * k + b.dx * c, l = Math.hypot(x1, z1) || 1;
      return { x: x1 / l * m, z: z1 / l * m };
    }
    return null;
  }
  /** centre of the land piece the point belongs to (bots walk "home" across bridges) */
  homeFor(x, z) {
    for (const L of this.lands.slice(1)) if (Math.hypot((x - L.cx) / L.a, (z - L.cz) / L.b) < 1.1) return [L.cx, L.cz];
    return [0, 0];
  }

  /** index of the land piece a point is on (-1: on a bridge or over the drop) */
  landAt(x, z, slack = 1.0) {
    let best = -1, bv = slack;
    this.lands.forEach((L, i) => { const v = Math.pow(Math.pow(Math.abs((x - L.cx) / L.a), L.n) + Math.pow(Math.abs((z - L.cz) / L.b), L.n), 1 / L.n); if (v < bv) { bv = v; best = i; } });
    return best;
  }
  _links() {
    if (this._ln) return this._ln;
    this._ln = this.bridges.map((br) => {
      const x1 = br.x0 + br.dx * br.len, z1 = br.z0 + br.dz * br.len;
      return { br, a: this.landAt(br.x0 - br.dx * 0.6, br.z0 - br.dz * 0.6, 1.15), b: this.landAt(x1 + br.dx * 0.6, z1 + br.dz * 0.6, 1.15),
        pa: [br.x0 - br.dx * 1.1, br.z0 - br.dz * 1.1], pb: [x1 + br.dx * 1.1, z1 + br.dz * 1.1] };
    });
    return this._ln;
  }
  _hops(from, to) {   // BFS over lands: hop count from every land to `to`
    const d = new Map([[to, 0]]), q = [to], ln = this._links();
    while (q.length) { const u = q.shift(); for (const l of ln) for (const [p, r] of [[l.a, l.b], [l.b, l.a]]) if (p === u && !d.has(r)) { d.set(r, d.get(u) + 1); q.push(r); } }
    return d;
  }
  /**
   * Where to walk next to reach (tx, tz) from (x, z) over the bridges: null when it is on the same land piece
   * (walk straight), else a waypoint: the near end of the next bridge (lined up with its axis), then its far end.
   */
  route(x, z, tx, tz) {
    if (!this.bridges.length) return null;
    const B = this.landAt(tx, tz, 1.15); if (B < 0) return null;
    const A = this.landAt(x, z), ln = this._links(), d = this._hops(A, B);
    const onBridge = ln.find((l) => { const px = x - l.br.x0, pz = z - l.br.z0, t = px * l.br.dx + pz * l.br.dz; return t > -0.3 && t < l.br.len + 0.3 && Math.abs(-px * l.br.dz + pz * l.br.dx) < l.br.hw + 0.3; });
    if (A < 0 || (onBridge && this.edgeDistance(x, z) < 0.9)) {
      if (!onBridge) return null;
      const da = d.get(onBridge.a) ?? 1e9, db = d.get(onBridge.b) ?? 1e9;
      const p = da <= db ? onBridge.pa : onBridge.pb;
      return { x: p[0], z: p[1] };
    }
    if (A === B || !d.has(A)) return null;
    let best = null;
    for (const l of ln) for (const [p, r, near, far] of [[l.a, l.b, l.pa, l.pb], [l.b, l.a, l.pb, l.pa]]) {
      if (p !== A || (d.get(r) ?? 1e9) !== d.get(A) - 1) continue;
      const cost = Math.hypot(near[0] - x, near[1] - z) + Math.hypot(far[0] - tx, far[1] - tz);
      if (!best || cost < best.cost) best = { cost, near, far, l };
    }
    if (!best) return null;
    // lined up with the bridge axis and close to its mouth: go across; else walk to the mouth first
    const br = best.l.br, px = x - br.x0, pz = z - br.z0, side = Math.abs(-px * br.dz + pz * br.dx);
    if (Math.hypot(best.near[0] - x, best.near[1] - z) < 1.0 || (side < br.hw * 0.6 && Math.hypot(best.near[0] - x, best.near[1] - z) < 2.0)) return { x: best.far[0], z: best.far[1] };
    return { x: best.near[0], z: best.near[1] };
  }
}
