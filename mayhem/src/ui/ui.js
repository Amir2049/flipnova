// HTML/CSS UI driven by the game: title (attract mode), lobby/join, HUD, banners, pause, settings, results.
import { ALL_OPEN } from '../game/steps.js';
import { levelAt } from '../render/levels.js';
import { LITE, liteChoice, smallLight } from '../render/lite.js';
import { SIG, SIGNATURES } from '../game/signature.js';
import * as THREE from 'three';
import { TRAITS, THEFT } from '../game/traits.js';
import { COL } from '../game/colossus.js';
import { FEAST } from '../game/feast.js';
import { FEEL } from '../game/feel.js';
import { NAMES } from '../game/tricks.js';
import { CHARACTERS } from '../game/assets.js';
import { charDef, mixOf, partOf } from '../game/mix.js';
import { PLAYER_COLORS } from '../game/game.js';
import { KB_LAYOUTS } from '../core/input.js';
import { LIGHT_PRESETS } from '../render/stage.js';
import { CONTROLS, saveControls, PAD_NAMES } from '../core/input.js';
import { MODES, MODE_KEYS, TEAM_NAMES, TEAM_COLORS } from '../game/modes.js';
import { sides } from '../game/modeCatalog.js';
import { TWISTS } from '../game/twists.js';
import { awards } from '../game/hype.js';
import { ARM_KO, ARM_ICON, ARM_WORD } from '../game/weaponsFx.js';
import { WHAT_KO, WHAT_SELF } from '../game/machines.js';
import { GHOST, RETURNS } from '../game/ghosts.js';
import { onlineUi } from './onlineUi.js';
import { clubUi } from './clubUi.js';
import { roadUi } from './roadUi.js';
import { workshopUi } from './workshopUi.js';
import { beltUi } from './beltUi.js';
import { pairFight, pairUp } from '../game/belt.js';
import { loadSet, turn, settingsOf, PLAIN, LEVEL_KEYS } from '../game/options.js';
import { rulesUi } from './rulesUi.js';
import { miniUi } from './miniUi.js';
import { fightUi, FIGHT } from './fightUi.js';
import { Announcer } from './announcer.js';
import { RECIPES } from '../game/cards.js';
import { cardsUi } from './cardsUi.js';
import { kitUi } from './kitUi.js';
import { KIT_KO } from '../game/kitsFx.js';
import { KIT_ICON } from '../game/kits.js';
import { STARS } from '../game/minis.js';
import { beastUi } from './beastUi.js';
import { botLook } from '../game/workshop.js';
import { BOSSES } from '../game/road.js';

const CHAR_KEYS = Object.keys(CHARACTERS);
const hex = (c) => '#' + new THREE.Color(c).getHexString();
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

/** why he went, in a few words: A did it, B went */
/** the lobby offers three games: FEED THE BEAST (the game), the mini games one after another, and the classic modes one at a time */
export function howLine(f, by, cause) {
  const how = by ? f.lastHow : '', fell = cause === 'fall' || cause === 'eaten';
  if (by && how === 'arm' && ARM_KO[f.lastArm]) return [ARM_ICON[f.lastArm], ARM_KO[f.lastArm]];
  if (by && f.lastKit && KIT_KO[f.lastKit] && (how === 'shot' || how === 'crow' || how === 'punch')) return [KIT_ICON[f.lastKit], KIT_KO[f.lastKit]];
  const mach = f.lastWhat && f.game.time - f.lastWhatT < 4 ? f.lastWhat : null; if (by && how === 'machine' && mach) return WHAT_KO[mach]; if (!by && mach) return WHAT_SELF[mach];
  if (!by) return fell ? ['🕳️', '{b} took a tumble!'] : ['💨', '{b} went poof!'];
  if (by && how === 'ice') return ['🧊', '{a} smashed {b} to ice!'];
  return { ate: ['😋', '{a} ate {b}!'], yank: ['🫳', '{a} dragged {b} off the edge!'], stomp: ['🦶', '{a} jumped on the fingers of {b}!'], fingers: ['✊', '{a} punched {b} off the ledge!'], throw: ['🤾', fell ? '{a} threw {b} overboard!' : '{a} threw {b} too hard!'],
    blast: ['💣', fell ? '{a} blew {b} off the island!' : '{a} blew {b} to bits!'], hit: ['💣', '{a} blew {b} away!'], sig: ['⭐', `{a} finished {b} with ${by.S?.name || 'a signature'}!`], pie: ['🥧', '{a} pied {b} off the edge!'], impact: ['📦', '{a} hit {b} with the furniture!'],
    kick: ['🦵', fell ? '{a} dropkicked {b} off the map!' : '{a} dropkicked {b}!'], cannon: ['🎳', '{a} bowled {b} over with a friend!'], pop: ['💥', '{a} popped {b}!'], ram: ['🐂', '{a} ran right through {b}!'], moon: ['🪐', '{b} was hit by {a}\'s moon!'], wind: ['💪', '{a} blew {b} away!'], spikes: ['🌵', '{b} hugged {a}. Ouch!'], laugh: ['🤡', '{a} had the last laugh on {b}!'], pinata: ['🪅', '{a} hit {b} with the piñata!'], bomber: ['💣', '{a} rolled a bomb over {b}!'] }[how]
    || (fell ? ['👊', '{a} knocked {b} off the island!'] : ['👊', '{a} flattened {b}!']);
}
export class UI {
  constructor(game, root) {
    this.g = game; this.root = root;
    game.ui = this; this.voice = new Announcer(game);
    this.layers = {};
    for (const n of ['loading', 'title', 'lobby', 'hud', 'pause', 'settings', 'help', 'album', 'results', 'touch']) {
      const l = el('div', 'layer ' + n); root.appendChild(l); this.layers[n] = l;
    }
    this.prevDev = new Map();
    this.portraits = new Map();
    this.nav = null;
    this.slots = [null, null, null, null];
    this.set = loadSet(); this.lobbyOpts = { fill: true, stars: STARS, mode: MODE_KEYS.indexOf('elimination'), boss: 0, pals: 1, apart: false };   // mode: a place in MODE_KEYS, -1 the mini games, -2 the giant road
    this.layers.loading.innerHTML = `<div class="loading">SCULPTING THE CLAY…<div class="pb"><i></i></div></div>`;
    this.show('loading');
  }
  progress(p) { const i = this.layers.loading.querySelector('.pb i'); if (i) i.style.width = (p * 100).toFixed(0) + '%'; }
  show(...names) {
    if (names[0] === 'hud' && this.g.input.touch.active && !names.includes('touch')) names.push('touch');   // phone controls ride along with the HUD
    for (const [k, l] of Object.entries(this.layers)) l.classList.toggle('on', names.includes(k)); this.current = names[0];
  }

