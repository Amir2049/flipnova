// JS side of the ODE spaz core (third_party/ode/glue/spaz_core.cpp in public/ode/ode.wasm).
// Works in the browser and in node: pass the wasm bytes or a Response.
export const PROP = { BOX: 0, BARREL: 1 };
export const FLAG = { TERRAIN: 1, FOOTING: 2, BUMPER: 4 };
export const BODY = { HEAD: 0, TORSO: 1, PELVIS: 2, ROLLER: 3, STAND: 4 };
const READ_LEN = 63;

export async function loadOdeSpaz(source) {
  const noop = () => 0;
  const imports = { wasi_snapshot_preview1: new Proxy({}, { get: () => noop }) };
  const { instance } = source instanceof Response
    ? await WebAssembly.instantiateStreaming(source, imports)
    : await WebAssembly.instantiate(source, imports);
  return new OdeSpazWorld(instance.exports);
}

export class OdeSpazWorld {
  constructor(e) {
    this.e = e;
    this.buf = e.ode_malloc(READ_LEN * 4);
    e.bsWorldReset();
  }
  reset() { this.e.bsWorldReset(); }
  addPlane(nx, ny, nz, d, flags = FLAG.TERRAIN | FLAG.FOOTING, friction = 1) { return this.e.bsAddPlane(nx, ny, nz, d, flags, friction); }
  addBox(x, y, z, lx, ly, lz, yaw = 0, flags = FLAG.TERRAIN | FLAG.FOOTING, friction = 1) {
    return this.e.bsAddBox(x, y, z, lx, ly, lz, yaw, flags, friction);
  }
  addCylinder(x, y, z, r, len, flags = FLAG.TERRAIN | FLAG.FOOTING, friction = 1) { return this.e.bsAddCylinder(x, y, z, r, len, flags, friction); }
  addSphere(x, y, z, r, flags = FLAG.TERRAIN | FLAG.FOOTING, friction = 1) { return this.e.bsAddSphere(x, y, z, r, flags, friction); }
  addTriMesh(verts, idx, flags = FLAG.TERRAIN | FLAG.FOOTING, friction = 1) {
    // ODE keeps pointers to the arrays: they live in wasm memory for the world's lifetime
    const e = this.e, vp = e.ode_malloc(verts.length * 4), ip = e.ode_malloc(idx.length * 4);
    new Float32Array(e.memory.buffer, vp, verts.length).set(verts);
    new Int32Array(e.memory.buffer, ip, idx.length).set(idx);
    return e.bsAddTriMesh(vp, verts.length / 3, ip, idx.length, flags, friction);
  }
  /** a static (the index addBox, addTriMesh … returned) is there, or is not */
  enableStatic(k, on) { this.e.bsStaticEnable(k, on ? 1 : 0); }
  staticFriction(k, f) { this.e.bsStaticFriction(k, f); }
  gravity(y) { this.e.bsSetGravity(y); }
  addVel(i, dx, dy, dz) { this.e.bsSpazAddVel(i, dx, dy, dz); }
  _args(a) { new Float32Array(this.e.memory.buffer, this.buf, a.length).set(a); return this.buf; }
  /** Ballistica's 'impulse' node message, exactly: { p, v, dir, mag, vMag, radius, rnd: 9 numbers 0..1 }; returns the damage before spaz.py's x0.22 */
  impulse(i, { p, v = [0, 0, 0], dir = [0, 0, 0], mag, vMag = 0, radius = 0, rnd = Array(9).fill(0.5) }, calcOnly = false) { return this.e.bsSpazImpulse(i, this._args([...p, ...v, ...dir, mag, vMag, radius, ...rnd]), calcOnly ? 1 : 0); }
  /** addVel, but pushed at a point of each body (at = 9 numbers: head, torso, pelvis, from their middles), so that he turns over */
  tumble(i, dx, dy, dz, at) { this.e.bsSpazTumble(i, this._args([dx, dy, dz, ...at])); }
  /** how hard his head has hit something since the last call (spaz.py _hit_self's intensity), 0 = not */
  impact(i) { return this.e.bsSpazImpact(i); }
  /** he is ice and has hit something hard enough to break since the last call */
  shattered(i) { return !!this.e.bsSpazShatter?.(i); }
  /** flying (JUMP flaps, one plane): on or off, and one flap */
  canFly(i, on) { this.e.bsSpazSetFly(i, on ? 1 : 0); }
  fly(i) { this.e.bsSpazFly(i); }
  turnMult(i, m) { this.e.bsSpazSetTurnMult?.(i, m); }   // game-feel: stiffer stand joint = faster facing (spaz_core.cpp)
  setEnabled(i, on) { this.e.bsSpazSetEnabled(i, on ? 1 : 0); }
  /** Ballistica Stand(): bodies at y - 0.7 + rig heights, so the roller ball's bottom is at y + 0.6. */
  addSpaz(x, y, z, angleDeg = 0) { return this.e.bsSpazCreate(x, y, z, angleDeg); }
  stand(i, x, y, z, angleDeg = 0) { this.e.bsSpazStand(i, x, y, z, angleDeg); }
  /** Ballistica stick: lr right +, ud up + (up is world -z). run 0..1. */
  input(i, lr, ud, run = 0, holdPosition = false) { this.e.bsSpazInput(i, lr, ud, run, holdPosition ? 1 : 0); }
  jump(i) { this.e.bsSpazJump(i); }
  knockout(i, steps) { this.e.bsSpazSetKnockout(i, steps); }
  /** Ballistica 'knockout' node message, amt in ms (spaz.py) */
  knockoutMsg(i, amt) { this.e.bsSpazKnockoutMsg(i, amt); }
  /** SetHoldNode: i picks up spaz j by body (0 head, 1 torso, 2 pelvis); j < 0 drops */
  hold(i, j, body = 1) { this.e.bsSpazHold(i, j, body); }
  throwHeld(i, withBomb = false, bombPressed = false) { this.e.bsSpazThrow(i, withBomb ? 1 : 0, bombPressed ? 1 : 0); }
  isHolding(i) { return !!this.e.bsSpazHolding(i); }
  holdProp(i, prop) { this.e.bsSpazHoldProp(i, prop); }

