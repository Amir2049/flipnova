// Game orchestrator: fixed-step simulation (120 Hz), render at display rate, match/round flow.
import { pickPowerup } from './powerups.js';
import { KilnJars } from './kiln.js';
import * as THREE from 'three';
import { Stage } from '../render/stage.js';
import { clayGlobals, clearCraters } from '../render/clayMaterial.js';
import { Assets } from './assets.js';
import { PhysicsWorld, initPhysics, FIXED_DT } from './world.js';
import { loadOdeSpaz } from './odeSpaz.js';
import { buildOdeArena } from './odeArena.js';
import { Arena } from './arena.js';
import { Fighter, TUNE } from './fighter.js';
import { Items } from './items.js';
import { VFX } from './vfx.js';
import { GroupCamera } from './camera.js';
import { Bot } from './ai.js';
import { Input } from '../core/input.js';
import { RNG, clamp } from '../core/rng.js';
import { Audio } from '../audio/audio.js';
import { Traits } from './traits.js';
import { Signatures } from './signature.js';
import { Emotes } from './emotes.js';
import { makeRules, KOTH, MODES, TEAM_COLORS, TEAM_NAMES } from './modes.js';
import { ModeWorld } from './modeWorld.js';
// the party playlist: short free-for-all and team mini games, in this order (co-op stays a mode of its own)
export const PARTY_MODES = ['gemrush', 'meltdown', 'balloons', 'rollingpin', 'matrush', 'paint', 'hotclay', 'sumo', 'freezetag', 'elimination'];   // our own mini games only   // our own mini games only

export const PLAYER_COLORS = [0xff4a3d, 0x3d8bff, 0x4ad15a, 0xffc22e];

function loadFeel() { try { const v = JSON.parse(localStorage.getItem('mayhem.feel') || '{}'); return typeof v === 'object' && v ? { ...(v.shake != null ? { shake: +v.shake } : {}), ...(v.rumble != null ? { rumble: !!v.rumble } : {}), ...(v.botSkill != null && +v.botSkill >= 0.2 && +v.botSkill <= 1 ? { botSkill: +v.botSkill } : {}) } : {}; } catch { return {}; } }

