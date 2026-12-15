// Pure geometry of the playable ground: union of superellipse land pieces + straight plank bridges.
// No three.js / physics imports so it is unit-testable in node and shared by AI, spawns and scatter.
export function superellipse(a, b, n, t) {
  const c = Math.cos(t), s = Math.sin(t);
  return [a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)];
}

export class ArenaShape {
  constructor(layout) {
    this.lands = [{ cx: 0, cz: 0, ...layout.island }, ...(layout.islets || []).map((i) => ({ cx: i.c[0], cz: i.c[1], ...i }))];
    this.bridges = (layout.bridges || []).map((b) => {
      const dx = b.to[0] - b.from[0], dz = b.to[1] - b.from[1], len = Math.hypot(dx, dz);
      return { x0: b.from[0], z0: b.from[1], dx: dx / len, dz: dz / len, len, hw: b.hw };
    });
  }
  /** approx. distance to the nearest drop (positive = on solid ground) */
  edgeDistance(x, z) {
    let best = -1e9;
    for (const L of this.lands) {
      const v = (Math.abs((x - L.cx) / L.a) ** L.n + Math.abs((z - L.cz) / L.b) ** L.n) ** (1 / L.n);
      best = Math.max(best, (1 - v) * Math.min(L.a, L.b));
    }
    for (const br of this.bridges) {
      const px = x - br.x0, pz = z - br.z0;
      const t = px * br.dx + pz * br.dz, side = Math.abs(-px * br.dz + pz * br.dx);
      if (t >= -0.2 && t <= br.len + 0.2) best = Math.max(best, br.hw - side);
    }
    return best;
  }
  /** on solid ground with `margin` metres to spare */
  inside(x, z, margin = 0) { return this.edgeDistance(x, z) >= margin; }
  /** centre of the land piece the point belongs to (bots walk "home" across bridges) */
  homeFor(x, z) {
    for (const L of this.lands.slice(1)) if (Math.hypot((x - L.cx) / L.a, (z - L.cz) / L.b) < 1.1) return [L.cx, L.cz];
    return [0, 0];
  }
}
