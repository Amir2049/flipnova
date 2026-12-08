// PROTOTYPE - NOT FOR PRODUCTION
// Cloud Pirates: a small rigid-body solver for boxes and circles, written for this game.
// The method is Erin Catto's sequential impulses (as in Box2D Lite): contact points from
// clipping, accumulated impulses with warm starting, friction and restitution, a speculative
// margin and substeps so fast crew do not pass through thin posts. It offers the slice of the
// planck.js API the game calls, as window.minibox: World, Box, Circle, Vec2.
(function () {
  'use strict';
  const SUB = 4, ITERS = 8, MARGIN = 0.08, SLOP = 0.005, BETA = 0.2, MAX_PUSH = 2, BOUNCE_V = 1;

  class V {
    constructor(x = 0, y = 0) { this.x = x; this.y = y; }
    length() { return Math.hypot(this.x, this.y); }
  }
  const Vec2 = (x, y) => new V(x, y);
  const Box = (hw, hh, center, angle) => ({ type: 'box', hw, hh, cx: center ? center.x : 0, cy: center ? center.y : 0, a: angle || 0 });
  const Circle = r => ({ type: 'circle', r, cx: 0, cy: 0, a: 0 });

  let nextId = 1;
  class Fixture {
    constructor(body, shape, o) {
      this.id = nextId++; this.body = body; this.shape = shape;
      this.density = o.density ?? 1; this.friction = o.friction ?? 0.2; this.restitution = o.restitution ?? 0;
      this.group = o.filterGroupIndex || 0; this.ud = null;
      this.wc = new V(); this.v = []; this.n = []; this.box = [0, 0, 0, 0];
    }
    getBody() { return this.body; }
    getUserData() { return this.ud; }
    setUserData(u) { this.ud = u; }
    setRestitution(r) { this.restitution = r; }
    // World-space centre, corners, face normals and bounds, for this substep.
    geom() {
      const b = this.body, s = this.shape, c = Math.cos(b.a), si = Math.sin(b.a);
      const wx = b.p.x + c * s.cx - si * s.cy, wy = b.p.y + si * s.cx + c * s.cy;
      this.wc.x = wx; this.wc.y = wy;
      if (s.type === 'circle') { this.box = [wx - s.r, wy - s.r, wx + s.r, wy + s.r]; return; }
      const ang = b.a + s.a, ca = Math.cos(ang), sa = Math.sin(ang), L = [[-s.hw, -s.hh], [s.hw, -s.hh], [s.hw, s.hh], [-s.hw, s.hh]], N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < 4; i++) {
        const [lx, ly] = L[i], vx = wx + ca * lx - sa * ly, vy = wy + sa * lx + ca * ly;
        this.v[i] = { x: vx, y: vy };
        this.n[i] = { x: ca * N[i][0] - sa * N[i][1], y: sa * N[i][0] + ca * N[i][1] };
        x0 = Math.min(x0, vx); y0 = Math.min(y0, vy); x1 = Math.max(x1, vx); y1 = Math.max(y1, vy);
      }
      this.box = [x0, y0, x1, y1];
    }
  }

  class Body {
    constructor(world, type, o) {
      this.world = world; this.type = type;
      this.p = new V(o.position ? o.position.x : 0, o.position ? o.position.y : 0); this.a = o.angle || 0;
      this.lc = new V(); this.c = new V(this.p.x, this.p.y); this.v = new V(); this.w = 0; this.f = new V();
      this.m = 0; this.im = 0; this.I = 0; this.iI = 0;
      this.ld = o.linearDamping || 0; this.ad = o.angularDamping || 0;
      this.fixtures = []; this.ud = null;
    }
    createFixture(shape, o = {}) { const f = new Fixture(this, shape, o); this.fixtures.push(f); this.resetMassData(); return f; }
    destroyFixture(f) {
      const i = this.fixtures.indexOf(f); if (i < 0) return;
      this.fixtures.splice(i, 1); this.world.dropContacts(c => c.fa === f || c.fb === f); this.resetMassData();
    }
    resetMassData() {
      if (this.type !== 'dynamic') { this.m = this.im = this.I = this.iI = 0; this.lc = new V(); this.syncC(); return; }
      let M = 0, cx = 0, cy = 0, I = 0;
      for (const f of this.fixtures) {
        const s = f.shape, area = s.type === 'circle' ? Math.PI * s.r * s.r : 4 * s.hw * s.hh, m = f.density * area;
        const i0 = s.type === 'circle' ? m * s.r * s.r / 2 : m * (s.hw * s.hw + s.hh * s.hh) / 3;
        M += m; cx += m * s.cx; cy += m * s.cy; I += i0 + m * (s.cx * s.cx + s.cy * s.cy);
      }
      if (M <= 0) M = 1;
      cx /= M; cy /= M; I -= M * (cx * cx + cy * cy);
      this.m = M; this.im = 1 / M; this.I = I; this.iI = I > 0 ? 1 / I : 0; this.lc = new V(cx, cy); this.syncC();
    }
    syncC() { const c = Math.cos(this.a), s = Math.sin(this.a); this.c.x = this.p.x + c * this.lc.x - s * this.lc.y; this.c.y = this.p.y + s * this.lc.x + c * this.lc.y; }
    syncP() { const c = Math.cos(this.a), s = Math.sin(this.a); this.p.x = this.c.x - (c * this.lc.x - s * this.lc.y); this.p.y = this.c.y - (s * this.lc.x + c * this.lc.y); }
    setType(t) { this.type = t; this.resetMassData(); }
    isDynamic() { return this.type === 'dynamic'; }
    isAwake() { return true; }
    getMass() { return this.m; }
    getPosition() { return new V(this.p.x, this.p.y); }
    setPosition(q) { this.p.x = q.x; this.p.y = q.y; this.syncC(); }
    getAngle() { return this.a; }
    getWorldCenter() { return new V(this.c.x, this.c.y); }
    getLinearVelocity() { return new V(this.v.x, this.v.y); }
    setLinearVelocity(u) { this.v.x = u.x; this.v.y = u.y; }
    getAngularVelocity() { return this.w; }
    setAngularVelocity(w) { this.w = w; }
    getLinearVelocityFromWorldPoint(q) { return new V(this.v.x - this.w * (q.y - this.c.y), this.v.y + this.w * (q.x - this.c.x)); }
    applyLinearImpulse(J, q) {
      if (this.type !== 'dynamic') return;
      this.v.x += this.im * J.x; this.v.y += this.im * J.y;
      this.w += this.iI * ((q.x - this.c.x) * J.y - (q.y - this.c.y) * J.x);
    }
    applyAngularImpulse(i) { if (this.type === 'dynamic') this.w += this.iI * i; }
    applyForceToCenter(F) { if (this.type === 'dynamic') { this.f.x += F.x; this.f.y += F.y; } }
    getUserData() { return this.ud; }
    setUserData(u) { this.ud = u; }
  }

  // ---- Contact points: each returns { n (from fixture a to b), pts: [{ x, y, sep }] } or null ----
  function circleCircle(a, b) {
    const dx = b.wc.x - a.wc.x, dy = b.wc.y - a.wc.y, d = Math.hypot(dx, dy), sep = d - a.shape.r - b.shape.r;
    if (sep > MARGIN) return null;
    const nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1, k = a.shape.r + sep / 2;
    return { n: { x: nx, y: ny }, pts: [{ x: a.wc.x + nx * k, y: a.wc.y + ny * k, sep }] };
  }
  function boxCircle(a, b) { // a is the box
    const s = a.shape, ang = a.body.a + s.a, ca = Math.cos(ang), sa = Math.sin(ang), r = b.shape.r;
    const dx = b.wc.x - a.wc.x, dy = b.wc.y - a.wc.y, lx = ca * dx + sa * dy, ly = -sa * dx + ca * dy;
    const sx = Math.abs(lx) - s.hw, sy = Math.abs(ly) - s.hh;
    let nlx, nly, sep;
    if (sx < 0 && sy < 0) { // the centre is inside the box: push out through the nearest face
      if (sx > sy) { nlx = Math.sign(lx) || 1; nly = 0; sep = sx - r; } else { nlx = 0; nly = Math.sign(ly) || 1; sep = sy - r; }
    } else {
      const qx = Math.max(-s.hw, Math.min(s.hw, lx)), qy = Math.max(-s.hh, Math.min(s.hh, ly)), ex = lx - qx, ey = ly - qy, d = Math.hypot(ex, ey) || 1e-9;
      nlx = ex / d; nly = ey / d; sep = d - r;
    }
    if (sep > MARGIN) return null;
    const nx = ca * nlx - sa * nly, ny = sa * nlx + ca * nly, k = r + sep / 2;
    return { n: { x: nx, y: ny }, pts: [{ x: b.wc.x - nx * k, y: b.wc.y - ny * k, sep }] };
  }
  function maxSep(A, B) { // A's faces against B's corners
    let best = -Infinity, bi = 0;
    for (let i = 0; i < 4; i++) {
      const n = A.n[i], v = A.v[i]; let mn = Infinity;
      for (let j = 0; j < 4; j++) { const d = n.x * (B.v[j].x - v.x) + n.y * (B.v[j].y - v.y); if (d < mn) mn = d; }
      if (mn > best) { best = mn; bi = i; }
    }
    return [best, bi];
  }
  function clip(p1, p2, nx, ny, off) {
    const d1 = nx * p1.x + ny * p1.y - off, d2 = nx * p2.x + ny * p2.y - off, out = [];
    if (d1 <= 0) out.push(p1);
    if (d2 <= 0) out.push(p2);
    if (d1 * d2 < 0) { const t = d1 / (d1 - d2); out.push({ x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) }); }
    return out;
  }
  function boxBox(A, B) {
    const [sa, ia] = maxSep(A, B); if (sa > MARGIN) return null;
    const [sb, ib] = maxSep(B, A); if (sb > MARGIN) return null;
    const flip = sb > sa + 0.1 * SLOP, R = flip ? B : A, I = flip ? A : B, e = flip ? ib : ia, n = R.n[e];
    let k = 0, mn = Infinity;
    for (let i = 0; i < 4; i++) { const d = n.x * I.n[i].x + n.y * I.n[i].y; if (d < mn) { mn = d; k = i; } }
    const r1 = R.v[e], r2 = R.v[(e + 1) % 4], tl = Math.hypot(r2.x - r1.x, r2.y - r1.y) || 1, tx = (r2.x - r1.x) / tl, ty = (r2.y - r1.y) / tl;
    let c = clip(I.v[k], I.v[(k + 1) % 4], -tx, -ty, -(tx * r1.x + ty * r1.y)); if (c.length < 2) return null;
    c = clip(c[0], c[1], tx, ty, tx * r2.x + ty * r2.y); if (c.length < 2) return null;
    const pts = [];
    for (const q of c) {
      const sep = n.x * (q.x - r1.x) + n.y * (q.y - r1.y);
      if (sep <= MARGIN) pts.push({ x: q.x - n.x * sep / 2, y: q.y - n.y * sep / 2, sep });
    }
    if (!pts.length) return null;
    return { n: flip ? { x: -n.x, y: -n.y } : { x: n.x, y: n.y }, pts };
  }
  function collide(a, b) {
    const ta = a.shape.type, tb = b.shape.type;
    if (ta === 'box' && tb === 'box') return boxBox(a, b);
    if (ta === 'circle' && tb === 'circle') return circleCircle(a, b);
    if (ta === 'box') return boxCircle(a, b);
    const m = boxCircle(b, a); if (m) { m.n.x = -m.n.x; m.n.y = -m.n.y; } return m;
  }

  // What the game's pre-solve listener reads.
  class Contact {
    constructor(fa, fb) { this.fa = fa; this.fb = fb; this.n = { x: 0, y: 1 }; this.pts = []; }
    getFixtureA() { return this.fa; }
    getFixtureB() { return this.fb; }
    getManifold() { return { pointCount: this.pts.filter(p => p.sep <= 0.01).length }; }
    getWorldManifold() { return { normal: new V(this.n.x, this.n.y), points: this.pts.filter(p => p.sep <= 0.01).map(p => new V(p.x, p.y)) }; }
  }

  class World {
    constructor(o = {}) { this.g = new V(o.gravity ? o.gravity.x : 0, o.gravity ? o.gravity.y : 0); this.bodies = []; this.contacts = new Map(); this.ls = {}; }
    on(ev, fn) { (this.ls[ev] = this.ls[ev] || []).push(fn); }
    createDynamicBody(o = {}) { const b = new Body(this, 'dynamic', o); this.bodies.push(b); return b; }
    createKinematicBody(o = {}) { const b = new Body(this, 'kinematic', o); this.bodies.push(b); return b; }
    destroyBody(b) {
      const i = this.bodies.indexOf(b); if (i >= 0) this.bodies.splice(i, 1);
      this.dropContacts(c => c.fa.body === b || c.fb.body === b);
    }
    dropContacts(test) { for (const [k, c] of this.contacts) if (test(c)) this.contacts.delete(k); }
    step(dt) {
      const h = dt / SUB, told = new Set();
      for (let s = 0; s < SUB; s++) this.substep(h, told);
      for (const b of this.bodies) { b.f.x = 0; b.f.y = 0; }
    }
    substep(h, told) {
      const bodies = this.bodies, g = this.g;
      for (const b of bodies) {
        if (b.type !== 'dynamic') continue;
        b.v.x += h * (g.x + b.im * b.f.x); b.v.y += h * (g.y + b.im * b.f.y);
        b.v.x /= 1 + h * b.ld; b.v.y /= 1 + h * b.ld; b.w /= 1 + h * b.ad;
      }
      const fx = [];
      for (const b of bodies) for (const f of b.fixtures) { f.geom(); fx.push(f); }
      const live = new Map();
      for (let i = 0; i < fx.length; i++) for (let j = i + 1; j < fx.length; j++) {
        let a = fx[i], b = fx[j];
        if (a.body === b.body || (a.body.type !== 'dynamic' && b.body.type !== 'dynamic')) continue;
        if (a.group < 0 && a.group === b.group) continue;
        const A = a.box, B = b.box;
        if (A[0] > B[2] + MARGIN || B[0] > A[2] + MARGIN || A[1] > B[3] + MARGIN || B[1] > A[3] + MARGIN) continue;
        if (a.id > b.id) { const t = a; a = b; b = t; }
        const m = collide(a, b); if (!m) continue;
        const key = a.id + ':' + b.id, old = this.contacts.get(key), c = old || new Contact(a, b);
        for (const q of m.pts) { // warm start from the nearest point of the last substep
          q.ni = 0; q.ti = 0;
          if (old) for (const o of old.pts) if (Math.hypot(o.x - q.x, o.y - q.y) < 0.06) { q.ni = o.ni; q.ti = o.ti; break; }
        }
        c.n = m.n; c.pts = m.pts; live.set(key, c);
      }
      this.contacts = live;
      const ls = this.ls['pre-solve'];
      if (ls) for (const [k, c] of live) if (!told.has(k) && c.pts.some(p => p.sep <= 0.01)) { told.add(k); for (const fn of ls) fn(c); }
      for (const c of live.values()) this.prep(c, h);
      for (let it = 0; it < ITERS; it++) for (const c of live.values()) this.solve(c);
      for (const b of bodies) {
        if (b.type === 'static') continue;
        b.c.x += h * b.v.x; b.c.y += h * b.v.y; b.a += h * b.w; b.syncP();
      }
    }
    prep(c, h) {
      const A = c.fa.body, B = c.fb.body, n = c.n, tx = -n.y, ty = n.x;
      c.mu = Math.sqrt(c.fa.friction * c.fb.friction); const e = Math.max(c.fa.restitution, c.fb.restitution);
      for (const q of c.pts) {
        q.ax = q.x - A.c.x; q.ay = q.y - A.c.y; q.bx = q.x - B.c.x; q.by = q.y - B.c.y;
        const rnA = q.ax * n.y - q.ay * n.x, rnB = q.bx * n.y - q.by * n.x, rtA = q.ax * ty - q.ay * tx, rtB = q.bx * ty - q.by * tx;
        const kn = A.im + B.im + A.iI * rnA * rnA + B.iI * rnB * rnB, kt = A.im + B.im + A.iI * rtA * rtA + B.iI * rtB * rtB;
        q.mn = kn > 0 ? 1 / kn : 0; q.mt = kt > 0 ? 1 / kt : 0;
        const dvx = B.v.x - B.w * q.by - A.v.x + A.w * q.ay, dvy = B.v.y + B.w * q.bx - A.v.y - A.w * q.ax, vn = dvx * n.x + dvy * n.y;
        q.vmin = q.sep > 0 ? -q.sep / h : Math.min(MAX_PUSH, BETA / h * Math.max(0, -q.sep - SLOP));
        if (vn < -BOUNCE_V && e > 0) q.vmin = Math.max(q.vmin, -e * vn);
        const Px = n.x * q.ni + tx * q.ti, Py = n.y * q.ni + ty * q.ti;
        A.v.x -= A.im * Px; A.v.y -= A.im * Py; A.w -= A.iI * (q.ax * Py - q.ay * Px);
        B.v.x += B.im * Px; B.v.y += B.im * Py; B.w += B.iI * (q.bx * Py - q.by * Px);
      }
    }
    solve(c) {
      const A = c.fa.body, B = c.fb.body, n = c.n, tx = -n.y, ty = n.x;
      for (const q of c.pts) {
        let dvx = B.v.x - B.w * q.by - A.v.x + A.w * q.ay, dvy = B.v.y + B.w * q.bx - A.v.y - A.w * q.ax;
        const vt = dvx * tx + dvy * ty, mf = c.mu * q.ni, t0 = q.ti;
        q.ti = Math.max(-mf, Math.min(mf, t0 - q.mt * vt));
        let l = q.ti - t0, Px = tx * l, Py = ty * l;
        A.v.x -= A.im * Px; A.v.y -= A.im * Py; A.w -= A.iI * (q.ax * Py - q.ay * Px);
        B.v.x += B.im * Px; B.v.y += B.im * Py; B.w += B.iI * (q.bx * Py - q.by * Px);
        dvx = B.v.x - B.w * q.by - A.v.x + A.w * q.ay; dvy = B.v.y + B.w * q.bx - A.v.y - A.w * q.ax;
        const vn = dvx * n.x + dvy * n.y, n0 = q.ni;
        q.ni = Math.max(0, n0 - q.mn * (vn - q.vmin));
        l = q.ni - n0; Px = n.x * l; Py = n.y * l;
        A.v.x -= A.im * Px; A.v.y -= A.im * Py; A.w -= A.iI * (q.ax * Py - q.ay * Px);
        B.v.x += B.im * Px; B.v.y += B.im * Py; B.w += B.iI * (q.bx * Py - q.by * Px);
      }
    }
  }

  window.minibox = { World: o => new World(o), Vec2, Box, Circle };
})();
