// Game orchestrator: fixed-step simulation (120 Hz), render at display rate, match/round flow.
import { Sky } from './sky.js';
import { SkyFx } from './skyFx.js';
import { Slapstick, WOBBLE } from './slapstick.js';
import { Steps, open } from './steps.js';
import { botLevel } from './options.js';
import { warm, Warmer, calibrate } from '../render/warm.js';
import { things, sweep } from '../render/sweep.js';
import { FLOOR } from './floor.js';
import { pickPowerup } from './powerups.js';
import { KilnJars } from './kiln.js';
import * as THREE from 'three';
import * as GEO from '../render/geo.js';
import { solid, liteChoice, markSlow } from '../render/lite.js';
import { AutoLevel, levelAt, lastLevel, levelOf } from '../render/levels.js';
import { LITE } from '../render/lite.js';
import { Stage } from '../render/stage.js';
import { Album } from './album.js';
import { Training, TrainingRules } from './training.js';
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
import { sides, STAND, SLOW } from './modeCatalog.js';
import { ModeWorld } from './modeWorld.js';
import { BOSSES } from './road.js';
import { RoadBook } from './roadBook.js';
import { Workshop } from './workshop.js';
import { Belt, TOUR, passBelt, wearerOf } from './belt.js';
import { Belly } from './belly.js';
import { BeltMesh } from './beltMesh.js';
import { CHARACTERS } from './assets.js';
import { partOf, PARTS } from './mix.js';
import { TWISTS, TWIST, Pick, picker, deal, applyTwist, swapMoves } from './twists.js';
import { MINIS, STARS, MATCH, shuffle, cards as nextCards, champion, stageOf, isMini } from './minis.js';
import { MiniBook } from './miniBook.js';
import { Hype, HYPE, CrownMesh } from './hype.js';
import { ColossusFx } from './colossusFx.js';
import { Ghosts } from './ghosts.js';
import { Ledges } from './ledge.js';
import { Climbs } from './climb.js';
import { Weapons } from './weapons.js';
import { Marks } from '../render/marks.js';
import { WeaponsFx } from './weaponsFx.js';
import { Cards, dealHand } from './cards.js';
import { CardsFx } from './cardsFx.js';
import { Kits } from './kits.js';
import { KitsFx } from './kitsFx.js';
import { Stunts } from './stunts.js';
import { StuntsFx } from './stuntsFx.js';
import { FeelFx } from './feelFx.js';
import { FEEL } from './feel.js';
import { Moments } from './moments.js';
import { MomentsFx } from './momentsFx.js';
import { Replay, REPLAY } from './replay.js';

export const BOSS_COLOR = 0xe0559a;      // the giant's own clay on the Giant Road: a colour no player has
export const PLAYER_COLORS = [0xff4a3d, 0x3d8bff, 0x4ad15a, 0xffc22e];

function loadFeel() { try { const v = JSON.parse(localStorage.getItem('mayhem.feel') || '{}'); return typeof v === 'object' && v ? { ...(['auto', 'high', 'medium', 'light', 'low'].includes(v.graphics) ? { graphics: v.graphics } : {}), ...(v.shake != null ? { shake: +v.shake } : {}), ...(v.twists != null ? { twists: !!v.twists } : {}), ...(v.replays != null ? { replays: !!v.replays } : {}), ...(v.announcer != null ? { announcer: !!v.announcer } : {}), ...(v.rumble != null ? { rumble: !!v.rumble } : {}) } : {}; } catch { return {}; } }