export class Game {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.settings = { quality: opts.quality || 'high', stopMotion: 24, boil: true, mode: 'elimination', lives: 2, roundsToWin: 2, roundTime: 120, botSkill: 0.6, fistsOnly: false, preset: 'studio', shake: 1, rumble: true, ...loadFeel(), ...opts.settings };
    this.rng = new RNG(opts.seed ?? 1234);
    this.time = 0;
    this.timeScale = 1;
    this.hitStopT = 0;
    this.timers = [];
    this.fighters = [];
    this.bots = new Map();
    this.devices = new Map();   // fighter -> device id
    this.events = [];
    this.mode = 'boot';
    this.match = null;
    this.manual = false;
    this.perf = { frames: [], sim: [], render: [] };
  }

  async init(onProgress) {
    await initPhysics();
    if (this.settings.ode) {      // ?ode=1: fighters on Ballistica's spaz body in ODE (public/ode/ode.wasm)
      const res = await fetch(`${import.meta.env?.BASE_URL ?? '/'}ode/ode.wasm`);
      this._odeWorld = await loadOdeSpaz(await res.arrayBuffer());
    }
    this.stage = new Stage(this.canvas, { quality: this.settings.quality });
    this.stage.applyPreset(this.settings.preset);
    this.scene = this.stage.scene;
    this.assets = await new Assets().load(onProgress);
    this.audio = new Audio();
    const audioRng = new RNG(((this.opts.seed ?? 1234) ^ 0x5bd1e995) >>> 0);   // separate from gameplay draws: how many sounds play never changes a round
    this.audio.rand = () => audioRng.next();
    this.audio.time = () => this.time;
    this.audio.clock = () => this.clock || 0;
    await this.audio.init();
    this.input = new Input();
    this.blobShadowMat = new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false, color: 0x2a1a10, opacity: 0.5 });
    this._buildWorld();
    this.camera = new GroupCamera(this.stage.camera, this.arena); this.camera.shakeMul = this.settings.shake; this._cameraBounds();
    this.traits = new Traits(this.scene);   // power theft (traits.js)
    this.sigs = new Signatures(this.scene); this.emotes = new Emotes(this.scene);
    this.audio.listener = this.camera;
    this.stage.setShadowBounds(13);
    this._last = performance.now();
    if (!this.opts.noLoop) requestAnimationFrame((t) => this._raf(t));
    return this;
  }

  _buildWorld(mapId = 'gran') {
    this.modeWorld?.clear(); this.modeWorld = null;
    if (this.phys) {
      for (const f of this.fighters) f.dispose();
      this.items?.clear();
      this.scene.remove(this.arena.root);
      this.vfx?.clear();
    }
    clearCraters();   // a fresh lump of arena clay
    this.phys = new PhysicsWorld();
    this.arena = new Arena(this.assets, this.phys, this.scene, new RNG(7), mapId);
    this.stage.applyPreset(this.arena.world.preset || this.settings.preset);   // each world brings its own sky and light
    this.stage.setGrade(this.arena.world.grade);
    if (this._odeWorld) {
      this.ode = this._odeWorld;
      this.ode.reset();
      buildOdeArena(this.ode, this.arena.layout, this.arena.shape);
      this._odeAcc = 0;
    }
    // particles are cosmetic: their own seeded generator, so how many sparks a hit throws never changes a round
    if (!this.vfx) this.vfx = new VFX(this.scene, new RNG(((this.opts.seed ?? 1234) ^ 0x2c1b3c6d) >>> 0), { stepFps: this.settings.stopMotion });
    this.items = new Items(this);
    this.kiln?.dispose(); this.kiln = new KilnJars(this);   // our side surprise boxes (kiln.js)
    this.fighters = [];
    this.bots.clear();
    if (this.camera) { this.camera.arena = this.arena; this._cameraBounds(); }
  }
  /** the camera's area of interest grows with the map (the main arena keeps its hand-set box) */
  _cameraBounds() {
    if (this.arena.mapId === 'gran') { this.camera.bounds = { x: [-20, 20], y: [-3, 8], z: [-10, 10] }; return; }
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const L of this.arena.lands) { x0 = Math.min(x0, L.cx - L.a); x1 = Math.max(x1, L.cx + L.a); z0 = Math.min(z0, L.cz - L.b); z1 = Math.max(z1, L.cz + L.b); }
    this.camera.bounds = { x: [x0 - 3, x1 + 3], y: [-3, 8], z: [z0 - 2.5, z1 + 2.5] };
  }

  later(sec, fn) { this.timers.push({ t: this.time + sec, fn }); }
  hitStop(s) { this.hitStopT = Math.max(this.hitStopT, s); }
  /** brief controller vibration for one fighter's device (gamepad dual-rumble, or the phone on touch); off in settings */
  rumble(f, strength, ms = 90) {
    if (!this.settings.rumble || !f || strength <= 0.02) return;
    const dev = this.devices.get(f) || '', s = Math.min(1, strength);
    try {
      if (dev.startsWith('gp')) navigator.getGamepads?.()[+dev.slice(2)]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: Math.min(1, s * 1.3) });
      else if (dev === 'touch') navigator.vibrate?.(Math.round(ms * s));
    } catch { /* vibration is best-effort */ }
  }
  saveFeel() { try { localStorage.setItem('mayhem.feel', JSON.stringify({ shake: this.settings.shake, rumble: this.settings.rumble, botSkill: this.settings.botSkill })); } catch { /* private mode */ } }
  log(type, data = {}) { this.events.push({ t: +this.time.toFixed(3), type, ...data }); if (this.events.length > 4000) this.events.shift(); }

  // ------------------------------------------------------------------ match setup
  /** players: [{ name, charKey, palette, color, device | null, isBot, skill }] */
  startMatch(players, { attract = false } = {}) {
    const mode = MODES[this.settings.mode] ? this.settings.mode : 'elimination', kind = MODES[mode].kind;
    this._buildWorld(MODES[mode].map);
    this.timers = [];
    this.timeScale = 1;
    this.attract = attract;
    this.fighters = players.map((p, i) => {
      const team = kind === 'team' ? i % 2 : kind === 'coop' ? 0 : undefined;   // two teams alternate by slot (blue, red)
      const f = new Fighter(this, { id: i, slot: i, name: p.name, charKey: p.charKey, palette: p.palette, color: team !== undefined && kind === 'team' ? TEAM_COLORS[team] : p.color ?? PLAYER_COLORS[i], isBot: p.isBot });
      f.team = team;
      if (p.isBot) this.bots.set(f, new Bot(f, this, p.skill ?? this.settings.botSkill, this.bots.size));
      else this.devices.set(f, p.device);
      return f;
    });
    this.match = { round: 0, wins: new Map(this.fighters.map((f) => [f, 0])), state: 'intro', t: 0, puT: 6, players };
    this.mode = 'match';
    this.startRound();
  }

  startRound() {
    this.kiln?.clear();
    const m = this.match;
    m.round++;
    m.state = 'intro'; m.t = 0; m.introT = this.attract ? 0.5 : 2.6; m.roundT = 0; m.puT = 7; m.winner = null; m.endT = 0;
    this.items.clear();
    this.traits.reset(); this.sigs.clear(); this.emotes.clear();
    this.vfx.clear();
    this.audio.stopAll();
    this.timeScale = 1; this.camera.focus = null;
    // co-op bots of the last round go (their ODE spazzes stay allocated until the next match rebuilds the world)
    for (const f of this.fighters.filter((x) => x.enemy)) { f.dispose(); this.bots.delete(f); }
    this.fighters = this.fighters.filter((x) => !x.enemy);
    this.modeWorld?.clear();
    this.modeWorld = new ModeWorld(this);
    m.rules = makeRules(this.settings.mode, this.fighters, this.rng);
    m.rules.L = this.arena.layout.points || {};      // the map's mode points (spawnFor reads them before setup)
    this._hill(m.rules.key === 'koth');
    for (const d of this.arena.layout.dynamic) (d.type === 'crate' ? this.items.spawnCrate(d.pos, d.rot) : this.items.spawnBarrel(d.pos, d.rot));
    m.rules.setup(this.modeWorld);
    const spawns = [...this.arena.spawns];
    this.fighters.forEach((f, i) => {
      f.lives = m.rules.lives ?? this.settings.lives;
      f.celebrate = false;
      f.stats = { kos: 0, falls: 0, damage: 0, punches: 0, bombs: 0, throws: 0 };
      const sp = m.rules.spawnFor(f), p = sp ? new THREE.Vector3(sp.x, 0, sp.z) : spawns[i % spawns.length];
      f.spawn(p, Math.atan2(-p.x, -p.z));
      m.rules.onSpawned?.(f);
    });
    this.camera.update(0, this.fighters.map((f) => f.center()), { snap: true });
    this.log('round_start', { round: m.round });
    this.ui?.roundIntro?.(m.round);
    if (!this.attract) this.audio.play('round_start', { vol: 0.9 });
    this.audio.play('ambience_crowd', { loopFor: 'amb_crowd', vol: this.attract ? 0.6 : 1 });
    this.audio.play('ambience_wind', { loopFor: 'amb_wind' });
  }

  onEliminated(f, credit, cause, selfKill = false) {
    this.log('eliminated', { who: f.name, by: credit?.name, cause, lives: f.lives, self: selfKill || undefined });
    const rules = this.match?.rules;
    if (rules && this.match.state === 'fight') {
      rules.onDied(f, credit || (selfKill ? f : null));
      if (rules.respawnTime) f.respawnT = rules.respawnTime;
      this._modeEvents();
    }
    this.ui?.feed?.(f, credit, cause);
    this.camera.punch(0.08);
    if (!this.attract) this.audio.play('crowd_cheer', { vol: credit ? 0.9 : 0.6 });
    const alive = this.fighters.filter((x) => x.lives > 0 || x.alive);
    if (alive.length <= 1 && this.match.state === 'fight' && !rules?.respawns) {
      // final elimination: slow-motion beat on the last fall
      this.timeScale = 0.3;
      this.later(0.45, () => { this.timeScale = 1; });
    }
  }

  nearestEnemy(f) {
    let best = null, bd = 1e9;
    const c = f.center(new THREE.Vector3());
    for (const o of this.fighters) { if (o === f || !o.alive || (f.team !== undefined && o.team === f.team)) continue; const d = o.center(new THREE.Vector3()).distanceTo(c); if (d < bd) { bd = d; best = o; } }
    return bd < 9 ? best : null;
  }

  // ------------------------------------------------------------------ simulation
  simStep(dt) {
    const m = this.match;
    this.time += dt;
    for (const t of [...this.timers]) if (t.t <= this.time) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }
    if (!m) return;
    const frozen = m.state === 'intro' || m.state === 'results';
    for (const f of this.fighters) {
      let inp;
      if (this.bots.has(f)) inp = this.bots.get(f).step(dt);
      else inp = this.input.read(this.devices.get(f) || '');
      if (f.celebrate && f.state === 'normal' && (m.state === 'roundEnd' || m.state === 'results')) inp = { mx: 0, mz: 0, jump: (this.time - (f.winT ?? this.time)) % 3.2 > 2.95 };   // his victory dance (moves.js), a hop between turns
      else if (frozen) inp = { mx: 0, mz: 0, jump: false, punch: false, grab: false, bomb: false };
      else if (m.rules) inp = m.rules.mask({ ...inp });
      Object.assign(f.input, { mx: inp.mx || 0, mz: inp.mz || 0, jump: !!inp.jump, punch: !!inp.punch, grab: !!inp.grab, bomb: !!inp.bomb, walk: !!inp.walk, taunt: !!inp.taunt });
      // effects (effects.js) bend the input, not the physics: the same rule works on both engines
      const mm = f.effects.mod('move'); f.input.mx *= mm; f.input.mz *= mm; if (f.effects.flag('noRun')) f.input.walk = true;
      if (f.effects.flag('spores')) { f.input.mx *= -1; f.input.mz *= -1; }          // Hongo's cloud: left is right
      if (f.effects.flag('burn')) {                                                    // on fire: he cannot stand still
        const l = Math.hypot(f.input.mx, f.input.mz), a = l > 0.2 ? Math.atan2(f.input.mx, f.input.mz) : f.yaw + 0.8 * Math.sin(this.time * 5); f.input.mx = Math.sin(a); f.input.mz = Math.cos(a); f.input.walk = false; f.input.grab = f.input.bomb = false;
      }
      f.effects.tick(dt);
      f.step(dt);
      if (f.state === 'dead' && f.lives > 0 && m.state === 'fight' && !f.enemy && m.rules.canRespawn(f)) {
        f.respawnT -= dt;
        if (f.respawnT <= 0) { const sp = m.rules.spawnFor(f); f.spawn(sp ? new THREE.Vector3(sp.x, 3.5, sp.z) : this._respawnPoint(f), sp ? Math.atan2(-sp.x, -sp.z) : 0); m.rules.onSpawned?.(f); }
      }
    }
    this.items.step(dt);
    this.kiln?.step(dt);
    this._bouncers();
    this.arena.ropes?.step(dt, this);
    this.arena.clay?.step(dt, this);
    this.traits.step(dt, this);
    this.sigs.step(dt, this);
    if (this.ode) this._odeStep(dt);
    this.phys.step();
    // match flow
    m.t += dt;
    if (m.state === 'intro' && m.t > m.introT) { m.state = 'fight'; this.ui?.fight?.(); this.log('fight'); }
    else if (m.state === 'fight') {
      m.roundT += dt;
      m.puT -= dt;
      if (m.puT <= 0) { m.puT = 8.0; if (!this.settings.fistsOnly && m.rules.powerups) this._dropPowerup(); }   // fists-only rule: no power-ups   // DEFAULT_POWERUP_INTERVAL = 8 s
      const res = m.rules.step(dt, { timeUp: !m.rules.coop && m.roundT > this.settings.roundTime, inHill: (f) => this._inHill(f), dropBomb: (d) => this.later(d, () => this._meteor()) });
      this._modeEvents();
      if (res) this._endRound(res.winner, res);
    } else if (m.state === 'roundEnd') {
      m.endT -= dt;
      if (m.endT <= 0) {
        let champ = [...m.wins].find(([, w]) => w >= this.settings.roundsToWin);
        if (m.result?.coop && !this.attract) champ = [m.result.winner, 0];   // co-op: one game, then the results
        if (m.result?.team !== undefined && champ) m.champTeam = m.result.team;
        if (champ && !this.attract) { m.state = 'results'; m.champion = champ[0]; this.ui?.results?.(this.resultsData()); if (champ[0]) { this.audio.play('match_win'); this.vfx.confetti(champ[0].center(), 120); } this.log('match_end', { champion: champ[0]?.name ?? null, coop: m.result?.coop, won: m.result?.won, score: m.result?.score }); }
        else if (this.settings.party && !this.attract) this._nextParty(); { if (this.attract && champ) for (const k of m.wins.keys()) m.wins.set(k, 0); this.startRound(); }
      }
    }
  }

  /** PARTY: every round is a different mini game on its own map; stars carry over between them */
  _nextParty() {
    const list = this.party || (this.party = PARTY_MODES.slice());
    const i = list.indexOf(this.settings.mode);
    this.settings.mode = list[(i + 1) % list.length];
    const keep = new Map([...this.match.wins].map(([f, w]) => [f.slot, w])), r = this.match.round;
    this.startMatch(this.match.players);
    for (const f of this.fighters) this.match.wins.set(f, keep.get(f.slot) || 0);
    this.match.round = r + 1;
    this.ui?.buildHUD?.(this.match.players);
  }

  _endRound(w, res = {}) {
    const m = this.match;
    m.state = 'roundEnd'; m.endT = this.attract ? 2.5 : 3.6; m.winner = w; m.result = res;
    if (res.team !== undefined) {
      // a team win: every member gets the round and the hops
      for (const f of this.fighters) if (f.team === res.team && !f.enemy) { m.wins.set(f, m.wins.get(f) + 1); f.celebrate = true; }
      if (w) { this.vfx.confetti(w.center(), 70); this.camera.focus = w.center(); }
    } else if (res.coop) {
      for (const f of this.fighters) if (!f.enemy) f.celebrate = !!res.won;
      if (res.won && w) this.vfx.confetti(w.center(), 70);
    } else if (w) {
      m.wins.set(w, m.wins.get(w) + 1); w.celebrate = true; this.vfx.confetti(w.center(), 70); this.camera.focus = w.center();
      for (const o of this.fighters) if (o !== w && o.state === 'normal') { o.emo.grudge = 9; o.emo.grudgeOn = w; }   // the losers glare at the winner
    }
    if (!this.attract) for (const f of this.fighters) if (!f.celebrate && !f.enemy) f.sulkT = this.time + 0.3 * (f.slot % 3);   // everyone loses his own way
    this.log('round_end', { winner: w?.name, round: m.round });
    this.ui?.roundEnd?.(w, m);
    if (!this.attract) this.audio.play('round_win', { vol: 0.9 });
  }

  // ------------------------------------------------------------------ modes (modes.js)
  /** the hill of King of the Ring: the ring's canvas, a sphere region of KOTH.radius around its centre */
  _hill(on) {
    if (this.hillMesh) { this.scene.remove(this.hillMesh); this.hillMesh = null; }
    if (!on) return;
    const r = this.arena.layout.ring, y = r.pos[1] + r.h + 0.02;
    this.hillPos = new THREE.Vector3(r.pos[0], y, r.pos[2]);
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.RingGeometry(KOTH.radius - 0.16, KOTH.radius, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    disc.rotation.x = -Math.PI / 2;
    const fill = new THREE.Mesh(new THREE.CircleGeometry(KOTH.radius - 0.16, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2;
    // the flag: a clay pole with a pennant (flag.py stands it at the map's flag position)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.2, 10), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 0.8 }));
    pole.position.y = 1.1;
    const pen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.05), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
    pen.position.set(0.33, 1.95, 0);
    g.add(disc, fill, pole, pen);
    g.position.copy(this.hillPos);
    this.scene.add(g);
    this.hillMesh = g; this.hillParts = { disc, fill, pen };
  }
  _inHill(f) {
    if (!this.hillPos || !f.alive) return false;
    const c = f.center(new THREE.Vector3());
    return Math.hypot(c.x - this.hillPos.x, c.z - this.hillPos.z) < KOTH.radius && c.y > this.hillPos.y - 0.2 && c.y < this.hillPos.y + 2.4;
  }
  /** meteorshower.py _drop_bomb_cluster: from y 11, thrown in toward the middle. Ballistica picks a start box and
   * a sideways speed of (-5 + 30 r) toward the centre; here the landing spot is picked inside the island instead and
   * the start is set back along that same speed (halved: our island is wider than the original map's box). */
  _meteor() {
    if (this.match?.state !== 'fight') return;
    for (let i = 0; i < 20; i++) {
      const x = this.rng.range(-10, 10), z = this.rng.range(-7, 6);
      if (!this.arena.inside(x, z, 0.8)) continue;
      const dir = x > 0 ? -1 : 1, vx = (-5 + this.rng.next() * 30) * dir * 0.5, vy = this.rng.range(-4.12, -3.066);
      const tFall = (vy + Math.sqrt(vy * vy + 2 * 9.81 * 11)) / 9.81;   // 11 m down
      this.items.spawnBomb(null, 'normal', { pos: [x - vx * tFall, 11, z], vel: [vx, vy, 0] });
      this.log('meteor', { x: +x.toFixed(1), z: +z.toFixed(1) });
      return;
    }
  }
  _modeEvents() {
    const rules = this.match?.rules;
    if (!rules) return;
    for (const e of rules.drain()) {
      this.log('mode_' + e.type, { who: e.f?.name, score: e.score, remaining: e.remaining, state: e.state, team: e.team, pts: e.pts, n: e.n, left: e.left, place: e.place, lap: e.lap });
      if (this._portedEvent(e)) continue;
      if (e.type === 'kill') { this.audio.play('powerup_pickup', { vol: 0.8, pitch: 1.3 }); this.ui?.toast?.(e.f, `${e.score}/${e.of}`, 'score'); }   // _dingsound + set_score_text
      else if (e.type === 'selfkill') this.ui?.toast?.(e.f, '-1', 'dmg');
      else if (e.type === 'tick') {
        if (e.remaining > 0) this.audio.play('countdown_tick', { vol: e.remaining <= 10 ? 0.9 : 0.5, pitch: e.remaining <= 10 ? 1.3 : 1 });
        if (e.remaining <= 10 && e.remaining > 0) this.ui?.banner?.(String(e.remaining), hexCss(e.f.color.getHex ? e.f.color.getHex() : e.f.color), e.f.name + (rules.key === 'koth' ? ' holds the ring' : rules.key === 'keepaway' ? ' has the flag' : ' is the chosen one'), 0.7);
      } else if (e.type === 'swip') {
        this.audio.play('ui_hover', { vol: 0.8, pitch: 0.8 });
        const col = e.state === 'held' ? (e.f.color.getHex ? e.f.color.getHex() : e.f.color) : e.state === 'contested' ? 0xffff66 : 0xffffff;
        if (this.hillParts) for (const k of ['disc', 'fill']) this.hillParts[k].material.color.setHex(col);
        if (this.hillParts) this.hillParts.pen.material.color.setHex(col);
      }
    }
  }

  /** the ported modes' events (modesObjective.js / modesCoop.js): sounds, toasts and banners */
  _portedEvent(e) {
    const A = this.audio, ui = this.ui, tc = (t) => hexCss(TEAM_COLORS[t]);
    switch (e.type) {
      case 'teamscore':
        A.play('crowd_cheer', { vol: 0.9 }); A.play('powerup_pickup', { vol: 0.9, pitch: 1.2 });
        ui?.banner?.(e.conquest ? `${TEAM_NAMES[e.team]} TAKES A FLAG` : `${TEAM_NAMES[e.team]} SCORES!`, tc(e.team), `${e.score} / ${e.of}`, 1.6);
        if (e.f) this.vfx.confetti(e.f.center(), 40);
        return true;
      case 'flagreturn': case 'flagreset': A.play('powerup_spawn', { vol: 0.7 }); if (e.team !== undefined) ui?.banner?.(`${TEAM_NAMES[e.team]} FLAG RETURNED`, tc(e.team), '', 1.0); return true;
      case 'chosen':
        if (e.f) { ui?.banner?.(`${e.f.name} IS THE CHOSEN ONE`, hexCss(e.f.color.getHex()), 'everyone get them!', 1.4); A.play('crowd_cheer', { vol: 0.7 }); }
        return true;
      case 'egg': A.play('powerup_pickup', { vol: 0.6, pitch: 1.4 }); ui?.toast?.(e.f, `+1`, 'score'); return true;
      case 'lap': A.play('powerup_pickup', { vol: 0.9 }); ui?.toast?.(e.f, `LAP ${e.lap + 1 > e.of ? e.of : e.lap + 1}`, 'score'); return true;
      case 'finish': A.play('round_win', { vol: 0.8 }); ui?.banner?.(`${e.f.name} FINISHES #${e.place}`, hexCss(e.f.color.getHex()), '', 1.4); return true;
      case 'shortcut': ui?.toast?.(e.f, 'NO SHORTCUTS!', 'dmg'); return true;
      case 'target': A.play('powerup_pickup', { vol: 0.9, pitch: e.bull ? 1.5 : 1.0 }); ui?.toast?.(e.f, (e.bull ? 'BULLSEYE! ' : '') + '+' + e.pts, 'score'); return true;
      case 'botkill': A.play('powerup_pickup', { vol: 0.6, pitch: 1.3 }); if (e.f?.alive) ui?.toast?.(e.f, '+' + e.pts, 'score'); return true;
      case 'wave': A.play('round_start', { vol: 0.8 }); ui?.banner?.(`WAVE ${e.n}`, '#ffc22e', `of ${e.of}`, 1.3); return true;
      case 'bonus': A.play('powerup_pickup', { vol: 0.9, pitch: 0.9 }); ui?.banner?.(`BONUS +${e.pts}`, '#7ee07a', '', 1.2); return true;
      case 'lifelost': A.play('fall_off', { vol: 0.9, pitch: 0.7 }); ui?.banner?.(`A BOT GOT THROUGH`, '#e8473a', `${e.left} lives left`, 1.2); return true;
      case 'puck': return true;
      case 'hot': case 'pass': A.play('powerup_pickup', { vol: 0.8, pitch: 0.7 }); ui?.toast?.(e.f, '🔥 HOT!', 'dmg'); return true;
      case 'boom': ui?.banner?.(`${e.f.name} GOT BAKED`, '#ff7a2e', '', 1.2); return true;
      case 'pop': ui?.toast?.(e.f, '🎈 POP!', 'dmg'); return true;
      case 'popout': ui?.banner?.(`${e.f.name} IS GROUNDED`, '#ff6a8a', 'no balloons left', 1.1); return true;
      case 'spill': ui?.toast?.(e.f, `-${e.n} ◆`, 'dmg'); return true;
      case 'lost': ui?.toast?.(e.f, `-${e.n} ◆`, 'dmg'); return true;
      case 'goldrush': ui?.banner?.('GOLD RUSH!', '#ffc43a', 'gold gems are worth 2', 1.4); this.camera.shake(0.3); return true;
      case 'spurt': { const L = this.arena.lands[0]; this.vfx.puff(L.cx, 0.4, L.cz, { count: 5, color: 0xfff0d8, size: 0.32, speed: 3.2 }); if (this.rng.next() < 0.3) A.play('land', { vol: 0.35, pitch: 1.6 }); return true; }   // the geyser breathes with every gem
      case 'melt': this.vfx.burst(e.x, 0.3, e.z, 0xff7a22); this.vfx.puff(e.x, 0.3, e.z, { count: 10, color: 0x3a2a2a, size: 0.4, speed: 2.4 }); A.play('explosion', { vol: 0.4, pitch: 1.6 }); A.play('splat', { vol: 0.7, pitch: 0.8 }); ui?.toast?.(e.f, 'MELTED!', 'dmg'); return true;
      case 'pin': A.play('land_heavy', { vol: 0.9, pitch: 0.6 }); if (e.f) ui?.toast?.(e.f, 'ROLL OUT!', 'score'); this.camera.shake(0.2); return true;
      case 'sizzle': if (this.rng.next() < 0.3) this.vfx.puff(e.x, 0.3, e.z, { count: 2, color: 0xffb070, size: 0.22, speed: 1.4 }); return true;
      case 'heat': ui?.banner?.('THE FLOOR IS HEATING UP', '#ff7a22', 'keep moving', 1.2); this.camera.shake(0.25); return true;
      case 'pinwarn': ui?.banner?.('PIN INCOMING', '#ffc43a', 'get ready to jump', 0.9); return true;
      case 'flat': ui?.toast?.(e.f, 'FLATTENED!', 'dmg'); return true;
      case 'bell': A.play('bell', { vol: 1 }); ui?.banner?.(`${e.n} MAT${e.n === 1 ? '' : 'S'}!`, '#ffd34a', 'get on one', 0.9); this.camera.shake(0.15); return true;
      case 'claim': ui?.toast?.(e.f, 'MINE!', 'score'); return true;
      case 'bumped': ui?.toast?.(e.f, 'BUMPED OFF', 'dmg'); return true;
      case 'stamped': ui?.toast?.(e.f, 'STAMPED!', 'dmg'); return true;
      case 'miss': ui?.banner?.('NOBODY ON A MAT', '#ffd34a', 'the stamp missed · again!', 1.0); return true;
      case 'it': ui?.banner?.(`${e.f.name} IS IT`, '#9fdcff', 'run!', 1.4); return true;
      case 'frozen': ui?.toast?.(e.f, '❄ FROZEN', 'dmg'); return true;
      case 'thaw': A.play('heal', { vol: 0.7 }); ui?.toast?.(e.by, 'THAWED +1', 'score'); return true;
      case 'swallowed': A.play('gulp', { vol: 0.9 }); ui?.toast?.(e.f, 'SWALLOWED!', 'dmg'); return true;
      case 'botspawn': return true;
    }
    return false;
  }

  resultsData() {
    const m = this.match;
    return { champion: m.champion, team: m.champTeam, result: m.result, mode: this.settings.mode, rows: this.fighters.filter((f) => !f.enemy).map((f) => ({ f, wins: m.wins.get(f), score: m.rules?.score?.get(f) ?? 0, ...f.stats })).sort((a, b) => b.wins - a.wins || b.kos - a.kos) };
  }

  _respawnPoint(f) {
    let best = this.arena.spawns[0], bs = -1;
    for (const s of this.arena.spawns) {
      let md = 1e9;
      for (const o of this.fighters) if (o !== f && o.alive) md = Math.min(md, o.center(new THREE.Vector3()).distanceTo(s));
      if (md > bs) { bs = md; best = s; }
    }
    return best.clone().setY(3.5);
  }

  _dropPowerup() {
    const zones = this.arena.layout.powerupZones;
    const total = zones.reduce((s, z) => s + z.w, 0);
    for (let i = 0; i < 20; i++) {
      let r = this.rng.range(0, total), zone = zones[0];
      for (const zz of zones) { if ((r -= zz.w) <= 0) { zone = zz; break; } }
      const [[x0, x1], [z0, z1]] = zone.rect;
      const x = this.rng.range(x0, x1), z = this.rng.range(z0, z1);
      if (!this.arena.inside(x, z, 1.2)) continue;
      const kind = pickPowerup(this.rng, this._lastPu); this._lastPu = kind;   // Ballistica's distribution
      this.items.spawnPowerup(kind, [x, 11, z]);
      this.log('powerup', { kind });
      return;
    }
  }

  /** ODE spaz world at Ballistica's 8 ms step: stick in, Step(), collide, QuickStep, state out */
  _odeStep(dt) {
    this._odeAcc += dt;
    while (this._odeAcc >= 0.008) {
      this._odeAcc -= 0.008;
      for (const f of this.fighters) if (f.odeOn) f._odeIn();
      this.ode.step();
      for (const f of this.fighters) if (f.odeOn) f._odeOut();
    }
    for (const f of this.fighters) f._odeSync();
    this.items.odeSync();
  }

  _bouncers() {
    for (const b of this.arena.bouncers) {
      const [bx, , bz] = b.pos;
      const launch = (body, isRag) => {
        const t = body.translation(), v = body.linvel();
        const feet = isRag ? t.y - 0.2 : t.y - TUNE.centerY;
        if (Math.hypot(t.x - bx, t.z - bz) < b.radius * 0.95 && feet > 0.55 && feet < 1.15 && v.y < 1) {
          body.setLinvel({ x: v.x * 0.8, y: b.power, z: v.z * 0.8 }, true);
          return true;
        }
        return false;
      };
      for (const f of this.fighters) {
        let hit = false;
        if (f.odeI !== undefined && f.alive) { hit = launch(f.body, false); if (hit && f.state === 'normal') { f.anim.jumped(); f.airT = 1; } }
        else if (f.state === 'normal') { hit = launch(f.body, false); if (hit) { f.anim.jumped(); f.airT = 1; } }
        else if (f.state === 'ko') { hit = launch(f.ragdoll.bodies.spine, true); if (hit) f.ragdoll.applyImpulseAll({ x: 0, y: b.power * 0.7, z: 0 }); }
        if (hit) { this.arena.kickBouncer(b, 0.3); this.audio.play('bounce_pad', { pos: { x: bx, y: 1, z: bz } }); this.vfx.puff(bx, 1.0, bz, { count: 6, color: 0xf7f0e0, size: 0.2, speed: 2, flat: true }); this.log('bounce', { who: f.name }); }
      }
      for (const it of this.items.list) if (!it.heldBy && launch(it.body, true)) { this.arena.kickBouncer(b, 0.2); this.audio.play('bounce_pad', { pos: { x: bx, y: 1, z: bz }, vol: 0.6 }); }
    }
  }

  // ------------------------------------------------------------------ frame
  _raf(now) {
    requestAnimationFrame((t) => this._raf(t));
    const real = Math.min(0.1, (now - this._last) / 1000);
    this._last = now;
    if (this.manual) return;
    this.frame(real);
  }

  frame(real, draw = true) {
    const t0 = performance.now();
    this.clock = (this.clock || 0) + real;      // wall/real time (audio scheduling + recordings), unaffected by slow-mo
    this.perf.frames.push(real * 1000); if (this.perf.frames.length > 600) this.perf.frames.shift();
    this.ui?.update?.(real);
    this.stage.flash = Math.max(0, (this.stage.flash || 0) - real * 6);
    if (this.paused) { if (draw) this.render(real); return; }
    let dt = real * this.timeScale;
    if (this.hitStopT > 0) { this.hitStopT -= real; dt *= 0.05; }
    this._acc = (this._acc || 0) + dt;
    let n = 0;
    while (this._acc >= FIXED_DT && n < 12) { this.simStep(FIXED_DT); this._acc -= FIXED_DT; n++; }
    const t1 = performance.now();
    this.perf.sim.push(t1 - t0); if (this.perf.sim.length > 600) this.perf.sim.shift();
    for (const f of this.fighters) f.update(dt);
    this.items.update();
    this.kiln?.update(this.time);
    this.modeWorld?.update(dt);
    this.traits.update();
    this.sigs.update(dt, this); this.emotes.update(dt, this);
    this.vfx.update(dt);
    this.arena.update(dt, this.time);
    const pts = this.fighters.filter((f) => f.alive).map((f) => f.center(new THREE.Vector3()));
    this.camera.update(real, pts);
    this.stage.updateKey(this.camera.target.clone().setY(0));
    if (draw) this.render(real);
    this.perf.render.push(performance.now() - t1); if (this.perf.render.length > 600) this.perf.render.shift();
  }

  render(real) {
    this.stage.finish.uniforms.uGain.value.setScalar(1 + this.stage.flash * 0.35);
    clayGlobals.uBoilAmp.value = this.settings.boil ? 0.0012 : 0;
    this.stage.render(real, this.time, this.settings.boil ? 12 : 0);
  }

  setStopMotion(fps) {
    this.settings.stopMotion = fps;
    this.vfx.stepFps = fps;
    for (const f of this.fighters) f.anim.stepFps = fps;
  }
}

function hexCss(c) { return '#' + c.toString(16).padStart(6, '0'); }

function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
