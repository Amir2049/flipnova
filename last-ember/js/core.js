'use strict';
// Core services: event bus, storage, settings, input (actions + rebinding), audio buses + adaptive music,
// versioned save system, particle pool and the game-feel feedback tiers.
(function () {
const G = window.G || (window.G = {});
G.TS = 16; G.DT = 1 / 60; G.VH = 180; G.VW = 320;

// ---------- event bus (game-ui-ux: HUD listens to events instead of polling)
const subs = {};
G.on = (e, f) => { (subs[e] || (subs[e] = [])).push(f); };
G.emit = (e, d) => { (subs[e] || []).forEach(f => f(d)); };

// ---------- storage wrapper (private mode / quota safe)
G.store = {
  mem: {},
  get(k) { try { const v = localStorage.getItem(k); return v === null ? (k in this.mem ? this.mem[k] : null) : v; } catch (e) { return k in this.mem ? this.mem[k] : null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { this.mem[k] = v; return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} delete this.mem[k]; }
};

// ---------- settings
const SET_KEY = 'last-ember-settings';
G.settings = Object.assign({ master: .8, music: .6, sfx: .8, shake: true, flash: true }, (() => { try { return JSON.parse(G.store.get(SET_KEY)) || {}; } catch (e) { return {}; } })());
G.saveSettings = () => { G.store.set(SET_KEY, JSON.stringify(G.settings)); G.audio.apply(); };

// ---------- input (input-systems: actions, not keys; rebinding with conflict swap)
const ACTIONS = ['left', 'right', 'up', 'down', 'jump', 'attack', 'dash', 'heal', 'map', 'pause'];
const ACTION_NAMES = { left: 'يسار', right: 'يمين', up: 'أعلى / تفاعل', down: 'أسفل', jump: 'قفز', attack: 'ضربة', dash: 'اندفاع', heal: 'تركيز (شفاء)', map: 'الخريطة', pause: 'إيقاف' };
const DEFAULT_BINDS = {
  left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'],
  jump: ['KeyZ', 'Space'], attack: ['KeyX', 'KeyJ'], dash: ['KeyC', 'ShiftLeft'], heal: ['KeyF', 'KeyV'],
  map: ['Tab', 'KeyM'], pause: ['Escape', 'KeyP']
};
const PAD = { jump: [0], attack: [2], dash: [1, 5, 7], heal: [3], map: [8], pause: [9], up: [12], down: [13], left: [14], right: [15] };
const BIND_KEY = 'last-ember-binds';
function loadBinds() {
  const b = JSON.parse(JSON.stringify(DEFAULT_BINDS));
  try { const s = JSON.parse(G.store.get(BIND_KEY)); if (s) for (const a of ACTIONS) if (Array.isArray(s[a]) && s[a].length) b[a] = s[a].slice(0, 2); } catch (e) {}
  return b;
}
const input = G.input = {
  ACTIONS, ACTION_NAMES, PAD, binds: loadBinds(),
  held: {}, src: { kb: {}, pad: {}, touch: {} }, buf: {}, pressed: {}, lastDevice: 'kb', axis: { x: 0, y: 0 },
  capture: null,
  actionOf(code) { const out = []; for (const a of ACTIONS) if (this.binds[a].includes(code)) out.push(a); return out; },
  set(from, a, v) {
    const was = this.held[a];
    this.src[from][a] = v;
    this.held[a] = !!(this.src.kb[a] || this.src.pad[a] || this.src.touch[a]);
    if (this.held[a] && !was) { this.buf[a] = true; G.emit('press', a); }
  },
  // Fixed-step edge detection: presses latched between ticks are visible for exactly one tick.
  latch() { this.pressed = this.buf; this.buf = {}; },
  // Rebind slot `slot` of `action` to `code`; a conflicting binding is swapped, pause can never be left unbound.
  rebind(action, slot, code) {
    const old = this.binds[action][slot];
    for (const a of ACTIONS) {
      if (a === action) continue;
      const i = this.binds[a].indexOf(code);
      if (i >= 0) {
        if (old) this.binds[a][i] = old; else this.binds[a].splice(i, 1);
        if (!this.binds[a].length) this.binds[a] = DEFAULT_BINDS[a].filter(k => !this.actionOf(k).length).slice(0, 1);
      }
    }
    this.binds[action][slot] = code;
    this.binds[action] = this.binds[action].filter(Boolean);
    this.saveBinds();
  },
  reset() { this.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); this.saveBinds(); },
  saveBinds() { G.store.set(BIND_KEY, JSON.stringify(this.binds)); G.emit('binds'); },
  label(a) { return (this.binds[a] || []).map(keyName).join(' / '); },
  audit() {
    const problems = [], seen = {};
    for (const a of ACTIONS) {
      if (!this.binds[a] || !this.binds[a].length) problems.push(`${a}: unbound`);
      for (const k of this.binds[a] || []) { if (seen[k]) problems.push(`${k}: bound to ${seen[k]} and ${a}`); seen[k] = a; }
    }
    if (!(this.binds.pause || []).length) problems.push('pause must stay bound');
    return problems;
  }
};
ACTIONS.forEach(a => { input.held[a] = false; });
function keyName(code) {
  const m = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Space: 'Space', Escape: 'Esc', ShiftLeft: 'Shift', ShiftRight: 'Shift R', Tab: 'Tab', Enter: 'Enter' };
  return m[code] || code.replace(/^Key/, '').replace(/^Digit/, '');
}
G.keyName = keyName;
addEventListener('keydown', e => {
  G.audio.unlock();
  if (input.capture) { e.preventDefault(); const c = input.capture; input.capture = null; if (e.code !== 'Escape' || c.action === 'pause') c.done(e.code); else c.done(null); return; }
  const acts = input.actionOf(e.code);
  if (acts.length || e.code === 'Tab' || e.code === 'Space') e.preventDefault();
  input.lastDevice = 'kb';
  if (!e.repeat) acts.forEach(a => input.set('kb', a, true));
  G.emit('key', e);
});
addEventListener('keyup', e => input.actionOf(e.code).forEach(a => input.set('kb', a, false)));
addEventListener('blur', () => ACTIONS.forEach(a => { input.src.kb[a] = false; input.set('kb', a, false); }));
// gamepad: radial deadzone on the left stick, D-pad and face buttons mapped to actions
input.pollPad = function () {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const p = [...pads].find(Boolean);
  if (!p) return;
  const ax = p.axes[0] || 0, ay = p.axes[1] || 0, mag = Math.hypot(ax, ay), DZ = .25;
  const k = mag < DZ ? 0 : (mag - DZ) / (1 - DZ) / mag;
  const x = ax * k, y = ay * k;
  this.axis.x = x; this.axis.y = y;
  const btn = i => p.buttons[i] && p.buttons[i].pressed;
  let any = false;
  for (const a of ACTIONS) {
    let v = (PAD[a] || []).some(btn);
    if (a === 'left') v = v || x < -.5; if (a === 'right') v = v || x > .5;
    if (a === 'up') v = v || y < -.6; if (a === 'down') v = v || y > .6;
    if (v) any = true;
    if (v !== !!this.src.pad[a]) this.set('pad', a, v);
  }
  if (any) { this.lastDevice = 'pad'; G.audio.unlock(); }
};

// ---------- audio (audio-design: buses, s² volume curve, pitch variation, ducking, adaptive layers on bar lines)
const audio = G.audio = {
  ctx: null, bus: {}, music: { zone: -1, want: 0, cur: null, nextBar: 0, step: 0, combat: 0, boss: false },
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    const mk = () => c.createGain();
    const b = this.bus;
    b.master = mk(); b.music = mk(); b.duck = mk(); b.sfx = mk(); b.ui = mk(); b.combat = mk(); b.base = mk();
    b.base.connect(b.music); b.combat.connect(b.music); b.music.connect(b.duck); b.duck.connect(b.master);
    b.sfx.connect(b.master); b.ui.connect(b.master);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
    b.master.connect(comp); comp.connect(c.destination);
    this.analyser = c.createAnalyser(); this.analyser.fftSize = 2048; comp.connect(this.analyser);
    b.combat.gain.value = 0;
    const len = c.sampleRate * .6, nb = c.createBuffer(1, len, c.sampleRate), d = nb.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = nb;
    this.apply();
  },
  apply() { if (!this.ctx) return; const s = G.settings, t = this.ctx.currentTime; this.bus.master.gain.setTargetAtTime(s.master * s.master, t, .02); this.bus.music.gain.setTargetAtTime(s.music * s.music * .55, t, .02); this.bus.sfx.gain.setTargetAtTime(s.sfx * s.sfx, t, .02); this.bus.ui.gain.setTargetAtTime(s.sfx * s.sfx * .7, t, .02); },
  duck(amount = .35, hold = .25) { if (!this.ctx) return; const g = this.bus.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(amount, t, .02); g.setTargetAtTime(1, t + hold, .25); },
  tone(f, d, { type = 'square', f2 = null, v = .08, at = 0, bus = 'sfx', a = .004 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    o.connect(g); g.connect(this.bus[bus]); o.start(t); o.stop(t + d + .05);
  },
  noise(d, { v = .1, f = 1200, f2 = null, at = 0, bus = 'sfx', q = 1, type = 'lowpass' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    s.connect(fl); fl.connect(g); g.connect(this.bus[bus]); s.start(t, Math.random() * .3); s.stop(t + d + .05);
  }
};
const vary = (x, p = .06) => x * (1 + (Math.random() * 2 - 1) * p);
// SFX table: every sound gets small random pitch variation so repeats don't fatigue.
G.sfx = {
  jump() { audio.tone(vary(260), .12, { type: 'triangle', f2: 520, v: .07 }); },
  land() { audio.noise(.1, { v: .12, f: 500, f2: 120 }); },
  dash() { audio.noise(.22, { v: .16, f: vary(3000), f2: 400, type: 'bandpass', q: 2 }); audio.tone(vary(180), .15, { type: 'sawtooth', f2: 90, v: .04 }); },
  wall() { audio.tone(vary(330), .09, { type: 'triangle', f2: 600, v: .06 }); audio.noise(.06, { v: .05, f: 2000 }); },
  swing() { audio.noise(.12, { v: .1, f: vary(5000, .15), f2: 1200, type: 'bandpass', q: 1.4 }); },
  hit() { audio.tone(vary(140), .14, { type: 'square', f2: 50, v: .12 }); audio.noise(.08, { v: .18, f: 2500, f2: 400 }); },
  kill() { audio.tone(vary(90), .4, { type: 'sawtooth', f2: 30, v: .12 }); audio.noise(.35, { v: .2, f: 1600, f2: 100 }); },
  clink() { audio.tone(vary(1800, .1), .08, { type: 'square', v: .04 }); audio.tone(vary(2400, .1), .1, { type: 'triangle', v: .04, at: .03 }); },
  hurt() { audio.duck(.25, .4); audio.tone(220, .3, { type: 'sawtooth', f2: 60, v: .14 }); audio.noise(.3, { v: .22, f: 900, f2: 90 }); },
  heal() { [523, 659, 784].forEach((f, i) => audio.tone(f, .3, { type: 'sine', v: .07, at: i * .06 })); },
  charge() { audio.tone(vary(200), .12, { type: 'sine', f2: 260, v: .03 }); },
  shard() { audio.tone(vary(1320, .08), .07, { type: 'square', v: .03 }); },
  pickup() { [660, 880, 1320].forEach((f, i) => audio.tone(f, .25, { type: 'triangle', v: .08, at: i * .07 })); },
  ability() { audio.duck(.2, 1.6); [262, 330, 392, 523, 659, 784].forEach((f, i) => audio.tone(f, .9, { type: 'triangle', v: .07, at: i * .1 })); },
  bench() { audio.duck(.4, 1); [392, 494, 587, 784].forEach((f, i) => audio.tone(f, .6, { type: 'sine', v: .07, at: i * .12 })); },
  spit() { audio.noise(.18, { v: .12, f: 700, f2: 200 }); audio.tone(vary(160), .15, { type: 'sine', f2: 90, v: .06 }); },
  telegraph() { audio.tone(vary(440), .2, { type: 'triangle', f2: 880, v: .05 }); },
  roar() { audio.duck(.2, 1.4); audio.tone(70, 1.2, { type: 'sawtooth', f2: 40, v: .16 }); audio.noise(1.2, { v: .25, f: 600, f2: 80 }); },
  slam() { audio.tone(60, .5, { type: 'sine', f2: 28, v: .25 }); audio.noise(.4, { v: .3, f: 800, f2: 60 }); },
  gate() { audio.noise(.6, { v: .2, f: 300, f2: 60 }); audio.tone(55, .6, { type: 'square', v: .06 }); },
  wallbreak() { audio.noise(.5, { v: .3, f: 1500, f2: 80 }); audio.tone(80, .4, { type: 'square', f2: 40, v: .1 }); },
  ui() { audio.tone(880, .05, { type: 'square', v: .03, bus: 'ui' }); },
  uiok() { audio.tone(660, .06, { type: 'square', v: .04, bus: 'ui' }); audio.tone(990, .08, { type: 'square', v: .04, bus: 'ui', at: .05 }); },
  buy() { [784, 988, 1175].forEach((f, i) => audio.tone(f, .15, { type: 'square', v: .04, at: i * .05, bus: 'ui' })); },
  denied() { audio.tone(160, .2, { type: 'square', v: .05, bus: 'ui' }); }
};
// Adaptive music: a base layer per zone, a combat layer that fades in with nearby threats, and a boss theme.
// Theme changes are quantised to the next bar so they never cut mid-phrase.
const THEMES = [
  { bpm: 72, root: 110, scale: [0, 3, 5, 7, 10], prog: [0, 3, 2, 4] },  // ruins: minor pentatonic, slow
  { bpm: 80, root: 98, scale: [0, 2, 3, 7, 9], prog: [0, 2, 4, 1] },    // fungal: dorian colour
  { bpm: 76, root: 92.5, scale: [0, 1, 5, 7, 8], prog: [0, 1, 0, 3] },  // throne zone: phrygian dread
  { bpm: 138, root: 82.4, scale: [0, 1, 3, 7, 8], prog: [0, 0, 1, 3] }  // boss
];
G.music = {
  setZone(z) { audio.music.want = z; },
  setBoss(on) { audio.music.boss = on; },
  setCombat(x) { audio.music.combat = x; },
  stop() { audio.music.want = -1; },
  update() {
    const m = audio.music, c = audio.ctx; if (!c) return;
    const theme = m.boss ? 3 : m.want;
    const t = c.currentTime;
    if (m.nextBar < t) m.nextBar = t + .05;
    if (audio.bus.combat) audio.bus.combat.gain.setTargetAtTime(Math.min(1, m.combat) * .9 + (m.boss ? .6 : 0), t, .6);
    while (m.nextBar < t + .25) {
      if (m.step % 16 === 0 && m.cur !== theme) { m.cur = theme; G.emit('music', theme); }
      if (m.cur >= 0 && m.cur !== null) this.note(THEMES[m.cur], m.step, m.nextBar);
      const th = THEMES[Math.max(0, m.cur)] || THEMES[0];
      m.nextBar += 60 / th.bpm / 4; m.step++;
    }
  },
  note(th, s, at) {
    const c = audio.ctx, beat = s % 16, bar = Math.floor(s / 16) % th.prog.length, deg = th.prog[bar];
    const f = (d, oct = 0) => th.root * Math.pow(2, (th.scale[((d % 5) + 5) % 5] + 12 * (oct + Math.floor(d / 5))) / 12);
    const at0 = at - c.currentTime;
    if (beat === 0) {
      audio.tone(f(deg, -1), 60 / th.bpm * 4, { type: 'triangle', v: .09, at: at0, bus: 'base', a: .3 });
      audio.tone(f(deg + 2), 60 / th.bpm * 4, { type: 'sine', v: .035, at: at0, bus: 'base', a: .6 });
      audio.tone(f(deg + 4), 60 / th.bpm * 4, { type: 'sine', v: .03, at: at0, bus: 'base', a: .8 });
    }
    if (beat % 4 === 2 && ((s * 7) % 5) < 3) audio.tone(f(deg + ((s * 3) % 5), 2), .5, { type: 'sine', v: .025, at: at0, bus: 'base', a: .01 });
    // combat layer: pulsing low ostinato + hats (bus gain decides if you hear it)
    if (beat % 2 === 0) audio.tone(f(deg, -1), .12, { type: 'square', v: .03, at: at0, bus: 'combat' });
    if (beat % 4 === 0) audio.noise(.12, { v: .08, f: 140, at: at0, bus: 'combat' });
    if (beat % 4 === 2) audio.noise(.05, { v: .04, f: 7000, type: 'highpass', at: at0, bus: 'combat' });
    if (beat % 8 === 4) audio.noise(.1, { v: .05, f: 1800, type: 'bandpass', at: at0, bus: 'combat' });
  }
};
// Loudness meter for tests (peak and RMS in dBFS over the analyser window).
G.audioMeter = () => {
  if (!audio.analyser) return null;
  const a = new Float32Array(audio.analyser.fftSize); audio.analyser.getFloatTimeDomainData(a);
  let pk = 0, sum = 0; for (const x of a) { pk = Math.max(pk, Math.abs(x)); sum += x * x; }
  const db = v => v > 0 ? 20 * Math.log10(v) : -Infinity;
  return { peak: db(pk), rms: db(Math.sqrt(sum / a.length)) };
};

// ---------- save system (save-systems: versioned, atomic tmp→verify→bak→key, backup fallback, migration)
const SAVE = { KEY: 'last-ember-save', TMP: 'last-ember-save.tmp', BAK: 'last-ember-save.bak', VERSION: 2 };
function checksum(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
const MIGRATIONS = {
  // v1 kept abilities as an array and had no shards / flags
  1: d => ({ room: d.room || 'start', bench: d.bench || 'start', abilities: Object.fromEntries((d.abilities || []).map(a => [a, true])), flags: {}, visited: d.visited || ['start'], shards: 0, maxHp: d.maxHp || 5, blade: 1, playTime: d.time || 0, deaths: 0 })
};
G.save = {
  ...SAVE,
  fresh() { return { room: 'start', bench: 'start', abilities: {}, flags: {}, visited: ['start'], shards: 0, maxHp: 5, blade: 1, playTime: 0, deaths: 0 }; },
  encode(data) { const body = JSON.stringify(data); return JSON.stringify({ v: SAVE.VERSION, sum: checksum(body), body }); },
  decode(raw) {
    if (!raw) return { ok: false, why: 'empty' };
    let o; try { o = JSON.parse(raw); } catch (e) { return { ok: false, why: 'corrupt' }; }
    if (!o || typeof o.v !== 'number' || typeof o.body !== 'string') return { ok: false, why: 'corrupt' };
    if (o.v > SAVE.VERSION) return { ok: false, why: 'newer', v: o.v };
    if (checksum(o.body) !== o.sum) return { ok: false, why: 'checksum' };
    let d; try { d = JSON.parse(o.body); } catch (e) { return { ok: false, why: 'corrupt' }; }
    let v = o.v;
    while (v < SAVE.VERSION) { if (!MIGRATIONS[v]) return { ok: false, why: 'no-migration' }; d = MIGRATIONS[v](d); v++; }
    const f = this.fresh();
    for (const k in f) if (!(k in d)) d[k] = f[k];
    if (!G.ROOMS.some(r => r.id === d.room)) return { ok: false, why: 'invalid' };
    return { ok: true, data: d, migrated: o.v !== SAVE.VERSION };
  },
  write(data) {
    const raw = this.encode(data);
    G.store.set(SAVE.TMP, raw);
    if (G.store.get(SAVE.TMP) !== raw || !this.decode(raw).ok) return false;     // verify before replacing
    const cur = G.store.get(SAVE.KEY);
    if (cur && this.decode(cur).ok) G.store.set(SAVE.BAK, cur);
    G.store.set(SAVE.KEY, raw); G.store.del(SAVE.TMP);
    G.emit('saved');
    return true;
  },
  load() {
    const main = this.decode(G.store.get(SAVE.KEY));
    if (main.ok) return { ...main, source: 'main' };
    if (main.why === 'newer') return { ...main, source: 'main' };    // refuse: never overwrite a newer game's save
    const bak = this.decode(G.store.get(SAVE.BAK));
    if (bak.ok) return { ...bak, source: 'backup', mainError: main.why };
    return { ok: false, why: main.why, source: 'none' };
  },
  exists() { const l = this.load(); return l.ok; },
  wipe() { [SAVE.KEY, SAVE.TMP, SAVE.BAK].forEach(k => G.store.del(k)); }
};

// ---------- particle pool (performance-optimization: no per-frame allocation)
const POOL = 700;
G.parts = { list: Array.from({ length: POOL }, () => ({ on: false })), n: 0 };
G.spawnPart = function (o) {
  const L = G.parts.list;
  for (let k = 0; k < POOL; k++) {
    const i = (G.parts.n + k) % POOL;
    if (!L[i].on) { G.parts.n = i + 1; const p = L[i]; p.on = true; p.x = o.x; p.y = o.y; p.vx = o.vx || 0; p.vy = o.vy || 0; p.g = o.g || 0; p.life = p.max = o.life || .5; p.col = o.col || '#fff'; p.size = o.size || 1.5; p.glow = o.glow || 0; p.ring = o.ring || 0; p.r = o.r || 2; p.rmax = o.rmax || 0; p.drag = o.drag || 0; return p; }
  }
  return null;
};
G.burst = function (x, y, n, cols, sp = 60, up = 0, g = 300, life = .5, size = 1.5, glow = 0) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = sp * (.3 + Math.random() * .7); G.spawnPart({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - up, g, life: life * (.6 + Math.random() * .6), col: cols[i % cols.length], size, glow }); }
};
G.ring = (x, y, col, r = 18, life = .3) => G.spawnPart({ x, y, ring: 1, r: 2, rmax: r, life, col });
G.updParts = function (dt) {
  for (const p of G.parts.list) {
    if (!p.on) continue;
    if (p.ring) p.r += (p.rmax - p.r) * .25;
    else { p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; }
    p.life -= dt; if (p.life <= 0) p.on = false;
  }
};
G.liveParts = () => G.parts.list.reduce((n, p) => n + (p.on ? 1 : 0), 0);

// ---------- game feel: tiered feedback; trauma² shake, hit-stop freeze takes the max (never stacks), flash
G.fx = { trauma: 0, freeze: 0, flash: 0, flashCol: '#fff' };
G.feedback = function (tier) {
  const f = G.fx;
  const add = { small: .12, medium: .32, large: .7 }[tier] || 0;
  f.trauma = Math.min(1, f.trauma + add);
  if (tier === 'medium') f.freeze = Math.max(f.freeze, 3);
  if (tier === 'large') { f.freeze = Math.max(f.freeze, 7); if (G.settings.flash) f.flash = .45; }
};
G.hitStop = n => { G.fx.freeze = Math.max(G.fx.freeze, n); };
G.decayFx = dt => { G.fx.trauma = Math.max(0, G.fx.trauma - dt * 1.6); G.fx.flash = Math.max(0, G.fx.flash - dt * 2.5); };
G.shakeOffset = t => {
  if (!G.settings.shake) return [0, 0];
  const s = G.fx.trauma * G.fx.trauma, m = 6;
  return [m * s * (Math.sin(t * 61.3) + Math.sin(t * 23.1) * .5) / 1.5, m * s * (Math.sin(t * 47.7 + 1) + Math.sin(t * 19.3) * .5) / 1.5];
};
})();