  // ------------------------------------------------------------------ portraits (rendered from the real clay models)
  portrait(charKey, pal = 0) {
    const key = charKey + ':' + pal;
    if (this.portraits.has(key)) return this.portraits.get(key); if (this.g.assets.faces?.has(key)) return this.g.assets.faces.get(key);      // (finished pictures; only mixed fighters are drawn here)
    const g = this.g;
    const scene = new THREE.Scene();
    smallLight(scene, g.stage, 0.4);
    const key1 = new THREE.DirectionalLight(0xfff0d8, 3.2); key1.position.set(-1.5, 2.5, 3); scene.add(key1, new THREE.HemisphereLight(0xdfeaff, 0xb08a60, 1.0));
    const rim = new THREE.DirectionalLight(0xbfd8ff, 1.6); rim.position.set(2, 1, -2); scene.add(rim);
    const m = g.assets.character(charKey, charDef(charKey).palettes[pal]);
    m.scale.setScalar(charDef(charKey).scale);
    scene.add(m);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    // aim at the face, wherever this body keeps it, and step back from a big one
    m.updateMatrixWorld(true);
    const at = (n) => m.getObjectByName(n)?.getWorldPosition(new THREE.Vector3());
    const eye = at('eyeL'), mouth = at('mouth');
    const y = eye && mouth ? (eye.y + mouth.y) / 2 + 0.04 : 0.98, far = eye && mouth ? Math.min(1.35, Math.max(1, (eye.y - mouth.y) / 0.15)) * (partOf(charKey, 'h') === 'croco' ? 0.74 : 1) : 1;
    cam.position.set(0.55 * far, y + 0.2 * far, 1.7 * far); cam.lookAt(0, y, 0);
    const M = mixOf(charKey), soon = M && this.g.assets.faces?.get(`${M.h}:${M.p[0]}`);      // a mixed fighter: the picture of whose head it is, until his own is ready
    if (soon) { const at = `${soon}#${key}`; this.portraits.set(key, at); this._snap(scene, cam, 256, 256, (url) => { this.portraits.set(key, url); for (const i of document.images) if (i.src === at) i.src = url; }); return at; }
    const url = this._snap(scene, cam, 256, 256);
    this.portraits.set(key, url);
    return url;
  }
  /** a scene of its own, rendered once into a picture for the screens. then: take the answer when the graphics chip has it, without standing still for it */
  _snap(scene, cam, w, h, then = null) {
    const R = this.g.stage.renderer, rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
    const px = new Uint8Array(w * h * 4), draw = () => { const prev = R.getRenderTarget(), ptm = R.toneMapping; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam); R.setRenderTarget(prev); R.toneMapping = ptm; };
    const pic = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), row = w * 4;
      for (let y = 0; y < h; y++) img.data.set(px.subarray((h - 1 - y) * row, (h - y) * row), y * row);
      // to sRGB (render target is linear)
      for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) { const v = img.data[i + k] / 255; img.data[i + k] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
      ctx.putImageData(img, 0, 0); return c.toDataURL();
    };
    if (then) { const was = R.getRenderTarget(); R.setRenderTarget(rt); const made = R.compileAsync(scene, cam); R.setRenderTarget(was); made.then(() => { draw(); return R.readRenderTargetPixelsAsync(rt, 0, 0, w, h, px); }).then(() => then(pic())).catch(() => {}).finally(() => rt.dispose()); return null; }
    draw(); R.readRenderTargetPixels(rt, 0, 0, w, h, px); const url = pic(); rt.dispose();
    return url;
  }

  // ------------------------------------------------------------------ input edges for menus
  edges() {
    const out = [];
    for (const d of this.g.input.devices()) {
      const s = this.g.input.read(d), p = this.prevDev.get(d) || {};
      const e = { dev: d, s,
        up: s.mz < -0.5 && !(p.mz < -0.5), down: s.mz > 0.5 && !(p.mz > 0.5), left: s.mx < -0.5 && !(p.mx < -0.5), right: s.mx > 0.5 && !(p.mx > 0.5),
        ok: (s.jump && !p.jump) || (s.punch && !p.punch), back: (s.bomb && !p.bomb), start: s.start && !p.start, any: s.any && !p.any };
      if (e.any || e.up || e.down || e.left || e.right) this.lastDev = d;
      this.prevDev.set(d, s);
      out.push(e);
    }
    return out;
  }
  /** cols: how many stand side by side (a grid); without it, one column */
  setNav(buttons, cols = 0) { this.nav = { buttons, i: 0, cols }; this._focus(); }
  _focus() { if (!this.nav) return; this.nav.buttons.forEach((b, i) => b.classList.toggle('focus', i === this.nav.i)); this.nav.buttons[this.nav.i]?.onfocusnav?.(); }
  _navStep(E) {
    if (!this.nav) return; const now = performance.now(); if (now < (this.hushUntil || 0)) { if (E.some((e) => e.left || e.right || e.up || e.down || e.ok)) this.hushUntil = now + 750; return; }      // hands still fighting: wait until they rest
    for (const e of E) {
      if (this.nav.rows) {                                           // rows of different lengths (the workshop)
        const N = this.nav, R = N.rows, b = N.buttons[N.i]; let r = R.findIndex((x) => x.includes(b)), c = R[r].indexOf(b); const n = R[r].length, r0 = r, c0 = c;
        if (e.left) c = (c + n - 1) % n; else if (e.right) c = (c + 1) % n; else if (e.up || e.down) { r = (r + (e.up ? R.length - 1 : 1)) % R.length; c = Math.round(c / Math.max(1, n - 1) * (R[r].length - 1)); }
        if (r !== r0 || c !== c0) { N.i = N.buttons.indexOf(R[r][c]); this._focus(); this.g.audio.play('ui_hover'); } if (e.ok && performance.now() > (this.deafUntil || 0)) { N.buttons[N.i].click(); return true; } continue;
      }
      if (this.nav.cols) {
        const c = this.nav.cols, n = this.nav.buttons.length, i = this.nav.i, j = e.left ? i - 1 : e.right ? i + 1 : e.up ? i - c : e.down ? (i === n - 1 ? i : Math.min(n - 1, i + c)) : i;
        if (j !== i) { this.nav.i = (j + n) % n; this._focus(); this.g.audio.play('ui_hover'); }
        if (e.ok && performance.now() > (this.deafUntil || 0)) { this.nav.buttons[this.nav.i].click(); return true; } continue;
      }
      const flat = this.mode === 'online';                       // the room's buttons lie side by side
      if (e.up || (flat && e.left)) { this.nav.i = (this.nav.i + this.nav.buttons.length - 1) % this.nav.buttons.length; this._focus(); this.g.audio.play('ui_hover'); }
      if (e.down || (flat && e.right)) { this.nav.i = (this.nav.i + 1) % this.nav.buttons.length; this._focus(); this.g.audio.play('ui_hover'); }
      if (e.ok && performance.now() > (this.deafUntil || 0)) { this.nav.buttons[this.nav.i].click(); return true; }
    }
  }
  button(label, fn, cls = '') {
    const b = el('button', 'btn ' + cls, label);
    b.onclick = () => { this.g.audio.resume(); this.g.audio.play('ui_click'); fn(); };
    b.onmouseenter = () => { if (this.nav) { this.nav.i = this.nav.buttons.indexOf(b); this._focus(); } };
    return b;
  }

  // ------------------------------------------------------------------ title
  title() {
    const g = this.g; if (!g.net?.on) g.couch = null;
    if (!g.match || !g.attract) { g.settings.party = false; g.settings.mini = null; g.settings.mode = 'elimination'; g.settings.lives = 3; g.settings.step = undefined; Object.assign(g.settings, PLAIN); g.settings.tour = Math.floor(Math.random() * 7); }      // behind the title the bots play the main game
    if (!g.match || !g.attract) {      // behind the title: you and whoever wants the belt, one of them wears it
      const B = g.belt, r = B.rival, me = this._self(), here = g.assets.whole ? undefined : g.assets.here, seen = [], ok = (k) => ['h', 'b', 'a', 'l'].every((p) => g.assets.chars[partOf(k, p)]), as = (o) => (ok(o.key) ? { char: o.key, pal: o.pal } : botLook(Math.random, seen, here));
      g.startMatch([0, 1, 2, 3].map((i) => { const b = i === 0 ? as(me) : i === 1 ? as(r) : botLook(Math.random, seen, here); seen.push(b.char); return { name: 'BOT', charKey: b.char, palette: charDef(b.char).palettes[b.pal], pal: b.pal, isBot: true, skill: 0.75, belt: i === (B.mine ? 0 : 1) ? (B.mine ? B.n : r.n) : undefined }; }), { attract: true });
    }
    const L = this.layers.title;
    L.innerHTML = '';
    const logo = el('div', 'logo');
    const word = (txt, cols) => { const w = el('div', 'word'); [...txt].forEach((ch, i) => { const s = el('span', 'ch', ch === ' ' ? '&nbsp;' : ch); s.style.setProperty('--c', cols[i % cols.length]); s.style.setProperty('--r', ((i * 37) % 9 - 4) + 'deg'); s.style.setProperty('--y', ((i * 53) % 7 - 3) + 'px'); s.style.animationDelay = (-i * 0.07) + 's'; w.appendChild(s); }); return w; };
    logo.append(word('PROJECT', ['#ffc22e', '#ff7a3d', '#ffc22e']), el('br'), word('MAYHEM', ['#e8473a', '#3d8bff', '#4ad15a', '#ffc22e', '#e8473a', '#3d8bff']), el('br'), el('div', 'sub', 'CLAY WORLD · ARENA BRAWL'));
    const [menu, bs, hint] = this._titleMenu();
    L.append(logo, menu, el('div', 'hint', hint));
    this._drew = null; this.setNav(bs);
    this.show('title');
    this.mode = 'title';
  }

  help() {
    const L = this.layers.help;
    L.innerHTML = '';
    const p = el('div', 'panel');
    p.innerHTML = `<h2>HOW TO PLAY</h2><div class="help">
      <b class="hh">THE FIGHT</b> Knock everybody off the arena. The last one standing wins the round, <b>${FIGHT.rounds} rounds</b> win the match and the <b>belt</b>. Every round is in another arena, and every arena has a <b>machine</b>: punch it, step on its button or run into it, and it works for you. <br>
      <b>Clay cards</b>: before every round take one. You keep it for the whole match and they <b>stack</b>; whoever is behind sees one more. Some pairs make a third thing: find all ${RECIPES.length}.<br>
      <b>In the middle of a round</b> something arrives: a piñata, golden clay, a heart, a golden chicken, a big bomb, presents. Get there first.<br>
      <b>Weapons</b> fall from the sky: walk over one to take it, <b>PUNCH</b> swings it, <b>GRAB</b> throws it.<br><br>
      <b class="hh">YOUR HANDS</b> Three <b>punches</b> in a row end in your fighter's finisher; punches hit harder at a run. <b>Grab</b>, run, press again to <b>throw</b>; punch to break free. <b>Jump, then jump again at the top</b> to <b>slam</b>. <b>PUNCH in the air</b> while you run: a <b>dropkick</b>; miss and you lie there. When your ring glows, <b>hold PUNCH</b> and let go: your <b>big move</b>.<br>
      <b class="hh">EVERYBODY IS DIFFERENT</b> In the fight each fighter has <b>his own PUNCH</b> (some throw things: the dots at your feet are what you have left), <b>his own quick move</b> on the <b>TAUNT</b> button, a big move, and something only he can do. Read his card when you choose him.<br>
      <b>The edge</b>: awake hands catch it. <b>JUMP</b> climbs, <b>PUNCH</b> pulls down whoever stands over you.<br>
      <b>With a friend</b>: you two against two of them, for the same <b>belt</b>; the one with more knock-outs wears it. Throw your mate at them. Both <b>TAUNT</b> side by side: a <b>high five</b> heals you both.<br>
      <b>Out?</b> You come back as a ghost and drop pies on them.<br><br>
      <kbd>Keyboard A</kbd> ${KB_LAYOUTS.kbA.help}<br><kbd>Keyboard B</kbd> ${KB_LAYOUTS.kbB.help}<br>
      <kbd>Gamepad</kbd> Stick move · A jump · X punch · Y grab · B bomb · LB quick move · Start pause
      <div class="credits"><b>Credits</b> — Three.js (MIT) · Rapier (Apache-2.0) · Lilita One &amp; Nunito (OFL) · Bot AI ported from Ballistica by Eric Froemling (MIT) · Sound effects: Kenney, rubberduck, qubodup, StarNinjas, bart, EZduzziteh, pyranostudios (CC0);
      "Cartoony jump and bounce" YoFrankie! © 2008 Blender Foundation (CC-BY 3.0); "2 High Quality Explosions" Michel Baradari (CC-BY 3.0);
      "Free Crowd Cheering Sounds" Gregor Quendel (CC-BY 4.0); "Breeze" Sharm (CC-BY 3.0); "Fleshy Fight Sounds" Snabisch (OGA-BY 3.0) — all modified. No music.</div></div>`;
    const row = el('div', 'row-btns'); const b = this.button('BACK', () => this.title()), a = this.button('ALL MINI GAMES', () => { this.layers.help.classList.remove('on'); this.gamesScreen(); }); row.append(b, a); p.append(row);
    L.append(p); this.setNav([b, a]); this.show('help', 'title'); this.layers.title.classList.remove('on'); this.mode = 'help';
  }

  settingsPanel(from) {
    const g = this.g, L = this.layers.settings;
    L.innerHTML = '';
    const p = el('div', 'panel');
    p.innerHTML = '<h2>SETTINGS</h2>';
    const rows = [];
    const cyc = (label, get, opts, set) => {
      const r = el('div', 'setrow', `<span>${label}</span>`);
      const b = this.button(String(get()), () => { const i = (opts.indexOf(String(get()).split(' (')[0]) + 1) % opts.length; set(opts[i]); b.textContent = String(get()); }, 'small');
      r.append(b); p.append(r); rows.push(b);
    };
    const LK = { auto: 'up to this device', light: 'light (fast, cool)', full: 'full (strong devices)' }, was = this._wasLite ??= liteChoice.get();
    if (!LITE.only) cyc('Picture', () => liteChoice.get() + (liteChoice.get() === was ? (was === 'auto' ? ` (${LITE.on ? 'light' : 'full'} here)` : '') : ' (after BACK)'), Object.keys(LK), (v) => liteChoice.set(v));
    cyc('Graphics', () => g.settings.graphics + (g.settings.graphics === 'auto' ? ` (${levelAt(g.stage.level).name})` : ''), ['auto', 'high', 'medium', 'light', 'low'], (v) => g.setGraphics(v));
    cyc('Stop-motion poses', () => (g.settings.stopMotion ? g.settings.stopMotion + ' fps' : 'smooth'), ['24 fps', '12 fps', 'smooth'], (v) => g.setStopMotion(v === 'smooth' ? 0 : parseInt(v)));
    if (!LITE.on) cyc('Clay boil', () => (g.settings.boil ? 'on' : 'off'), ['on', 'off'], (v) => (g.settings.boil = v === 'on'));
    if (!LITE.on) cyc('Lighting', () => g.stage.presetName, Object.keys(LIGHT_PRESETS), (v) => { g.stage.applyPreset(v); g.settings.preset = v; });
    if (!LITE.on) cyc('Post-processing', () => (g.stage.post ? 'on' : 'off'), ['on', 'off'], (v) => (g.stage.post = v === 'on'));
    const SH = { off: 0, low: 0.5, normal: 1, strong: 1.5 };
    cyc('Screen shake', () => Object.keys(SH).find((k) => SH[k] === g.settings.shake) || 'normal', Object.keys(SH), (v) => { g.settings.shake = SH[v]; g.camera.shakeMul = SH[v]; g.saveFeel(); });
cyc('Bots', () => this.set.bots, ['auto', ...LEVEL_KEYS], (v) => this.setRules({ ...this.set, bots: v }));
    const ST = { steps: 'open as you play', all: 'everything', none: 'just the fight' }; cyc('Extras', () => ST[g.steps.way] + (g.steps.way === 'steps' ? ` (${g.steps.earned}/${ALL_OPEN})` : ''), Object.values(ST), (v) => g.steps.set(Object.keys(ST).find((k) => ST[k] === v)));
    cyc('Announcer', () => (g.settings.announcer === false ? 'off' : 'on'), ['on', 'off'], (v) => { g.settings.announcer = v === 'on'; g.saveFeel(); });
    cyc('Replays', () => (g.settings.replays ? 'on' : 'off'), ['on', 'off'], (v) => { g.settings.replays = v === 'on'; g.saveFeel(); });
    cyc('Vibration', () => (g.settings.rumble ? 'on' : 'off'), ['on', 'off'], (v) => { g.settings.rumble = v === 'on'; g.saveFeel(); });
    cyc('Run', () => (CONTROLS.runMode === 'hold' ? 'hold RUN button' : 'always'), ['always', 'hold RUN button'], (v) => { CONTROLS.runMode = v === 'always' ? 'always' : 'hold'; saveControls(); });
    for (const a of ['jump', 'punch', 'grab', 'bomb', 'run', 'taunt']) cyc('Pad ' + a.toUpperCase(), () => PAD_NAMES[CONTROLS.pad[a]], PAD_NAMES, (v) => { CONTROLS.pad[a] = PAD_NAMES.indexOf(v); saveControls(); });
    cyc('Volume', () => Math.round(g.audio.volume * 100) + '%', ['100%', '70%', '40%', '0%'], (v) => g.audio.setVolume(parseInt(v) / 100));
    const row = el('div', 'row-btns'); const back = this.button('BACK', () => (from === 'pause' ? this.pause(true) : liteChoice.get() !== was && !this.g.net?.on ? location.reload() : this.title())); row.append(back); p.append(row); rows.push(back);
    L.append(p); this.setNav(rows); this.show('settings', from === 'pause' ? 'hud' : 'title'); this.layers.title.classList.remove('on'); this.mode = 'settings';
  }

  // ------------------------------------------------------------------ lobby
  lobby() {
    this.mode = 'lobby';
    this.slots = this.slots.map((s) => (s ? { ...s, ready: false } : null));
    if (this.g.input.touch.active && !this.slots.some(Boolean)) this.slots[0] = this._mine('touch');      // a phone is one player, and he is here
    this.renderLobby();
    this.show('lobby');
  }
  /** the fighter this device played last (the online room remembers the same one) */
  _mine(dev, ready = false) { const s = this.g.net._slot(); return { dev, ...this.turnPal(s, 0), ready }; }
  /** one step through the fighters or the colours; gold only for those who earned it */
  _turnSlot(s, k, by) { Object.assign(s, k === 'char' ? this.turnChar(s, by) : this.turnPal(s, by)); this.g.audio.play('ui_hover'); }
  renderLobby() {
    const L = this.layers.lobby, O = this.lobbyOpts, road = O.mode === -2, duo = O.mode === MODE_KEYS.indexOf('teambrawl'), T = duo ? sides(this.slots.map((s) => ({ isBot: !s })), O.apart) : null; let pals = road ? O.pals : 0;
    L.innerHTML = '';
    const grid = el('div', 'slots');
    this.slots.forEach((s, i) => {
      const d = el('div', 'slot' + (s ? ' joined' : ''));
      d.style.setProperty('--pcol', hex(PLAYER_COLORS[i]));
      d.append(el('div', 'pc', 'P' + (i + 1))); if (T) { d.classList.add('side' + T[i]); d.append(el('div', 'side', TEAM_NAMES[T[i]])); }
      if (s) {
        const ck = this.slotKey(s), C = charDef(ck), sg = SIGNATURES[partOf(ck, 'h')];
        const img = el('img'); img.src = this.portrait(ck, s.pal); d.append(img);
        d.classList.toggle('haskit', this.kitGame(O.mode)); d.append(el('div', 'cname', C.name), ...(this.kitGame(O.mode) ? [this.kitCard(ck)] : [el('div', 'tag', C.tagline), el('div', 'sigline', `<b>${sg.name}</b><small>${sg.tip}</small>`)]), el('div', 'arrows', s.mix ? '◀ ▶ fighter' : '◀ ▶ fighter &nbsp; ▲ ▼ colour'),
          el('div', 'ready' + (s.ready ? ' on' : ''), s.ready ? 'READY!' : 'press JUMP/PUNCH'), el('div', 'dev', s.dev.startsWith('kb') ? KB_LAYOUTS[s.dev].label : s.dev.startsWith('gp') ? 'Gamepad ' + (+s.dev.slice(2) + 1) : s.dev));
        d.classList.add('interactive');
        d.onclick = () => { this._turnSlot(s, 'char', 1); this.renderLobby(); };
        if (s.dev === 'touch') {
          const r = el('div', 'netpick'); for (const [t, k, by, label] of [['◀', 'char', -1, 'previous fighter'], ['▶', 'char', 1, 'next fighter'], ...(s.mix ? [] : [['🎨', 'pal', 1, 'colour']])]) { const b = el('button', 'netb', t); b.setAttribute('aria-label', label); b.onclick = (e) => { e.stopPropagation(); this._turnSlot(s, k, by); this.renderLobby(); }; r.append(b); }
          d.querySelector('.ready').remove(); d.querySelector('.dev').remove(); d.querySelector('.arrows').remove(); d.append(r);
        }
      } else {
        const bot = road ? pals-- > 0 : O.fill || duo; d.append(el('div', 'join', this.g.input.touch.active ? (bot ? 'BOT' : 'empty') : bot ? 'press any button to join<br><small>(else: BOT)</small>' : 'press any button to join'));
      }
      grid.append(d);
    });
    const touch = this.g.input.touch.active || document.documentElement.classList.contains('touchdev');
    const bar = el('div', 'lobby-bar');
    const bs = [
      this.button('◀ BACK', () => { this.slots = [null, null, null, null]; this.title(); if (road) this.roadScreen(O.boss); }, 'small'),
      road ? this.button(`BOTS WITH YOU: ${O.pals}`, () => { O.pals = (O.pals + 1) % 4; this.renderLobby(); }, 'small') : duo ? this.button(this.sideWord(O.apart), () => { O.apart = !O.apart; this.renderLobby(); }, 'small') : this.button(this.lobbyOpts.fill ? 'EMPTY SEATS: BOTS' : 'EMPTY SEATS: NOBODY', () => { this.lobbyOpts.fill = !this.lobbyOpts.fill; this.renderLobby(); }, 'small'),
      ...(road ? [this.button('GIANT ' + this.bossLabel(O.boss), () => { O.boss = this.nextBoss(O.boss); this.renderLobby(); }, 'small')] : []),
      ...(road ? [] : [this.button(`GAME: ${this.playName(O.mode)}`, () => { O.mode = this.nextPlay(O.mode); this.renderLobby(); }, 'small'), ...(O.mode === -1 ? [this.button(`STARS TO WIN: ${O.stars}`, () => { O.stars = O.stars % 5 + 1; this.renderLobby(); }, 'small')] : [this.button(this.rulesWord(this.set, MODE_KEYS[O.mode]), () => this.rulesScreen({ mode: MODE_KEYS[O.mode], back: () => { this.mode = 'lobby'; this.renderLobby(); this.show('lobby'); } }), 'small')])]),
      this.button(this.botsWord(this.set), () => { this.setRules(turn(this.set, 'bots')); this.renderLobby(); }, 'small'),
      this.button(touch ? 'BUILD' : 'BUILD A FIGHTER', () => this.workshop('lobby'), 'small'),
      this.button(road ? 'FIGHT! ▶' : 'PLAY ▶', () => this.startFromLobby(), 'small'),
    ];
    { const go = bs[bs.length - 1]; go.style.setProperty('--bg', '#4ad15a'); go.style.setProperty('--fg', '#fff'); }
    bar.append(...bs);
    L.append(el('div', 'modehint', (road ? `${BOSSES[O.boss].name}: ${BOSSES[O.boss].how}` : this.playLines(O.mode, O.stars, this.set))));
    L.append(el('div', 'hint', touch ? 'Tap a card to change fighter · PLAY fills up with bots' : 'Join with any button · everyone READY starts · mouse: click a card to change fighter (or just press PLAY)'), grid, bar);
    L.querySelector('.hint').style.bottom = 'auto'; L.querySelector('.hint').style.top = '6%';
    L.querySelector('.hint').style.fontSize = '20px'; L.classList.add('lobby');
  }
  _lobbyInput(E) {
    let dirty = false;
    for (const e of E) {
      const si = this.slots.findIndex((s) => s && s.dev === e.dev);
      if (si < 0) {
        if (e.any && !(e.dev.startsWith('kb') && this.slots.some((s) => s?.dev === e.dev))) {
          const free = this.slots.indexOf(null);
          if (free >= 0) { this.slots[free] = free ? { dev: e.dev, char: free % 2, pal: 0, ready: false } : this._mine(e.dev); dirty = true; this.g.audio.play('ui_click'); }
        }
        if (e.start && e.dev.startsWith('kb')) { this.startFromLobby(); return; }
        continue;
      }
      const s = this.slots[si];
      if (e.left || e.right) { if (!s.ready) { this._turnSlot(s, 'char', e.right ? 1 : -1); dirty = true; } }
      if (e.up || e.down) { if (!s.ready) { this._turnSlot(s, 'pal', e.down ? 1 : -1); dirty = true; } }
      if (e.ok) { s.ready = true; dirty = true; this.g.audio.play('ui_click'); }
      if (e.back) { if (s.ready) s.ready = false; else this.slots[si] = null; dirty = true; this.g.audio.play('ui_back'); }
      if (e.start) { this.startFromLobby(); return; }
    }
    if (dirty) this.renderLobby();
    const joined = this.slots.filter(Boolean);
    if (joined.length && joined.every((s) => s.ready)) this.startFromLobby();
  }
  startFromLobby() {
    let joined = this.slots.map((s, i) => [s, i]).filter(([s]) => s);
    if (!joined.length) {   // FIGHT with nobody joined (a phone, or a mouse): the touch pad or keyboard A is P1
      this.slots[0] = this._mine(this.g.input.touch.active ? 'touch' : 'kbA', true);
      joined = [[this.slots[0], 0]];
    }
    { const m = this.slots.find(Boolean); try { localStorage.setItem('mayhem.online', JSON.stringify({ ...this.g.net._slot(), char: m.char, mix: m.mix || '', pal: m.pal, ready: false })); } catch { /* private mode */ } }
    const players = [], taken = this.slots.filter(Boolean).map((s) => this.slotKey(s)), look = () => { const b = botLook(Math.random, taken); taken.push(b.char); return b; }, road = this.lobbyOpts.mode === -2; let pals = road ? this.lobbyOpts.pals : 0;
    this.slots.forEach((s, i) => {
      if (s) { const ck = this.slotKey(s); players.push({ name: 'P' + (i + 1), charKey: ck, palette: charDef(ck).palettes[s.pal], pal: s.pal, color: PLAYER_COLORS[i], device: s.dev, isBot: false, ...(joined.length > 1 && this.g.couch?.seat === i ? { belt: this.g.couch.n } : {}) }); }
      else if (road ? pals-- > 0 : this.lobbyOpts.fill || this.lobbyOpts.mode === MODE_KEYS.indexOf('teambrawl') || (joined.length === 1 && players.length + (3 - i) < 2)) {
        const { char: ck, pal } = look(); players.push({ name: 'BOT ' + (i + 1), charKey: ck, palette: charDef(ck).palettes[pal], pal, color: PLAYER_COLORS[i], isBot: true });
      }
    });
    if (players.length < 2 && !road) { const { char: ck, pal } = look(); players.push({ name: 'BOT', charKey: ck, palette: charDef(ck).palettes[pal], pal, color: PLAYER_COLORS[1], isBot: true }); }
    this.g.practice = false; if (road || this.lobbyOpts.mode === -1) { Object.assign(this.g.settings, PLAIN); this.g.settings.bots = this.set.bots; } if (road) { this.g.settings.party = false; this.g.settings.mode = 'giantroad'; } else if (this.lobbyOpts.mode === -1) { this.g.newParty(this.g.minis.fresh ? 'gems' : null); this.g.settings.lives = 1; this.g.settings.roundsToWin = this.lobbyOpts.stars; } else this.fightSet(MODE_KEYS[this.lobbyOpts.mode], this.set); this.g.settings.apart = !!this.lobbyOpts.apart; this.g.settings.boss = this.lobbyOpts.boss; if (road) { this.g.settings.lives = this.set.lives; this.g.settings.roundsToWin = 1; }
    const two = this.lobbyOpts.mode === MODE_KEYS.indexOf('teambrawl') && joined.length === 2 && !this.lobbyOpts.apart ? pairFight(this.g.belt, this.set.bots) : null; this.g.startMatch(two ? pairUp(players, two) : players, { two });
    this.mode = 'match';
    this.nav = null;
    this.show('hud');
  }

  // ------------------------------------------------------------------ HUD
  buildHUD(players) {
    const L = this.layers.hud;
    L.innerHTML = '';
    const top = el('div', 'hud-top');
    this.cards = this.g.fighters.map((f, i) => {
      const c = el('div', 'card');
      c.style.setProperty('--pcol', hex(f.color)); c.style.setProperty('--r', (i % 2 ? 0.8 : -0.8) + 'deg');
      const img = el('img'); img.src = this.portrait(f.charKey, players[i].pal ?? 0);
      c.append(img, el('div', 'nm', '<span class="wins"></span>'), el('div', 'bar', '<i></i>'), el('div', 'lives'), el('div', 'buffs'), el('div', 'traits'), el('div', 'sig', `<i></i><b>${SIGNATURES[f.ownSig]?.name || ''}</b>`));
      if (players[i].belt !== undefined) { const b = el('img', 'cbelt'); b.src = this.beltPic(players[i].belt); c.append(b); }
      if (this.g.settings.mode === 'teambrawl') { c.style.order = f.team; c.classList.add('side' + f.team); }
      top.append(c);
      return c;
    });
    this.timerEl = el('div', 'timer', '2:00');
    this.bannerEl = el('div', 'banner');
    this.feedEl = el('div', 'feed'); this.hypeEl = el('div', 'hype'); this.hypeT = 0; this.hypeP = 0; this.twistEl = el('div', 'twistchip'); this.pickEl = null; this.pals = players.map((p) => p.pal ?? 0);
    this.giantEl = el('div', 'giantbar', '<img><div class="gw"><b></b><div class="pips"></div></div><em></em>'); this.giantOn = null;
    const feast = this.g.settings.mode === 'feast' && !this.g.training, kin = this.beastMode() && !this.g.training, big = (feast || kin || this.g.settings.mode === 'colossus' || this.g.settings.mode === 'giantroad') && !this.g.training; this.cards.forEach((c, i) => { if (players[i].boss) c.style.display = 'none'; }); if (this.g.settings.mode === 'giantroad') this.timerEl.style.display = 'none'; L.classList.toggle('clayhud', !!big); L.classList.toggle('minihud', !!this.g.mini || (!big && !this.g.training)); L.classList.toggle('fighthud', !this.g.mini || !!this.g.mini.arms); this.g.fighters.forEach((f, i) => this.cards[i]?.classList.toggle('mine', !f.isBot && (!this.g.net?.on || f.slot === this.g.net.me))); this._farClear(); L.classList.toggle('feasthud', feast || kin); L.classList.toggle('kinhud', kin); this.feastTipEl = null;
    if (big) this.cards.forEach((c) => { c.querySelector('.bar').className = 'claybar'; c.querySelector('.claybar').innerHTML = '<i></i>'.repeat(COL.target); if (feast) c.append(el('div', 'bites', '<i></i>'.repeat(this.g.mini?.win ?? FEAST.win))); if (kin) this.kinCard(c); });
    L.append(top, this.timerEl, this.twistEl, this.giantEl, this.bannerEl, this.hypeEl, this.feedEl);
  }
  /** COLOSSUS: while one stands, one bar says it all: who, how much clay is left on him, how long he still has to last */
  colossus(state, f) {
    const E = this.giantEl, Q = this.g.match?.rules?.boss; if (!E || this.g.attract || (Q && f !== Q)) return;      /* on the road the bar is his alone */
    if (state === 'off') { E.className = 'giantbar on bye'; this.giantOn = null; this.giantBye = 0.5; return; }
    this.giantOn = f; this.giantBye = 0; E.className = 'giantbar on' + (state === 'rise' ? ' rise' : ''); E.style.setProperty('--pcol', hex(f.color)); E.querySelector('img').src = this.portrait(f.charKey, this.pals?.[f.slot] ?? 0);
    E.querySelector('b').textContent = this._giantLine(f, state); E.dataset.k = '';
  }
  _giantLine(f, state) {
    if (state === 'rise') return `${f.def.name} is growing`; const road = this.g.match?.rules?.boss && this.g.match.rules, me = this._onlyMe() === f, q = f.sig;
    if (f.colossus && q.phase && f.S.answer) return me ? f.S.name + '!' : `${f.S.name}! ${{ jump: 'JUMP!', behind: 'GET BEHIND!', move: 'KEEP MOVING!', side: 'FIND THE GAP!' }[f.S.answer]}`;      // the bar is where everybody looks: say what is coming, and what to do about it
    if (road) return this.bossLine(road); if (this.g.match?.rules?.feast) return me ? 'THROW THEM ALL IN!' : `FEED HIM ${f.def.name.toUpperCase()}! ×2`; return me ? 'SURVIVE!' : `BRING DOWN ${f.def.name.toUpperCase()}`;
  }
  /** whose thumbs are on the glass: the seat that plays by touch, or the only person here */
  _thumbs() { const g = this.g, P = g.fighters.filter((f) => !f.isBot && !f.enemy); return (g.net?.on ? P.find((f) => f.slot === g.net.me) : P.find((f) => g.devices.get(f) === 'touch') || P.find((f) => g.devices.get(f) === 'all') || (P.length === 1 ? P[0] : null)) || null; }
  /** on a phone the buttons say what they do right now: CLIMB next to a giant, PULL on the rim, HIT on his back */
  _touchWords(f) {
    const g = this.g, s = g.training ? 'normal' : f.state /* a lesson names the plain buttons */, near = !g.training && !f.colossus && !f.holding && s === 'normal' && g.fighters.some((G) => G !== f && G.colossus && G.alive && G.state === 'normal' && !(f.team !== undefined && G.team === f.team) && Math.hypot(G.body.translation().x - f.body.translation().x, G.body.translation().z - f.body.translation().z) < 2);
    const D = g.match?.rules?.words?.(f), W = D || { grab: s === 'ride' || s === 'ledge' ? '' : f.holding && !g.training ? 'THROW' : f.arm && !g.training ? 'TOSS' : near ? 'CLIMB' : 'GRAB', punch: s === 'ride' ? 'HIT' : s === 'ledge' ? 'PULL' : f.arm && !g.training ? ARM_WORD[f.arm.kind] : g.stunts?.could(f) ? 'KICK' : f.hats?.length && f.sig.ready && !g.training ? 'HOLD!' : g.kits.on && f.kit && !g.training ? f.kit.atk.word : 'PUNCH', jump: f.wings ? 'FLY' : s === 'ride' ? 'LEAP' : s === 'ledge' ? 'CLIMB' : 'JUMP' }, key = W.grab + W.punch + W.jump; if (this._words === key) return; this._words = key;
    for (const k in W) { const b = this.layers.touch.querySelector('.tb.' + k); if (!b) { this._words = null; continue; } b.querySelector('b').textContent = W[k]; b.classList.toggle('now', /CLIMB|LEAP|PULL|KICK|HIT|THROW|HOLD|TOSS|SMASH|SWING|SLAP|BONG|FIRE|FREEZE/.test(W[k])); b.classList.toggle('off', !W[k]); const h = b.querySelector('small'); if (h) h.style.display = W[k] === 'GRAB' ? '' : 'none'; }
  }
  /** the one person playing on this screen, if there is exactly one */
  _onlyMe() { const g = this.g; if (g.net?.on) return g.fighters.find((f) => f.slot === g.net.me && !f.enemy) || null; const P = g.fighters.filter((f) => !f.isBot && !f.enemy); return P.length === 1 ? P[0] : null; }
  /** heads (heads.js) on a card: his own is gone, or somebody else's sits on it */
  _headCard(c, f) {
    const k = (f.headless ? '-' : '+') + (f.hats || []).map((h) => h.owner.slot + (h.big ? 'b' : '')).join(); if (c.dataset.hd === k || (k === '+' && !c.dataset.hd)) return; c.dataset.hd = k; c.classList.toggle('nohead', !!f.headless); c.querySelectorAll('.hat').forEach((e) => e.remove());
    (f.hats || []).forEach((h, i) => { const I = el('img', 'hat' + (h.big ? ' big' : '')); I.src = this.portrait(h.owner.charKey, this.pals[this.g.fighters.indexOf(h.owner)] ?? 0); I.style.setProperty('--i', i); c.append(I); });
  }
  /** a borrowed head: what to do with it, until he has done it a few times */
  _hatTip() {
    if (this.hatSeen === undefined) { try { this.hatSeen = parseInt(localStorage.getItem('mayhem.hats')) || 0; } catch { this.hatSeen = 0; } } const g = this.g, me = this._onlyMe(), on = !!me && !g.attract && !g.training && this.hatSeen < 6 && me.alive && me.hats?.length > 0 && me.sig.ready;
    if (!on) { if (this.hatEl) { this.hatEl.remove(); this.hatEl = null; if (me?.hatGo) { this.hatSeen++; try { localStorage.setItem('mayhem.hats', String(this.hatSeen)); } catch { /* private mode */ } } } return false; }
    if (this.tipEl) { this.tipEl.remove(); this.tipEl = null; } if (!this.hatEl?.isConnected) { this.hatEl = el('div', 'claytip'); this.layers.hud.append(this.hatEl); } const t = `<kbd>HOLD ${this.keyFor('punch')}</kbd> ${me.S.name} <i>${me.hats.length > 1 ? 'once' : 'once, then the head goes home'}</i>`; if (this.hatEl.dataset.t !== t) { this.hatEl.dataset.t = t; this.hatEl.innerHTML = t; } return true;
  }
  /** FEED THE BEAST: seven places on a card, and in each of them the face of who went in */
  _feastHud(R, dt) {
    this.g.fighters.forEach((f, i) => { const c = this.cards[i], E = R.eaten.get(f), n = R.bites.get(f), k = E.join() + '|' + (this._fly?.get(f) || 0); if (!c || c.dataset.bt === k) return; c.dataset.bt = k; const P = c.querySelector('.bites').children, show = E.length - (this._fly?.get(f) || 0);
      for (let j = 0; j < P.length; j++) { const s = j < show ? E[j] : -1, w = s < 0 ? null : this.g.fighters.find((x) => x.slot === s), v = w ? String(s) : ''; if (P[j].dataset.v === v) continue; P[j].dataset.v = v; P[j].className = w ? 'on' : ''; if (!w) P[j].style.removeProperty('--w'); P[j].style.backgroundImage = w ? `url(${this.portrait(w.charKey, this.pals?.[this.g.fighters.indexOf(w)] ?? 0)})` : ''; if (w) P[j].style.setProperty('--w', hex(w.color)); } c.classList.toggle('last', n === FEAST.win - 1); c.classList.toggle('lead', R.top === f && n > 0); });
    this.timerEl.classList.toggle('starve', R.starving); this._feastTip(R, dt);
  }
  /** a bite: the face of who was eaten flies out of the mouth and onto the card of who sent him */
  bite(f, who, p, k, n) {
    const L = this.layers.hud, c = this.cards?.[this.g.fighters.indexOf(f)]; if (!c || this.g.attract) return; const P = c.querySelector('.bites')?.children; if (!P) return;
    const N = this.g.net, mine = !f.isBot && (!N?.on || f.slot === N.me); if (mine) { const G = this.g.belly.feed(k); if (G) this.gift = G; }
    const v = new THREE.Vector3(p.x, p.y, p.z).project(this.g.stage.camera), B = L.getBoundingClientRect(), x0 = (v.x * 0.5 + 0.5) * B.width, y0 = (-v.y * 0.5 + 0.5) * B.height, Z = B.width / (L.offsetWidth || B.width) || 1; this._fly ||= new Map();
    for (let i = 0; i < k; i++) { const slot = P[n - k + i]; if (!slot) continue; this._fly.set(f, (this._fly.get(f) || 0) + 1); const q = slot.getBoundingClientRect(), I = el('img', 'fly'); I.src = this.portrait(who.charKey, this.pals?.[this.g.fighters.indexOf(who)] ?? 0); L.append(I);
      const x1 = q.left - B.left + q.width / 2, y1 = q.top - B.top + q.height / 2, land = () => { I.remove(); this._fly.set(f, Math.max(0, (this._fly.get(f) || 0) - 1)); if (!slot.isConnected || !this.g.match?.rules?.feast) return; this._feastHud(this.g.match.rules, 0); if (!slot.dataset.v) return; c.classList.remove('up'); void c.offsetWidth; c.classList.add('up'); slot.classList.add('new'); if (this.g.match?.state === 'fight') this.g.audio.play('stamp', { vol: 0.45, pitch: 1.5 }); };
      const A = I.animate([{ transform: `translate(${x0 / Z}px, ${y0 / Z}px) translate(-50%, -50%) scale(.3) rotate(0deg)` }, { transform: `translate(${x0 / Z}px, ${(y0 - 90) / Z}px) translate(-50%, -50%) scale(1.5) rotate(-14deg)`, offset: 0.3, easing: 'ease-in' }, { transform: `translate(${x1 / Z}px, ${y1 / Z}px) translate(-50%, -50%) scale(.42) rotate(0deg)` }], { duration: 750, delay: 140 * i, easing: 'ease-out', fill: 'backwards' }); A.onfinish = land; A.oncancel = land; }
  }
  /** the first fights: one line at the bottom when it matters, gone when the thing is done, a few times per device */
  _feastTip(R, dt) {
    const g = this.g, m = g.match, me = this._onlyMe(), B = R.B; if (this.fSeen === undefined) { try { this.fSeen = JSON.parse(localStorage.getItem('mayhem.feast')) || {}; } catch { this.fSeen = {}; } if (typeof this.fSeen !== 'object') this.fSeen = {}; } if (this._hatTip()) return this._ftip('');
    if (!me || g.attract || m.state !== 'fight') return this._ftip(''); const S = this.fSeen, a = R.aims.has(me) && !me.alive, w = B.mode === 'wide' || B.mode === 'warn', k = (x) => `<kbd>${this.keyFor(x)}</kbd>`, n = (x) => S[x] || 0;
    const id = a ? (me.respawnT < FEAST.aim && n('aim') < 5 ? 'aim' : '') : me.state === 'ledge' ? (n('ledge') < 4 ? 'ledge' : '') : me.colossus ? (n('big') < 2 ? 'big' : '') : w && n('wide') < 4 ? 'wide' : n('hit') < 1 ? 'hit' : n('goal') < 1 ? 'goal' : R.n(me) > 13 && n('clay') < 2 ? 'clay' : '';
    if (id !== this.fId) { const was = this.fId; this.fId = id; if (was && was !== 'hit') { S[was] = n(was) + 1; this._saveF(); } } if (id === 'hit' && R.bites.get(me) > 0) { S.hit = 1; this._saveF(); } this.fT = id === 'goal' ? (this.fT || 0) + dt : 0; if (this.fT > 6) { S.goal = 1; this._saveF(); this.fId = ''; }
    this._ftip({ aim: `${k('move')} POINT: HE SPITS YOU OUT ON THEIR HEADS`, ledge: `${k('jump')} CLIMB BEFORE HE SNAPS`, big: 'YOU ARE A GIANT: THROW THEM ALL IN', wide: `${k('grab')} THROW THEM IN HIS MOUTH: IT COUNTS <i>×2</i>`, hit: `${k('punch')} KNOCK THEM OFF THE ISLAND: HE EATS THEM`, goal: `FIRST TO ${FEAST.win} BITES WINS <i>${R.bites.get(me)}/${FEAST.win}</i>`, clay: `${COL.target} CLAY AND YOU ARE A GIANT <i>${R.n(me)}/${COL.target}</i>` }[id] || '');
  }
  _saveF() { try { localStorage.setItem('mayhem.feast', JSON.stringify(this.fSeen)); } catch { /* private mode */ } }
  _ftip(t) { if (!t) { this.feastTipEl?.remove(); this.feastTipEl = null; return; } if (!this.feastTipEl?.isConnected) { this.feastTipEl = el('div', 'claytip'); this.layers.hud.append(this.feastTipEl); } if (this.feastTipEl.dataset.t !== t) { this.feastTipEl.dataset.t = t; this.feastTipEl.innerHTML = t; } }
  /** what he has in his belly, and what he will burp up next */
  bellyLine() {
    const B = this.g.belly, N = B.next, D = el('div', 'belly'); const got = this.gift; this.gift = null; D.innerHTML = `<b>${got ? `BURP! HE FOUND ${got.name}` : 'HIS BELLY'}</b><span><i style="width:${N ? Math.round((B.n - B.last) / (N.at - B.last) * 100) : 100}%"></i></span><small>${N ? `${N.at - B.n} more ${N.at - B.n === 1 ? 'bite' : 'bites'}: ${N.name.toLowerCase()}` : 'he has everything there is'}</small>`; if (got) D.classList.add('got'); return D;
  }
  /** the first time somebody plays it: one line at the bottom, gone when the thing is done, once per device */
  _clayTip(m, dt) {
    if (this._hatTip()) return;
    if (this.tipStep === undefined) { try { this.tipStep = Math.min(5, Math.max(0, parseInt(localStorage.getItem('mayhem.clay')) || 0)); } catch { this.tipStep = 0; } }
    const me = this._onlyMe(), R = m.rules, S = me?.stats; if (this.tipStep >= 5 || !me || this.g.attract || m.state !== 'fight') { if (this.tipEl) { this.tipEl.remove(); this.tipEl = null; } return; }
    if (this.tipFor !== me) { this.tipFor = me; this.tipT = 0; this.tipBase = null; } const B = (this.tipBase ||= { chips: S.chips || 0, lumps: S.lumps || 0, ride: S.rideHits || 0, got: S.catches || 0 }); this.tipT += dt; const n = R.n(me), G = R.giant; if (this.tipStep === 3 && (!G || G === me)) this.tipT = 0; if (this.tipStep === 4 && R.boss) return;
    const done = [() => (S.chips || 0) - B.chips >= 2, () => (S.lumps || 0) - B.lumps >= 3, () => me.colossus || R.rising || G || this.tipT > 14, () => (S.rideHits || 0) > B.ride || (!G && this.tipSaw) || this.tipT > 18, () => (S.catches || 0) > B.got || this.tipT > 20][this.tipStep]();
    if (this.tipStep === 3 && G) this.tipSaw = true;
    if (done) { this.tipStep++; this.tipT = 0; this.tipBase = null; this.tipSaw = !!G; try { localStorage.setItem('mayhem.clay', String(this.tipStep)); } catch { /* private mode */ } if (this.tipEl) { this.tipEl.remove(); this.tipEl = null; } if (this.tipStep < 5) this.g.audio.play('powerup_pickup', { vol: 0.5, pitch: 1.3 }); return; }
    const text = [`<kbd>${this.keyFor('move')}</kbd> MOVE <kbd>${this.keyFor('punch')}</kbd> HIT THEM: THEIR CLAY FLIES OFF`, 'RUN OVER THE CLAY: IT STICKS TO YOU', `20 CLAY AND YOU TURN INTO A GIANT <i>${n}/20</i>`, !G ? '' : G === me ? 'SURVIVE UNTIL THE CLOCK RUNS OUT' : `<kbd>${this.keyFor('grab')}</kbd> AT THE GIANT: CLIMB HIM, PUNCH HIS HEAD`, `<kbd>${this.keyFor('grab')}</kbd> JUST BEFORE A FIST LANDS: IT IS YOURS`][this.tipStep];
    if (!text) { if (this.tipEl) { this.tipEl.remove(); this.tipEl = null; } return; }
    if (!this.tipEl?.isConnected) { this.tipEl = el('div', 'claytip'); this.layers.hud.append(this.tipEl); } if (this.tipEl.dataset.t !== text) { this.tipEl.dataset.t = text; this.tipEl.innerHTML = text; }
  }
  /** the little portrait lives: it flinches, sees stars, swings when he hangs, and a won round drops its star in */
  _face(c, f) {
    const s = !f.alive ? (this.g.match.rules?.rider === f ? '' : 'gone') : f.state === 'ledge' ? 'hang' : f.state === 'ko' ? 'dizzy' : ''; if (c.dataset.fs !== s) { c.classList.remove('gone', 'hang', 'dizzy'); if (s) c.classList.add(s); c.dataset.fs = s; }
    const h = f.hp; if (h < (c._hp ?? h) - 12) { c.classList.remove('ouch'); void c.offsetWidth; c.classList.add('ouch'); } c._hp = h;
    const w = this.g.match.wins.get(f) || 0; if (w > (c._w ?? w)) { const W = c.querySelector('.wins'); W.classList.remove('new'); void W.offsetWidth; W.classList.add('new'); } c._w = w;
  }
  _clayHud(m, dt) {
    const R = m.rules; if (R.raises) this._raiseHud(R, dt); else if (R.turns) this._turnHud(R, dt); else if (R.wishes) this._wishHud(R, dt); else if (R.feast) this._feastHud(R, dt); else this._clayTip(m, dt);
    this.g.fighters.forEach((f, i) => {
      const c = this.cards[i], C = R.clay.get(f); if (!c || !C) return; const key = C.own + '|' + C.skin.join(',');
      if (c.dataset.cl !== key) {
        const was = +(c.dataset.n || 0), n = C.n; c.dataset.cl = key; c.dataset.n = n; const P = c.querySelector('.claybar').children;
        for (let k = 0; k < P.length; k++) { const on = k < n, s = k < C.own ? f.slot : C.skin[k - C.own]; P[k].className = on ? 'on' : ''; P[k].style.background = on ? hex(s < 0 ? 0xc07a4a : this.g.fighters.find((x) => x.slot === s)?.color ?? 0xc07a4a) : ''; }
        c.classList.remove('up', 'down'); void c.offsetWidth; if (was) c.classList.add(n > was ? 'up' : 'down'); c.classList.toggle('near', n >= COL.target - 3 && !f.colossus);
      }
      c.classList.toggle('giant', !!f.colossus);
    });
    const E = this.giantEl, G = this.giantOn; if (R.boss && G) { const t = this._giantLine(G, 'on'), b = E.querySelector('b'); if (b.textContent !== t) b.textContent = t; E.classList.toggle('mega', G.sig.phase === 'charge' && !!G.colossus); this.timerEl.style.visibility = 'hidden'; return this._bossHud(R); }
    if (this.giantBye > 0 && (this.giantBye -= dt) <= 0) E.className = 'giantbar'; this.timerEl.style.visibility = E.classList.contains('on') ? 'hidden' : '';
    if (!G) return; const left = Math.max(0, R.n(G) - COL.line + 1), of = Math.max(left, COL.target - COL.line + 1), sec = R.giant ? Math.max(0, Math.ceil(R.hold)) : Math.round(R.final ? COL.final : COL.hold[Math.min(R.falls, COL.hold.length - 1)]), k = left + '/' + of + '/' + sec + (R.giant ? 1 : 0);
    if (R.giant) { const t = this._giantLine(G, 'on'), b = E.querySelector('b'); if (b.textContent !== t) { b.textContent = t; E.classList.toggle('mega', !!G.sig.phase); } }
    if (E.dataset.k !== k) { E.dataset.k = k; E.querySelector('.pips').innerHTML = Array.from({ length: of }, (_, j) => `<i class="${j < left ? 'on' : ''}"></i>`).join(''); const T = E.querySelector('em'); if (T.textContent !== String(sec)) { T.textContent = sec; T.classList.remove('t'); void T.offsetWidth; T.classList.add('t'); } E.classList.toggle('hot', !!R.giant && sec <= 5); }
  }
  banner(text, color = '#ffc22e', sub = '', dur = 1.2) {
    if (!this.bannerEl) return;
    this.bannerEl.style.setProperty('--c', color);
    this.bannerEl.innerHTML = text + (sub ? `<span class="small">${sub}</span>` : '');
    this.bannerEl.style.display = 'block';
    this.bannerT = dur; this.bannerAge = 0;
  }
  /** one headline at a time (hype.js): a better story takes over, a smaller one is dropped */
  hype(h, f) {
    this.voice.hype(h);
    if (this.g.attract || !this.hypeEl || (this.hypeT > 0.5 && h.p < this.hypeP) || (this.bannerT > 0.25 && h.p < 9)) return;
    if (this.g.mini && (h.p < 7 || this.g.match?.state !== 'fight' || (this.bannerT > 0.25 && h.p < 12))) return;      // a mini game is half a minute: only what matters, and one thing at a time
    const E = this.hypeEl; E.className = 'hype'; void E.offsetWidth; E.className = 'hype on p' + Math.min(3, Math.floor(h.p / 3));
    E.style.setProperty('--c', f ? hex(f.color) : '#ffe25a');
    E.innerHTML = (f ? `<img src="${this.portrait(f.charKey, this.pals?.[f.slot] ?? 0)}">` : '') + `<div><b>${h.text}</b>${h.sub ? `<small>${h.sub}</small>` : ''}</div>`;
    this.hypeT = 1.9; this.hypeP = h.p;
  }
  /** three cards for the last player (twists.js). Redrawn only when the choice moves */
  twistPick(P) {
    this.pickEl?.remove(); this.bannerT = 0; if (this.bannerEl) this.bannerEl.style.display = 'none';
    const E = (this.pickEl = el('div', 'pick interactive')); E.style.setProperty('--pcol', hex(P.who.color));
    E.innerHTML = `<div class="ph"><img src="${this.portrait(P.who.charKey, this.pals?.[P.who.slot] ?? 0)}"><span><b>${P.who.name}</b> ${P.who.name === 'YOU' ? 'are' : 'is'} last: ${P.bot ? 'choosing the rule…' : 'pick the rule!'}</span></div>`;
    const row = el('div', 'cards'); P.cards.forEach((k, i) => { const T = TWISTS[k], c = el('div', 'tw', `<i>${T.icon}</i><b>${T.name}</b><small>${T.line}</small>`); c.style.setProperty('--tc', T.color); c.onclick = () => { const N = this.g.net; if (N?.on) { if (P.who.slot === N.me) N.cmd({ k: 'pick', i }); } else if (!P.bot) P.choose(i); }; row.append(c); });
    E.append(row, el('div', 'pt', '<i></i>')); this.layers.hud.append(E); this.pickState = '';
  }
  _pick() {
    const P = this.g.match?.pick; if (!P) { if (this.pickEl) { this.pickEl.remove(); this.pickEl = null; this.layers.hud.classList.remove('drafting'); } return; }
    if (!this.pickEl) return; if (P.draft) { this._draft(P); return; }
    const key = P.i + '|' + P.done; if (key !== this.pickState) {
      if (this.pickState) this.g.audio.play(P.done ? 'powerup_pickup' : 'ui_hover');
      this.pickState = key; [...this.pickEl.querySelectorAll('.tw')].forEach((c, i) => { c.className = 'tw' + (i === P.i ? ' on' : '') + (P.done ? (i === P.i ? ' got' : ' lost') : ''); });
    }
    this.pickEl.querySelector('.pt i').style.width = P.done ? '0' : Math.max(0, 100 * (1 - P.t / (P.bot ? P.T.bot : P.T.time))) + '%';
  }
  twistOn(T, now = false) { if (this.twistEl) { this.twistEl.innerHTML = `${T.icon} ${T.name}`; this.twistEl.style.setProperty('--tc', T.color); this.twistEl.classList.add('on'); } if (!now) this.twistNow = T; }
  /** the replay: bars top and bottom, everything else out of the way */
  replay(on, by, v) {
    this.layers.hud.classList.toggle('replaying', on); this.layers.touch.classList.toggle('replaying', on); this.repEl?.remove(); this.repEl = null;
    if (on) { this.repEl = el('div', 'replay', `<i></i><i></i><b>REPLAY</b><span><em style="color:${hex(by.color)}">${by.def.name}</em> on <em style="color:${hex(v.color)}">${v.def.name}</em></span>`); this.root.append(this.repEl); }
  }
  /** a toast at a place in the world instead of over a fighter (ghosts) */
  toastAt(p, text, cls = '') { this.toast({ center: (o) => o.set(p.x, p.y - 0.6, p.z) }, text, cls); }
  roundIntro(r) { this.voice.round(r); this.layers.hud.classList.remove('over'); if (this.twistEl) this.twistEl.style.visibility = ''; if (this.g.attract || this.g.training) return; if (this.g.mini) { this.twistEl?.classList.remove('on'); this.miniCard(this.g.mini); return; } const M = this.g.match, tw = this.twistNow; this.twistNow = null; if (!M?.twist) this.twistEl?.classList.remove('on');
    const need = this.g.settings.roundsToWin - 1, mp = need > 0 && !M.rules?.coop ? this.g.fighters.filter((f) => (M.wins.get(f) || 0) === need) : [];
    if (mp.length) this.g.later(1.55, () => { if (this.g.match === M && M.state === 'intro') this.hype({ p: 1, text: 'MATCH POINT!', sub: mp.length > 1 ? mp.map((f) => f.name).join(' and ') + ' need one more' : 'one more star and it is over' }, mp.length === 1 ? mp[0] : null); });
 if (M?.rules?.boss) { this.bossCard(M.rules); this.countdown = 0; return; } if (this.arenaCard(r)) return; const w = this.g.arena?.world?.label; const S = this.g.arena?.slabs?.S; if (M?.title && this.g.belt.fresh && !M.rules.wishes) { this.banner('TITLE FIGHT', '#ffc22e', `Throw them in his mouth · ${FEAST.win} bites and the belt is yours`, 1.7); this.countdown = 2.6; return; } if (S && M?.rules?.raises) { this.banner('RAISE YOUR BEAST', S.color, 'bring clay to your egg · then ride what hatched', 2.1); this.countdown = 2.8; return; } if (S && M?.rules?.wishes) { const W = M.rules.W; this.banner(W.say, S.color, M.title ? `${W.how} · first to ${W.win} takes the belt` : `${W.how} · first to ${W.win}`, 2.1); this.countdown = 2.8; return; } if (S && M?.rules?.turns) { this.banner('BE THE BEAST', S.color, r === 1 ? 'everybody has one turn as the monster · most points win' : `${S.name} · ${NAMES[M.rules.kind]} lives here`, 1.9); this.countdown = 2.6; return; } if (S && M?.rules?.feast && r === 1) { this.banner('FEED THE BEAST', S.color, `first to ${FEAST.win} bites · ${S.rule}`, 1.9); this.countdown = 2.6; return; } if (S && M?.rules?.clayRules) { this.banner(S.name, S.color, S.rule, 1.7); this.countdown = 2.6; return; } if (S) { const K = MODES[this.g.settings.mode]; this.banner(K.label, S.color, `${S.name}: ${(S.other || S.rule).toLowerCase()} · ${K.short}`, 1.9); this.countdown = 2.6; return; } this.banner(this.g.settings.party ? MODES[this.g.settings.mode].label : 'ROUND ' + r, '#ffc22e', (w ? w + ' · ' : '') + (MODES[this.g.settings.mode]?.short || 'get ready…'), 1.5); this.countdown = 2.6; }
  fight() { this._cardAway(); if (this.g.attract || this.g.training) return; if (!this.g.match.rules?.turns) this.voice.say('fight'); if (this.g.mini) { if (!this.g.match.rules.turns) this.banner('GO!', '#7ee07a', '', 0.7); this.g.audio.play('countdown_tick', { pitch: 1.5 }); return; } if (this.g.match?.rules?.boss) this.bossFight(this.g.match.rules); this.banner('FIGHT!', '#e8473a', '', 0.9); this.g.audio.play('countdown_tick', { pitch: 1.5 }); }
  winsLine(n) { return n === 'YOU' ? 'YOU WIN!' : `${n} WINS`; }
  roundEnd(w, m) { this.voice.over(w, m); if (this.hypeEl) { this.hypeEl.classList.remove('on'); this.hypeT = this.hypeP = 0; }
    if (this.g.attract) return;
    const R = m.result || {}; this.layers.hud.classList.toggle('over', !!R.how);
    if (this._quiet()) { for (const o of this.toasts || []) o.t.remove(); if (this.twistEl) this.twistEl.style.visibility = 'hidden'; }
    if (m.two && this.beltBanner()) { /* two friends and the belt */ }
    else if (R.team !== undefined && !this.g.mini) this.banner(this.teamWins(R.team), hex(TEAM_COLORS[R.team]), `round ${m.round}`, 3);
    else if (R.boss !== undefined) this.banner(R.won ? 'GIANT DOWN!' : 'HE GOT AWAY', R.won ? '#7ee07a' : '#e8473a', R.won ? `${R.left} seconds left` : `${R.rest} clay left on him`, 3);
    else if (R.coop) this.banner(R.won ? 'VICTORY!' : 'GAME OVER', R.won ? '#7ee07a' : '#e8473a', `score ${R.score}`, 3);
    else if (w && this.beltBanner(w)) { /* a title fight says what it was about */ }
    else if (this.g.mini) this.miniEnd(w, m);
    else if (w && m.rules?.raises) this.banner(`${w.def.name.toUpperCase()} WINS`, hex(w.color), `${w.name}'s ${NAMES[m.rules.kindOf.get(w)]} is the biggest: ${m.rules.mass(w)}`, 3);
    else if (w && m.rules?.wishes) this.banner(`${w.def.name.toUpperCase()} WINS`, hex(w.color), `${NAMES[m.rules.kind]} is happy: ${m.rules.pts.get(w)} points`, 3);
    else if (w && R.how === 'turns') this.banner(`${w.def.name.toUpperCase()} WINS`, hex(w.color), `${w.name} has ${m.rules.pts.get(w)} points`, 3);
    else if (w && (R.how === 'feast' || R.how === 'full')) this.banner(`${w.def.name.toUpperCase()} WINS`, hex(w.color), `${w.name} fed him ${m.rules.bites.get(w)} bites`, 3);
    else if (w && R.how) this.banner(`${w.def.name.toUpperCase()} WINS`, hex(w.color), R.how === 'stand' ? (w.isBot ? 'nobody could bring it down' : `nobody could bring ${w.name} down`) : 'took down the last giant', 3);
    else if (w) this.banner(this.winsLine(w.name), hex(w.color), `${w.def.name} takes round ${m.round}`, 3);
    else this.banner('DRAW!', '#ffffff', '', 3);
  }
  feed(f, by, cause) {
    if (this.g.attract || !this.feedEl) return; const me = this.g.lone; if (me && f !== me && by !== me) return;      // one person: only what concerns him
    const d = el('div');
    const name = (x) => `<b style="--pc:${hex(x.color)}">${x.name}</b>`;
    const [icon, line] = howLine(f, by, cause); d.innerHTML = `<i>${icon}</i>` + line.replace('{b}', () => name(f)).replace('{a}', () => name(by || f));
    this.feedEl.append(d);
    while (this.feedEl.children.length > 4) this.feedEl.firstChild.remove();   // at most four lines: busy co-op waves flooded the screen
    setTimeout(() => d.remove(), 4000);
  }
  /** hanging off the rim: what the hands can do, over the head of a person until they have done it three times */
  hang(f, on) {
    this.hangs ??= new Map(); const old = this.hangs.get(f); if (old) { old.classList.add('bye'); this.hangs.delete(f); setTimeout(() => old.remove(), 160); }
    if (!on || f.isBot || this.g.attract || (this.g.net?.on && f.slot !== this.g.net.me)) return;
    if (f.state === 'ride') { this.rideSeen = (this.rideSeen || 0) + 1; if (this.rideSeen > 4) return; const E = el('div', 'hangtip', this.g.input.touch.active ? '<b>HIT</b> his head <b>LEAP</b> off' : '<b>PUNCH</b> hit him <b>JUMP</b> leap off'); this.layers.hud.append(E); this.hangs.set(f, E); this._hangs(); return; }
    this.hangSeen = (this.hangSeen || 0) + 1; if (this.hangSeen > 3 * (this.g.fighters.filter((x) => !x.isBot && !x.enemy).length || 1)) { this.toast(f, 'HANG ON!', 'score'); return; }
    const E = el('div', 'hangtip', this.g.input.touch.active ? '<b>CLIMB</b> up <b>PULL</b> them down' : '<b>JUMP</b> climb <b>PUNCH</b> pull them down'); this.layers.hud.append(E); this.hangs.set(f, E); this._hangs();
  }
  _hangs() {
    if (!this.hangs?.size) return; const q = new THREE.Vector3();
    for (const [f, E] of this.hangs) { if (!f.parked) { this.hang(f, false); continue; } f.headPos(q); q.add((this._up3 ??= new THREE.Vector3()).set(0, 1.45, 0).applyQuaternion(this.g.stage.camera.quaternion)); q.project(this.g.stage.camera); const w = 1 + 50 * (E.offsetWidth || 260) / (window.innerWidth || 1280); E.style.left = Math.min(100 - w, Math.max(w, (q.x * 0.5 + 0.5) * 100)) + '%'; E.style.top = Math.min(92, Math.max(this.giantEl?.classList.contains('on') ? 5 + 100 * (this.giantEl.getBoundingClientRect().bottom + E.offsetHeight) / (window.innerHeight || 720) : 20, (-q.y * 0.5 + 0.5) * 100)) + '%'; }
  }
  _farClear() { for (const e of this.farEls || []) e?.remove(); this.farEls = []; this.meEl?.remove(); this.meEl = null; }
  /** who is who over their heads: my friend in a team, online or here; several people at one screen: P1, P2 */
  _names(me, on) {
    const g = this.g, N = (this.nameEls ||= new Map()), M = this.mode === 'match' && !g.replay?.playing && !g.attract && !g.mini && g.match, want = new Set(); if (M) for (const f of g.fighters) if (!f.isBot && !f.enemy && f.alive && f !== me && (me ? on && f.team !== undefined && f.team === me.team : !g.net?.on)) want.add(f);
    for (const [f, e] of N) if (!want.has(f)) { e.remove(); N.delete(f); } if (!want.size) return; const L = this.layers.hud, V = this._nv ||= new THREE.Vector3(), W = L.clientWidth, H = L.clientHeight;
    for (const f of want) { let e = N.get(f); if (!e) { e = el('div', 'memark mate', '<b></b>'); e.firstChild.textContent = f.name; e.style.setProperty('--pcol', hex(f.color)); L.append(e); N.set(f, e); } f.center(V); V.y += 1.25; V.project(g.stage.camera); e.style.transform = `translate(${((V.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-V.y * 0.5 + 0.5) * H).toFixed(1)}px)`; }
  }
  /** one person on this screen: a mark over his own head, and whoever is outside the picture has his face at its edge */
  _far() {
    const g = this.g, me = g.lone, on = me && this.mode === 'match' && g.camera.near && !g.replay?.playing; this._names(me, on); if (!on) { if (this.meEl) this._farClear(); return; }
    const L = this.layers.hud, Z = (this._farZ ||= { n: 0 }); if (Z.n-- <= 0) { Z.n = 45; Z.w = L.clientWidth; Z.h = L.clientHeight; } const W = Z.w, H = Z.h, V = this._fv ||= new THREE.Vector3(), cam = g.stage.camera; this.farEls ||= [];
    if (!this.meEl) { this.meEl = el('div', 'memark', '<b>YOU</b>'); this.meEl.style.setProperty('--pcol', hex(me.color)); L.append(this.meEl); }
    me.center(V); V.y += 1.25; V.project(cam); this.meEl.style.transform = `translate(${((V.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-V.y * 0.5 + 0.5) * H).toFixed(1)}px)`; this.meEl.classList.toggle('calm', g.match.state === 'fight' && g.match.roundT > 4);
    g.fighters.forEach((f, i) => {
      let E = this.farEls[i]; const live = f !== me && f.alive && !f.enemy; if (live) f.center(V).project(cam); const out = live && (Math.abs(V.x) > 1.02 || V.y < -1.04 || V.y > 1.02);
      if (!out) { if (E) E.style.display = 'none'; return; } if (!E) { E = this.farEls[i] = el('div', 'faredge', '<i></i>'); const I = el('img'); I.src = this.portrait(f.charKey, this.pals?.[i] ?? 0); E.append(I); E.style.setProperty('--pcol', hex(f.color)); L.append(E); }
      const k = 1 / Math.max(Math.abs(V.x), Math.abs(V.y)), x = Math.min(W - 24, Math.max(24, (V.x * k * 0.5 + 0.5) * W)), y = Math.min(H - 24, Math.max(24, (-V.y * k * 0.5 + 0.5) * H)); E.style.display = ''; E.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`; E.firstChild.style.transform = `rotate(${Math.atan2(-V.y * H, V.x * W).toFixed(2)}rad)`;
    });
  }
  /** a fight's round is over: who won it is the only word on the screen */
  _quiet() { const m = this.g.match; return !!m && m.state === 'roundEnd' && !this.g.mini && !m.rules?.boss && !m.rules?.clayRules && !this.g.training; }
  toast(f, text, cls = '') {
    if (this.g.attract || !text || this._quiet()) return;
    const p = f.center(new THREE.Vector3()).add(new THREE.Vector3(0, 1.3, 0)).project(this.g.stage.camera), now = performance.now(), me = this.g.lone, big = /tell|mega|tick|yum/.test(cls);
    const L = (this.toasts = (this.toasts || []).filter((o) => o.t.isConnected)), tag = String(text).replace(/[\d×x+\-/ ]/g, '') || '#'; for (const o of L) if (f.slot !== undefined && o.f === f || (tag && o.tag === tag && now - o.at < 700)) o.t.remove();      // one word at a time over a head, never the same word twice
    const other = me && f !== me && f.slot !== undefined && !big; if (other && (Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || L.filter((o) => o.t.isConnected).length > 1)) return;      // what others do: only in the picture, and not all at once
    const t = el('div', 'toast' + (cls ? ' ' + cls : '') + (other ? ' other' : ''), text); L.push({ t, f, tag, at: now });
    t.style.left = Math.max(9, Math.min(91, (p.x * 0.5 + 0.5) * 100)) + '%'; t.style.top = `max(${big ? 20 : 27}%, ${Math.min(96, (-p.y * 0.5 + 0.5) * 100)}%)`;
    this.layers.hud.append(t); setTimeout(() => t.remove(), 1200);
  }
  results(data) {
    this.lastResults = data; this.voice.results(data);
    const L = this.layers.results;
    L.innerHTML = '';
    const p = el('div', 'panel results');
    const c = data.champion, R = data.result || {}; let bs0 = null;
    if (R.boss !== undefined) this.roadResults(p, R);
    else if (this.g.match?.beltNews) { bs0 = this.beltResults(p, this.g.match.beltNews); p.classList.remove('results'); }
    else if (R.coop) p.innerHTML = `<h2 style="color:${R.won ? '#7ee07a' : '#e8473a'};text-shadow:0 3px 0 #3a2418">${R.won ? 'VICTORY!' : 'GAME OVER'}</h2><div class="champ">${MODES[data.mode]?.label || ''} · score ${R.score}</div>`;
    else if (data.team !== undefined) p.innerHTML = `<h2 style="color:${hex(TEAM_COLORS[data.team])};text-shadow:0 3px 0 #3a2418">${this.teamWins(data.team)}!</h2><div class="champ">${MODES[data.mode]?.label || ''}</div>`;
    else p.innerHTML = `<h2 style="color:${hex(c.color)};text-shadow:0 3px 0 #3a2418">${c.name} IS CHAMPION!</h2><div class="champ">${c.def.name}</div>`;
    if (R.coop && R.boss === undefined) {
      const t = el('table');
      t.innerHTML = '<tr><th></th><th>KOs</th><th>Falls</th><th>Damage</th><th>Throws</th></tr>' +
        data.rows.map((r) => `<tr class="row"><td><b style="color:${hex(r.f.color)}">●</b> ${r.f.name} · ${r.f.def.name}</td><td>${r.kos}</td><td>${r.falls}</td><td>${Math.round(r.damage)}</td><td>${r.throws}</td></tr>`).join('');
      p.append(t);
    } else if (R.boss === undefined && !bs0) {
      const A = awards(data.rows), pod = el('div', 'podium');
      data.rows.forEach((r, i) => { const d = el('div', 'pl' + (i ? '' : ' first'), `<img src="${this.portrait(r.f.charKey, this.pals?.[r.f.slot] ?? 0)}"><div class="st">${'★'.repeat(r.wins) || '–'}</div><div class="pn">${r.f.name} · ${r.f.def.name}</div><div class="aw"><b>${A[i].title}</b><small>${A[i].line}</small></div><div class="ks">${this.g.mini ? `${r.kos} KO · ${r.falls} falls` : data.mode === 'bebeast' ? `ate ${r.bites || 0} · ${r.teeth || 0} teeth · eaten ${r.eaten || 0}×` : data.mode === 'raise' ? `fed ${r.fed || 0} · bit off ${r.chomps || 0}` : data.mode === 'wishes' ? `brought ${r.wishes || 0} · eaten ${r.eaten || 0}×` : data.mode === 'feast' ? `${r.bites || 0} bites · eaten ${r.eaten || 0}×` : data.mode === 'colossus' ? `${r.lumps || 0} clay · ${r.giants ? 'giant ×' + r.giants : r.kos + ' KO'}` : `${r.kos} KO · ${r.falls} falls`}</div>`); d.style.setProperty('--pcol', hex(r.f.color)); d.style.setProperty('--d', (0.25 + 0.22 * (data.rows.length - 1 - i)) + 's'); pod.append(d); });
      p.append(pod);
    }
    if (!this.g.mini && (data.mode === 'feast' || data.mode === 'wishes')) { const b = this.bellyLine(), n = p.querySelector('.nextup'); if (n) n.before(b); else p.append(b); }
    if (this.g.net?.on && !R.coop && R.boss === undefined) { const q = el('div', 'netscore'); q.textContent = this._score(); p.append(q); }
    if (!bs0 && this.beltLine()) p.append(el('div', 'netscore beltscore', this.beltLine()));
    if (this.g.stepNews) { const N = this.g.stepNews; this.g.stepNews = null; p.append(el('div', 'stepnew', `<i>${N.icon}</i><span><small>NEW IN YOUR FIGHTS</small><b>${N.name}</b>${N.line}</span>`)); }
    const row = el('div', 'row-btns');
    const bs = bs0 || (this.g.practice ? this.practiceButtons() : this.g.net?.on ? this.netResults() : R.boss !== undefined ? this.roadButtons(R) : [this.button('REMATCH', () => { if (this.g.settings.party) this.g.newParty(); this.g.settings.step = this.g.steps.level; this.g.startMatch(this.g.match.players); this.show('hud'); this.mode = 'match'; this.nav = null; }),
      this.button('CHANGE FIGHTERS', () => this.lobby()), this.button('TITLE', () => { this.slots = [null, null, null, null]; this.g.match = null; this.title(); })]);
    row.append(...bs); p.append(row); L.append(p); if (bs0) { bs[0].style.setProperty('--bg', '#4ad15a'); bs[0].style.setProperty('--fg', '#fff'); } this.hushUntil = performance.now() + 1900;      // hands still fighting press nothing
    this.setNav(bs);
    setTimeout(() => { if (this.mode === 'results' || this.mode === 'netmenu') { this.mode = 'results'; this.show('results', 'hud'); } }, 1400);
    this.mode = 'results';
  }
  pause(on) {
    const g = this.g;
    if (g.net?.on) { if (on) this.netMenu(); return; }
    g.paused = on;
    if (!on) { this.show('hud'); this.mode = 'match'; this.nav = null; return; }
    const L = this.layers.pause;
    L.innerHTML = '';
    const p = el('div', 'panel'); p.innerHTML = '<h2>PAUSED</h2>';
    const col = el('div', 'menu'); col.style.position = 'static'; col.style.transform = 'none';
    const T = g.training, bs = [this.button('RESUME', () => this.pause(false)), ...(T && !T.over ? [this.button('SKIP THIS LESSON', () => { this.pause(false); T.skip(); })] : []), this.button('SETTINGS', () => this.settingsPanel('pause')), this.button('QUIT TO TITLE', () => { g.paused = false; this.slots = [null, null, null, null]; g.match = null; this.title(); })];
    col.append(...bs); p.append(col); L.append(p);
    this.setNav(bs); this.show('pause', 'hud'); this.mode = 'pause';
  }

  // ------------------------------------------------------------------ per frame
  /** _gameutils.show_damage_count: an in-world number that leaves the hit point along the punch and slows to a
   * stop over 1 s (six keys, each step half the last). Red; dark grey when the hit was the last one. The drift is
   * scaled up x4 for our camera, which sits further back than the original's. */
  damageCount(text, pos, dir, dead = false) {
    if (this.g.attract || !this.layers?.hud) return;
    const t = el('div', 'dmgcount' + (dead ? ' dead' : ''), text);
    this.layers.hud.append(t);
    (this.pops ||= []).push({ t, age: 0, life: 1.0, p: new THREE.Vector3(pos.x, pos.y + 0.35, pos.z), d: new THREE.Vector3(dir.x, Math.max(0.3, dir.y), dir.z).normalize() });
    this._pops(0);
  }
  /** spaz.py _powerup_wearoff: what he has from a box blinks over his head for its last two seconds */
  _worn() {
    const g = this.g, N = (this.wornEls ||= new Map()), on = this.mode === 'match' && !g.attract && !g.replay?.playing && g.slap?.on && g.match?.state === 'fight', W = FEEL.warn;
    for (const f of g.fighters) {
      const B = f.buffs, k = on && f.alive && B ? (B.gloves > 0 && B.gloves < W ? '🥊' : '') + (B.bombs > 0 && B.bombs < W ? '💣' : '') + (B.typeT > 0 && B.typeT < W ? { ice: '❄️', sticky: '🟢', impact: '⚫' }[B.type] || '' : '') : ''; let e = N.get(f);
      if (!k) { if (e) { e.remove(); N.delete(f); } continue; } if (!e) { e = el('div', 'wornoff'); this.layers.hud.append(e); N.set(f, e); } if (e.textContent !== k) e.textContent = k;
      const V = f.center(this._wv ||= new THREE.Vector3()); V.y += 1.55; V.project(g.stage.camera); e.style.left = (V.x * 0.5 + 0.5) * 100 + '%'; e.style.top = (-V.y * 0.5 + 0.5) * 100 + '%';
    }
    for (const [f, e] of N) if (!g.fighters.includes(f)) { e.remove(); N.delete(f); }
  }
  _pops(dt) {
    if (!this.pops?.length) return;
    const cam = this.g.stage.camera, q = new THREE.Vector3();
    this.pops = this.pops.filter((o) => {
      o.age += dt;
      if (o.age >= o.life) { o.t.remove(); return false; }
      const u = o.age / o.life, travel = 0.14 * (1 - Math.pow(0.5, u * 6)) / (1 - Math.pow(0.5, 6)) * 4;
      q.copy(o.p).addScaledVector(o.d, travel).project(cam);
      o.t.style.left = ((q.x * 0.5 + 0.5) * 100) + '%'; o.t.style.top = ((-q.y * 0.5 + 0.5) * 100) + '%';
      o.t.style.opacity = u > 0.7 ? ((1 - u) / 0.3).toFixed(2) : '1';
      o.t.style.setProperty('--s', (u < 0.08 ? 0.5 + u / 0.08 * 0.9 : u < 0.16 ? 1.4 - (u - 0.08) / 0.08 * 0.4 : 1).toFixed(2));
      return true;
    });
  }
  update(dt) {
    this._pops(dt); this._far(); this._pick(); this._moment(); this._hangs(); this._worn(); this._news(dt);
    if (this.hypeT > 0 && !this.g.replay?.playing && (this.hypeT -= dt) <= 0) { this.hypeEl.classList.remove('on'); this.hypeP = 0; }
    const E = this.edges();
    if (E.some((e) => e.any || e.ok)) this.g.audio.resume();
    if (this.mode === 'lobby') this._lobbyInput(E);
    else if (this.mode === 'match') {
      if (E.some((e) => e.start)) this.pause(true);
      else if (!LITE.on || (this._hudT = (this._hudT || 0) + dt) > 0.075) { this._hud(LITE.on ? this._hudT : dt); this._hudT = 0; }
    } else if (this.mode === 'netmenu') { this._hud(dt); if (E.some((e) => e.start || e.back)) this.closeNetMenu(); else this._navStep(E); }
    else if (this.mode === 'pause' && E.some((e) => e.start || e.back)) this.pause(false);
    else if (this.mode === 'title' && E.some((e) => e.start)) this.nav.buttons[0].click();
    else if (this.mode === 'sub' && E.some((e) => e.back)) this.title();
    else if (this.mode === 'workshop') { this._wsUpdate(dt); if (E.some((e) => e.start || e.back)) this._wsBack(); else this._navStep(E); }
    else if (this.mode === 'rules' && E.some((e) => e.start || e.back)) this.rulesBack();
    else if (this.mode === 'album' && E.some((e) => e.start || e.back)) this.title();
    else this._navStep(E);
    if (this.bannerT > 0) {
      this.bannerAge += dt; this.bannerT -= dt;
      const a = this.bannerAge;
      this.bannerEl.style.setProperty('--s', (a < 0.12 ? 0.4 + a / 0.12 * 0.8 : a < 0.24 ? 1.2 - (a - 0.12) / 0.12 * 0.2 : 1).toFixed(2));
      if (this.bannerT <= 0) this.bannerEl.style.display = 'none';
    }
  }
  _hud(dt) {
    const g = this.g, m = g.match;
    if (!m || !this.cards) return;
    g.fighters.forEach((f, i) => {
      const c = this.cards[i];
      if (!c || f.enemy) return;                 // co-op bots have no card
      const hp = Math.max(0, f.state === 'dead' ? 0 : f.hp / 1000);
      const bar = c.querySelector('.bar i');
      if (bar) { bar.style.width = (hp * 100).toFixed(0) + '%'; bar.className = hp < 0.3 ? 'low' : hp < 0.6 ? 'mid' : ''; }
      const rules = m.rules, txt = g.mini ? this.miniText(f, rules) : rules?.cardText(f);
      const G = f.ghost, back = G && RETURNS.has(rules?.key) && !g.ghosts.back.has(f), lv = G ? `<span class="gst">👻${back ? '●'.repeat(Math.min(GHOST.need, G.hits)) + '○'.repeat(Math.max(0, GHOST.need - G.hits)) : ''}</span>` : txt ? `<span class="mscore">${txt}</span>` : Array.from({ length: (rules?.lives ?? g.settings.lives) > 5 ? 0 : rules?.lives ?? g.settings.lives }, (_, k) => `<b class="${k < f.lives ? '' : 'gone'}"></b>`).join('');
      if (c.dataset.lv !== lv) { c.dataset.lv = lv; c.querySelector('.lives').innerHTML = lv; }
      c.querySelector('.wins').textContent = '★'.repeat(m.wins.get(f) || 0);
      { const W = f.arm, k = W ? W.kind + W.uses : ''; if (c._arm !== k) { c._arm = k; let A = c.querySelector('.arm'); if (!W) A?.remove(); else { if (!A) c.append((A = el('div', 'arm'))); A.innerHTML = `${ARM_ICON[W.kind]}<i>${W.uses}</i>`; } } }
      c.querySelector('.buffs').textContent = (f.buffs.gloves > 0 ? '🥊' : '') + (f.buffs.bombs > 0 ? '💣×3' : '');
      // power theft: your trait chip (struck through while someone has it), plus a stolen one with its timer
      const tr = m.rules?.clayRules || g.plain ? null : g.traits?.L, own = tr?.own.get(f), st = tr?.stolen.get(f);
      const key = own ? own.trait + (own.lost ? '-' : '') + (st ? '|' + st.trait + Math.ceil(st.t) : '') : '';
      if (c.dataset.tr !== key) {
        c.dataset.tr = key;
        const chip = (t, cls, extra = '') => `<span class="tchip ${cls}" style="--tc:#${TRAITS[t].color.toString(16).padStart(6, '0')}">${TRAITS[t].label}${extra}</span>`;
        c.querySelector('.traits').innerHTML = own ? chip(own.trait, own.lost ? 'lost' : '') + (st ? chip(st.trait, 'stolen', ` <i style="--p:${(st.t / THEFT.stealDur * 100).toFixed(0)}%"></i>`) : '') : '';
      }
      {   // the signature: fills up while he waits, shines when it is there, swells while he winds up
        const T = rules?.sigOf?.(f), q = T || f.sig, s = c.querySelector('.sig'), p = T ? (T.phase ? 1 : 1 - T.cd) : q.phase === 'charge' ? 1 : q.phase ? 0 : 1 - Math.min(1, q.cd / SIG.cd);
        s.firstChild.style.width = (p * 100).toFixed(0) + '%';
        s.className = 'sig' + (q.phase === 'charge' ? ' wind' : q.ready ? ' on' : '');
        if (q.ready && c.dataset.sg !== '1') { c.dataset.sg = '1'; if (!f.isBot && m.state === 'fight') g.audio.play('powerup_pickup', { vol: 0.35, pitch: 1.5 }); } else if (!q.ready) c.dataset.sg = '';
        if (g.input.touch.active && f === this._thumbs()) { const b = this._tbPunch ||= this.layers.touch.querySelector('.tb.punch'); b?.classList.toggle('sigon', q.ready && !g.plain); this._touchWords(f); this._kitTouch(f); } this._kitChip(c, f);
      }
      c.classList.toggle('out', f.lives <= 0 && !f.alive && !f.ghost); c.classList.toggle('crowned', g.hype.crown === f.slot);
      c.classList.toggle('plain', g.plain); this._headCard(c, f); this._face(c, f); this._handCard(c, f);
      { const n = rules?.sigOf?.(f)?.name || f.S.name; if (c.dataset.sk !== n) { c.dataset.sk = n; c.querySelector('.sig b').textContent = n; } }
    });
    if (m.rules?.clayRules) this._clayHud(m, dt); this._kitTip(dt);
    const left = m.rules?.clockLeft ?? Math.max(0, (m.rules?.length ?? g.mini?.time ?? g.settings.roundTime) - (m.rules?.length ? m.rules.clock : m.roundT));
    this.timerEl.textContent = m.rules?.coop ? m.rules.cardText() : m.rules?.teams ? `${m.rules.teamScore[0]} : ${m.rules.teamScore[1]}  ·  ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
    this.timerEl.classList.toggle('hurry', left < 15); const sec = Math.ceil(left);
    if (left < 10 && left > 0 && m.state === 'fight' && sec !== this._lastSec) { this.timerEl.classList.remove('beat'); void this.timerEl.offsetWidth; this.timerEl.classList.add('beat'); if (sec <= 5 && !g.attract && this.timerEl.style.visibility !== 'hidden') g.audio.play('countdown_tick', { vol: 0.5, pitch: 1.35 - sec * 0.05 }); } this._lastSec = sec;
    if (g.training) this.coach(g.training);
    if (m.state === 'intro' && !g.attract && !g.training && !m.pick && !m.rules?.boss) {
      const n = Math.ceil(m.introT - m.t);
      if (n !== this._lastCount && n > 0 && n <= 3) { this._lastCount = n; if (!g.mini && !this.cardEl) this.banner(String(n), '#ffffff', '', 0.8); g.audio.play('countdown_tick'); }
    } else this._lastCount = null;
  }
}
Object.assign(UI.prototype, onlineUi, clubUi, roadUi, workshopUi, beltUi, beastUi, miniUi, fightUi, cardsUi, kitUi, rulesUi);
