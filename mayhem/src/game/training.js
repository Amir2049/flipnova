// TRAINING: eleven lessons against a scarecrow, one move at a time, learned by doing it. A lesson ends when the player
// has really done the thing, never after a timer; falling off costs nothing. Two minutes or so, once, and it can be
// played again from the title. Everything uses the real fight: the same buttons, the same physics, the same blows.
import * as THREE from 'three';
import { ModeRules } from './modes.js';
import { Heads } from './heads.js';
import { HeadsFx } from './headsFx.js';

/** keys: the buttons to show (and to light up on a phone). how: said again, longer, to somebody who is stuck */
export const LESSONS = [
  { id: 'move', text: 'RUN THROUGH THE RINGS', keys: ['move'], need: 3, how: 'The longer you run, the faster you go' },
  { id: 'punch', text: 'PUNCH HIM THREE TIMES', keys: ['punch'], need: 3, how: 'Stand close and face him. Three hits in a row are a combo' },
  { id: 'throw', text: 'GRAB HIM, THEN THROW HIM', keys: ['grab', 'grab'], need: 1, how: 'Walk right up to him, press once to lift, run, press again to throw' },
  { id: 'bomb', text: 'BOMB HIM FROM A FEW STEPS AWAY', keys: ['bomb', 'bomb'], need: 1, how: 'Too close and it flies over his head. It goes off three seconds after you take it out' },
  { id: 'slam', text: 'JUMP, AND JUMP AGAIN UP THERE', keys: ['jump', 'jump'], need: 1, how: 'The second press at the top of the jump slams you down on everyone near' },
  { id: 'sig', text: 'HOLD PUNCH… AND LET GO', keys: ['hold'], need: 1, how: 'Every fighter has his own signature move. Your ring glows when it is ready' },
  { id: 'head', text: 'WEAR HIS HEAD, THEN HOLD PUNCH', keys: ['move', 'hold'], need: 1, how: 'Run over his head and it sits on yours. Now HOLD PUNCH does what he does, once. Lose your own? Run and get it back' },
  { id: 'catch', text: 'HE PUNCHES: GRAB HIS FIST', keys: ['grab'], need: 1, how: 'Look at him. When you see the !, press GRAB just as the fist comes. One press, not many' },
  { id: 'climb', text: 'A GIANT! CLIMB HIM AND PUNCH HIS HEAD', keys: ['grab', 'punch'], need: 1, how: 'Run right up to him and press GRAB. You climb by yourself; once you are on top, PUNCH' },
  { id: 'ledge', text: 'STEP OFF THE EDGE, THEN CLIMB BACK', keys: ['move', 'jump'], need: 1, how: 'Your hands catch the rim by themselves. JUMP climbs back up' },
  { id: 'edge', text: 'NOW KNOCK HIM OFF THE ISLAND', keys: ['punch', 'grab', 'hold'], need: 1, how: 'He stands with his back to the drop: run at him and punch, or throw him over' },
];
/** a class giant: big, slow to anger, and he never hits */
const BIG = { dur: 1e9, tags: ['clay'], mods: { size: 2.1, knock: 0.3, power: 1, move: 0.6 } };
export const RINGS = [[4.4, 5.4], [-4.4, 4.6], [0.4, 7.2]], SPOT = { me: [-2.6, 5.8], him: [2, 5.8], brink: [0, 7.9], rim: [-3.4, 8.3] };
export const STUCK = 14, SKIP = 28, PRAISE = 0.9;

/** which lesson, how far, how long: no game in it (tests/training.test.mjs) */
export class Course {
  constructor(lessons = LESSONS) { this.L = lessons; this.i = 0; this.n = 0; this.t = 0; this.quiet = 0; this.praise = 0; this.skipped = 0; }
  get lesson() { return this.L[this.i] || null; }
  get done() { return this.i >= this.L.length; }
  get stuck() { return !this.praise && this.quiet > STUCK; }
  get canSkip() { return !this.praise && this.quiet > SKIP; }
  /** the player did it once (more): returns 'more', 'learned' or null (he is being praised, or it is another lesson's move) */
  did(id) { const l = this.lesson; if (!l || l.id !== id || this.praise) return null; this.n++; this.quiet = 0; if (this.n < l.need) return 'more'; this.praise = PRAISE; return 'learned'; }
  skip() { if (this.done || this.praise) return; this.skipped++; this._next(); return this.done ? 'done' : 'next'; }
  _next() { this.i++; this.n = 0; this.t = 0; this.quiet = 0; this.praise = 0; }
  /** 'next' when a new lesson begins, 'done' at the very end */
  step(dt) { if (this.done) return null; this.t += dt; this.quiet += dt; if (this.praise > 0 && (this.praise -= dt) <= 0) { this._next(); return this.done ? 'done' : 'next'; } return null; }
}

