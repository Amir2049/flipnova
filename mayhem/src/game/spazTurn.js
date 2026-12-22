// How a wrestler steers and turns. Ported from Ballistica (MIT), scene_v1/node/spaz_node.cc:
//   - "Update our normalized values": the stick is clamped to the circle (BoxClampToCircle), then,
//     while the run button is held, it is filtered: any part pointing more than 90 deg away from the
//     current direction is stripped (times run_gas), the length is pushed toward 1 by run_gas, and the
//     result is blended with the previous direction (0.975 x (0.9 + 0.1 run_gas), less below 2 m/s)
//     and renormalised. The roller motor and the facing both use this filtered direction (ud_norm_ /
//     lr_norm_), never the raw stick. run_gas itself is updated here too.
//   - "torso": the stand body is set every step to the filtered stick direction (or, with the stick
//     let go, to where the torso points, recycled unless it moved by more than 0.05), and the torso
//     is tied to it by a soft fixed joint: stand_angular_stiffness 270 / damping 3.5 (bg-limbs tuning)
//     times balance x stand_balance_scale (0.6, 0.9 when holding something), with damping x (0.3 +
//     0.7 m) and stiffness x (0.6 + 0.4 m) when the stick length m < 1. The head hangs on the neck
//     joint (13 / 0.8, 5 / 0.3 knocked out) and the pelvis on the pelvis joint (1.5 / 0.06).
//   - balance_ (0..255): +20 per step on the ground up to 235 then +1, down while airborne, 0 when
//     knocked out; its weight is 1 - (1 - b)^4.
//   - "Make sure none of our bodies are spinning too fast": |angular velocity| <= 20 rad/s for head
//     and torso.
//   - punch_dir_: halfway each step toward the filtered stick (or the torso's facing when idle).
// Joints are ODE soft constraints (joint_fixed_ef.cc CalcERPCFM: erp = hk/(hk+d), cfm = 1/(hk+d)),
// solved here with the same projected Gauss-Seidel row update ODE's QuickStep uses, 20 iterations,
// on the yaw axis only. Inertias come from the bodies' mass shapes (rigid_body.cc: density 5 x mult;
// torso a 0.2 sphere x 3.65, head a 0.28 sphere x 1.0, pelvis a 0.25 x 0.264 x 0.16 box x 6.25).
// We have no ODE: this is a three-body yaw model of those joints, not the whole ragdoll.

export const TURN = {
  step: 0.008,
  standK: 270, standD: 3.5, balanceScale: 0.6, balanceScaleHolding: 0.9,
  neckK: 13, neckD: 0.8, neckKoK: 5, neckKoD: 0.3,
  pelvisK: 1.5, pelvisD: 0.06,
  maxAngVel: 20, iterations: 20, orientRecycle: 0.05,
};
const sphereI = (dens, r) => { const m = 5 * dens * (4 / 3) * Math.PI * r * r * r; return 0.4 * m * r * r; };
const boxIy = (dens, x, y, z) => { const m = 5 * dens * x * y * z; return (m / 12) * (x * x + z * z); };
export const INERTIA = { torso: sphereI(3.65, 0.2), head: sphereI(1.0, 0.28), pelvis: boxIy(6.25, 0.25, 0.264, 0.16) };

const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export function newTurnState(yaw = 0) {
  return {
    nx: 0, nz: 0,              // ud_norm_ / lr_norm_ in world x/z
    sx: 0, sz: 0,              // lr_smooth_ / ud_smooth_
    runGas: 0, balance: 0,
    torso: yaw, head: yaw, pelvis: yaw, wT: 0, wH: 0, wP: 0,
    orientX: Math.sin(yaw), orientZ: Math.cos(yaw),
    punchX: Math.sin(yaw), punchZ: Math.cos(yaw),
  };
}

/**
 * One 8 ms step.
 * inp: { mx, mz, run (0..1), holding, footing, knockout, recentThrow, speed (torso |v|) }
 */
