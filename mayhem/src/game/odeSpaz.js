// JS side of the ODE spaz core (third_party/ode/glue/spaz_core.cpp in public/ode/ode.wasm).
// Works in the browser and in node: pass the wasm bytes or a Response.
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
  /** Ballistica Stand(): position is where the feet go (bodies at y - 0.7 + rig heights). */
  addSpaz(x, y, z, angleDeg = 0) { return this.e.bsSpazCreate(x, y, z, angleDeg); }
  stand(i, x, y, z, angleDeg = 0) { this.e.bsSpazStand(i, x, y, z, angleDeg); }
  /** Ballistica stick: lr right +, ud up + (up is world -z). run 0..1. */
  input(i, lr, ud, run = 0, holdPosition = false) { this.e.bsSpazInput(i, lr, ud, run, holdPosition ? 1 : 0); }
  jump(i) { this.e.bsSpazJump(i); }
  knockout(i, steps) { this.e.bsSpazSetKnockout(i, steps); }
  holding(i, on) { this.e.bsSpazSetHolding(i, on ? 1 : 0); }
  thrown(i) { this.e.bsSpazSetThrown(i); }
  rollAmt(i, r) { this.e.bsSpazSetRollAmt(i, r); }
  dead(i, on) { this.e.bsSpazSetDead(i, on ? 1 : 0); }
  /** One 8 ms Ballistica step: spaz Step(), collide, QuickStep. */
  step() { this.e.bsWorldStep(); }
  get timeMs() { return this.e.bsWorldTimeMs(); }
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