/** the round that nobody wins */
export class TrainingRules extends ModeRules {
  constructor(fighters, rng) {
    super('elimination', fighters, rng); this.key = 'training'; this.headClay = 0; this.clay = new Map(fighters.map((f) => [f, { base: 0, own: 0, hats: 0, pop() {} }])); this.heads = new Heads(this);      // heads come off in class too, without clay in them
  }
  _fit() {}
  least() { return 0; }
  noHats(f) { return !!f.isBot; }
  get lives() { return 99; }
  get powerups() { return false; }
  get respawnTime() { return 1.1; }
  spawnFor(f) { const [x, z] = f.isBot ? SPOT.him : SPOT.me; return { x, z }; }
  onDied(f) { this.heads.died(f); }
  step(dt) { this.heads.step(dt); }
  cardText() { return ''; }
}

/** a scarecrow with manners: goes back to his place, looks at you, never hits */
class Scarecrow {
  constructor(f, T) { this.f = f; this.T = T; this.beat = 1.6; }
  /** one slow, honest punch at a time: a !, half a breath, the fist */
  spar(dt) {
    const f = this.f, g = this.T.g, p = f.center(new THREE.Vector3()), q = this.T.me.center(new THREE.Vector3()), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1, I = { mx: 0, mz: 0, walk: true }; if (f.state !== 'normal' || f.stun > 0 || this.T.me.state !== 'normal') { this.beat = Math.max(this.beat, 0.9); return I; }
    if (d > 0.95) { I.mx = 0.75 * dx / d; I.mz = 0.75 * dz / d; if (d > 1.15) return I; } else { I.mx = 0.12 * dx / d; I.mz = 0.12 * dz / d; }
    const was = this.beat; this.beat -= dt; if (was > 0.42 && this.beat <= 0.42) { f.anim.faces.push('angry', 0.8, 9); f.anim.squashV -= 3; g.ui?.toast?.(f, '!', 'tell'); g.audio.play('ui_hover', { vol: 1, pitch: 0.7 }); } if (this.beat <= 0) { I.punch = true; if (this.beat <= -0.1) this.beat = 1.9; } return I;
  }
  step(dt = 1 / 60) {
    if (this.T.C.lesson?.id === 'catch' && !this.T.C.praise) return this.spar(dt);
    const f = this.f, p = f.center(new THREE.Vector3()), [x, z] = this.T.spot, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), I = { mx: 0, mz: 0, walk: true };
    if (d > 0.5) { I.mx = 0.7 * dx / d; I.mz = 0.7 * dz / d; return I; }
    const q = this.T.me.center(new THREE.Vector3()), a = Math.atan2(q.x - p.x, q.z - p.z); let e = Math.abs(a - f.yaw) % (2 * Math.PI); if (e > Math.PI) e = 2 * Math.PI - e;
    if (e > 0.6) { I.mx = 0.25 * Math.sin(a); I.mz = 0.25 * Math.cos(a); } return I;
  }
}