export class Game {
  static MINIS = MINIS;
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = opts;
    this.settings = { graphics: 'auto', stopMotion: 24, boil: true, mode: 'elimination', boss: 0, lives: 2, roundsToWin: 2, roundTime: 120, botSkill: 0.6, fistsOnly: false, preset: 'studio', shake: 1, rumble: true, twists: true, slow: false, cards: true, moments: true, kits: true, replays: true, ...loadFeel(), ...opts.settings, ...(opts.graphics ? { graphics: opts.graphics } : {}) };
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
    this.album = new Album(); this.road = new RoadBook(); this.album.road = this.road; this.workshop = new Workshop(this.album, this.road);
    this.minis = new MiniBook(); this.album.book = this.workshop.book = this.minis; this.practice = false; this.belly = new Belly(); this.belt = new Belt(); this.belt.open = (c) => this.workshop.open(c); this.workshop.belt = this.belt; this.beltMesh = new BeltMesh(); this.couch = null;      // couch: who wears it among the people on this screen
  }

  /** before: what the first picture will show (the title), done while the loading bar is still there */
  async init(onProgress, before = null) {
    await initPhysics();
    if (this.settings.ode) {      // ?ode=1: fighters on Ballistica's spaz body in ODE (public/ode/ode.wasm)
      const res = await fetch(`${import.meta.env?.BASE_URL ?? '/'}ode/ode.wasm`);
      this._odeWorld = await loadOdeSpaz(await res.arrayBuffer());
    }
    this.stage = new Stage(this.canvas, { level: this._firstLevel(), keep: this.opts.keep }); this.setGraphics(this.settings.graphics, false);
    this.stage.applyPreset(this.settings.preset);
    this.scene = this.stage.scene;
    this.assets = await new Assets().load(onProgress, this.opts.quick ? this._firstCast() : null);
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
    this.sky = new Sky(this); this.skyFx = new SkyFx(this); this.hype = new Hype(); this.crown = new CrownMesh(this.scene); this.ghosts = new Ghosts(this.scene); this.ledges = new Ledges(this); this.climbs = new Climbs(this); this.replay = new Replay(this); this.arms = new Weapons(this); this.armsFx = new WeaponsFx(this); this.kits = new Kits(this); this.kitsFx = new KitsFx(this); this.cards = new Cards(this); this.cardsFx = new CardsFx(this); this.stunts = new Stunts(this); this.slap = new Slapstick(this); this.steps = new Steps(); this.stuntsFx = new StuntsFx(this); this.feelFx = new FeelFx(this); this.moments = new Moments(this); this.momentsFx = new MomentsFx(this);
    this._tapReplay();
    this.audio.listener = this.camera;
    this.stage.setShadowBounds(13);
    this._last = performance.now();
    before?.(); await this.warm(); if (before && this.auto && !this._known()) await this._measure(); this._last = performance.now();
    if (!this.opts.noLoop) requestAnimationFrame((t) => this._raf(t));
    return this;
  }

  /** who has to be here before the first fight can start: you, whoever has the belt, and a few more */
  _firstCast() { const s = this.net?._slot(), me = s ? s.mix || Object.keys(CHARACTERS)[s.char] : 'titan', L = new Set([me, this.belt.rival.key].flatMap((k) => PARTS.map((p) => partOf(k, p)))); for (const k of ['titan', 'croco', 'robot', 'relampago']) if (L.size < 4) L.add(k); return [...L]; }
  /** the shaders of the first picture now, all the others behind the title (render/warm.js). all: every one now (the measuring scripts) */
  async warm(all = false) {
    if (!this._warmer) { if (this.match) this.frame(1 / 60, false); await warm(this.stage); this._warmer = new Warmer(this.stage, this.assets.character(this.assets.here[0])); }
    if (all) for (let i = 0; i < 2000 && this._warmer.left; i++) { this._warmer.step(8); this.stage.render(0, 0); if (i % 8 === 7) await new Promise((ok) => setTimeout(ok, 10)); }
  }
  /** this device found its level another day */
  _known() { try { return localStorage.getItem(LITE.on ? 'mayhem.level3.light' : 'mayhem.level3') !== null; } catch { return false; } }
  _keep(l) { try { localStorage.setItem(LITE.on ? 'mayhem.level3.light' : 'mayhem.level3', l); } catch { /* private mode */ } }
  /** the first level for this device, measured (render/warm.js). A computer that cannot hold even the plain full picture starts again, once, with the light one */
  async _measure() {
    try {
      const { level, ms } = await calibrate(this.stage, this.stage.level, lastLevel()); this.gpu = { level, ms: +ms.toFixed(1) }; this._keep(level); this.auto = new AutoLevel(level); if (level === lastLevel() && ms > 30) this.auto.half = true;
      if (!LITE.on && level >= 3 && ms > 14 && liteChoice.get() === 'auto' && !/[?&]lite=/.test(location.search) && !sessionStorage.getItem('mayhem.again')) { sessionStorage.setItem('mayhem.again', '1'); markSlow(); location.reload(); await new Promise(() => {}); }
    } catch (e) { console.warn('measure: ' + e.message); }
  }
  /** a moment when a hiccup hurts nobody: not in the middle of somebody's fight */
  calm(hurry) { return new Promise((ok) => { const look = () => (hurry() || !(this.match?.state === 'fight' && !this.attract) ? ok() : setTimeout(look, 250)); setTimeout(look, 30); }); }

  _buildWorld(mapId = 'gran') {
    if (this.phys) { const L = things(this.scene); if (this._left) for (const t of this._left) L.add(t); this._left = L; }
    this.beltMesh.take();
    this.colo?.dispose(); this.colo = null; this.modeWorld?.clear(); this.modeWorld = null; this.replay?.clear(); this.ghosts?.clear(); this.ledges?.clear();
    if (this.phys) {
      for (const f of this.fighters) f.dispose();
      this.items?.clear();
      this.scene.remove(this.arena.root); this.arena.slabs?.dispose(); this.arena.venue?.dispose(); this.arena.bits?.dispose();
      this.vfx?.clear();
    }
    clearCraters();   // a fresh lump of arena clay
    this.phys = new PhysicsWorld();
    this.arena = new Arena(this.assets, this.phys, this.scene, new RNG(7), mapId); this.arena.game = this;
    this.stage.applyPreset(this.arena.world.preset || this.settings.preset);   // each world brings its own sky and light
    this.stage.setGrade(this.arena.world.grade); this.stage.renderer.shadowMap.needsUpdate = true;      // (the light picture draws shadows every second time: never the last arena's)
    if (this._odeWorld) {
      this.ode = this._odeWorld;
      this.ode.reset();
      buildOdeArena(this.ode, this.arena.layout, this.arena.shape); this.arena.slabs?.buildOde(this.ode);
      this._odeAcc = 0;
    }
    // particles are cosmetic: their own seeded generator, so how many sparks a hit throws never changes a round
    if (!this.vfx) this.vfx = new VFX(this.scene, new RNG(((this.opts.seed ?? 1234) ^ 0x2c1b3c6d) >>> 0), { stepFps: this.settings.stopMotion }); this.vfx.marks ||= new Marks(this.scene, this.vfx.rng); this.vfx.marks.inside = (x, z) => this.arena.inside(x, z, 0.25); this.vfx.marks.clear();
    this.items = new Items(this);
    this.kiln?.dispose(); this.kiln = new KilnJars(this);   // our side surprise boxes (kiln.js)
    this.fighters = [];
    this.bots.clear();
    if (this.camera) { this.camera.arena = this.arena; this._cameraBounds(); }
  }
  /** the one person at this screen: the camera stays near him, so that faces and fists can be seen on a small screen. null: nobody, or several */
  get lone() { if (this.attract || this.training || this.match?.rules?.coop || this.colo) return this.mini && !this.attract && this.colo?.R?.phase !== 'aim' ? this._me() : null; return this._me(); }
  _me() { let me = null; for (const f of this.fighters) { if (f.isBot || f.enemy) continue; if (this.net?.on && f.slot !== this.net.me) continue; if (me) return null; me = f; } return me; }
  /** looks only: everybody else counts as far as `view` metres from me; whoever is farther has a face at the edge of the screen (ui.js _far).
   *  A fight shows the whole fight (11.5 m) and never less than a good piece of floor round me (w), however close they stand */
  _near(pts) {
    const me = this.lone, C = this.camera, st = this.match?.state, on = me && me.alive && (st === 'fight' || st === 'intro') && !me.colossus; C.near = !!on; C.head = this.attract || this.training ? 0 : 0.055; if (!on) return pts;
    const c = me.center(new THREE.Vector3()), r = this.mini ? this.mini.view ?? 4.5 : 11.5, w = this.mini ? 0 : 3.4, out = [c, new THREE.Vector3(c.x, c.y - 0.5, c.z + 1.3)]; C.nearR = this.mini ? 1.75 : 2; if (w) out.push(new THREE.Vector3(c.x - w, c.y, c.z), new THREE.Vector3(c.x + w, c.y, c.z)); for (const p of pts) { const x = p.x - c.x, z = p.z - c.z, d = Math.hypot(x, z), k = d > r ? r / d : 1; out.push(new THREE.Vector3(c.x + x * k, k < 1 ? c.y + (p.y - c.y) * k : p.y, c.z + z * k * (k < 1 ? 0.75 : 1))); } return out;
  }
  /** the camera's area of interest grows with the map (the main arena keeps its hand-set box) */
  _cameraBounds() {
    const side = !!this.arena.layout.side; this.camera.height = side ? 6.4 : 15.5; this.camera.back = side ? 23 : 17.5; if (side) { this.camera.aoiRadius = 3; this.camera.bounds = { x: [-16, 16], y: [-3.4, 12.5], z: [-0.5, 0.5] }; return; }      // SKY FIGHT is seen from the side
    if (this.arena.mapId === 'gran') { this.camera.aoiRadius = 3.4; this.camera.bounds = { x: [-20, 20], y: [-3, 8], z: [-10, 10] }; return; }
    this.camera.aoiRadius = this.arena.slabs ? 2.9 : 3.4; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const L of this.arena.lands) { x0 = Math.min(x0, L.cx - L.a); x1 = Math.max(x1, L.cx + L.a); z0 = Math.min(z0, L.cz - L.b); z1 = Math.max(z1, L.cz + L.b); }
    this.camera.bounds = { x: [x0 - 3, x1 + 3], y: [-3, 8], z: [z0 - 2.5, z1 + 2.5] };
  }

  /** 'auto' starts from what this device settled on last time (phones: light, computers: high) and follows the frame times */
  _firstLevel() { const S = this.settings; if (S.graphics !== 'auto') return levelOf(S.graphics); let v = null; try { v = localStorage.getItem(LITE.on ? 'mayhem.level3.light' : 'mayhem.level3'); } catch { /* private mode */ } return v !== null && levelAt(+v) ? +v : LITE.on ? ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ? 2 : 1) : 0; }
  setGraphics(name, save = true) { this.settings.graphics = name; const l = this._firstLevel(); this.auto = name === 'auto' ? new AutoLevel(l) : null; if (l !== this.stage.level) this.stage.setLevel(l); if (save) this.saveFeel(); }
  _watch(ms) { const l = this.auto?.feed(ms / 1000); if (l == null) return; this.stage.setLevel(l); this.log('graphics', { level: levelAt(l).name }); this._keep(l); }

  later(sec, fn) { this.timers.push({ t: this.time + sec, fn }); }
  hitStop(s) { this.hitStopT = Math.max(this.hitStopT, s); }
  /** brief controller vibration for one fighter's device (gamepad dual-rumble, or the phone on touch); off in settings */
  rumble(f, strength, ms = 90) {
    if (!this.settings.rumble || !f || strength <= 0.02) return;
    let dev = this.devices.get(f) || ''; const s = Math.min(1, strength); if (dev.startsWith('net') || dev === 'all') { if (this.net?.on && +dev[3] !== this.net.me) return; dev = this.input.touch.active ? 'touch' : 'gp0'; }
    try {
      if (dev.startsWith('gp')) navigator.getGamepads?.()[+dev.slice(2)]?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: s, weakMagnitude: Math.min(1, s * 1.3) });
      else if (dev === 'touch') navigator.vibrate?.(Math.round(ms * s));
    } catch { /* vibration is best-effort */ }
  }
  saveFeel() { try { localStorage.setItem('mayhem.feel', JSON.stringify({ graphics: this.settings.graphics, shake: this.settings.shake, rumble: this.settings.rumble, twists: this.settings.twists, replays: this.settings.replays, announcer: this.settings.announcer })); } catch { /* private mode */ } }
  log(type, data = {}) { this.training?.see(type, data); this.events.push({ t: +this.time.toFixed(3), type, ...data }); if (this.events.length > 4000) this.events.shift(); }

  // ------------------------------------------------------------------ match setup
  /** players: [{ name, charKey, palette, color, device | null, isBot, skill }] */
  startMatch(players, { attract = false, carry = null, training = false, title = false, two = null } = {}) {
    this.training?.dispose(); this.training = training ? new Training(this) : null;
    if (this.settings.party && !training) { if (!isMini(this.settings.mini)) this.newParty(); this.settings.mode = MINIS[this.settings.mini].mode; } else this.settings.mini = null;
    const mini = MINIS[this.settings.mini] || null; this.mini = mini;
    const mode = MODES[this.settings.mode] && !training ? this.settings.mode : 'elimination', kind = MODES[mode].kind;
    const B = kind === 'boss' ? BOSSES[this.settings.boss] || BOSSES[0] : null; if (B) players = [...players.filter((p) => !p.boss).slice(0, 4), { name: CHARACTERS[B.char].name, charKey: B.char, palette: CHARACTERS[B.char].palettes[0], pal: 0, color: BOSS_COLOR, isBot: true, boss: true, skill: B.skill }];
    const maps = MODES[mode].maps; this.opt = !mini && !training && !B ? this.settings.opt || null : null; this._buildWorld(mini ? this.forceStage || stageOf(this.settings.mini, carry?.round || 0) : B ? B.map : maps ? this.forceStage || (maps.includes(this.opt?.arena) && this.opt.arena) || (open(this.settings, 'arenas') ? maps[((carry?.round || 0) + (this.settings.tour || 0)) % maps.length] : maps[0]) : MODES[mode].map);      // a new world every round
    if (this.arena.slabs) this.arena.slabs.F.frozen = this.settings.solid !== false;      // the floor stays where it is (mizan can ask for the old one)
    if (this.arena.slabs) Object.assign(this.arena.slabs.F.o, B ? { back: 10 } : MODES[mode].back ? { back: MODES[mode].back } : {});
    this.timers = [];
    this.timeScale = 1;
    this.attract = attract;
    const duo = mode === 'teambrawl' ? sides(players, this.settings.apart) : null;
    this.fighters = players.map((p, i) => {
      const team = duo ? duo[i] : kind === 'team' ? i % 2 : kind === 'coop' ? 0 : B ? (p.boss ? 1 : 0) : undefined;   // two teams alternate by slot (blue, red)
      const f = new Fighter(this, { id: i, slot: i, name: p.name, charKey: p.charKey, palette: p.palette, color: team !== undefined && kind === 'team' ? TEAM_COLORS[team] : p.color ?? PLAYER_COLORS[i], isBot: p.isBot });
      f.team = team; f.boss = !!p.boss;
      if (p.isBot) { const b = new Bot(f, this, p.skill ?? botLevel(this.settings)?.skill ?? this.settings.botSkill, this.bots.size), V = botLevel(this.settings), own = p.skill !== undefined; b.easy = p.easy ?? (V && !own ? V.easy : 0); b.sharp = p.sharp ?? (V && !own ? V.sharp : 0); f.grit = p.grit ?? (V && !own ? V.grit : null) ?? null; this.bots.set(f, b); }
      else this.devices.set(f, p.device);
      return f;
    });
    // carry: what a party keeps from one mini game to the next (stars, round number, totals for the awards)
    this.match = { round: carry?.round || 0, wins: new Map(this.fighters.map((f) => [f, carry?.wins.get(f.slot) || 0])), tot: carry?.tot || new Map(), lastKos: carry?.lastKos || new Map(), lastPicker: carry?.lastPicker ?? -1, lastTwist: carry?.lastTwist || null, played: carry?.played || [], hand: carry?.hand || new Map(), state: 'intro', t: 0, puT: 6, players, title: carry ? carry.title : title, two: (carry?.two ?? two) || null, duo: !!duo && players.filter((p, i) => !p.isBot && duo[i] === 0).length === 2 }; { const i = players.findIndex((p) => p.belt !== undefined); if (i >= 0) { this.match.belt = { seat: i, n: players[i].belt }; this.beltMesh.put(this.fighters[i], players[i].belt); } }
    this.mode = 'match';
    if (!carry) this.hype.newMatch();
    if (!attract) this.ui?.buildHUD?.(players);          // before the round: its banner lives in the HUD
    this.startRound();
  }

  startRound() {
    this.kiln?.clear();
    const m = this.match;
    m.round++;
    m.state = 'intro'; m.t = 0; m.introT = this.attract ? 0.5 : this.mini ? (m.round === 1 ? MATCH.first : MATCH.card) : this.settings.mode === 'giantroad' ? 3.4 : 2.6; if (this.mini && m.played.at(-1) !== this.settings.mini) m.played = [...m.played, this.settings.mini]; m.roundT = 0; m.puT = 7; m.winner = null; m.endT = 0;
    this.items.clear(); this.arena.slabs?.reset(); this.arena.venue?.reset();
    this.traits.reset(); this.sigs.clear(); this.emotes.clear(); this.ledges.clear(); this.climbs.clear(); this.ghosts.clear(); this.replay.clear(); this.arms.reset(); this.armsFx.clear(); this.stunts.reset(); this.slap.reset(); this.kits.reset(); this.kitsFx.clear(); this.moments.reset(); this.momentsFx.clear(); this.cardsFx.clear(); this.feelFx.clear(); this.hype.newRound(); this.lastKO = null;
    this.vfx.clear();
    this.audio.stopAll();
    this.timeScale = 1; this.camera.focus = null;
    // co-op bots of the last round go (their ODE spazzes stay allocated until the next match rebuilds the world)
    for (const f of this.fighters.filter((x) => x.enemy)) { f.dispose(); this.bots.delete(f); }
    this.fighters = this.fighters.filter((x) => !x.enemy);
    this.colo?.dispose(); this.colo = null;
    this.modeWorld?.clear();
    this.modeWorld = new ModeWorld(this);
    this.settings.mercy = this.settings.mode === 'giantroad' && !this.net?.on ? this.road.mercy(this.settings.boss) : 0;      // (online both must have the same giant)
    m.rules = this.training ? new TrainingRules(this.fighters, this.rng) : makeRules(this.settings.mode, this.fighters, this.rng, this.settings);
    m.rules.L = this.arena.layout.points || {};      // the map's mode points (spawnFor reads them before setup)
    this._hill(m.rules.key === 'koth');
    if (!this.training) for (const d of this.arena.layout.dynamic) (d.type === 'crate' ? this.items.spawnCrate(d.pos, d.rot) : this.items.spawnBarrel(d.pos, d.rot)); for (const p of m.rules.kegs || []) this.items.spawnBarrel(p);
    m.rules.setup(this.modeWorld); if (m.rules.clayRules) this.colo = new ColossusFx(this, m.rules);
    const spawns = [...this.arena.spawns];
    this.fighters.forEach((f, i) => {
      f.lives = m.rules.lives ?? this.settings.lives;
      f.celebrate = false;
      f.stats = { kos: 0, falls: 0, damage: 0, punches: 0, bombs: 0, throws: 0, taken: 0, ghost: 0, taunts: 0, sigs: 0, selfs: 0, saves: 0, yanks: 0, arms: 0, armHits: 0, lumps: 0, chips: 0, giants: 0, teeth: 0, wishes: 0, fed: 0, chomps: 0, toppled: 0 }; f.borrowMove(null); f.outT = 0;
      const sp = m.rules.spawnFor(f), p = m.rules.start ? m.rules.start(f, spawns).clone() : sp ? new THREE.Vector3(sp.x, 0, sp.z) : spawns[(i + (m.rules.clayRules ? m.round - 1 : 0)) % spawns.length];      // COLOSSUS: the corners go round, one place a round
      f.spawn(p, Math.atan2(-p.x, -p.z));
      m.rules.onSpawned?.(f);
    });
    if (this.attract && this.cards.on) m.hand = new Map(this.fighters.map((f) => [f.slot, dealHand(this.rng, [], 2, this.cards.has)])); this.cards.reset();
    this.camera.update(0, this._near(this.fighters.map((f) => f.center())), { snap: true });
    this.log('round_start', { round: m.round });
    m.twist = null; m.sudden = false; m.tw = {}; m.pick = null; if (this.training) { m.introT = 0.6; this.training.begin(); }
    if (!this.attract && this.cards.on) this._draft();
    else if (!this.attract && !this.mini && !MODES[this.settings.mode].plain && this.settings.twists && open(this.settings, 'cards') && m.round > 1 && !m.rules.coop && !m.rules.clayRules) {
      const who = picker(this.fighters, m.wins, m.lastPicker, (f) => m.lastKos.get(f.slot) || 0), cards = who ? deal(m.rules, this.rng, m.lastTwist, TWIST.cards, { arms: this.arms.on, venue: !!this.arena.venue && this.arena.mapId !== 'ring' }) : [];
      if (cards.length > 1) { m.pick = new Pick(who, cards, this.rng, who.isBot); this.ui?.twistPick?.(m.pick); }
    }
    if (!m.pick) this.ui?.roundIntro?.(m.round);
    if (!this.attract) this.audio.play('round_start', { vol: 0.9 });
    this.audio.play('ambience_crowd', { loopFor: 'amb_crowd', vol: this.attract ? 0.6 : 1 });
    this.audio.play('ambience_wind', { loopFor: 'amb_wind', vol: this.arena.slabs?.feel.wind ?? 1 });
  }

  onEliminated(f, credit, cause, selfKill = false) {
    this.log('eliminated', { who: f.name, by: credit?.name, cause, how: credit ? f.lastHow : undefined, lives: f.lives, self: selfKill || undefined });
    const rules = this.match?.rules;
    if (rules && this.match.state === 'fight') {
      rules.onDied(f, credit || (selfKill ? f : null));
      if (rules.respawnTime) f.respawnT = rules.backIn?.(f) ?? rules.respawnTime;
      this._modeEvents();
    }
    this.ui?.feed?.(f, credit, cause);
    this._story(f, credit === f ? null : credit, selfKill);
    this.camera.punch(0.08);
    if (!this.attract) this.audio.play('crowd_cheer', { vol: credit ? 0.9 : 0.6 });
    const alive = this.fighters.filter((x) => x.lives > 0 || x.alive);
    if (alive.length <= 1 && this.match.state === 'fight' && !rules?.respawns && !this.training) {
      // final elimination: slow-motion beat on the last fall
      this.timeScale = 0.3;
      this.later(0.45, () => { this.timeScale = 1; });
    }
  }

  /** hype.js reads the knock-out: one headline, the crown, and the prize for knocking it off */
  _story(f, by, self) {
    if (this.attract || this.training || this.match?.state !== 'fight' || f.enemy || by?.enemy) return;
    if (self) f.stats.selfs++;
    if (by) this.lastKO = { v: f, by, hitT: f.lastHitT, t: this.time };
    if (this.colo) return;                                      // COLOSSUS tells its own story (colossusFx.js)
    const H = this.hype, r = H.ko({ slot: f.slot }, by && { slot: by.slot, hp: by.alive ? by.hp : 0, ghost: !!by.ghost }, this.time, { self, how: f.lastHow });
    if (r.crownFell && by) {
      by.sig.cd = 0; if (by.alive) by.hp = Math.min(TUNE.hp, by.hp + HYPE.heal);
      const p = f.lastPos; this.vfx.confetti(p, 26); this.audio.play('bell', { vol: 0.8 });
    }
    if (r.crowned) this.audio.play('powerup_pickup', { vol: 0.9, pitch: 0.8 });
    if (r.head) { this.log('hype', { key: r.head.key, who: (by || f).name }); this.say(r.head, by || f); }
    const left = this.fighters.filter((x) => !x.enemy && (x.lives > 0 || x.alive)), m0 = this.match.rules?.kind;
    if (STAND.has(this.settings.mode) && m0 !== 'team' && this.fighters.length > 2 && left.length === 2 && !H.finalTwo) { H.finalTwo = true; this.later(1.5, () => { if (this.match?.state === 'fight') this.say({ p: 1, key: 'final', text: 'FINAL TWO!', sub: left.map((x) => x.def.name).join(' vs ') }, null); }); }
  }
  say(head, f) { if (!this.attract) this.ui?.hype?.(head, f); }
  /** keep the clay and the noises for the replay (replay.js) */
  _tapReplay() {
    const R = this.replay, V = this.vfx, A = this.audio, emit = V.emit.bind(V), play = A.play.bind(A), keep = new Set(['punch_hit', 'punch_hit_heavy', 'explosion', 'body_impact', 'crate_break', 'splat', 'knockout']);
    const on = () => !R.playing && !this.attract && this.settings.replays && this.match;
    V.emit = (type, o) => { if (on()) R.fx.push([this.time, type, o]); emit(type, o); };
    A.play = (ev, o) => { if (keep.has(ev) && on()) R.sfx.push([this.time, ev, { vol: o?.vol, pitch: o?.pitch }]); return play(ev, o); };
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
      else if (m.rules) inp = m.rules.mask({ ...inp }, f);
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
        if (f.respawnT <= 0) { const sp = m.rules.spawnFor(f); f.spawn(sp ? new THREE.Vector3(sp.x, sp.y ?? 3.5, sp.z) : this._respawnPoint(f), sp ? sp.yaw ?? Math.atan2(-sp.x, -sp.z) : 0); m.rules.onSpawned?.(f); }
      }
    }
    if (m.twist && m.state === 'fight') applyTwist(m.twist, m.tw, this.fighters, dt, { rng: this.rng, rain: () => this._meteor() });
    // a knock-out round that drags on: every hit counts double, for everyone, and nobody comes back any more
    if (m.state === 'fight' && !this.attract && STAND.has(this.settings.mode) && this.fighters.length > 2) {
      if (!m.sudden && m.t > (this.mini?.sudden ?? TWIST.sudden) + (this.mini ? m.introT : 0)) { m.sudden = true; this.log('sudden', {}); this.arena.slabs?.F.quake(0, 0, 99, null); this.arena.venue?.sudden(this); this.audio.play('bell', { vol: 1 }); this.camera.shake(0.4); this.say({ p: 9, key: 'sudden', text: 'SUDDEN DEATH!', sub: this.arena.venue?.id === 'ring' ? 'the ropes are down!' : 'every hit counts double' }, null); this.ui?.twistOn?.(TWISTS.sudden, true); }
      if (m.sudden) applyTwist('sudden', m.tw, this.fighters, dt, {});
    }
    this.training?.step(dt);
    this.arena.slabs?.step(dt, this); this.arena.venue?.step(dt, this);
    this.ledges.step(dt, this); this.climbs.step(dt, this);
    this.ghosts.step(dt, this, (f) => this.input.read(this.devices.get(f) || ''));
    this.items.step(dt);
    if (this.mini || open(this.settings, 'moments')) this.kiln?.step(dt);
    this._bouncers();
    this.arena.ropes?.step(dt, this);
    this.arena.clay?.step(dt, this);
    if (m.rules?.clayRules) this.modeWorld.crowd(dt); else if (!this.mini && !this.plain) this.traits.step(dt, this);
    this.sky.step(dt); this.sigs.step(dt, this); this.arms.step(dt); this.kits.step(dt); this.cards.step(dt); this.slap.step(dt); this.stunts.step(dt); this.moments.step(dt);
    if (this.ode) this._odeStep(dt);
    this.phys.step();
    // match flow
    if (m.pick?.draft) { if (m.pick.step(dt, (f) => this.input.read(this.devices.get(f) || ''))) this._drafted(m.pick); }      // everybody is choosing a card (cards.js)
    else if (m.pick) {                                       // the last player is choosing the twist: the round waits
      const P = m.pick, key = P.step(dt, P.bot ? {} : this.input.read(this.devices.get(P.who) || ''));
      if (key && P.game) { m.lastPicker = P.who.slot; m.pick = null; this.log('picked', { who: P.who.name, key }); this._nextParty(key); return; } if (key) { m.pick = null; this._twist(key, P.who); }
    } else m.t += dt;
    if (m.state === 'intro' && this.mini && !m.pick && !this.attract) this._ready(m);
    if (m.state === 'intro' && m.t > m.introT) { m.state = 'fight'; this.ui?.fight?.(); this.log('fight'); }
    else if (m.state === 'fight') {
      m.roundT += dt;
      m.puT -= dt;
      if (m.puT <= 0) { m.puT = FEEL.box.every / (this.opt?.boxes || 1); if (!this.settings.fistsOnly && this.opt?.boxes !== 0 && m.rules.powerups && (!this.mini || this.mini.items)) { if (this.slap.on) this._boxes(); else this._dropPowerup(); }; }   // fists-only rule: no power-ups   // DEFAULT_POWERUP_INTERVAL = 8 s
      const res = m.rules.step(dt, { timeUp: !m.rules.coop && m.roundT > (this.mini?.time ?? this.settings.roundTime), inHill: (f) => this._inHill(f), dropBomb: (d) => this.later(d, () => this._meteor()) });
      this._modeEvents();
      if (res) this._endRound(res.winner, res);
    } else if (m.state === 'roundEnd' && !m.pick) {
      m.endT -= dt;
      if (m.endT <= 0) {
        let champ = this.mini ? champion(m.wins, this.settings.roundsToWin) : [...m.wins].find(([, w]) => w >= this.settings.roundsToWin);
        if (m.result?.coop && !this.attract) champ = [m.result.winner, 0];   // co-op: one game, then the results
        if (m.result?.team !== undefined && champ && !this.mini) m.champTeam = m.result.team;
        if (champ && !this.attract) { m.state = 'results'; m.champion = champ[0]; this._count(m.result || {}, champ[0], true); this.ui?.results?.(this.resultsData()); if (champ[0]) { this.audio.play('match_win'); this.vfx.confetti(champ[0].center(), 120); } this.log('match_end', { champion: champ[0]?.name ?? null, coop: m.result?.coop, won: m.result?.won, score: m.result?.score }); }
        else if (this.mini && !this.attract) this._pickGame();
        else if (MODES[this.settings.mode].maps && !this.attract) this._nextParty();
        else { if (this.attract && champ) for (const k of m.wins.keys()) m.wins.set(k, 0); this.startRound(); }
      }
    }
  }

  /** the card before a game: whoever has read it presses PUNCH or JUMP; when all the people have, it starts at once */
  _ready(m) {
    m.set ||= new Map(); let n = 0, all = 0; for (const f of this.fighters) { const d = this.devices.get(f); if (f.isBot || !d) continue; n++; const i = this.input.read(d) || {}, on = !!(i.punch || i.jump), was = m.set.get(f); if (was === 'yes') { all++; continue; } if (!on) m.set.set(f, 'up'); else if (was === 'up') { m.set.set(f, 'yes'); all++; this.ui?.isSet?.(f); } }
    if (n && all === n && m.t > MATCH.soon) m.introT = Math.min(m.introT, m.t + MATCH.go);
  }

  /** the maps a mode goes round, one a round */
  modeKeys() { return Object.keys(MODES); }
  modeMaps(k) { return MODES[k].maps || [MODES[k].map]; }
  /** a new match: the games in a new order every time (which order is not part of the simulation; online it is sent). first: what it starts with */
  newParty(first = null) { this.party = shuffle(Math.random, first); this.settings.party = true; this.settings.mini = this.party[0]; this.settings.mode = MINIS[this.party[0]].mode; return this.party; }
  /** between two games: whoever is last picks the next one from three cards. Nobody is last yet: the next one on the list */
  _pickGame() {
    const m = this.match, L = nextCards(this.party || [], m.played, m.players.length), who = picker(this.fighters.filter((f) => !f.enemy), m.wins, m.lastPicker, (f) => m.lastKos.get(f.slot) || 0);
    if (!who || L.length < 2) { this._nextParty(L[0]); return; }
    m.pick = Object.assign(new Pick(who, L, this.rng, who.isBot, MATCH), { game: true }); this.ui?.gamePick?.(m.pick);
  }

  /** PARTY: every round is a different mini game on its own map; stars carry over between them */
  _nextParty(key = null) {
    const m = this.match; if (this.settings.party && isMini(key)) { this.settings.mini = key; this.settings.mode = MINIS[key].mode; }      // (COLOSSUS stays itself and changes the map)
    this.startMatch(m.players, { carry: { round: m.round, wins: new Map([...m.wins].map(([f, w]) => [f.slot, w])), tot: m.tot, lastKos: m.lastKos, lastPicker: m.lastPicker, lastTwist: m.lastTwist, played: m.played, title: m.title, two: m.two, hand: m.hand } });
  }

  /** before a round of the fight: everybody takes a card; every other round from the third has a rule of its own, and it is known before you choose */
  _draft() {
    const m = this.match; m.next = null; if (this.settings.twists && m.round > 2 && m.round % 2) m.next = deal(m.rules, this.rng, m.lastTwist, 1, { arms: this.arms.on, venue: !!this.arena.venue && this.arena.mapId !== 'ring' })[0] || null;
    m.pick = this.cards.draft(); if (m.pick) { m.introT = 2.2; this.ui?.draft?.(m.pick, m.next); } else if (m.next) this._twist(m.next, null);
  }
  _drafted(P) {
    const m = this.match; m.pick = null; for (const h of P.hands) if (h.done) this.cards.give(h.who, h.done); if (m.next) this._twist(m.next, null); else this.ui?.roundIntro?.(m.round);
  }

  /** the card is chosen: the whole round is played by it (twists.js) */
  _twist(key, who) {
    const m = this.match; if (key === 'mad') this.arena.venue?.sudden(this); m.twist = m.lastTwist = key; if (who) m.lastPicker = who.slot;
    if (key === 'swap') for (const [f, k] of swapMoves(this.fighters)) f.borrowMove(k);
    this.log('twist', { who: who?.name, key }); this.audio.play('powerup_spawn', { vol: 0.8 });
    this.ui?.twistOn?.(TWISTS[key]); this.ui?.roundIntro?.(m.round);
  }

  _endRound(w, res = {}) {
    const m = this.match;
    for (const f of this.fighters) if (!f.enemy) { const T = m.tot.get(f.slot) || {}; for (const k in f.stats) T[k] = (T[k] || 0) + f.stats[k]; m.tot.set(f.slot, T); m.lastKos.set(f.slot, f.stats.kos); }
    const K = this.lastKO;                                   // the blow that ended it, once more and slowly
    if (!this.attract && this.settings.replays && K && this.time - K.t < 0.5 && w && (!this.mini || champion(new Map([...m.wins].map(([f, n]) => [f, n + (f === w)])), this.settings.roundsToWin)) && (!res.coop || res.boss !== undefined)) this.later(REPLAY.wait, () => { if (this.match === m && m.state === 'roundEnd') this.replay.start(K.v, K.by, K.hitT, K.t); });
    if (this.mini && !w && res.team === undefined && m.rules.tied) { res = { ...res, winners: m.rules.tied, tie: true }; w = res.winners[0]; }      // level at the top: a star each
    m.state = 'roundEnd'; m.endT = this.attract ? 2.5 : this.mini ? MATCH.end : 3.6; m.winner = w; m.result = res;
    if (res.team !== undefined) {
      // a team win: every member gets the round and the hops
      for (const f of this.fighters) if (f.team === res.team && !f.enemy) { m.wins.set(f, m.wins.get(f) + 1); f.celebrate = true; }
      if (w) { this.vfx.confetti(w.center(), 70); this.camera.focus = w.center(); }
    } else if (res.coop) {
      for (const f of this.fighters) if (!f.enemy) f.celebrate = !!res.won;
      if (res.won && w) this.vfx.confetti(w.center(), 70);
    } else if (w) {
      const W = res.winners || [w]; for (const f of W) { m.wins.set(f, m.wins.get(f) + 1); f.celebrate = true; } this.vfx.confetti(w.center(), 70); if (W.length === 1) this.camera.focus = w.center();
      for (const o of this.fighters) if (!W.includes(o) && o.state === 'normal') { o.emo.grudge = 9; o.emo.grudgeOn = w; }   // the losers glare at the winner
    }
    if (!this.attract) for (const f of this.fighters) if (!f.celebrate && !f.enemy) f.sulkT = this.time + 0.3 * (f.slot % 3);   // everyone loses his own way
    this.log('round_end', { winner: w?.name, round: m.round }); this._count(res, w); if (!this.attract && !this.training) this._beltTo(w, res);
    this.ui?.roundEnd?.(w, m);
    if (!this.attract) this.audio.play('round_win', { vol: 0.9 });
  }

  /** the album (album.js) counts what the people on this device did. It reads the match and never touches it */
  _count(res, w, match = false) {
    if (this.attract || this.training) return; const N = this.net?.on ? this.net : null; if (match && res.boss !== undefined) { this.road.tried(res.boss, res.won); this.roadNews = res.won ? this.road.won(res.boss, res.medal, res.left) : {}; } if (match) { if (this.mini && this.practice) return; if (!this.mini && WOBBLE.on.has(this.settings.mode)) this.stepNews = this.steps.played(this.fighters.some((f) => !f.isBot && (!N || f.slot === N.me) && (this.match.champTeam !== undefined ? f.team === this.match.champTeam : f === w))); this.album.match(); if (!res.coop) N?.scored(w, this.match.champTeam); }
    for (const f of this.fighters) {
      if (f.isBot || f.enemy || (N && f.slot !== N.me)) continue; const won = res.coop ? !!res.won : match && this.mini ? f === w : res.team !== undefined ? f.team === res.team : res.winners ? res.winners.includes(f) : f === w;
      if (match) { if (won) this.album.win(partOf(f.charKey, 'h')); } else { this.album.round(partOf(f.charKey, 'h'), f.stats, won); if (won && this.mini && this.minis.win(this.settings.mini) && this.ui) this.ui.miniNew = true; }
    }
  }

  /** the match is won: the belt goes to the winner, on his body before the crowd is quiet (belt.js) */
  _beltTo(w, res) {
    const m = this.match; if (m.two && res.team !== undefined) { this._beltForTwo(res.team); return; } if (this.mini) { const c = champion(m.wins, this.settings.roundsToWin); if (!c) return; w = c[0]; } const solo = w && !res.coop && (res.team === undefined || this.mini); if (!solo || m.wins.get(w) < this.settings.roundsToWin) return; const P = m.players[w.slot]; let b = m.belt || null;
    if (m.title) { m.beltNews = this.belt.finish(!w.isBot ? 'me' : { name: P.name, key: w.charKey, pal: P.pal, friend: P.friend }, TOUR.includes(this.arena.mapId) ? this.arena.mapId : undefined); b = { seat: w.slot, n: w.isBot ? this.belt.rival.n : this.belt.n }; }
    else { const people = this.net?.on ? this.net.slots.length : this.fighters.filter((f) => !f.isBot).length; if (people < 2) return; b = passBelt(b, w.isBot ? null : w.slot); if (this.net?.on) this.net.belt = b; else this.couch = b; }
    const new_ = b && (b.seat !== m.belt?.seat || b.n !== m.belt?.n); m.belt = b; m.players = m.players.map((p, i) => ({ ...p, belt: b?.seat === i ? b.n : undefined })); if (!new_) return;
    this.beltMesh.put(this.fighters.find((f) => f.slot === b.seat), b.n); this.audio.play('bell', { vol: 0.8 }); this.log('belt', { to: w.name, n: b.n });
  }

  /** 2 VS 2 for the belt: whoever of the two knocked out more wears it. The device that started the match has its belt at stake; the friend's own belt gains by a win and loses nothing */
  _beltForTwo(team) {
    const m = this.match, T = m.two, side = this.fighters.filter((f) => f.team === team); if (Math.max(...side.map((f) => m.wins.get(f))) < this.settings.roundsToWin) return;
    const won = team === 0, men = side.filter((f) => !f.isBot), stage = TOUR.includes(this.arena.mapId) ? this.arena.mapId : undefined, away = this.net?.on && this.net.me > 0, seat = won ? wearerOf((men.length ? men : side).map((f) => f.slot), m.tot) : this.fighters.findIndex((f) => f.team === 1 && f.charKey === T.rival.key), b = { seat: Math.max(0, seat), n: won ? (T.mine ? T.n + 1 : 0) : T.rival.n };
    m.beltNews = won || !away ? this.belt.finish(won ? 'me' : T.rival, stage, T.rival) : { kind: 'missed', rival: T.rival, by: T.rival, was: 0, n: 0 }; Object.assign(m.beltNews, { two: true, wearer: b.seat, away: !!away });
    m.belt = b; m.players = m.players.map((p, i) => ({ ...p, belt: b.seat === i ? b.n : undefined })); this.beltMesh.put(this.fighters.find((f) => f.slot === b.seat), b.n); this.audio.play('bell', { vol: 0.8 }); this.log('belt', { to: this.fighters[b.seat].name, n: b.n });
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
    const pole = new THREE.Mesh(GEO.cylinder(0.04, 0.05, 2.2, 10), solid({ color: 0x8a6a4a, roughness: 0.8 }));
    pole.position.y = 1.1;
    const pen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.05), solid({ color: 0xffffff, roughness: 0.7 }));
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
      this.log('mode_' + e.type, { who: e.f?.name, score: e.score, remaining: e.remaining, state: e.state, team: e.team, pts: e.pts, n: e.n, left: e.left, place: e.place, lap: e.lap, how: e.how });
      if ((e.type === 'toppled' || e.type === 'beaten') && e.by) this.lastKO = { v: e.f, by: e.by, hitT: e.f.lastHitT, t: this.time };
      if (this.arena.slabs && e.f) { const F = this.arena.slabs.F, p = e.f.center(); if (e.type === 'colossus') F.quake(p.x, p.z, FLOOR.quake, e.f); else if (e.type === 'toppled' || e.type === 'shrunk') { F.mend(); F.heal(FLOOR.heal); } }      // he is born and the world cracks; he falls apart and it closes again
      if (this.arena.slabs && e.type === 'starve') this.arena.slabs.F.quake(0, 0, 99, null);
      if (this.colo?.event(e) || this.training?.event(e) || this._portedEvent(e)) continue;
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
      case 'splash': if (e.n > 2) { A.play('splat', { vol: 0.9, pitch: 0.8 }); ui?.toast?.(e.f, `SPLASH +${e.n}`, 'score'); } return true;
      case 'thaw': A.play('heal', { vol: 0.7 }); ui?.toast?.(e.by, 'THAWED +1', 'score'); return true;
      case 'outside': if (e.f === this.lone) { ui?.hype?.({ p: 13, key: 'outside', text: 'GET BACK IN!', sub: 'one second' }, null); A.play('countdown_tick', { vol: 0.9 }); } return true;
      case 'swallowed': A.play('gulp', { vol: 0.9 }); ui?.toast?.(e.f, 'SWALLOWED!', 'dmg'); return true;
      case 'botspawn': return true;
    }
    return false;
  }

  resultsData() {
    const m = this.match;
    return { champion: m.champion, team: m.champTeam, result: m.result, mode: this.settings.mode, rows: this.fighters.filter((f) => !f.enemy).map((f) => ({ f, wins: m.wins.get(f), score: m.rules?.score?.get(f) ?? 0, ...f.stats, ...m.tot.get(f.slot) })).sort((a, b) => b.wins - a.wins || b.kos - a.kos) };
  }

  _respawnPoint(f) {
    let best = this.arena.spawns[0], bs = -1; const F = this.arena.slabs?.F, there = F ? F.spots().map(([x, z]) => new THREE.Vector3(x, 0, z)) : this.arena.spawns;      // a stage: wherever a whole slab is left
    for (const s of there) {
      let md = 1e9;
      for (const o of this.fighters) if (o !== f && o.alive) md = Math.min(md, o.center(new THREE.Vector3()).distanceTo(s));
      if (md > bs) { bs = md; best = s; }
    }
    return best.clone().setY(3.5);
  }

  /** the boxes of a fight come in lots, one after the other (_gameactivity.py _standard_drop_powerups), away from each other */
  _boxes() {
    const m = this.match, B = FEEL.box, n = this.arms.on || this.moments.on ? B.busy : B.n, spots = []; for (let i = 0; i < n; i++) this.later(i * B.gap, () => { if (this.match === m && m.state === 'fight') this._dropPowerup(spots); });
  }
  _dropPowerup(spots = null) {
    const zones = this.arena.layout.powerupZones;
    const total = zones.reduce((s, z) => s + z.w, 0);
    for (let i = 0; i < 20; i++) {
      let r = this.rng.range(0, total), zone = zones[0];
      for (const zz of zones) { if ((r -= zz.w) <= 0) { zone = zz; break; } }
      const [[x0, x1], [z0, z1]] = zone.rect;
      const x = this.rng.range(x0, x1), z = this.rng.range(z0, z1);
      if (!this.arena.layout.side && !this.arena.inside(x, z, 1.2)) continue; if (spots) { if (i < 14 && spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < FEEL.box.apart)) continue; spots.push([x, z]); }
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
    requestAnimationFrame((t) => this._raf(t)); if (this._skip(now)) return;
    const real = this._beat(Math.min(0.1, Math.max(0, (now - this._last) / 1000)));      // (after a long load the clock of a picture may lie before "last")
    if (!this.manual && !(LITE.on && this._idle())) this._watch(now - this._last);
    this._last = now;
    if (this.net?.on) { this.net.raf(now); return; }
    if (this.manual) return;
    this.frame(real);
  }

  /**
   * How often a picture is drawn: at most 90 a second (a 120 Hz phone draws every second one: half the heat, no difference
   * to see), every second picture of that when the device cannot hold it (AutoLevel.half), and 30 a second behind menus.
   */
  _skip(now) {
    const P = (this._pace ||= { last: now, gap: 1000 / 60, n: 0 }), d = now - P.last; P.last = now; if (d > 3 && d < 60) P.gap += (Math.min(P.gap * 1.5, d) - P.gap) * (d < P.gap ? 0.2 : 0.02);      // the screen's own rhythm: the short gaps tell it
    let k = Math.max(1, Math.ceil(11 / P.gap - 0.1)); if (this.auto?.half) { if (now - (P.at || 0) < Math.max(2 * k * P.gap, 33) * 0.8) return true; P.at = now; P.n = 0; return false; } if (LITE.on && this._idle()) k = Math.max(k, Math.round(33.3 / P.gap)); P.n++; if (P.n < k) return true; P.n = 0; return false;
  }
  /** a screen that draws 60 (or 30) times a second gets exactly one (two) steps a picture, whatever the clock jitters */
  _beat(real) { const a = (this._mean = (this._mean ?? 1 / 60) + (Math.min(real, 0.05) - (this._mean ?? 1 / 60)) * 0.06), k = Math.round(a * 60), n = Math.round(real * 60); return k >= 1 && Math.abs(a * 60 - k) < 0.03 * k && n >= 1 && Math.abs(real * 60 - n) < 0.35 ? n / 60 : real; }
  /** other screens (90, 75 Hz) draw between two steps: what moves is shown where it will be by then, and put back */
  _ahead(slow) {
    const t = this._acc, was = [], go = (p, v, up) => { was.push([p, p.x, p.y, p.z]); p.x += v.x * t; p.z += v.z * t; if (up) p.y += v.y * t; };
    for (const f of this.fighters) if (f.alive && !f.parked && (f.state === 'normal' || (slow && f.state === 'ko' && f.odeOn && !this.feelFx.apart.has(f)))) { const v = f.body.linvel(); go(f.model.position, v, slow && !f.grounded); go(f.ring.position, v); go(f.blob.position, v); }
    for (const it of this.items.list) if (!it.heldBy && it.body && it.mesh) go(it.mesh.position, it.body.linvel(), slow && !it.landed);
    return was;
  }
  /** the fights as they once were: fists, bombs and boxes, no big moves and no traits */
  get plain() { return !this.training && !this.mini && !!MODES[this.settings.mode]?.plain; }
  /** how fast the fight runs (settings.slow, a switch on every fight): the rules do not know, they only get their steps later */
  get slowMo() { const m = this.match; return m && m.state !== 'intro' && m.state !== 'results' && !this.mini && !this.training ? MODES[this.settings.mode]?.slow ?? (this.settings.slow ? SLOW : 1) : 1; }
  /** nobody is playing: a menu, a pause, the title */
  _idle() { return !this.manual && (this.paused || this.attract || !this.match); }

  frame(real, draw = true) {
    const t0 = performance.now();
    this.clock = (this.clock || 0) + real;      // wall/real time (audio scheduling + recordings), unaffected by slow-mo
    this.perf.frames.push(real * 1000); if (this.perf.frames.length > 600) this.perf.frames.shift();
    this.ui?.update?.(real);
    this.stage.flash = Math.max(0, (this.stage.flash || 0) - real * 6);
    if (this.bench) { this.bench.update(Math.min(real, 0.05)); if (draw) this.bench.render(); return; }      // the workshop: the world behind it waits
    if (this.paused) { if (draw) this.render(real); return; }
    if (this.replay.playing) { this.replay.update(real); this.skyFx.update(real); if (draw) this.render(real); return; }
    const slow = this.slowMo; this.audio.slow = slow < 1 ? 0.72 : 1;
    let dt = real * this.timeScale * slow;
    if (this.hitStopT > 0) { this.hitStopT -= real; dt *= 0.05; }
    this._acc = (this._acc || 0) + dt;
    let n = 0;
    while (this._acc >= FIXED_DT - 1e-9 && n < 6) { this.simStep(FIXED_DT); this._acc -= FIXED_DT; n++; }
    if (this._acc > FIXED_DT) this._acc = 0;      // it cannot keep up: a little slower, never a growing debt
    const t1 = performance.now();
    this.perf.sim.push(t1 - t0); if (this.perf.sim.length > 600) this.perf.sim.shift();
    for (const f of this.fighters) f.update(dt);
    this.items.update();
    this.kiln?.update(this.time);
    this.modeWorld?.update(dt); this.colo?.update(dt); this.training?.draw(dt);
    this.traits.update();
    this.sigs.update(dt, this); this.emotes.update(dt, this); this.ghosts.update(dt, this); this.ledges.update(dt, this); this.armsFx.update(dt); this.cardsFx.update(dt); this.stuntsFx.update(dt); this.feelFx.update(dt); this.kitsFx.update(dt); this.momentsFx.update(dt); this.skyFx.update(dt);
    this.crown.update(dt, this.attract || this.colo || this.hype.crown === null ? null : this.fighters.find((f) => f.slot === this.hype.crown && !f.enemy), this.time);
    this.vfx.update(dt);
    this.arena.update(dt, this.time);
    const pts = this.fighters.filter((f) => f.alive).map((f) => f.center(new THREE.Vector3()));
    if (!this.attract && this.colo?.feast && (this.match?.state === 'fight' || this.match?.state === 'intro')) pts.push(...this.colo.feast.points());
    if (!this.attract) for (const f of this.fighters) if (f.colossus && f.alive) { const c = f.center(new THREE.Vector3()); pts.push(new THREE.Vector3(c.x, c.y + 1.6, c.z), new THREE.Vector3(c.x, 0, c.z + 1.8)); }      // all of the giant in the picture, crown to feet
    for (const G of this.ghosts.map.values()) if (!G.f.isBot) pts.push(new THREE.Vector3(G.x, 1, G.z));   // a person's ghost stays in the picture
    if (!this.attract && this.settings.replays && (this.match?.state === 'fight' || this.match?.state === 'roundEnd')) this.replay.record(dt);
    // somebody hangs off the front rim: tip the picture down so his hands are not under the bottom edge
    this.camera.low = this.fighters.some((f) => f.state === 'ledge' && f.edge?.z > 3);
    const N = this.moments?.now; if (N) pts.push(new THREE.Vector3(N.x, 0.8, N.z));      // what has just arrived belongs in the picture
    this.camera.update(real, this._near(pts));
    this.stage.updateKey(this.camera.target.clone().setY(0));
    if (draw) this.render(real);
    this.perf.render.push(performance.now() - t1); if (this.perf.render.length > 600) this.perf.render.shift();
  }

  render(real) {
    this.stage.finish.uniforms.uGain.value.setScalar(1 + this.stage.flash * 0.35);
    clayGlobals.uBoilAmp.value = this.settings.boil ? 0.0012 : 0;
    if (this._warmer?.left && !this.opts.keep && (this.attract || this.match?.state !== 'fight')) this._warmer.step(this.attract ? 2 : 1);      // shaders for later, where a hiccup hurts nobody
    const slow = this.slowMo < 1, ahead = this._acc > 0.002 && (slow || !this.net?.on) && !this.paused && !this.replay.playing && this.match, back = ahead ? this._ahead(slow) : null; this.stage.render(real, this.time, this.settings.boil ? 12 : 0);
    if (back) { for (const [p, x, y, z] of back) p.set(x, y, z); if (this.net?.on) this.scene.updateMatrixWorld(); }      // exactly where they were: the rules read the bones
    if (this._left && this.match?.t > 0.3) { sweep(this._left, this.scene); this._left = null; }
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
