// THE FLOOR BREAKS: a stage is a lump of clay cut into slabs, and the slabs are not for ever.
//   a big blow cracks the slab it lands on; the next one shakes it loose, and down it goes with whoever stands on it
//   a slab that nothing holds on to any more (cut off from the heart in the middle) falls too, with everybody on it
//   a colossus is too heavy: where he stands the floor cracks, and a cracked slab does not hold him
//   the heart never breaks, and when a colossus falls some of the clay grows back
// Render-free (tests/floor.test.mjs). Everybody who asks "is there ground?" asks SlabShape: bots, ledges, lumps, spawns.
// No powers, no dice of its own: every browser must cut and break the same floor to the last bit.
import { ArenaShape } from './arenaShape.js';

export const FLOOR = { quake: 5.2, warn: 0.7, cut: 1.15, heavy: 0.55, wear: 1.3, rise: 0.9, heal: 5, credit: 3, depth: 1.5 };
/** what cracks it. r: how far round the blow; core: extra on the slab right under it */
export const BLOWS = { bomb: { r: 1.05, core: 1 }, slam: { r: 0.25 }, heavySlam: { r: 0.9 }, stomp: { r: 0.8 }, mega: { r: 1.5 }, body: { r: 0.1 }, life: { r: 0.2, core: 1 } };

// ------------------------------------------------------------------ cutting the lump
/** convex polygon [{ x, z, nb }] (nb: who is across the edge that starts here) cut by the line between seeds a and b */
function clip(P, ax, az, bx, bz, id) {
  const nx = bx - ax, nz = bz - az, c = (nx * (ax + bx) + nz * (az + bz)) / 2, out = [], n = P.length;
  for (let i = 0; i < n; i++) {
    const p = P[i], q = P[(i + 1) % n], dp = nx * p.x + nz * p.z - c, dq = nx * q.x + nz * q.z - c;
    if (dp <= 0) out.push(p);
    if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) { const t = dp / (dp - dq), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; out.push({ x, z, nb: dp < 0 ? id : p.nb }); }
    else if (dp === 0 && dq > 0) out[out.length - 1] = { ...p, nb: id };
  }
  return out;
}
const areaOf = (P) => { let a = 0, x = 0, z = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], k = p.x * q.z - q.x * p.z; a += k; x += (p.x + q.x) * k; z += (p.z + q.z) * k; } return { a: a / 2, x: x / (3 * a), z: z / (3 * a) }; };
/** cut a convex outline [[x, z] …] into slabs about `size` metres across. rng decides how crooked */
export function cutSlabs(outline, size, rng, solidR) {
  const O = outline.map(([x, z]) => ({ x, z, nb: -1 })); if (areaOf(O).a < 0) O.reverse(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of O) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); }
  const within = (x, z, m) => O.every((p, i) => { const q = O[(i + 1) % O.length], dx = q.x - p.x, dz = q.z - p.z, l = Math.sqrt(dx * dx + dz * dz); return (dx * (z - p.z) - dz * (x - p.x)) / l > m; });
  let S = []; const h = size * 0.866, R = Math.ceil(Math.max(-z0, z1) / h) + 1, C = Math.ceil(Math.max(-x0, x1) / size) + 1;
  for (let r = -R; r <= R; r++) for (let c = -C; c <= C; c++) { const x = (c + (r & 1 ? 0.5 : 0)) * size, z = r * h, j = r || c ? 0.24 * size : 0, a = (rng.next() - 0.5) * 2 * j, b = (rng.next() - 0.5) * 2 * j; if (within(x, z, size * 0.22)) S.push([x + a, z + b]); }
  const cut = () => S.map(([x, z], i) => { let P = O; for (let k = 0; k < S.length && P.length; k++) if (k !== i) P = clip(P, x, z, S[k][0], S[k][1], k); return P; });
  let cells = cut(); for (let t = 0; t < 2; t++) { S = cells.map((P, i) => { const g = areaOf(P); return i === mid(S) ? [0, 0] : [S[i][0] + (g.x - S[i][0]) * 0.6, S[i][1] + (g.z - S[i][1]) * 0.6]; }); cells = cut(); }
  return cells.map((P, i) => { const g = areaOf(P); return { id: i, sx: S[i][0], sz: S[i][1], cx: g.x, cz: g.z, area: g.a, poly: P.map((p) => [p.x, p.z]), nb: P.map((p) => p.nb), solid: Math.sqrt(g.x * g.x + g.z * g.z) < solidR, state: 'ok', t: 0, by: null, load: 0 }; });
}
const mid = (S) => { let b = 0, bd = 1e9; S.forEach(([x, z], i) => { const d = x * x + z * z; if (d < bd) { bd = d; b = i; } }); return b; };
/** outlines: an ellipse with a hand in it */
export function lump(a, b, n, wob, rng) { const k = Array.from({ length: n }, () => 1 - wob * rng.next()), out = []; for (let i = 0; i < n; i++) { const t = i / n * 6.283185307; out.push([a * k[i] * Math.cos(t), b * k[i] * Math.sin(t)]); } return hull(out); }
function hull(P) { P = [...P].sort((p, q) => p[0] - q[0] || p[1] - q[1]); const half = (L) => { const H = []; for (const p of L) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 1e-9) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(P), ...half([...P].reverse())]; }

