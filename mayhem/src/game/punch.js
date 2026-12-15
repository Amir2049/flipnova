// Ballistica punch (MIT): spaz_node.cc (punch timing, momentum, punch region), spaz_pose.cc (synthetic
// fist, fitted by its authors to the real arm), spaz.py (PunchHitMessage), rigid_body.cc (ApplyImpulse).
// Distances are in Ballistica units and are mapped onto our rig in Fighter._measureRig().
export const PUNCH = {
  step: 0.008, steps: 35,                 // kGameStepMilliseconds, kPunchDuration
  cooldown: 0.4, cooldownGloves: 0.3,      // BASE_PUNCH_COOLDOWN / boxing gloves
  scale: 1.2, scaleGloves: 1.7,            // BASE_PUNCH_POWER_SCALE / boxing gloves
  regionDelay: 0.08, regionR: 0.25, regionDrop: 0.1,
  fistSpring: 0.16, fistDamp: 0.3,
  anticipate: [0.32, 0.06, 0.04], reach: 0.53, lift: 0.09, inward: 0.025, rest: [0.2, -0.12, 0.12],
  shoulder: [0.2, 0.2, 0.0],               // assumed: spaz_rig.h is not in our source copy (see _measureRig)
  kickback: -400,
};
/** punch_power: a sine bump over the first 200 ms, 0.7..1.0, then 0 */
export function punchPower(ms) {
  if (ms >= 200) return 0;
  return 0.7 + 0.3 * (0.5 + 0.5 * Math.sin((ms / 200) * (2 * 3.1415) - 3.14159 * 0.5));
}
/** damage and push of one punch hit, exactly as spaz.py + RigidBody::ApplyImpulse (radius 0) compute it */
export function punchHit({ power, angular, linear, gloves = false, mult = 1 }) {
  const sc = gloves ? PUNCH.scaleGloves : PUNCH.scale;
  const pp = power * sc, mag = pp * (0.2 + angular) * sc * 110, vmag = pp * 40;
  const total = (mag + linear * vmag) * mult;
  const raw = 5 * total;                               // head or torso hit: x5
  const ko = Math.min(26, Math.floor(raw * 0.02) - 24); // knockout_ steps, each lasts 5 steps on the ground
  return { total, raw, hp: 0.22 * raw, koTime: ko > 0 ? ko * 5 * PUNCH.step : 0, force: total * 1.8 };
}
