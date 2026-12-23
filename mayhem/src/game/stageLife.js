// What a stage does by itself (stages.js `life`): the volcano shoots, the worm hunts. Always on a fixed beat, always shown
// first, and always aimed by what the players do: the volcano at whoever has the most clay, the worm at whoever is nearest
// the edge. No dice. Render-free (tests/floor.test.mjs); slabWorld.js does the hitting, stageSets.js the drawing.
export class Life {
  constructor(id, S, floor) { this.id = id; this.S = S.life; this.F = floor; this.t = this.S ? this.S.first : 1e9; this.phase = 'wait'; this.at = null; this.n = 0; this.events = []; }
  drain() { const e = this.events; this.events = []; return e; }
  _go(phase, t) { this.phase = phase; this.t = t; this.t0 = t; this.events.push({ type: phase, x: this.at?.x, z: this.at?.z, n: this.n }); }
  /** folk: [{ x, z, n (clay), up (standing somewhere it could reach him) }] */
  step(dt, folk) {
    if (!this.S) return; this.t -= dt; const S = this.S, G = this.F.shape;
    if (this.phase === 'hunt') {                                       // a bump runs under the floor after him, from one side to the other in the time it has
      const q = this._pick(folk); if (q) { const dx = q.x - this.at.x, dz = q.z - this.at.z, d = Math.sqrt(dx * dx + dz * dz), k = Math.min(1, 7 * dt / (d || 1)); this.at.x += dx * k; this.at.z += dz * k; }
    }
    if (this.t > 0) return;
    if (this.phase === 'wait') { const q = this._pick(folk); if (!q) { this.t = 0.5; return; } this.n++; if (S.hunt) { const e = this._far(q); this.at = { x: e.x, z: e.z }; this._go('hunt', S.hunt); } else { this.at = { x: q.x, z: q.z }; this._go('aim', S.warn); } }
    else if (this.phase === 'hunt') this._go('aim', S.warn);
    else if (this.phase === 'aim') { this._go('hit', 1.3); this.F.hit(this.at.x, this.at.z, { r: 0.2, core: 1 }); }
    else { this.phase = 'wait'; this.t = Math.max(2.5, S.beat - S.warn - (S.hunt || 0) - 1.3); this.at = null; }
  }
  _pick(folk) {
    let b = null, bk = -1e9; for (const f of folk) { if (!f.up) continue; const k = this.S.hunt ? -this.F.shape.edgeDistance(f.x, f.z) : f.n; if (k > bk) { bk = k; b = f; } } return b;
  }
  /** the worm starts on the other side of the heart, so there is time to see him come */
  _far(q) { const d = Math.sqrt(q.x * q.x + q.z * q.z) || 1; return { x: -q.x / d * 4, z: -q.z / d * 3.4 }; }
}