// ------------------------------------------------------------------ is there ground?
const there = (c) => c.state === 'ok' || c.state === 'crack' || c.state === 'shake', firm = (c) => c.state === 'ok' || c.state === 'crack';
export class SlabShape extends ArenaShape {
  constructor(cells) {
    super({}); this.cells = cells; let a = 0, b = 0; for (const c of cells) for (const [x, z] of c.poly) { a = Math.max(a, Math.abs(x)); b = Math.max(b, Math.abs(z)); } this.lands = [{ cx: 0, cz: 0, a, b, n: 2 }]; this.bridges = [];
    this.heavy = false; this.refresh();
  }
  /** the rims: every side of a slab with nothing on the other side of it. Three of them: what is there, what will still be there in a moment, and what carries a giant */
  refresh() { this.rims = { real: this._rim(there), safe: this._rim(firm), heavy: this._rim((c) => c.state === 'ok' || c.solid) }; }
  _rim(ok) {
    const s = []; for (const c of this.cells) if (ok(c)) for (let i = 0; i < c.poly.length; i++) { const n = c.nb[i]; if (n >= 0 && ok(this.cells[n])) continue; const p = c.poly[i], q = c.poly[(i + 1) % c.poly.length], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.sqrt(dx * dx + dz * dz); if (l > 1e-6) s.push(p[0], p[1], dx / l, dz / l, l, c.id); }
    return { ok, s };
  }
  /** the slab under a point, or null off the lump. (The seeds cut it, so the nearest seed owns the point) */
  cellAt(x, z) {
    let b = null, bd = 1e18; for (const c of this.cells) { const dx = x - c.sx, dz = z - c.sz, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = c; } }
    if (!b) return null; const P = b.poly; for (let i = 0; i < P.length; i++) if (b.nb[i] < 0) { const p = P[i], q = P[(i + 1) % P.length]; if ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]) < 0) return null; } return b;
  }
  _near(x, z, R) {
    let bd = 1e18, k = -1, bt = 0; const s = R.s; for (let i = 0; i < s.length; i += 6) { const px = x - s[i], pz = z - s[i + 1]; let t = px * s[i + 2] + pz * s[i + 3]; t = t < 0 ? 0 : t > s[i + 4] ? s[i + 4] : t; const dx = px - s[i + 2] * t, dz = pz - s[i + 3] * t, d = dx * dx + dz * dz; if (d < bd) { bd = d; k = i; bt = t; } }
    const c = this.cellAt(x, z), d = Math.sqrt(bd); this._k = k; this._t = bt; return c && R.ok(c) ? d : -d;
  }
  edgeDistance(x, z) { return this._near(x, z, this.rims.real); }
  /** the same for somebody who looks where he goes (bots): slabs that shake are already gone, and for a giant the cracked ones too */
  safeDistance(x, z) { return this._near(x, z, this.heavy ? this.rims.heavy : this.rims.safe); }
  edgePoint(x, z) { const d = this._near(x, z, this.rims.real), s = this.rims.real.s, k = this._k; return { x: s[k] + s[k + 2] * this._t, z: s[k + 1] + s[k + 3] * this._t, nx: s[k + 3], nz: -s[k + 2], d, cell: s[k + 5] }; }
  /** nearest place that will hold him: { x, z, d } (d: how far) */
  refuge(x, z) { const R = this.heavy ? this.rims.heavy : this.rims.safe; this._near(x, z, R); const s = R.s, k = this._k; if (k < 0) return { x: 0, z: 0, d: 9 }; const px = s[k] + s[k + 2] * this._t, pz = s[k + 1] + s[k + 3] * this._t, c = this.cells[s[k + 5]], dx = c.cx - px, dz = c.cz - pz, l = Math.sqrt(dx * dx + dz * dz) || 1; return { x: px + dx / l * 0.75, z: pz + dz / l * 0.75, d: Math.sqrt((px - x) * (px - x) + (pz - z) * (pz - z)) }; }
  onPlanks() { return null; }
  homeFor() { return [0, 0]; }
  landAt(x, z) { const c = this.cellAt(x, z); return c && there(c) ? 0 : -1; }
  /** how far a slab is from a point (0: under it) */
  gap(c, x, z) {
    if (this.cellAt(x, z) === c) return 0; let b = 1e18; const P = c.poly; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dx = q[0] - p[0], dz = q[1] - p[1], u = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))), ex = x - p[0] - dx * u, ez = z - p[1] - dz * u; b = Math.min(b, ex * ex + ez * ez); } return Math.sqrt(b);
  }
  /** round the holes: where to walk next on the way to (tx, tz); null: straight on */
  route(x, z, tx, tz) {
    const ok = this.heavy ? this.rims.heavy.ok : firm, B = this.cellAt(tx, tz), A = this.cellAt(x, z); if (!A || !B || A === B) return null;
    const dx = tx - x, dz = tz - z, d = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(d / 0.45); let clear = true; for (let i = 1; i < n && clear; i++) { const c = this.cellAt(x + dx * i / n, z + dz * i / n); clear = !!c && ok(c); } if (clear || !ok(B)) return null;
    const from = new Map([[B.id, -1]]), q = [B]; while (q.length && !from.has(A.id)) { const c = q.shift(); for (const k of c.nb) if (k >= 0 && !from.has(k) && (ok(this.cells[k]) || k === A.id)) { from.set(k, c.id); q.push(this.cells[k]); } }
    if (!from.has(A.id)) return null; const N = this.cells[from.get(A.id)], i = A.nb.indexOf(N.id), p = A.poly[i], r = A.poly[(i + 1) % A.poly.length], mx = (p[0] + r[0]) / 2, mz = (p[1] + r[1]) / 2, ex = x - mx, ez = z - mz;
    return ex * ex + ez * ez < 0.5 ? { x: N.cx, z: N.cz } : { x: mx + (N.cx - mx) * 0.3, z: mz + (N.cz - mz) * 0.3 };
  }
}