  // props (prop_node.cc): shape PROP.BOX (lx ly lz) or PROP.BARREL (radius lx, length ly)
  addProp(shape, lx, ly, lz, densityMult, x, y, z, yaw = 0, flags = FLAG.FOOTING, friction = 0.3, bounce = 0) {
    return this.e.bsPropCreate(shape, lx, ly, lz, densityMult, x, y, z, yaw, flags, friction, bounce);
  }
  removeProp(k) { this.e.bsPropDestroy(k); }
  propMass(k) { return this.e.bsPropMass(k); }
  propSetVel(k, x, y, z) { this.e.bsPropSetVel(k, x, y, z); }
  propSetAVel(k, x, y, z) { this.e.bsPropSetAVel(k, x, y, z); }
  propSetPos(k, x, y, z) { this.e.bsPropSetPos(k, x, y, z); }
  /** { p:[x,y,z], q:[w,x,y,z], v, av, awake } */
  readProp(k, out = {}) {
    this.e.bsPropRead(k, this.buf);
    const f = new Float32Array(this.e.memory.buffer, this.buf, 14);
    out.p = [f[0], f[1], f[2]]; out.q = [f[3], f[4], f[5], f[6]];
    out.v = [f[7], f[8], f[9]]; out.av = [f[10], f[11], f[12]]; out.awake = f[13] > 0;
    return out;
  }
  holding(i, on) { this.e.bsSpazSetHolding(i, on ? 1 : 0); }
  thrown(i) { this.e.bsSpazSetThrown(i); }
  rollAmt(i, r) { this.e.bsSpazSetRollAmt(i, r); }
  frozen(i, on) { this.e.bsSpazSetFrozen(i, on ? 1 : 0); }
  dead(i, on) { this.e.bsSpazSetDead(i, on ? 1 : 0); }
  /** One 8 ms Ballistica step: spaz Step(), collide, QuickStep. */
  step() { this.e.bsWorldStep(); }
  get timeMs() { return this.e.bsWorldTimeMs(); }
  /** this step's contacts: a/b = spaz*10+body or -(1+static index), pos, normal (from b to a), depth, mu */
  debugContacts() {
    const p = this.e.ode_malloc(64 * 10 * 4), n = this.e.bsDebugContacts(p), f = new Float32Array(this.e.memory.buffer, p, n * 10), out = [];
    for (let i = 0; i < n; i++) { const d = f.subarray(i * 10, i * 10 + 10); out.push({ a: d[0], b: d[1], pos: [d[2], d[3], d[4]], n: [d[5], d[6], d[7]], depth: d[8], mu: d[9] }); }
    this.e.ode_free(p);
    return out;
  }
  get contacts() { return this.e.bsWorldContactCount(); }
  read(i, out = {}) {
    const n = this.e.bsSpazRead(i, this.buf);
    const f = new Float32Array(this.e.memory.buffer, this.buf, n);
    const body = (k) => ({ p: [f[k], f[k + 1], f[k + 2]], q: [f[k + 3], f[k + 4], f[k + 5], f[k + 6]] }); // q = w,x,y,z
    out.head = body(0); out.torso = body(7); out.pelvis = body(14); out.roller = body(21); out.stand = body(28);
    let k = 35;
    out.vel = [f[k++], f[k++], f[k++]];
    out.rollerVel = [f[k++], f[k++], f[k++]];
    out.avel = [f[k++], f[k++], f[k++]];
    out.footing = f[k++]; out.balance = f[k++]; out.runGas = f[k++]; out.knockout = f[k++];
    out.punchDir = [f[k++], f[k++]];
    out.lrNorm = f[k++]; out.udNorm = f[k++]; out.aVelYSmoothed = f[k++];
    out.punchMomentumAngular = f[k++]; out.punchMomentumLinear = f[k++];
    out.speedSmoothed = f[k++]; out.jump = f[k++]; out.wakeSlide = f[k++]; out.ballSize = f[k++];
    return out;
  }
}
