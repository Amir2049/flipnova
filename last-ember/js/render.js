'use strict';
// Rendering: code-native art (create-game-assets: procedural, palette-locked per zone), pre-rendered tile
// layer, parallax backgrounds, 2D lighting buffer, actors, particles, signs, world map.
(function () {
const G = window.G;
const TS = 16;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
G.hash = hash;
const R = G.R = { S: 4, cam: { x: 0, y: 0 } };
const lc = document.createElement('canvas'); lc.width = 160; lc.height = 90; const lx = lc.getContext('2d');

// ---------- zone lookup per tile (walls between rooms take the nearest room's palette)
function zoneOf(tx, ty) {
  let best = 0, bd = 1e9;
  for (const r of G.W.rooms) {
    const dx = tx < r.x ? r.x - tx : tx >= r.x + r.w ? tx - (r.x + r.w - 1) : 0;
    const dy = ty < r.y ? r.y - ty : ty >= r.y + r.h ? ty - (r.y + r.h - 1) : 0;
    const d = dx + dy; if (d < bd) { bd = d; best = r.zone; }
  }
  return best;
}
G.zoneOf = zoneOf;

// ---------- tile layer (static tiles only; gates/walls drawn live)
R.buildTiles = function () {
  const w = G.W, c = document.createElement('canvas'); c.width = w.w * TS; c.height = w.h * TS;
  const x = c.getContext('2d');
  const rock = (tx, ty) => { const ch = G.tileAt(tx, ty); return ch === '#'; };
  const open = (tx, ty) => !rock(tx, ty);
  for (let ty = w.y0; ty < w.y0 + w.h; ty++) for (let tx = w.x0; tx < w.x0 + w.w; tx++) {
    const ch = G.tileAt(tx, ty), px = (tx - w.x0) * TS, py = (ty - w.y0) * TS;
    const Z = G.ZONES[zoneOf(tx, ty)];
    if (ch === '#') {
      let edge = 9;
      for (let d = 1; d <= 3 && edge === 9; d++) if (open(tx + d, ty) || open(tx - d, ty) || open(tx, ty + d) || open(tx, ty - d)) edge = d;
      x.fillStyle = edge === 1 ? Z.g : Z.gd; x.fillRect(px, py, TS, TS);
      if (edge > 2) { x.fillStyle = edge > 3 ? 'rgba(0,0,0,.42)' : 'rgba(0,0,0,.22)'; x.fillRect(px, py, TS, TS); }
      // stone blocks
      x.fillStyle = 'rgba(0,0,0,.25)';
      const off = (ty & 1) * 8; x.fillRect(px, py + 7, TS, 1); x.fillRect(px + ((off + 3) % 16), py, 1, 7); x.fillRect(px + ((off + 11) % 16), py + 8, 1, 8);
      for (let i = 0; i < 3; i++) { const r = hash(tx * 3 + i, ty); x.fillStyle = r > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.2)'; x.fillRect(px + Math.floor(hash(tx, ty * 7 + i) * 14), py + Math.floor(r * 14), 2, 1); }
      if (edge === 1) {
        if (open(tx, ty - 1)) {
          x.fillStyle = Z.top; x.fillRect(px, py, TS, 2); x.fillStyle = Z.topd; x.fillRect(px, py + 2, TS, 2);
          for (let i = 0; i < 4; i++) if (hash(tx * 4 + i, ty * 3) > .55) { x.fillStyle = Z.top; x.fillRect(px + i * 4 + 1, py - 1 - Math.floor(hash(tx, i) * 2), 1, 2); }
        }
        if (open(tx, ty + 1)) {
          x.fillStyle = Z.gd; x.fillRect(px, py + TS - 2, TS, 2);
          if (hash(tx, ty) > .6) { x.fillStyle = Z.topd; const hx = px + 3 + Math.floor(hash(ty, tx) * 9), hl = 3 + Math.floor(hash(tx + 9, ty) * 6); x.fillRect(hx, py + TS, 1, hl); }
        }
        if (open(tx - 1, ty)) { x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(px, py, 1, TS); }
        if (open(tx + 1, ty)) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(px + TS - 1, py, 1, TS); }
      }
    } else if (ch === '=') {
      x.fillStyle = '#5a4636'; x.fillRect(px, py, TS, 4);
      x.fillStyle = '#8c7058'; x.fillRect(px, py, TS, 1);
      x.fillStyle = '#2c2019'; x.fillRect(px, py + 4, TS, 1); x.fillRect(px + 7, py + 1, 1, 3);
      x.fillStyle = '#3d2f25'; x.fillRect(px + 2, py + 5, 1, 4); x.fillRect(px + 13, py + 5, 1, 4);
    } else if (ch === '^') {
      for (const ox of [0, 5, 10]) {
        x.fillStyle = '#2b2733'; x.beginPath(); x.moveTo(px + ox, py + 16); x.lineTo(px + ox + 3, py + 7); x.lineTo(px + ox + 6, py + 16); x.fill();
        x.fillStyle = '#c9c3d6'; x.beginPath(); x.moveTo(px + ox + 3, py + 7); x.lineTo(px + ox + 4, py + 16); x.lineTo(px + ox + 3, py + 16); x.fill();
      }
    }
  }
  R.tiles = c;
};

// ---------- backgrounds (screen space, parallax by camera)
const STARS = [...Array(70)].map((_, i) => ({ x: hash(i, 1) * 900, y: hash(i, 2) * 180, s: hash(i, 3) }));
// performance-optimization: full-screen gradients cost ~2 ms each in software raster, so they are baked
// once into tiny canvases (a 1-px vertical strip, a 160x90 vignette) and stretched each frame.
const cache = {};
function strip(key, stops) {
  if (cache[key]) return cache[key];
  const cv = document.createElement('canvas'); cv.width = 1; cv.height = 128; const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128); stops.forEach(([o, col]) => g.addColorStop(o, col)); x.fillStyle = g; x.fillRect(0, 0, 1, 128);
  return (cache[key] = cv);
}
function vignette() {
  if (cache.vig) return cache.vig;
  const cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; const x = cv.getContext('2d');
  const g = x.createRadialGradient(80, 45, 32, 80, 45, 100); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,6,.6)'); x.fillStyle = g; x.fillRect(0, 0, 160, 90);
  return (cache.vig = cv);
}
function lightSprite() {
  if (cache.light) return cache.light;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return (cache.light = cv);
}
function stretch(c, img, w, h) { c.imageSmoothingEnabled = true; c.drawImage(img, 0, 0, w, h); c.imageSmoothingEnabled = false; }
function bg(c, t, zone) {
  const Z = G.ZONES[zone], cam = R.cam, VW = R.VW, VH = G.VH;
  stretch(c, strip('sky' + zone, [[0, Z.sky[0]], [1, Z.sky[1]]]), VW, VH);
  const layer = (par, sp, col, fn) => {
    c.fillStyle = col; const off = cam.x * par, first = Math.floor(off / sp) - 1, oy = -cam.y * par * .5;
    for (let i = first; i < first + VW / sp + 3; i++) fn(i * sp - off, oy, i);
  };
  if (zone === 0) {
    // ruined colonnades and hanging chains
    layer(.12, 70, Z.far, (x, oy, i) => { const h = 90 + hash(i, 4) * 60; c.fillRect(x, VH - h + oy * .4 + 40, 14, h); c.fillRect(x - 4, VH - h + oy * .4 + 40, 22, 5); if (hash(i, 5) > .5) c.fillRect(x - 20, VH - h + oy * .4 + 60, 60, 4); });
    layer(.3, 110, Z.mid, (x, oy, i) => { const h = 60 + hash(i, 6) * 80; c.fillRect(x, -10 + oy, 3, h); c.beginPath(); c.arc(x + 1.5, h - 10 + oy, 4, 0, 7); c.fill(); });
  } else if (zone === 1) {
    // giant glowing mushrooms
    layer(.12, 90, Z.far, (x, oy, i) => { const h = 70 + hash(i, 7) * 70, r = 24 + hash(i, 8) * 20, y = VH - h + 30 + oy * .4; c.fillRect(x - 4, y, 8, h); c.beginPath(); c.ellipse(x, y, r, r * .45, 0, Math.PI, 0); c.fill(); });
    layer(.28, 130, Z.mid, (x, oy, i) => { const h = 50 + hash(i, 9) * 60, r = 30 + hash(i, 10) * 14, y = VH - h + 20 + oy * .6; c.fillRect(x - 5, y, 10, h + 40); c.beginPath(); c.ellipse(x, y, r, r * .5, 0, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(95,240,224,.25)'; for (let k = -2; k <= 2; k++) c.fillRect(x + k * r * .35, y - 2, 2, 2); c.fillStyle = Z.mid; });
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 24; i++) { const x = ((hash(i, 11) * 900 - cam.x * .35 + Math.sin(t * .4 + i) * 10) % 900 + 900) % 900, y = ((hash(i, 12) * 220 - cam.y * .35 - t * 6 * (1 + hash(i, 3))) % 220 + 220) % 220; if (x < VW) { c.fillStyle = `rgba(95,240,224,${.25 + .2 * Math.sin(t * 2 + i)})`; c.fillRect(x, y, 1.5, 1.5); } }
    c.globalCompositeOperation = 'source-over';
  } else {
    // smouldering spires and an ember sky
    c.globalCompositeOperation = 'lighter';
    for (const s of STARS) { const x = ((s.x - cam.x * .05) % 900 + 900) % 900, y = ((s.y - t * 10 * (.5 + s.s) - cam.y * .05) % VH + VH) % VH; if (x < VW) { c.fillStyle = `rgba(255,${120 + s.s * 80 | 0},60,${.3 + .4 * s.s})`; c.fillRect(x, y, .9, .9); } }
    c.globalCompositeOperation = 'source-over';
    layer(.1, 80, Z.far, (x, oy, i) => { const h = 100 + hash(i, 13) * 60, y = VH - h + 40 + oy * .4; c.beginPath(); c.moveTo(x - 12, VH); c.lineTo(x - 6, y + 20); c.lineTo(x, y); c.lineTo(x + 6, y + 20); c.lineTo(x + 12, VH); c.fill(); });
    layer(.3, 120, Z.mid, (x, oy, i) => { const h = 70 + hash(i, 14) * 50, y = VH - h + 30 + oy * .6; c.fillRect(x - 10, y, 20, h + 40); c.beginPath(); c.moveTo(x - 14, y); c.lineTo(x, y - 18); c.lineTo(x + 14, y); c.fill(); c.fillStyle = 'rgba(255,106,42,.35)'; c.fillRect(x - 2, y + 10, 4, 6); c.fillStyle = Z.mid; });
  }
  stretch(c, strip('haze' + zone, [[0, 'rgba(0,0,0,0)'], [.4, 'rgba(0,0,0,0)'], [1, Z.sky[1] + 'aa']]), VW, VH);
}

// ---------- actor art (all code-drawn; same functions feed the asset export sheet)
const A = R.art = {};
// Pixel-art sprites (art/sprites.json -> js/sprites.js). FX (slash arc, glows, projectiles) stay code-drawn.
A.playerFrame = (P, t) => {
  if (P.healT > 0) return 'player_focus';
  if (P.atkT > 0) return P.atkDir === 'up' ? 'player_atkUp' : P.atkDir === 'down' ? 'player_atkDown' : 'player_atk';
  if (P.dashT > 0) return 'player_dash';
  if (P.sliding) return 'player_wall';
  if (!P.ground) return P.vy < 0 ? 'player_jump' : 'player_fall';
  if (Math.abs(P.vx) > 10) return 'player_run' + (Math.floor(P.anim / 6) % 4);
  return 'player_idle' + (Math.floor(t * 1.6) % 2);
};
A.player = (c, P, t, wh) => {
  const fr = A.playerFrame(P, t), face = P.sliding ? -P.sliding : P.face;
  G.drawSpr(c, fr, P.x + G.C.PW / 2, P.y + G.C.PH, face, P.sx, P.sy, wh);
};
A.slash = (c, P, t) => {
  const k = 1 - P.atkT / 10, b = G.attackBox(P);
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  c.save(); c.translate(cx, cy);
  const rot = P.atkDir === 'up' ? -Math.PI / 2 : P.atkDir === 'down' ? Math.PI / 2 : (P.face > 0 ? 0 : Math.PI);
  c.rotate(rot); if (P.atkAlt) c.scale(1, -1);
  c.globalCompositeOperation = 'lighter';
  const a0 = -1.3 + k * .6, a1 = 1.1 + k * .3;
  c.globalAlpha = Math.max(0, 1 - k * 1.1);
  c.fillStyle = '#fff3c4';
  c.beginPath(); c.arc(-8, 0, 20, a0, a1); c.arc(-10, 0, 15, a1, a0, true); c.fill();
  c.fillStyle = '#ff8a3a'; c.globalAlpha *= .6;
  c.beginPath(); c.arc(-8, 0, 22, a0 + .2, a1 - .1); c.arc(-8, 0, 20, a1 - .1, a0 + .2, true); c.fill();
  c.restore();
};
const foot = (e) => [e.x + e.w / 2, e.y + e.h];
A.crawler = (c, e, t, wh) => { const [x, y] = foot(e); G.drawSpr(c, 'crawler' + (Math.floor(t * 8 + e.id) % 2), x, y, e.face, 1, 1, wh); };
A.bat = (c, e, t, wh) => {
  const x = e.x + e.w / 2;
  if (e.state === 'sleep') { const s = G.spr('batSleep'); G.drawSpr(c, 'batSleep', x, e.y + s.h - 1, e.face || 1, 1, 1, wh); return; }
  const fr = 'bat' + (Math.floor(t * 14 + e.id) % 2), s = G.spr(fr);
  G.drawSpr(c, fr, x, e.y + e.h / 2 + s.h / 2, e.face || 1, 1, 1, wh);
  if (e.state === 'notice') { c.fillStyle = '#fff3c4'; c.fillRect(x - .5, e.y - 6, 1, 3); c.fillRect(x - .5, e.y - 2, 1, 1); }
};
A.husk = (c, e, t, wh) => {
  let [x, y] = foot(e); const st = e.state;
  let fr = 'husk' + (Math.floor(t * 6 + e.id) % 2 && (st === 'chase' || st === 'patrol') ? 1 : 0);
  if (st === 'windup') { fr = 'huskWind'; x += Math.sin(t * 50) * .6; } else if (st === 'lunge') fr = 'huskLunge';
  G.drawSpr(c, fr, x, y, e.face, 1, 1, wh);
  if (st === 'alert') { c.fillStyle = '#ffcf6b'; c.fillRect(x - .5, e.y - 9, 1.2, 4); c.fillRect(x - .5, e.y - 4, 1.2, 1.2); }
};
A.spitter = (c, e, t, wh) => {
  const [x, y] = foot(e), aim = e.state === 'aim';
  const sq = aim ? 1 + (e.t0 / 36) * .2 : 1 + Math.sin(t * 3 + e.id) * .04;
  G.drawSpr(c, aim ? 'spitAim' : 'spit0', x, y, e.face, 2 - sq, sq, wh);
};
const BOSS_P2 = { x: ['#ffd27a'], P: ['#7a5f8c', '#0c0a12'] };
A.boss = (c, e, t, wh) => {
  let [x, y] = foot(e); const st = e.state;
  let fr = 'bossIdle';
  if (st === 'slash') fr = 'bossSlash';
  else if (st === 'stagger') fr = 'bossStagger';
  else if (st === 'slash_wind' || st === 'rain_wind' || st === 'roar' || st === 'leap_wind' || st === 'rain') fr = 'bossRaise';
  if (st.endsWith('_wind')) x += Math.sin(t * 60) * .8;
  if (st === 'dying') x += Math.sin(t * 70) * 1.2;
  const bob = st === 'idle' || st === 'recover' ? Math.round(Math.sin(t * 3)) * .5 : 0;
  const p2 = e.phase === 2;
  G.drawSpr(c, fr, x, y + bob, e.face, 1, 1, wh, p2 ? fr + ':p2' : fr, p2 ? BOSS_P2 : null);
};
const base = (o) => [o.x + o.w / 2, o.y + o.h];
A.bench = (c, o, t) => {
  const [x, y] = base(o), lit = G.st && G.st.bench === G.room?.id;
  G.drawSpr(c, lit ? 'bench' : 'benchDark', x, y, 1);
  if (lit) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,220,150,${.35 + .2 * Math.sin(t * 9)})`; c.fillRect(x - 1, y - 14, 2, 2); c.globalCompositeOperation = 'source-over'; }
};
A.merchant = (c, o, t) => { const [x, y] = base(o); G.drawSpr(c, 'merchant', x, y, 1); };
A.shrine = (c, o, t) => {
  if (o.hidden) return;
  const [x, y] = base(o), used = G.flag(o.ability);
  G.drawSpr(c, used ? 'shrineDone' : o.ability === 'wall' ? 'shrineWall' : 'shrineDash', x, y, 1);
  if (!used) { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,207,107,${.2 + .12 * Math.sin(t * 3)})`; c.beginPath(); c.arc(x, y - 11, 9, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
};
A.lever = (c, o, t) => { const [x, y] = base(o); G.drawSpr(c, G.flag(o.flag) ? 'leverOn' : 'leverOff', x, y, 1); };
A.great = (c, o, t) => {
  const [x, y] = base(o), lit = G.ending;
  // stone plinth (code) under the pixel lantern
  c.fillStyle = '#2a2433'; c.fillRect(x - 3, y - 24, 6, 24); c.fillStyle = '#3a3348'; c.fillRect(x - 3, y - 24, 1, 24);
  G.drawSpr(c, lit ? 'greatLit' : 'great', x, y - 22, 1);
  c.globalCompositeOperation = 'lighter'; const fk = Math.sin(t * 6) * (lit ? 2 : .6);
  c.fillStyle = lit ? 'rgba(255,243,196,.6)' : 'rgba(255,138,58,.5)'; c.beginPath(); c.ellipse(x, y - 34, lit ? 4 : 1.2, (lit ? 5 : 1.6) + fk, 0, 0, 7); c.fill();
  c.globalCompositeOperation = 'source-over';
};
A.cache = (c, o, t) => { if (o.hidden) return; const [x, y] = base(o); G.drawSpr(c, 'cache', x, y, 1); };
A.vessel = (c, o, t) => {
  if (o.hidden) return;
  const x = o.x + o.w / 2, y = o.y + o.h / 2 + Math.round(Math.sin(t * 2.5) * 1.5);
  G.drawSpr(c, 'vessel', x, y + 5, 1);
};
A.sign = (c, o) => {
  const x = o.x + o.w / 2, y = o.y + o.h;
  c.fillStyle = '#3d2f25'; c.fillRect(x - .75, y - 9, 1.5, 9);
  c.fillStyle = '#6b5a4a'; c.fillRect(x - 5, y - 14, 10, 6); c.fillStyle = '#8c7058'; c.fillRect(x - 5, y - 14, 10, 1);
  c.fillStyle = '#ffcf6b'; c.fillRect(x - 2.5, y - 12, 5, .8); c.fillRect(x - 2.5, y - 10.5, 3.5, .8);
};
A.shard = (c, d, t) => { c.fillStyle = '#ffcf6b'; c.beginPath(); c.moveTo(d.x + 2, d.y); c.lineTo(d.x + 4, d.y + 2); c.lineTo(d.x + 2, d.y + 4); c.lineTo(d.x, d.y + 2); c.fill(); c.fillStyle = '#fff3c4'; c.fillRect(d.x + 1.5, d.y + 1, 1, 1); };

// ---------- frame
function drawGates(c, t) {
  const r = G.room; if (!r) return;
  for (let ty = r.y; ty < r.y + r.h; ty++) for (let tx = r.x - 1; tx <= r.x + r.w; tx++) {
    const ch = G.tileAt(tx, ty); if (ch !== 'G' && ch !== 'g' && ch !== 'W') continue;
    if (!G.solidAt(tx, ty)) continue;
    const px = tx * TS, py = ty * TS;
    if (ch === 'W') {
      c.fillStyle = '#3a3f55'; c.fillRect(px, py, TS, TS); c.fillStyle = '#4e5677'; c.fillRect(px + 1, py + 1, 6, 6); c.fillRect(px + 8, py + 2, 7, 5); c.fillRect(px + 2, py + 9, 9, 6);
      c.fillStyle = '#0b0c14'; c.fillRect(px + 7, py + 3, 1, 8); c.fillRect(px + 4, py + 10, 6, 1); c.fillRect(px + 11, py + 6, 1, 6);
    } else {
      c.fillStyle = '#1b1822'; c.fillRect(px + 2, py, 12, TS);
      c.fillStyle = ch === 'g' ? '#ff6a2a' : '#8a7e6c';
      for (let i = 0; i < 3; i++) c.fillRect(px + 3 + i * 4, py, 2, TS);
      if (ch === 'g') { c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,106,42,${.2 + .1 * Math.sin(t * 8)})`; c.fillRect(px, py, TS, TS); c.globalCompositeOperation = 'source-over'; }
    }
  }
}
function glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function lights(c, t, zone) {
  const cam = R.cam, VW = R.VW, VH = G.VH, P = G.P;
  const amb = G.ZONES[zone].amb;
  lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, 160, 90);
  lx.fillStyle = `rgba(4,3,12,${amb})`; lx.fillRect(0, 0, 160, 90);
  lx.globalCompositeOperation = 'destination-out';
  const kx = 160 / VW, ky = 90 / VH;
  // one pre-rendered falloff sprite, scaled per light (no gradient object per light per frame)
  const spr = lightSprite();
  const L = (wx, wy, r, a = 1) => {
    const x = (wx - cam.x) * kx, y = (wy - cam.y) * ky, rr = r * kx;
    if (x < -rr || x > 160 + rr || y < -rr || y > 90 + rr) return;
    lx.globalAlpha = Math.min(1, a); lx.drawImage(spr, x - rr, y - rr, rr * 2, rr * 2);
  };
  if (!P.dead) L(P.x + 5, P.y + 2, 100 + Math.sin(t * 9) * 3 + (P.dashT ? 20 : 0));
  for (const o of G.props) {
    if (o.hidden) continue;
    if (o.t === 'bench') L(o.x + o.w / 2, o.y - 14, 80 + Math.sin(t * 3) * 4);
    else if (o.t === 'great') L(o.x + o.w / 2, o.y + 20, G.ending ? 400 : 90);
    else if (o.t === 'shrine' && !G.flag(o.ability)) L(o.x + o.w / 2, o.y + 10, 70);
    else if (o.t === 'vessel') L(o.x + 6, o.y + 6, 50, .8);
    else if (o.t === 'merchant') L(o.x + 7, o.y, 60, .7);
  }
  for (const e of G.en) if (!e.dead) { if (e.t === 'bat' && e.state !== 'sleep') L(e.x + 6, e.y + 5, 34, .6); if (e.t === 'boss') L(e.x + 13, e.y + 4, e.phase === 2 ? 110 : 70, .8); }
  for (const p of G.pr) L(p.x + p.w / 2, p.y + p.h / 2, p.t === 'wave' ? 50 : 30, .7);
  if (zone === 1) for (const r of [G.room]) for (let i = 0; i < 6; i++) L((r.x + 4 + i * (r.w - 8) / 5) * TS, (r.y + 3 + (i % 2) * 4) * TS, 70, .45);
  let budget = 24;
  for (const p of G.parts.list) if (p.on && p.glow && p.size > 1.4 && budget-- > 0) L(p.x, p.y, 16, .3 * p.life / p.max);
  lx.globalAlpha = 1;
  // vignette baked into the same low-res buffer: one smoothed full-screen upscale instead of two (~2.5 ms saved in software raster)
  lx.globalCompositeOperation = 'source-over'; lx.drawImage(vignette(), 0, 0);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(lc, 0, 0, c.canvas.width, c.canvas.height); c.restore();
}
function signs(c) {
  const P = G.P;
  c.font = '700 6px Cairo, Tahoma, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
  for (const o of G.props) {
    if (o.t !== 'sign') continue;
    const x = o.x + o.w / 2, y = o.y, d = Math.abs(P.x + 5 - x), a = Math.max(0, Math.min(1, (64 - d) / 22));
    if (a <= 0 || P.dead) continue;
    const text = o.text.replace(/\{(\w+)\}/g, (_, k) => G.input.label(k).split(' / ')[0]);
    const w = c.measureText(text).width + 12, by = y - 12 - (1 - a) * 4;
    c.globalAlpha = a; c.fillStyle = 'rgba(10,8,18,.88)';
    c.beginPath(); if (c.roundRect) c.roundRect(x - w / 2, by - 7, w, 13, 4); else c.rect(x - w / 2, by - 7, w, 13); c.fill();
    c.strokeStyle = 'rgba(255,207,107,.35)'; c.lineWidth = .5; c.stroke();
    c.fillStyle = '#f3ead8'; c.fillText(text, x, by); c.globalAlpha = 1;
  }
  const n = P.near;
  if (n && !P.sit && P.ground) {
    const labels = { bench: 'استرح', merchant: 'تاجر', shrine: 'المس الضريح', lever: 'اسحب', great: 'أشعل الفانوس' };
    if (n.t === 'shrine' && G.flag(n.ability)) return;
    if (n.t === 'lever' && G.flag(n.flag)) return;
    const text = '↑ ' + labels[n.t], x = n.x + n.w / 2, y = n.y - (n.t === 'bench' ? 34 : 8);
    const w = c.measureText(text).width + 10;
    c.fillStyle = 'rgba(10,8,18,.8)'; c.beginPath(); if (c.roundRect) c.roundRect(x - w / 2, y - 6, w, 11, 5); else c.rect(x - w / 2, y - 6, w, 11); c.fill();
    c.fillStyle = '#ffcf6b'; c.fillText(text, x, y);
  }
}
const MOTES = [...Array(36)].map((_, i) => ({ x: hash(i, 21) * 1000, y: hash(i, 22) * 260, s: hash(i, 23) }));
R.render = function (ctx, t) {
  const VW = R.VW = ctx.canvas.width / R.S, VH = G.VH, S = R.S, P = G.P;
  const zone = G.room ? G.room.zone : 0;
  const [sx, sy] = G.shakeOffset(t);
  const cx = R.cam.x + sx, cy = R.cam.y + sy;
  const saved = { x: R.cam.x, y: R.cam.y }; R.cam.x = cx; R.cam.y = cy;
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.imageSmoothingEnabled = false;
  bg(ctx, t, zone);
  ctx.setTransform(S, 0, 0, S, -cx * S, -cy * S);
  ctx.drawImage(R.tiles, G.W.x0 * TS, G.W.y0 * TS);
  drawGates(ctx, t);
  for (const o of G.props) if (A[o.t] && o.x > cx - 60 && o.x < cx + VW + 60) A[o.t](ctx, o, t);
  for (const d of G.dr) A.shard(ctx, d, t);
  for (const e of G.en) {
    if (e.dead) continue;
    A[e.t](ctx, e, t);
    if (e.hurtT > 0) { ctx.globalAlpha = Math.min(1, e.hurtT / 8); A[e.t](ctx, e, t, true); ctx.globalAlpha = 1; }   // white silhouette flash
    if (e.t === 'boss' && e.marks) for (const m of e.marks) {
      const top = G.room.y * TS, bot = (G.room.y + G.room.h - 1) * TS;
      if (e.state === 'rain_wind') { ctx.fillStyle = `rgba(255,106,42,${.25 + .25 * Math.sin(t * 20)})`; ctx.fillRect(m - 8, bot - 3, 16, 3); ctx.fillRect(m - .5, top, 1, bot - top); }
      else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,140,60,.55)'; ctx.fillRect(m - 8, top, 16, bot - top); ctx.fillStyle = 'rgba(255,243,196,.7)'; ctx.fillRect(m - 3, top, 6, bot - top); ctx.globalCompositeOperation = 'source-over'; }
    }
  }
  for (const p of G.pr) {
    if (p.t === 'glob') { ctx.fillStyle = '#9ad66b'; ctx.beginPath(); ctx.arc(p.x + 3, p.y + 3, 3, 0, 7); ctx.fill(); ctx.fillStyle = '#e8ffc7'; ctx.fillRect(p.x + 2, p.y + 1.5, 1.5, 1.5); }
    else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff8a3a'; ctx.beginPath(); ctx.moveTo(p.x, p.y + p.h); ctx.lineTo(p.x + p.w / 2, p.y - 2 + Math.sin(t * 40) * 2); ctx.lineTo(p.x + p.w, p.y + p.h); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
  }
  if (!P.dead && !P.hazT) {
    for (const g of P.ghosts) { ctx.globalAlpha = g.life / .3 * .45; A.player(ctx, { ...P, x: g.x, y: g.y, face: g.f, atkT: 0, healT: 0, sliding: 0, dashT: 1, sx: 1, sy: 1 }, t); }
    ctx.globalAlpha = P.inv > 0 && Math.floor(P.inv / 4) % 2 ? .35 : 1;
    A.player(ctx, P, t);
    ctx.globalAlpha = 1;
    if (P.atkT > 0) A.slash(ctx, P, t);
  }
  for (const p of G.parts.list) {
    if (!p.on) continue;
    const a = Math.max(0, Math.min(1, p.life / p.max * 1.5));
    if (p.ring) { ctx.globalAlpha = a; ctx.strokeStyle = p.col; ctx.lineWidth = 1.2 * a + .3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); continue; }
    if (p.glow) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a; ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  if (!P.dead) glow(ctx, P.x + 5, P.y + 1, 26, 'rgba(255,120,40,.32)');
  for (const o of G.props) if (o.t === 'bench') glow(ctx, o.x + o.w / 2, o.y + o.h - 13, 26, 'rgba(255,190,90,.3)');
  ctx.globalCompositeOperation = 'source-over';
  lights(ctx, t, zone);
  ctx.setTransform(S, 0, 0, S, -cx * S, -cy * S); signs(ctx);
  ctx.setTransform(S, 0, 0, S, 0, 0);
  // foreground motes
  ctx.globalCompositeOperation = 'lighter';
  const mc = zone === 1 ? '95,240,224' : zone === 2 ? '255,120,60' : '255,220,150';
  for (const m of MOTES) { const x = ((m.x + Math.sin(t * .5 + m.s * 9) * 12 - cx * .8) % VW + VW) % VW, y = ((m.y + (zone === 2 ? -t * 14 : Math.cos(t * .4 + m.s * 7) * 8) - cy * .8) % VH + VH) % VH; ctx.fillStyle = `rgba(${mc},${.2 + .25 * Math.sin(t * 2 + m.s * 20)})`; ctx.fillRect(x, y, .6 + m.s * .7, .6 + m.s * .7); }
  ctx.globalCompositeOperation = 'source-over';
  if (G.fx.flash > 0) { ctx.globalAlpha = G.fx.flash; ctx.fillStyle = G.fx.flashCol; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
  if (G.fade > 0) { ctx.fillStyle = `rgba(3,3,8,${Math.min(1, G.fade)})`; ctx.fillRect(0, 0, VW, VH); }
  R.cam.x = saved.x; R.cam.y = saved.y;
};

// ---------- world map (only visited rooms are drawn)
R.drawMap = function (cv) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height;
  c.clearRect(0, 0, W, H);
  const rooms = G.W.rooms;
  const minX = Math.min(...rooms.map(r => r.x)), maxX = Math.max(...rooms.map(r => r.x + r.w)), minY = Math.min(...rooms.map(r => r.y)), maxY = Math.max(...rooms.map(r => r.y + r.h));
  const k = Math.min((W - 40) / (maxX - minX), (H - 40) / (maxY - minY)), ox = (W - (maxX - minX) * k) / 2, oy = (H - (maxY - minY) * k) / 2;
  const zc = ['#8a93b8', '#4fe0c8', '#ff8a4a'];
  c.font = `700 ${Math.max(18, Math.min(30, k * 2.2)) | 0}px Cairo, Tahoma, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const r of rooms) {
    if (!G.st.visited.includes(r.id)) continue;
    const x = ox + (r.x - minX) * k, y = oy + (r.y - minY) * k, w = r.w * k, h = r.h * k;
    c.fillStyle = r === G.room ? 'rgba(255,207,107,.22)' : 'rgba(20,18,30,.85)'; c.fillRect(x, y, w, h);
    c.strokeStyle = zc[r.zone]; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
    c.fillStyle = '#f3ead8'; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillText(r.name, x + w / 2, y + h / 2); c.restore();
    if (r.bench) { c.fillStyle = '#ffcf6b'; c.beginPath(); c.arc(x + 8, y + 8, 4, 0, 7); c.fill(); }
  }
  const P = G.P;
  const px = ox + (P.x / TS - minX) * k, py = oy + (P.y / TS - minY) * k;
  c.fillStyle = '#ff6a2a'; c.beginPath(); c.arc(px, py, 5 + Math.sin(performance.now() / 150) * 1.5, 0, 7); c.fill();
};

// ---------- asset export (create-game-assets: contact sheet + per-asset PNGs for asset_report.py)
R.exportArt = function () {
  // every pixel-art frame at native 1x (what the game actually draws), outline baked in
  const out = {};
  for (const name of Object.keys(G.SPR_DATA.frames)) out[name] = G.spr(name).c.toDataURL('image/png');
  return out;
};
})();