// ------------------------------------------------------------------ the rules
export class Floor {
  constructor(cells, opts = {}) { this.cells = cells; this.shape = new SlabShape(cells); this.o = { ...FLOOR, ...opts }; this.events = []; this.fallen = 0; this.frozen = false; }
  drain() { const e = this.events; this.events = []; return e; }
  /** a blow at a point. Returns how many slabs felt it */
  hit(x, z, B, by = null) {
    if (this.frozen) return 0; let n = 0; const under = this.shape.cellAt(x, z);
    for (const c of this.cells) if (!c.solid && firm(c) && this.shape.gap(c, x, z) < B.r) { n++; this._hurt(c, 1 + (c === under ? B.core || 0 : 0), by); }
    if (n) this._holds(by); return n;
  }
  _hurt(c, n, by) { if (c.state === 'ok' && n < 2) { c.state = 'crack'; c.t = 0; c.by = by; c.load = 0; this.events.push({ type: 'crack', c, by }); this.shape.refresh(); } else this._shake(c, this.o.warn, by); }
  _shake(c, t, by, cut = false) { c.state = 'shake'; c.t = t; c.by = by || c.by; this.events.push({ type: 'shake', c, by: c.by, cut }); this.shape.refresh(); }
  /** everything has to hang on to the heart. What does not, comes down in one piece */
  _holds(by) {
    const on = new Set(), q = this.cells.filter((c) => c.solid); for (const c of q) on.add(c.id); while (q.length) { const c = q.pop(); for (const k of c.nb) if (k >= 0 && !on.has(k) && firm(this.cells[k])) { on.add(k); q.push(this.cells[k]); } }
    const off = this.cells.filter((c) => firm(c) && !on.has(c.id)); for (const c of off) this._shake(c, this.o.cut, by, true); if (off.length > 1) this.events.push({ type: 'cut', cells: off, by });
  }
  /** a giant's weight: a whole slab cracks under him after a moment, and a cracked one does not hold him for long. Only the heart carries him */
  weigh(x, z, dt, by) { const c = this.shape.cellAt(x, z); if (this.frozen || !c || c.solid || !firm(c)) return; c.load += dt; if (c.state === 'ok') { if (c.load > this.o.wear) this._hurt(c, 1, by); return; } if (c.load > this.o.heavy) { this._shake(c, this.o.warn * 0.6, by); this._holds(by); } }
  /** a colossus is born: every whole slab around him cracks, none of them falls */
  quake(x, z, r, by) { let n = 0; if (this.frozen) return 0; for (const c of this.cells) if (!c.solid && c.state === 'ok' && (c.cx - x) * (c.cx - x) + (c.cz - z) * (c.cz - z) < r * r) { this._hurt(c, 1, by); n++; } return n; }
  /** and when he comes apart his clay closes the cracks */
  mend() { let n = 0; for (const c of this.cells) if (c.state === 'crack') { c.state = 'ok'; c.load = 0; c.by = null; this.events.push({ type: 'mend', c }); n++; } if (n) this.shape.refresh(); return n; }
  /** clay grows back next to what is left, nearest the heart first */
  heal(n) {
    const L = this.cells.filter((c) => c.state === 'gone' && c.nb.some((k) => k >= 0 && firm(this.cells[k]))).sort((a, b) => a.cx * a.cx + a.cz * a.cz - b.cx * b.cx - b.cz * b.cz || a.id - b.id).slice(0, n);
    for (const c of L) this.grow(c); return L.length;
  }
  grow(c) { c.state = 'rise'; c.t = this.o.rise; c.by = null; this.events.push({ type: 'rise', c }); }
  /** put a slab there or take it away: { on(c, bool) } is the physics' side of it (arena.js) */
  step(dt, on = () => {}) {
    for (const c of this.cells) {
      if (c.state === 'shake') { if ((c.t -= dt) <= 0) { c.state = 'gone'; c.t = 0; this.fallen++; this.shape.refresh(); on(c, false); this.events.push({ type: 'drop', c, by: c.by }); } }
      else if (c.state === 'rise') { if ((c.t -= dt) <= 0) { if (c.nb.some((k) => k >= 0 && firm(this.cells[k]))) { c.state = 'ok'; c.t = 0; c.load = 0; this.shape.refresh(); on(c, true); this.events.push({ type: 'back', c }); } else { c.state = 'gone'; c.t = 0; } } }
      else if (c.state === 'gone') { c.t += dt; if (this.o.back && c.t > this.o.back && c.nb.some((k) => k >= 0 && firm(this.cells[k]))) this.grow(c); }
    }
  }
  /** a number two browsers can compare */
  get print() { let h = 7; for (const c of this.cells) h = (Math.imul(h, 31) + { ok: 1, crack: 2, shake: 3, gone: 4, rise: 5 }[c.state]) | 0; return h; }
  /** what is left of what can fall, 0..1 */
  get left() { const L = this.cells.filter((c) => !c.solid); return L.filter(there).length / (L.length || 1); }
  /** good places to stand: whole slabs, their middles */
  spots() { return this.cells.filter((c) => c.state === 'ok').map((c) => [c.cx, c.cz]); }
}