export function turnStep(s, inp) {
  const T = TURN, h = T.step;
  // ---- normalized values
  let tx = inp.mx, tz = inp.mz;
  const l2 = tx * tx + tz * tz;
  if (l2 > 1) { const l = Math.sqrt(l2); tx /= l; tz /= l; }          // BoxClampToCircle
  const digital = [inp.mx, inp.mz].every((v) => v === -1 || v === 0 || v === 1);
  const sm = digital ? 0.5 : 0;
  s.sx = sm * s.sx + (1 - sm) * tx; s.sz = sm * s.sz + (1 - sm) * tz;
  const stick = inp.mx !== 0 || inp.mz !== 0;
  const running = inp.run > 0 && !inp.holding && stick && !inp.recentThrow;
  if (running) {
    let tgt = Math.sqrt(inp.run);
    const mag = s.sx * s.sx + s.sz * s.sz;
    if (mag < 0.3) tgt *= mag / 0.3;
    const k = tgt > s.runGas ? 0.95 : 0.5;
    s.runGas = k * s.runGas + (1 - k) * tgt;
  } else s.runGas = Math.max(0, s.runGas - 0.02);
  if (inp.holding) s.runGas = Math.max(0, s.runGas - 0.05);
  if (!inp.footing) s.runGas = Math.max(0, s.runGas - 0.05);
  if (inp.run > 0.05) {
    const dot = tx * s.nx + tz * s.nz;
    if (dot < 0) {
      tx -= s.runGas * (s.nx * dot); tz -= s.runGas * (s.nz * dot);
      if (tx === 0) tx = -0.001; if (tz === 0) tz = -0.001;
    }
    const orig = Math.hypot(tx, tz), target = s.runGas + (1 - s.runGas) * orig;
    const m0 = orig === 0 ? 1 : target / orig;
    tx *= m0; tz *= m0;
    let k = 0.975 * (0.9 + 0.1 * s.runGas);
    if (inp.speed < 2) k *= inp.speed / 2;
    s.nx = k * s.nx + (1 - k) * tx; s.nz = k * s.nz + (1 - k) * tz;
    const nl = Math.hypot(s.nx, s.nz), m1 = nl === 0 ? 1 : target / nl;
    s.nx *= m1; s.nz *= m1;
  } else { s.nx = tx; s.nz = tz; }

  // ---- balance
  if (inp.knockout) s.balance = 0;
  else if (inp.footing) s.balance = s.balance < 235 ? s.balance + 20 : Math.min(255, s.balance + 1);
  else s.balance = s.balance > 100 ? s.balance - 20 : s.balance > 10 ? s.balance - 5 : Math.max(0, s.balance - 1);
  s.balance = Math.min(255, s.balance);

  // ---- spin limit (applied before the step, as in the original)
  s.wT = Math.max(-T.maxAngVel, Math.min(T.maxAngVel, s.wT));
  s.wH = Math.max(-T.maxAngVel, Math.min(T.maxAngVel, s.wH));

  // ---- stand body orientation and punch direction
  let standYaw, pdx, pdz;
  if (stick) {
    standYaw = Math.atan2(s.nx, s.nz);
    pdx = s.nx; pdz = s.nz;
  } else {
    const fx = Math.sin(s.torso), fz = Math.cos(s.torso);
    if (Math.abs(fx - s.orientX) > T.orientRecycle || Math.abs(fz - s.orientZ) > T.orientRecycle) { s.orientX = fx; s.orientZ = fz; }
    standYaw = Math.atan2(s.orientX, s.orientZ);
    pdx = fx; pdz = fz;
  }
  s.punchX = 0.5 * pdx + 0.5 * s.punchX; s.punchZ = 0.5 * pdz + 0.5 * s.punchZ;
  { const l = Math.hypot(s.punchX, s.punchZ), m = l === 0 ? 9999 : 1 / l; s.punchX *= m; s.punchZ *= m; }

  // ---- joint strengths
  let b = s.balance / 255; b = 1 - (1 - b) * (1 - b) * (1 - b) * (1 - b);
  let kS = T.standK * b * (inp.holding ? T.balanceScaleHolding : T.balanceScale);
  let dS = T.standD * b * (inp.holding ? T.balanceScaleHolding : T.balanceScale);
  const m = Math.hypot(s.nx, s.nz);
  if (m < 1) { dS *= 0.3 + 0.7 * m; kS *= 0.6 + 0.4 * m; }
  const kN = inp.knockout ? T.neckKoK : T.neckK, dN = inp.knockout ? T.neckKoD : T.neckD;

  // ---- soft-constraint rows (ODE erp/cfm), projected Gauss-Seidel on the yaw axis
  const I = INERTIA;
  const rows = [
    // [body a (null = stand body, fixed), body b, stiffness, damping]
    { a: null, b: 'T', k: kS, d: dS, err: wrap(s.torso - standYaw) },
    { a: 'T', b: 'H', k: kN, d: dN, err: wrap(s.head - s.torso) },
    { a: 'T', b: 'P', k: T.pelvisK, d: T.pelvisD, err: wrap(s.pelvis - s.torso) },
  ];
  const inv = { T: 1 / I.torso, H: 1 / I.head, P: 1 / I.pelvis };
  const w = { T: s.wT, H: s.wH, P: s.wP };
  for (const r of rows) {
    if (r.k <= 0 && r.d <= 0) { r.skip = true; continue; }
    const erp = (h * r.k) / (h * r.k + r.d), cfm = 1 / (h * r.k + r.d);
    r.rhs = -(erp / h) * r.err;                 // wanted relative velocity
    r.cfm = cfm / h;
    r.denom = inv[r.b] + (r.a ? inv[r.a] : 0) + r.cfm;
    r.lambda = 0;
  }
  for (let it = 0; it < T.iterations; it++) {
    for (const r of rows) {
      if (r.skip) continue;
      const rel = w[r.b] - (r.a ? w[r.a] : 0);
      const dl = (r.rhs - rel - r.cfm * r.lambda) / r.denom;
      r.lambda += dl;
      w[r.b] += dl * inv[r.b];
      if (r.a) w[r.a] -= dl * inv[r.a];
    }
  }
  s.wT = w.T; s.wH = w.H; s.wP = w.P;
  s.torso = wrap(s.torso + s.wT * h); s.head = wrap(s.head + s.wH * h); s.pelvis = wrap(s.pelvis + s.wP * h);
  return s;
}

/** put every body at one yaw, at rest (spawn, getting up, being placed) */
export function resetTurn(s, yaw) {
  s.torso = s.head = s.pelvis = yaw; s.wT = s.wH = s.wP = 0;
  s.orientX = Math.sin(yaw); s.orientZ = Math.cos(yaw);
  s.punchX = Math.sin(yaw); s.punchZ = Math.cos(yaw);
  s.nx = s.nz = 0;
}