export class Training {
  constructor(g) { this.g = g; this.C = new Course(); this.over = false; }
  /** after the fighters are made */
  begin() {
    const g = this.g; this.C = new Course(); [this.me, this.him] = g.fighters; const root = new THREE.Group(); g.scene.add(root); this.hfx = new HeadsFx({ g, R: g.match.rules, root, skin() {} }); this.hroot = root; g.bots.set(this.him, new Scarecrow(this.him, this)); this.was = {}; this._mark(); g.ui?.coach?.(this);
  }
  get spot() { return this.C.lesson?.id === 'edge' ? SPOT.brink : SPOT.him; }
  /** the glowing ring on the ground: where to go now */
  _mark() {
    const l = this.C.lesson, at = l?.id === 'move' ? RINGS[Math.min(this.C.n, RINGS.length - 1)] : l?.id === 'ledge' ? SPOT.rim : null;
    if (!this.ring) {
      const M = (o) => new THREE.MeshBasicMaterial({ color: 0xffe25a, transparent: true, opacity: o, depthWrite: false }), R = (this.ring = new THREE.Group());
      const a = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.85, 40), M(0.95)), b = new THREE.Mesh(new THREE.CircleGeometry(0.62, 40), M(0.25)); a.rotation.x = b.rotation.x = -Math.PI / 2; R.add(a, b); this.g.scene.add(R);
    }
    this.ring.visible = !!at; if (at) { this.ring.position.set(at[0], 0.06, at[1]); this.at = at; }
  }
  /** what happens to heads, seen and heard (game.js) */
  event(e) { if (e.type === 'headgoes' && e.how === 'used' && e.from === this.me) this._did('head'); return this.hfx?.event(e) || false; }
  draw(dt) { this.hfx?.update(dt); }
  dispose() { this.hfx?.dispose(); this.hfx = null; this.hroot?.removeFromParent(); if (this.ring) { this.g.scene.remove(this.ring); this.ring.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); this.ring = null; } this.g.ui?.coach?.(null); }
  skip() { if (this.C.skip()) this._turn(); }
  _turn() {
    const g = this.g, id = this.C.lesson?.id, H = g.match.rules.heads; H.died(this.me); H.mend(this.him); this.headT = 0.5; this._mark(); if (this.him.alive) this.him.hp = 1000; this.me.hp = 1000;
    if (id === 'sig') this.me.sig.cd = 0; this._big(id === 'climb'); if (this.C.done) { this.over = true; this.me.celebrate = true; g.match.state = 'roundEnd'; g.match.endT = 1e9; g.vfx.confetti(this.me.center(new THREE.Vector3()), 110); g.audio.play('match_win'); g.log('trained', { skipped: this.C.skipped }); g.album?.train(); }
    g.ui?.coach?.(this);
  }
  /** the scarecrow as a colossus, for one lesson */
  _big(on) { const h = this.him; if (!!h.colossus === on) return; h.colossus = on; if (on) h.effects.add('clay', BIG); else h.effects.remove('clay'); this.g.audio.play('explosion', { pos: h.center(new THREE.Vector3()), vol: 0.5, pitch: on ? 0.6 : 1.4 }); this.g.camera.shake(on ? 0.4 : 0.1); h.anim.faces.push(on ? 'evil' : 'shock', 1.2, 8); }
  _did(id) {
    const r = this.C.did(id); if (!r) return; const g = this.g; if (r === 'learned') g.audio.play('powerup_pickup', { vol: 0.8, pitch: 1.2 }); else g.audio.play('ui_click', { vol: 0.8 });
    if (r === 'learned') { g.vfx.stars(this.me.center(new THREE.Vector3()), 8); g.log('lesson', { id, t: +this.C.t.toFixed(1) }); } this._mark(); g.ui?.coach?.(this);
  }
  step(dt) {
    const { me, him, was, C } = this; if (this.over || this.g.match.state !== 'fight') return;
    if (C.step(dt)) this._turn(); if (this.over) return; const id = C.lesson.id, p = me.center(new THREE.Vector3());
    if (id === 'climb' && him.alive && !him.colossus) this._big(true); if (id === 'climb' && (me.stats.topHits || 0) > (was.top ?? 0)) this._did('climb'); was.top = me.stats.topHits || 0; if ((me.stats.catches || 0) > (was.catches ?? 0)) this._did('catch'); was.catches = me.stats.catches || 0;
    him.gripN = 99; me.gripN = 0;
    if (id === 'head' && !C.praise && him.alive && him.state === 'normal' && !him.headless && (this.headT -= dt) <= 0) { const q = him.center(new THREE.Vector3()); this.headT = 1.5; this.g.match.rules.heads.pop(him, me, Math.atan2(p.x - q.x, p.z - q.z) + 0.5); } if (him.alive && him.hp < 450) him.hp = 700; if (me.alive && me.hp < 500) me.hp = 800;        // nobody goes poof in class
    if (id === 'move' && me.state === 'normal' && Math.hypot(p.x - this.at[0], p.z - this.at[1]) < 0.95) this._did('move');
    if (him.lastHitBy === me && him.lastHitT !== was.hitT) {                                       // a new blow, and what it was
      if (was.hitT !== undefined || him.lastHitT > 0) { if (him.lastHow === 'punch') this._did('punch'); if (him.lastHow === 'blast' || him.lastHow === 'hit') this._did('bomb'); } was.hitT = him.lastHitT;
    }
    if (me.stats.throws > (was.throws ?? 0) && was.held === him) this._did('throw'); was.throws = me.stats.throws; was.held = me.holding?.ent;
    if (me.stats.sigs > (was.sigs ?? 0)) this._did('sig'); was.sigs = me.stats.sigs; if (id === 'sig' && !me.sig.phase && me.sig.cd > 0) me.sig.cd = 0;
    if (him.state === 'dead' && was.him !== 'dead') this._did('edge');       // (a shove with the shoulder counts too)
    was.him = him.state;
    if (this.ring?.visible) this.ring.scale.setScalar(1 + 0.08 * Math.sin(this.g.time * 6));
  }
  /** what the log of the game says about me (game.log) */
  see(type, d) { if (this.me && d.who === this.me.name) { if (type === 'slam') this._did('slam'); if (type === 'ledge_up') this._did('ledge'); } }
}
