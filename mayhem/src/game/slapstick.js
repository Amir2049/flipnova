// SLAPSTICK: the funny half of a fight, as in the games this one comes from: people fly. Before, a minute held 74 blows and three of
// four moved nobody (mizan/laughs.mjs). Now every blow counts towards one everybody sees coming, whoever gives it and whatever with:
//   WOBBLE   blows add up. Over WOBBLE.stars there are stars round his head: the next good one sends him flying. A breather clears them
//   FLY      he goes limp, up and away; the weaker he is, the farther. The blow that knocks somebody out always does it
//   BOWLING  a flying body knocks over the people in its way, and they fly too (stunts.js counts it as thrown)
// Render-free and the same on both engines: it only changes the push and the knock-out of a blow that takeHit was going to give anyway.
export const WOBBLE = {
  on: new Set(['elimination', 'teambrawl', 'deathmatch', 'classic', 'epic', 'sky', 'laststand']), need: 250, least: 2, stars: 0.5, rest: 1.6, fade: 150,      // damage that adds up to a flight, blows it takes at least; share of it where the stars come; s until it fades, damage a second
  speed: 8.5, weak: 5, up: 7.2, upWeak: 2.2, ko: 0.9, grace: 0.7,       // m/s, and as much more with no health left; limp for so long; then nothing counts for a moment
  bomb: 1.2, lift: 1.3, chain: 2,                                                  // the blast is so much wider in these fights, and lifts so much higher; how many people one flight can pass on
};
/** what does not add up: it flies by itself already, or nobody swung at him */
const NOT = new Set(['blast', 'machine', 'cannon', 'hurl', 'impact', 'spikes', 'prick', 'pie', 'stage', 'wind']);
const len = Math.hypot;

export class Slapstick {
  constructor(g) { this.g = g; }
  get on() { const g = this.g, m = g.match, S = g.settings; return !!m && !g.training && !g.mini && S.slapstick !== false && WOBBLE.on.has(S.mode) && !m.rules?.clayRules; }
  reset() { for (const f of this.g.fighters) { f.wob = 0; f.wobN = 0; f.wobT = -99; f.flewT = -99; } }
  /** stars round his head: the next good blow does it */
  dizzy(f) { return (f.wob || 0) >= WOBBLE.need * WOBBLE.stars; }
  step(dt) { const t = this.g.time; for (const f of this.g.fighters) if (f.wob > 0 && t - f.wobT > WOBBLE.rest) { f.wob = Math.max(0, f.wob - WOBBLE.fade * dt); if (!f.wob) f.wobN = 0; } }
  /** a blow is landing on f (his health is already down). null = as it was, else the push and the knock-out it gets instead */
  blow(f, a, dmg, dv, cause) {
    if (!this.on || !a || a === f || f.colossus || !(dmg > 0)) return null; const g = this.g, W = WOBBLE;
    if (cause === 'blast' || cause === 'hurl') { this._ball(f, a, 0); return null; }
    if (NOT.has(cause) || g.time - (f.flewT ?? -99) < W.grace) return null;
    if (f.state !== 'ko') { f.wob = (f.wob || 0) + dmg; f.wobN = (f.wobN || 0) + 1; f.wobT = g.time; }
    const out = f.hp <= 0; if (!out && (f.state === 'ko' || f.wobN < W.least || f.wob < W.need)) return null;
    return this.fly(f, a, dv);
  }
  /** which way: the way the blow goes; a pull or a blow from above: away from whoever gave it */
  fly(f, a, dv) {
    const g = this.g, W = WOBBLE, p = f.body.translation(), px = p.x, pz = p.z, q = a.body.translation(); let x = dv.x, z = dv.z, l = len(x, z); const pull = x * (px - q.x) + z * (pz - q.z) < 0; if (l < 0.5) { x = px - q.x; z = pz - q.z; l = len(x, z); if (l < 0.05) { x = Math.sin(a.yaw || 0); z = Math.cos(a.yaw || 0); l = 1; } }
    const weak = 1 - Math.max(0, f.hp) / 1000, F = g.opt?.fly ?? 1, m = F / Math.sqrt(Math.max(0.7, f.def?.mass ?? 1)), s = Math.max(l, (W.speed + W.weak * weak) * m * (pull ? 0.8 : 1)), up = Math.max(dv.y || 0, (W.up + W.upWeak * weak) * m * (F > 1 ? 1 - 0.35 * (F - 1) : 1));
    f.wob = 0; f.wobN = 0; f.flewT = g.time; f.stats && (f.stats.flights = (f.stats.flights || 0) + 1); const d = { x: x / l, z: z / l }; this._ball(f, a, 0); g.log?.('fly', { who: f.name, by: a.name }); g.onSlap?.('fly', f, { by: a, dir: d, weak });
    return { dv: { x: d.x * s, y: up, z: d.z * s }, ko: W.ko };
  }
  /** from now on he is a ball; whoever he hits becomes one too, a few times */
  _ball(f, by, n) { const S = this.g.stunts; if (!S || S.fly.some((J) => J.e === f)) return; S.fly.push({ e: f, by, t: 0, hit: new Set([f, by]), friend: false, bowl: n + 1 }); }
  /** stunts.js: a flying body hit somebody */
  bowled(J, o) { if (J.bowl && J.bowl < WOBBLE.chain && this.on && o.alive) this._ball(o, J.by, J.bowl); }
}
