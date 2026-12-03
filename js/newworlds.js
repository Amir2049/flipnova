/* New Worlds (b67): eight worlds with their own rules — Rescue Run, Glitch Chase, Fireflies, Wind-Up, Deep Dark,
   Avalanche, Mirror Twins, Blueprint. This file is the engine; js/newworlds-ui.js draws the map, skins and results.
   Coins, skins and the equipped skin are the main save's (FF.save); progress lives in save.nw.
   Every level is built chunk by chunk and kept only if a search over all tap timings finds a way through. */
window.NW_EMBED = true; window.NW_OPEN = false;
window.GAME_UI = window.GAME_UI || {frame(){ return true; }, tap(){ return true; }, overlay(){}, onEnd(){}};
window.NW_SAVE = {
  s(){ return window.FF && FF.save; },
  persist(){ try { localStorage.setItem('flipfrenzy.v1', JSON.stringify(FF.save)); } catch (e) {} },
  owned(){ const o = (this.s() && this.s().owned) || {flippo: 1}; return Object.keys(o).filter(k => o[k]); },
  sel(){ return (this.s() && this.s().skin) || 'flippo'; },
  setSel(id){ if (!this.s()) return; this.s().skin = id; this.persist(); },
  unlock(ids){ if (!this.s()) return; ids.forEach(id => this.s().owned[id] = 1); this.persist(); },
  addCoins(n){ if (!this.s()) return; this.s().coins = (this.s().coins || 0) + n; this.persist(); document.querySelectorAll('#homeCoins').forEach(el => el.textContent = this.s().coins); },
  prog(){ return (this.s() && this.s().nw) || {}; },
  setProg(p){ if (!this.s()) return; this.s().nw = p; this.persist(); }
};
(function(){
'use strict';
const W = FF.W, H = FF.H, C = FF.C, F = FF.F, MID = FF.MID, G = FF.G, MAXV = FF.MAXV, KICK = FF.FLIP_KICK, COL = FF.COLORS;
const NIGHT = '#05060d', DT = 1 / 120, SUB = 4, ICE = '#7fe8ff';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
FF.prepareWorlds && FF.prepareWorlds();

/* ---------------- pure simulation shared by play and validator ---------------- */
function stepBody(b, dt, top, bot, h, gMul){
  b.vy += G * b.grav * gMul * dt; b.vy = clamp(b.vy, -MAXV, MAXV); b.y += b.vy * dt; b.gr = false;
  if (b.y + h >= bot){ b.y = bot - h; if (b.vy > 0) b.vy = 0; if (b.grav > 0) b.gr = true; }
  if (b.y <= top){ b.y = top; if (b.vy < 0) b.vy = 0; if (b.grav < 0) b.gr = true; }
}
function flipBody(b){ b.grav = -b.grav; if (b.gr) b.vy = b.grav * KICK; b.gr = false; }
const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
function clone(s){ const o = Object.assign({}, s); o.b = s.b.map(b => Object.assign({}, b)); if (s.q) o.q = s.q.slice(); if (s.pil) o.pil = s.pil.slice(); return o; }
function laneOf(M, o){ return M.lanes[o.lane || 0]; }
function spikeRect(M, o){ const [top, bot] = laneOf(M, o); return o.side === 'f' ? [o.x + 1, bot - 6, o.w - 2, 6] : [o.x + 1, top, o.w - 2, 6]; }
const blinkOn = (o, t) => ((t + o.ph) % o.per) < o.on;
function lowerBound(objs, x){ let lo = 0, hi = objs.length; while (lo < hi){ const m = (lo + hi) >> 1; if (objs[m].x < x) lo = m + 1; else hi = m; } return lo; }
const bodyX = (M, s, i) => s.x + (M.bodyDX ? M.bodyDX(i) : 0);

/* one simulation step; returns a death cause or null */
function simStep(M, s, objs){
  s.t += DT; s.x += (M.speedAt ? M.speedAt(s, objs) : M.speed) * DT; s.since += DT;
  const gMul = M.gMul ? M.gMul(s) : 1;
  for (let i = 0; i < s.b.length; i++){ const [top, bot] = M.lanes[i], d = M.dims(s, i); stepBody(s.b[i], DT, top, bot, d.h, gMul); }
  if (M.tick){ const c = M.tick(s, DT, objs); if (c) return c; }
  for (let i = 0; i < s.b.length; i++){
    const bx = bodyX(M, s, i), d = M.dims(s, i), py = s.b[i].y, x0 = bx + (12 - d.w) / 2;
    for (let k = lowerBound(objs, bx - 70); k < objs.length; k++){
      const o = objs[k]; if (o.x > bx + 30) break; if ((o.lane || 0) !== i) continue; if (o.x + (o.w || 12) < bx - 4) continue;
      if (o.t === 'spike' || (o.t === 'blink' && blinkOn(o, s.t)) || (o.t === 'fly' && M.lit(s))){ const r = spikeRect(M, o); if (hit(x0 + 1, py + 1, d.w - 2, d.h - 2, r[0], r[1], r[2], r[3])) return i && M.ghostCause ? M.ghostCause : 'spike'; }
      else if (M.collide){ const c = M.collide(s, o, i, x0, py, d); if (c) return c; }
    }
  }
  return null;
}
function canFlip(M, s){ if (s.since < .07) return false; if (!(s.b.some(b => b.gr) || s.since > .3)) return false; return M.canFlip ? M.canFlip(s) : true; }
function doFlip(M, s){ const prev = s.since; if (M.flipBodies) M.flipBodies(s); else s.b.forEach(flipBody); s.since = 0; if (M.onFlip) M.onFlip(s, prev); }
function keyOf(M, s){ return s.b.map(b => [Math.round(b.y), Math.round(b.vy / 25), b.grav, b.gr ? 1 : 0].join(',')).join('|') + '|' + Math.min(4, Math.floor(s.since / .075)) + (M.key ? '|' + M.key(s) : ''); }

/* search: carry the set of reachable states across a stretch of level */
function advance(M, states, objs, x1, cap){
  cap = cap || M.cap || 500;
  let fr = states;
  while (fr.length && fr[0].x < x1){
    const next = new Map();
    for (const s of fr){
      for (const f of [false, true]){
        if (f && !canFlip(M, s)) continue;
        const n = clone(s); if (f) doFlip(M, n);
        let dead = null; for (let k = 0; k < SUB && !dead; k++) dead = simStep(M, n, objs);
        if (!dead){ const key = keyOf(M, n); if (!next.has(key)) next.set(key, n); }
      }
    }
    fr = [...next.values()];
    if (fr.length > cap){
      if (M.rank){ fr.sort((a, b) => M.rank(b) - M.rank(a)); const top = fr.slice(0, cap / 2), rest = fr.slice(cap / 2), step = rest.length / (cap / 2); fr = top.concat(Array.from({length: cap / 2}, (_, i) => rest[Math.floor(i * step)])); }
      else { const step = fr.length / cap; fr = Array.from({length: cap}, (_, i) => fr[Math.floor(i * step)]); }
    }
  }
  return fr;
}

/* ---------------- level building ---------------- */
function buildLevel(M, seed){
  for (let k = 0; k < 6; k++){ const lv = buildOnce(M, seed + k * 7919); if (lv.solvable) return lv; }
  return buildOnce(M, seed);
}
function buildOnce(M, seed){
  const rng = FF.mulberry32(seed), objs = [];
  let x = 420, states = [M.init()], id = 1, rejected = 0;
  objs.push(...M.opening(rng).map(o => (o.id = id++, o)));
  objs.sort((a, b) => a.x - b.x);
  states = advance(M, states, objs, x);
  while (x < M.length){
    const diff = clamp((x - 400) / (M.length - 400), 0, 1);
    let ok = false, chunk, w;
    for (let r = 0; r < 10 && !ok; r++){
      ({objs: chunk, w} = M.chunk(rng, x, diff));
      chunk.forEach(o => o.id = id++);
      const all = objs.concat(chunk).sort((a, b) => a.x - b.x);
      const out = advance(M, states, all, x + w);
      if (out.length && M.extra && !advance(M, out, all, x + w + M.extra, 150).length) out.length = 0;
      if (out.length){ ok = true; objs.push(...chunk); objs.sort((a, b) => a.x - b.x); states = out; }
      else rejected++;
    }
    if (!ok){ w = 120; states = advance(M, states, objs, x + w); }
    x += w;
    if (!states.length) break;
  }
  const end = states.length ? advance(M, states, objs, M.length + 40) : [];
  objs.push({t: 'finish', x: M.length + 40, id: id++});
  return {objs, rejected, solvable: end.length > 0, seed};
}

/* helpers for chunk authoring */
const pick = (rng, a) => a[Math.floor(rng() * a.length)];
const spike = (x, w, side, lane) => ({t: 'spike', x, w, side, lane: lane || 0});
const coin = (x, y, lane) => ({t: 'coin', x, y, lane: lane || 0});
function coinRow(out, x, y, n, gap, lane){ for (let i = 0; i < n; i++) out.push(coin(x + i * gap, y, lane)); }
const one = (s, b) => ({t: 0, x: 0, since: 1, b: [b || {y: F - 12, vy: 0, grav: 1, gr: true}]});

/* ---------------- the worlds ---------------- */
const BASE = {lanes: [[C, F]], speed: 132, length: 5200, px: FF.PLAYER_X, dims: () => ({w: 12, h: 12}),
  init(){ return one(); },
  opening(){ const o = []; coinRow(o, 140, F - 20, 5, 16); return o; }};

const MECHS = {
  /* liked: two Flippos, one button — now with a tether and a SYNC bonus for landing together */
  twin: Object.assign({}, BASE, {
    id: 'twin', world: 'mirror', name: 'MIRROR TWINS', speed: 118, length: 4800, tag: 'liked',
    lanes: [[C, MID - 2], [MID + 2, F]],
    init(){ return {t: 0, x: 0, since: 1, b: [{y: MID - 14, vy: 0, grav: 1, gr: true}, {y: MID + 2, vy: 0, grav: -1, gr: true}]}; },
    opening(){ const o = []; coinRow(o, 150, MID - 22, 4, 16, 0); coinRow(o, 150, MID + 12, 4, 16, 1); return o; },
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, diff < .3 ? ['one', 'one', 'both', 'coins'] : ['one', 'both', 'cross', 'stagger', 'coins']);
      const sideA = pick(rng, ['f', 'c']), sideB = pick(rng, ['f', 'c']), w0 = 16 + Math.floor(rng() * 2) * 8;
      if (kind === 'one'){ const ln = rng() < .5 ? 0 : 1; o.push(spike(x + 40, w0, sideA, ln)); coinRow(o, x + 80, ln ? MID - 30 : MID + 22, 3, 14, 1 - ln); }
      else if (kind === 'both'){ o.push(spike(x + 40, w0, sideA, 0), spike(x + 40 + Math.floor(rng() * 3) * 12, w0, sideB, 1)); }
      else if (kind === 'cross'){ o.push(spike(x + 30, 24, 'f', 0), spike(x + 30, 24, 'f', 1), spike(x + 110, 24, 'c', 0), spike(x + 110, 24, 'c', 1)); }
      else if (kind === 'coins'){ coinRow(o, x + 30, C + 6, 4, 14, 0); coinRow(o, x + 30, F - 18, 4, 14, 1); o.push(spike(x + 110, 16, pick(rng, ['f', 'c']), pick(rng, [0, 1]))); }
      else { o.push(spike(x + 30, 16, sideA, 0), spike(x + 70, 16, sideB, 1), spike(x + 110, 16, sideA === 'f' ? 'c' : 'f', 0)); }
      return {objs: o, w: kind === 'cross' || kind === 'stagger' ? 170 : 130 - diff * 20};
    }
  }),

  /* liked, made easier: start with 8 flips, gears give 3, more of them are safe */
  gears: Object.assign({}, BASE, {
    id: 'gears', world: 'clock', name: 'WIND-UP', speed: 118, length: 5000, tag: 'liked',
    init(){ const s = one(); s.flips = 8; s.lastGear = 0; return s; },
    canFlip: s => s.flips > 0, onFlip(s){ s.flips--; },
    key: s => s.flips + ',' + s.lastGear, rank: s => s.flips,
    collide(s, o, i, x0, py, d){ if (o.t === 'gear' && o.id > s.lastGear && hit(x0, py, d.w, d.h, o.x - 6, o.y - 6, 12, 12)){ s.lastGear = o.id; s.flips = Math.min(12, s.flips + 3); s.gotGear = o.id; } return null; },
    opening(){ return [{t: 'gear', x: 200, y: F - 8}, {t: 'gear', x: 300, y: C + 8}]; },
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, ['f', 'c', 'fc', 'gearSafe', 'gearSafe', 'gearRisk']);
      if (kind === 'f' || kind === 'c') o.push(spike(x + 50, 24, kind));
      else if (kind === 'fc') o.push(spike(x + 40, 16, 'f'), spike(x + 110, 16, 'c'));
      else if (kind === 'gearSafe') o.push({t: 'gear', x: x + 60, y: pick(rng, [F - 8, C + 8])});
      else { const side = pick(rng, ['f', 'c']); o.push(spike(x + 30, 16, side), {t: 'gear', x: x + 80, y: side === 'f' ? F - 8 : C + 8}, spike(x + 130, 16, side)); }
      return {objs: o, w: kind === 'gearRisk' ? 180 : 135 - diff * 15};
    }
  }),

  /* liked, made easier: bigger light, longer pulses, revealed spikes stay marked, nearby spikes glint */
  dark: Object.assign({}, BASE, {
    id: 'dark', world: 'ocean', name: 'DEEP DARK', speed: 104, length: 4400, tag: 'liked',
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, ['f', 'c', 'fc', 'gap']);
      if (kind === 'f' || kind === 'c') o.push(spike(x + 60, 16 + Math.floor(rng() * 2) * 8, kind));
      else if (kind === 'fc') o.push(spike(x + 40, 16, 'f'), spike(x + 120, 16, 'c'));
      else coinRow(o, x + 30, pick(rng, [F - 18, C + 6]), 4, 16);
      return {objs: o, w: 145 - diff * 20};
    }
  }),

  /* the favourite: combo pushes, telegraphed SURGEs, rare glitch chips in danger */
  chase: Object.assign({}, BASE, {
    id: 'chase', world: 'glitch', name: 'GLITCH CHASE', speed: 128, length: 5200, tag: 'star', cap: 140,
    init(){ const s = one(); s.gap = 48; s.lastCoin = 0; s.lastSurge = 0; s.combo = 0; s.lastCoinT = -9; return s; },
    key: s => Math.round(s.gap / 5) + ',' + s.lastCoin + ',' + Math.min(5, s.combo), rank: s => s.gap,
    tick(s, dt, objs){ s.gap -= 6 * dt;
      // a surge is a fixed point in the level: when the runner passes it, the wall lunges
      for (let k = lowerBound(objs, s.x - 4); k < objs.length && objs[k].x <= s.x + 1; k++){ const o = objs[k]; if (o.t === 'surge' && o.id > s.lastSurge && s.x >= o.x){ s.lastSurge = o.id; s.gap -= 14; s.surged = o.id; } }
      return s.gap <= 0 ? 'caught' : null; },
    collide(s, o, i, x0, py, d){
      if ((o.t === 'coin' || o.t === 'chip') && o.id > s.lastCoin && hit(x0, py, d.w, d.h, o.x - 4, o.y - 4, 8, 8)){
        s.lastCoin = o.id; s.combo = s.t - s.lastCoinT < .45 ? s.combo + 1 : 0; s.lastCoinT = s.t;
        s.gap = Math.min(64, s.gap + (o.t === 'chip' ? 14 : 2.4 + .5 * Math.min(5, s.combo))); s.gotCoin = o.id; }
      return null; },
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, diff < .2 ? ['safe', 'risk', 'split'] : ['safe', 'risk', 'risk', 'split', 'surge', 'chip']);
      if (kind === 'safe'){ coinRow(o, x + 20, F - 18, 3, 16); o.push(spike(x + 90, 16, 'f')); }
      else if (kind === 'risk'){ const side = pick(rng, ['f', 'c']); o.push(spike(x + 30, 16, side), spike(x + 100, 16, side)); coinRow(o, x + 52, side === 'f' ? F - 18 : C + 6, 3, 14); }
      else if (kind === 'split'){ o.push(spike(x + 40, 24, 'f')); coinRow(o, x + 30, C + 6, 5, 14); }
      else if (kind === 'surge'){ o.push({t: 'surge', x: x + 80}); coinRow(o, x + 10, F - 18, 4, 14); coinRow(o, x + 100, C + 6, 3, 14); }
      else { const side = pick(rng, ['f', 'c']); o.push(spike(x + 30, 16, side), {t: 'chip', x: x + 62, y: side === 'f' ? F - 18 : C + 6}, spike(x + 80, 16, side)); }
      return {objs: o, w: kind === 'chip' ? 150 : 140 - diff * 15};
    }
  }),

  /* Conga Rescue: coins are lost characters of the game; bring them HOME and they unlock as skins */
  conga: Object.assign({}, BASE, {
    id: 'conga', world: 'candy', name: 'RESCUE RUN', speed: 120, length: 5200, tag: 'liked',
    opening(){ this._lastGate = 0; this._lost = 0; const o = []; coinRow(o, 140, F - 20, 5, 16); return o; },
    chunk(rng, x, diff){
      const o = [], side = pick(rng, ['f', 'c']);
      const blink = (bx, sd) => ({t: 'blink', x: bx, w: 24, side: sd, per: 1.6, on: .7, ph: Math.floor(rng() * 4) * .4});
      if (x - (this._lastGate || 0) > 260 && !this._lost){ this._lost = 1; o.push({t: 'lost', x: x + 60, y: (rng() < .5 ? F - 12 : C), side: 0}); }
      if (x - (this._lastGate || 0) > 520){ this._lastGate = x; this._lost = 0; o.push({t: 'gate', x: x + 70}); coinRow(o, x + 100, side === 'f' ? F - 18 : C + 6, 2, 14); return {objs: o, w: 150}; }
      const kind = pick(rng, ['coins', 'blink', 'blinkCoins', 'spike']);
      if (kind === 'coins') coinRow(o, x + 20, side === 'f' ? F - 18 : C + 6, 5, 14);
      else if (kind === 'blink') o.push(blink(x + 60, side));
      else if (kind === 'blinkCoins'){ coinRow(o, x + 10, side === 'f' ? F - 18 : C + 6, 3, 14); o.push(blink(x + 80, side)); }
      else o.push(spike(x + 60, 16, side));
      return {objs: o, w: 140 - diff * 15};
    }
  }),

  /* new (spider web): an avalanche chases you; every flip you land plants an ice pillar that holds it back for a moment */
  aval: Object.assign({}, BASE, {
    id: 'aval', world: 'ice', name: 'AVALANCHE', speed: 126, length: 5200, tag: 'new', cap: 200,
    init(){ const s = one(); s.gap = 52; s.hold = 0; s.pil = []; s.lastPil = -99; s.air = 0; s.lastCoin = 0; return s; },
    key: s => Math.round(s.gap / 4) + ',' + (s.hold > 0 ? 1 : 0) + ',' + s.pil.length + ',' + s.air + ',' + s.lastCoin, rank: s => s.gap,
    onFlip(s){ s.air = 1; },
    tick(s, dt){
      const b = s.b[0];
      if (s.air && b.gr){ s.air = 0; if (s.x - s.lastPil >= 40 && s.pil.length < 4){ s.pil.push(s.x + 6); s.lastPil = s.x; s.planted = 1; } }
      if (s.hold > 0) s.hold -= dt; else s.gap -= 9 * dt;
      if (s.pil.length && s.x - s.gap >= s.pil[0] - 6){ s.pil.shift(); s.hold = .26; s.shatter = 1; }
      s.pil = s.pil.filter(p => p > s.x - s.gap - 8);
      return s.gap <= 0 ? 'buried' : null; },
    collide(s, o, i, x0, py, d){ if (o.t === 'coin' && o.id > s.lastCoin && hit(x0, py, d.w, d.h, o.x - 4, o.y - 4, 8, 8)){ s.lastCoin = o.id; s.gap = Math.min(72, s.gap + 4); s.gotCoin = o.id; } return null; },
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, ['coins', 'f', 'c', 'zig', 'coins', 'open']);
      if (kind === 'open') coinRow(o, x + 30, MID - 4, 3, 14);
      if (kind === 'f' || kind === 'c') o.push(spike(x + 50, 24 + Math.floor(rng() * 2) * 16, kind));
      else if (kind === 'zig') o.push(spike(x + 30, 16, 'f'), spike(x + 80, 16, 'c'), spike(x + 130, 16, 'f'));
      else if (kind === 'coins'){ const side = pick(rng, ['f', 'c']); coinRow(o, x + 20, side === 'f' ? F - 18 : C + 6, 5, 14); o.push(spike(x + 100, 16, side === 'f' ? 'c' : 'f')); }
      return {objs: o, w: kind === 'zig' ? 170 : 130 - diff * 15};
    }
  }),

  /* new (fireflies): firefly spikes kill while lit; every flip makes the swarm flash and go dark; a steady rhythm keeps them dark longer */
  fly: Object.assign({}, BASE, {
    id: 'fly', world: 'cosmos', name: 'FIREFLIES', speed: 116, length: 4800, tag: 'new',
    init(){ const s = one(); s.since = 9; s.streak = 0; s.lastInt = 9; return s; },
    win: s => .5 + .1 * s.streak,
    lit(s){ return s.since >= this.win(s); },
    onFlip(s, prev){ if (Math.abs(prev - s.lastInt) < .12 && prev < 1.4) s.streak = Math.min(4, s.streak + 1); else s.streak = 0; s.lastInt = prev; },
    key: s => s.streak + ',' + Math.round(Math.min(s.lastInt, 2) * 8),
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, diff < .2 ? ['fly', 'col', 'coins'] : ['fly', 'col', 'col', 'mix', 'coins', 'twocol']);
      const fly = (fx, w, side) => ({t: 'fly', x: fx, w, side, lane: 0});
      if (kind === 'fly') o.push(fly(x + 50, 32, pick(rng, ['f', 'c'])));
      else if (kind === 'col') o.push(fly(x + 60, 24, 'f'), fly(x + 60, 24, 'c'));
      else if (kind === 'twocol') o.push(fly(x + 40, 16, 'f'), fly(x + 40, 16, 'c'), fly(x + 110, 16, 'f'), fly(x + 110, 16, 'c'));
      else if (kind === 'mix'){ const side = pick(rng, ['f', 'c']); o.push(spike(x + 40, 16, side), fly(x + 90, 24, side === 'f' ? 'c' : 'f')); }
      else { const side = pick(rng, ['f', 'c']); coinRow(o, x + 20, side === 'f' ? F - 18 : C + 6, 4, 14); o.push(fly(x + 90, 24, side)); }
      return {objs: o, w: kind === 'twocol' ? 170 : 140 - diff * 15};
    }
  }),

  /* new (mise en place): a gate stops time; a cursor sweeps the gauntlet and each tap drops a flip marker; then it runs itself at double speed */
  plan: Object.assign({}, BASE, {
    id: 'plan', world: 'volcano', name: 'BLUEPRINT', speed: 112, length: 4600, tag: 'new', cap: 300,
    speedAt(s, objs){ for (let k = Math.min(objs.length - 1, lowerBound(objs, s.x + 1) - 1), n = 0; k >= 0 && n < 16; k--, n++){ const o = objs[k]; if (o.t === 'plan' && s.x >= o.x && s.x < o.x + o.w) return this.speed * 2.1; } return this.speed; },
    chunk(rng, x, diff){
      const o = [], kind = pick(rng, ['gaunt', 'easy', 'gaunt']);
      if (kind === 'easy'){ o.push(spike(x + 50, 24, pick(rng, ['f', 'c']))); coinRow(o, x + 90, MID - 4, 3, 14); return {objs: o, w: 140}; }
      const gx = x + 70, gw = 280 + Math.floor(diff * 3) * 40; o.push({t: 'plan', x: gx, w: gw});
      let side = pick(rng, ['f', 'c']), px = gx + 40;
      while (px < gx + gw - 30){ o.push(spike(px, 16 + Math.floor(rng() * 3) * 8, side)); if (rng() < .45) o.push(coin(px + 8, side === 'f' ? C + 6 : F - 18)); side = rng() < .7 ? (side === 'f' ? 'c' : 'f') : side; px += 46 + Math.floor(rng() * 4) * 10; }
      return {objs: o, w: gw + 110};
    }
  }),
};

/* ---------------- runtime ---------------- */
const cv = document.getElementById('lab'), x = cv.getContext('2d');
const DK = FF.makeCanvas(W, H), dx = DK.getContext('2d');
let M = null, LV = null, S = null, mode = 'menu', T = 0, deadT = 0, fx = [], rings = [], pops = [], shake = 0, pulses = [], best = {};
let train = [], hist = [], banked = 0, warn = 0, plan = null, planCam = 0, banner = null;
const RESCUE = ['neon', 'robo', 'cloud', 'candy', 'cat', 'slime', 'alien', 'ninja', 'ghost', 'knight', 'phoenix', 'shadow'];
const store = {get(k, d){ try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
const SAVE = () => window.NW_SAVE;
const getOwned = () => SAVE() ? SAVE().owned() : store.get('flipnova_nw_skins', ['flippo']), getSel = () => SAVE() ? SAVE().sel() : store.get('flipnova_nw_sel', 'flippo');
let OWNED = getOwned(), SEL = getSel();
function nextRescue(){ const locked = RESCUE.filter(id => !OWNED.includes(id) && !train.some(f => f.skin === id)); return locked.length ? locked[0] : RESCUE[train.length % RESCUE.length]; }
try { best = JSON.parse(localStorage.getItem('flipnova_lab_best') || '{}'); } catch {}
const snd = (n, o) => { try { FF.audio.play(n, o); } catch {} };
const PXOF = () => M.px || FF.PLAYER_X;

function start(id, fixedSeed){
  M = MECHS[id]; const seed = fixedSeed || (Date.now() & 0xffff) + 17;
  LV = buildLevel(M, seed); S = M.init(); S.coins = 0;
  LV.objs.forEach(o => { o.taken = false; o.broken = false; o.seen = -9; });
  { const locked = RESCUE.filter(id => !OWNED.includes(id)); let k = 0; LV.objs.forEach(o => { if (o.t === 'lost') o.skin = locked.length ? locked[k++ % locked.length] : RESCUE[(k++) % RESCUE.length]; }); }
  mode = 'play'; T = 0; deadT = 0; fx = []; rings = []; pops = []; pulses = []; train = []; hist = []; banked = 0; warn = 0; plan = null; planCam = 0; banner = null; SEL = getSel(); OWNED = getOwned();
  const ru = document.getElementById('rule'); if (ru) ru.innerHTML = RULES[id];
  window.__lab = {M, LV, S};
}
function tap(e){
  if (window.GAME_UI && GAME_UI.tap(e)) return;
  try { FF.audio.init(); FF.audio.ctx && FF.audio.ctx.resume && FF.audio.ctx.resume(); } catch {}
  if (mode === 'dead' && deadT > .35) return start(M.id);
  if (mode === 'win' && deadT > .6) return start(M.id);
  if (mode !== 'play') return;
  if (plan){ if (plan.phase === 'plan' && plan.cx < plan.g.x + plan.g.w && (!plan.marks.length || plan.cx - plan.marks[plan.marks.length - 1] > 6)){ plan.marks.push(plan.cx); predict(); snd('ui'); ring(plan.cx, MID, COL.perfect, 8, .2); } return; }
  if (!canFlip(M, S)){ if (M.id === 'gears' && S.flips <= 0){ snd('lock'); ring(S.x + 6, S.b[0].y + 6, COL.hazard, 10, .2); } return; }
  doFlip(M, S); snd('flip', {up: S.b[0].grav < 0});
  const flipped = S.b.map((_, i) => i);
  flipped.forEach(i => { const b = S.b[i], [top, bot] = M.lanes[i]; burst(bodyX(M, S, i) + 6, b.grav < 0 ? bot : top, b.grav < 0 ? COL.blue : COL.purple, 5, 40); });
  if (M.id === 'dark') pulses.push({x: S.x + 6, t: 0});
  if (M.id === 'fly'){ for (let k = 0; k < 18; k++) fx.push({x: S.x - 40 + Math.random() * 300, y: C + 8 + Math.random() * (F - C - 16), vx: (Math.random() - .5) * 20, vy: (Math.random() - .5) * 20, t: 0, life: .35, c: '#fff6a0'}); if (S.streak) { pop('SYNC x' + (S.streak + 1), S.x + 6, MID - 20, '#d8ff5a'); snd('perfect'); } }
  if (S.released){ S.released = 0; snd('world'); ring(S.x + 6, S.b[0].y + 6, COL.perfect, 18, .3); burst(S.x + 6, S.b[0].y + 6, [COL.perfect, '#ffffff'], 10, 90); shake = .12; }
}

/* BLUEPRINT: plan, count-in, then execute the markers */
function planStep(dt){
  if (!plan){ const g = LV.objs.find(o => o.t === 'plan' && !o.done && S.x >= o.x - 46 && S.x < o.x); if (!g) return false;
    plan = {g, snap: cloneLive(S), marks: [], cx: g.x - 10, phase: 'plan', t: 0, tries: 1, path: [], crash: null}; planCam = S.x - PXOF(); predict(); snd('uiGo'); return true; }
  if (plan.phase === 'plan'){ plan.t += dt; plan.cx += dt * (plan.g.w + 30) / 3.2; if (plan.cx >= plan.g.x + plan.g.w + 20){ plan.phase = 'go'; plan.t = 0; snd('ui'); } return true; }
  if (plan.phase === 'go'){ plan.t += dt; if (plan.t > .45){ plan.phase = 'exec'; plan.next = 0; snd('uiGo'); } return true; }
  // exec: markers fire the flips; the player's taps are ignored
  while (plan.next < plan.marks.length && S.x + 6 >= plan.marks[plan.next]){ if (canFlip(M, S)){ doFlip(M, S); snd('flip', {up: S.b[0].grav < 0}); burst(S.x + 6, S.b[0].grav < 0 ? F : C, COL.perfect, 5, 40); } else pop('X', plan.marks[plan.next], MID, COL.hazard); plan.next++; }
  if (S.x > plan.g.x + plan.g.w + 6){ plan.g.done = true; pop(plan.tries === 1 ? 'FIRST TRY!' : 'CLEAR!', S.x + 30, MID - 20, COL.perfect); snd('record'); ring(S.x + 6, S.b[0].y + 6, COL.perfect, 22, .35); S.coins += plan.tries === 1 ? 5 : 0; plan = null; }
  return false;
}
function cloneLive(s){ const o = clone(s); return o; }
function predict(){
  if (!plan) return; const s = cloneLive(plan.snap), objs = LV.solid || (LV.solid = LV.objs.filter(o => o.t !== 'coin')), end = plan.g.x + plan.g.w + 20; let k = 0, n = 0; plan.path = []; plan.crash = null;
  while (s.x < end && n < 4000){ while (k < plan.marks.length && s.x + 6 >= plan.marks[k]){ if (canFlip(M, s)) doFlip(M, s); k++; }
    const c = simStep(M, s, objs); n++; if (n % 2 === 0) plan.path.push([s.x + 6, s.b[0].y + 6]); if (c){ plan.crash = [s.x + 6, s.b[0].y + 6]; break; } }
}
function planDeath(){ // a failed plan rewinds to the gate
  S = cloneLive(plan.snap); S.coins = S.coins || 0; plan.phase = 'plan'; plan.cx = plan.g.x - 10; plan.t = 0; plan.tries++; plan.old = plan.marks; plan.marks = []; predict(); window.__lab.S = S;
}
function burst(px, py, c, n, sp){ for (let i = 0; i < n; i++){ const a = Math.random() * 6.28, v = sp * (.4 + .8 * Math.random()); fx.push({x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: .4 + .3 * Math.random(), c: Array.isArray(c) ? c[i % c.length] : c}); } }
function ring(rx, ry, c, R, life){ rings.push({x: rx, y: ry, c, R, t: 0, life}); }
function pop(text, px, py, c){ pops.push({text, x: px, y: py, c, t: 0}); }

function update(dt){
  T += dt;
  for (const p of fx){ p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; } fx = fx.filter(p => p.t < p.life);
  for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < r.life);
  for (const p of pops) p.t += dt; pops = pops.filter(p => p.t < .9);
  for (const p of pulses) p.t += dt; pulses = pulses.filter(p => p.t < 1.3);
  if (banner){ banner.t += dt; if (banner.t > 2.6) banner = null; }
  shake = Math.max(0, shake - dt); warn = Math.max(0, warn - dt);
  if (mode !== 'play'){ deadT += dt; return; }
  if (M.id === 'plan' && planStep(dt)) return;
  let acc = dt;
  while (acc > 1e-9){ const h = Math.min(DT, acc); acc -= h;
    const prevG = S.b.map(b => b.gr);
    const objs = M.id === 'chase' || M.id === 'aval' ? LV.objs : LV.solid || (LV.solid = LV.objs.filter(o => o.t !== 'coin'));
    const c = simStep(M, S, objs);
    events(prevG);
    if (c){ die(c); break; }
    if (S.x >= M.length + 40){ win(); break; }
  }
}
function events(prevG){
  if (S.smash){ const o = LV.objs.find(q => q.id === S.smash); if (o && !o.broken){ o.broken = true; burst(o.x + 6, o.side === 'f' ? F - 7 : C + 7, ['#c98a4a', '#7a4a22', COL.coin], 14, 90); shake = .15; snd('gem'); S.coins += 3; } S.smash = 0; }
  if (S.gotGear){ const o = LV.objs.find(q => q.id === S.gotGear); if (o && !o.taken){ o.taken = true; S.coins++; snd('record'); ring(o.x, o.y, COL.coin, 14, .3); pop('+3', o.x, o.y - 8, COL.coin); } S.gotGear = 0; }
  if (S.gotCoin){ const o = LV.objs.find(q => q.id === S.gotCoin); if (o && !o.taken){ o.taken = true; S.coins++;
      if (o.t === 'chip'){ snd('glitch'); ring(o.x, o.y, '#1aff7a', 20, .35); pop('PUSH!', o.x, o.y - 10, '#1aff7a'); shake = .12; }
      else { snd('coin'); ring(o.x, o.y, COL.coin, 8, .18); if (S.combo >= 2) pop('x' + (S.combo + 1), o.x, o.y - 8, COL.near); } }
    S.gotCoin = 0; }
  if (S.surged){ snd('crash'); shake = .25; pop('SURGE!', S.x - 20, MID - 20, COL.hazard); S.surged = 0; }
  if (S.caught){ snd('pad'); ring(S.x + 6, S.b[0].y + 6, COL.blueLight, 14, .25); S.caught = 0; }
  if (S.released){ S.released = 0; snd('world'); ring(S.x + 6, S.b[0].y + 6, COL.perfect, 18, .3); burst(S.x + 6, S.b[0].y + 6, [COL.perfect, '#ffffff'], 10, 90); shake = .12; }
  if (S.planted){ S.planted = 0; snd('lock'); const px = S.pil[S.pil.length - 1]; for (let k = 0; k < 6; k++) burst(px, C + k * 20, [ICE, '#ffffff'], 1, 30); }
  if (S.shatter){ S.shatter = 0; snd('crash'); shake = .1; burst(S.x - S.gap + 6, MID, [ICE, '#ffffff', '#cfe9ff'], 16, 120); pop('HOLD!', S.x - S.gap + 20, MID - 16, ICE); }
  // landings + SYNC
  const landed = S.b.map((b, i) => b.gr && !prevG[i]);
  landed.forEach((l, i) => { if (l){ const b = S.b[i], [top, bot] = M.lanes[i]; burst(bodyX(M, S, i) + 6, b.grav > 0 ? bot : top, '#ffffff', 3, 25); } });
  if (M.id === 'twin'){ if (landed.some(Boolean)) S.lastLand = S.lastLand || []; landed.forEach((l, i) => { if (l) (S.lastLand = S.lastLand || [])[i] = S.t; });
    if (S.lastLand && S.lastLand[0] !== undefined && S.lastLand[1] !== undefined && Math.abs(S.lastLand[0] - S.lastLand[1]) < .06 && landed.some(Boolean) && S.t - (S.syncT || -9) > .4){
      S.syncT = S.t; S.coins += 2; snd('perfect'); pop('SYNC!', S.x + 6, MID - 6, COL.perfect); ring(S.x + 6, MID, COL.perfect, 18, .3); } }
  // coins for the worlds where they are only score
  if (M.id !== 'chase' && M.id !== 'aval') for (let k = lowerBound(LV.objs, S.x - 120); k < LV.objs.length; k++){ const o = LV.objs[k]; if (o.x > S.x + 20) break; if (o.t !== 'coin' || o.taken) continue;
    for (let i = 0; i < S.b.length; i++){ if ((o.lane || 0) !== i) continue; const d = M.dims(S, i), bx = bodyX(M, S, i);
      if (hit(bx + (12 - d.w) / 2, S.b[i].y, d.w, d.h, o.x - 4, o.y - 4, 8, 8)){ o.taken = true; S.coins++; snd('coin'); ring(o.x, o.y, COL.coin, 8, .18); if (M.id === 'conga'){ train.push({skin: OWNED[train.length % OWNED.length], born: T}); } } } }
  // conga: history, cuts and gates
  if (M.id === 'conga'){
    for (let k = lowerBound(LV.objs, S.x - 30); k < LV.objs.length; k++){ const o = LV.objs[k]; if (o.x > S.x + 20) break; if (o.t !== 'lost' || o.taken) continue;
      if (hit(S.x, S.b[0].y, 12, 12, o.x - 2, o.y - 2, 16, 16)){ o.taken = true; train.unshift({skin: o.skin, born: T, lost: true}); snd('gem'); ring(o.x + 6, o.y + 6, '#ff5ad1', 16, .3); pop(FF.skinById(o.skin).name + ' JOINED!', o.x + 6, o.y - 8, '#ff5ad1'); } }
    hist.push([S.x, S.b[0].y, S.b[0].grav]); if (hist.length > 2400) hist.shift();
    for (let j = 0; j < train.length; j++){ const p = trainPos(j); if (!p) continue;
      for (let k = lowerBound(LV.objs, p[0] - 30); k < LV.objs.length; k++){ const o = LV.objs[k]; if (o.x > p[0] + 10) break; if (o.t !== 'blink' || !blinkOn(o, S.t)) continue; const r = spikeRect(M, o);
        if (hit(p[0] + 2, p[1] + 2, 8, 8, r[0], r[1], r[2], r[3])){ const lost = train.length - j; train.length = j; burst(p[0] + 6, p[1] + 6, ['#ff5ad1', '#ffffff', COL.coin], 6 + lost * 2, 70); snd('crash'); pop('-' + lost, p[0], p[1] - 8, COL.hazard); break; } }
    }
    for (let k = lowerBound(LV.objs, S.x - 4); k < LV.objs.length && LV.objs[k].x <= S.x; k++){ const o = LV.objs[k];
      if (o.t === 'gate' && !o.taken && S.x >= o.x){ o.taken = true; const n = train.length;
        if (n){ const pts = n * n * 10; banked += pts; pop('+' + pts, o.x, MID - 16, COL.perfect); snd(n >= 5 ? 'record' : 'line'); ring(o.x, MID, COL.perfect, 30, .4);
          const fresh = train.filter(f => f.lost).map(f => f.skin).filter((id, i, a) => !OWNED.includes(id) && a.indexOf(id) === i);
          if (fresh.length){ OWNED = OWNED.concat(fresh); if (SAVE()) SAVE().unlock(fresh); else store.set('flipnova_nw_skins', OWNED); banner = {ids: fresh, t: 0}; snd('record'); }
          train.forEach((_, j) => { const p = trainPos(j); if (p) burst(p[0] + 6, p[1] + 6, COL.coin, 3, 40); }); train = []; }
        else snd('ui'); } }
  }
}
function trainPos(j){ const tx = S.x - (j + 1) * 11; if (!hist.length || hist[0][0] > tx) return null; let lo = 0, hi = hist.length - 1; while (lo < hi){ const m = (lo + hi + 1) >> 1; if (hist[m][0] <= tx) lo = m; else hi = m - 1; } return [tx, hist[lo][1], hist[lo][2]]; }
function die(cause){
  if (plan && plan.phase === 'exec'){ S.b.forEach(b => burst(S.x + 6, b.y + 6, [COL.hazard, '#ffffff'], 16, 90)); snd('crash'); shake = .25; pop('REPLAN', S.x + 6, MID - 20, COL.hazard); planDeath(); mode = 'play'; return; }
  mode = 'dead'; deadT = 0; shake = .3; snd('crash'); if (window.GAME_UI) setTimeout(() => GAME_UI.onEnd('dead', score()), 0);
  S.b.forEach((b, i) => burst(bodyX(M, S, i) + 6, b.y + 6, S.cause === 'buried' ? ['#ffffff', ICE, '#cfe9ff'] : [COL.hazard, '#ff5a3c', '#ffffff'], 22, 100));
  S.cause = cause;
}
function win(){ mode = 'win'; deadT = 0; snd('record'); if (window.GAME_UI) setTimeout(() => GAME_UI.onEnd('win', score()), 0); const sc = score(); if (!best[M.id] || sc > best[M.id]) best[M.id] = sc; try { localStorage.setItem('flipnova_lab_best', JSON.stringify(best)); } catch {} }
function score(){ if (M.id === 'conga') return Math.round(S.x / 10) + banked; return Math.round(S.x / 10) + S.coins * 10; }

/* ---------------- drawing ---------------- */
function drawGear(c, gx, gy, t, col){ for (let k = 0; k < 8; k++){ const a = k / 8 * 6.28 + t * 3; c.fillStyle = col; c.fillRect(Math.round(gx + Math.cos(a) * 5) - 1, Math.round(gy + Math.sin(a) * 5) - 1, 2, 2); }
  c.fillStyle = col; c.fillRect(gx - 3, gy - 3, 6, 6); c.fillStyle = NIGHT; c.fillRect(gx - 1, gy - 1, 2, 2); }
function iceSpikes(c, sx, y, w, dir){ for (let k = 0; k < w; k += 8){ for (let r = 0; r < 6; r++){ const half = Math.max(0, 3 - Math.floor(r / 2)); c.fillStyle = r < 2 ? '#ffffff' : ICE; c.fillRect(sx + k + 4 - half - 1, dir === 'up' ? y - 6 + r : y + 5 - r, half * 2 + 1, 1); } } }
function drawFlip(c, px, py, b, opts){ FF.drawFlippo(c, Math.round(px), Math.round(py), Object.assign({skin: SEL, face: b.gr ? 'run' : 'flip', foot: b.gr ? 1 & Math.floor(T * 14) : -1, flipY: b.grav < 0, t: T}, opts || {})); }
function render(){
  const world = FF.worldById(M.world), PX = PXOF();
  let sc = Math.round(S.x - PX);
  if (M.id === 'plan'){ const want = plan && plan.phase !== 'exec' ? Math.max(S.x - PX, plan.cx - 200) : S.x - PX; planCam += (want - planCam) * .15; if (!plan || plan.phase === 'exec') planCam = Math.max(planCam, S.x - PX - 40); sc = Math.round(planCam); }
  x.save(); if (shake > 0) x.translate(Math.round((Math.random() - .5) * 6 * shake * 3), Math.round((Math.random() - .5) * 6 * shake * 3));
  FF.drawWorld(x, world, sc, T, {edge: S.b[0].grav > 0 ? COL.blue : COL.purple});
  if (M.id === 'twin'){ x.fillStyle = '#0a0d20'; x.fillRect(0, MID - 2, W, 4); x.fillStyle = COL.blueLight; x.fillRect(0, MID - 2, W, 1); x.fillStyle = COL.purpleLight; x.fillRect(0, MID + 1, W, 1); }
  for (const o of LV.objs){
    const ox = Math.round(o.x - sc); if (ox < -60 || ox > W + 20) continue;
    const [top, bot] = laneOf(M, o);
    if (o.t === 'spike') FF.drawSpikes(x, ox, o.side === 'f' ? bot : top, o.w, o.side === 'f' ? 'up' : 'down');
    else if (o.t === 'fly') drawFly(ox, o, o.side === 'f' ? bot : top);
    else if (o.t === 'plan') drawGate(ox, o);
    else if (o.t === 'blink'){ const on = blinkOn(o, S.t), soon = !on && ((S.t + o.ph) % o.per) > o.per - .35, y = o.side === 'f' ? bot : top;
      if (on) FF.drawSpikes(x, ox, y, o.w, o.side === 'f' ? 'up' : 'down');
      else { x.fillStyle = soon && Math.floor(T * 16) % 2 ? COL.hazardLight : 'rgba(255,90,120,.4)'; for (let k = 0; k < o.w; k += 8) x.fillRect(ox + k + 2, o.side === 'f' ? y - 2 : y, 4, 2); } }
    else if (o.t === 'coin' && !o.taken) FF.drawCoin(x, ox, Math.round(o.y), T);
    else if (o.t === 'chip' && !o.taken){ const j = Math.floor(T * 12) % 3; x.fillStyle = ['#1aff7a', '#ff3cf2', '#27d7ff'][j]; x.fillRect(ox - 4, Math.round(o.y) - 4, 8, 8); x.fillStyle = NIGHT; x.fillRect(ox - 2, Math.round(o.y) - 2, 4, 4); x.fillStyle = '#ffffff'; x.fillRect(ox - 1, Math.round(o.y) - 1, 2, 2); }
    else if (o.t === 'gear' && !o.taken) drawGear(x, ox, Math.round(o.y), T, COL.coin);
    else if (o.t === 'surge'){ const d = o.x - S.x; if (d > 0 && d < 140){ x.fillStyle = FF.rgba(COL.hazard, Math.floor(T * 10) % 2 ? .8 : .3); FF.font.draw(x, '!', ox, MID - 4, {align: 'center', color: COL.hazard, outline: NIGHT, scale: 2}); } }
    else if (o.t === 'gate') drawHome(ox, o);
    else if (o.t === 'lost' && !o.taken){ const up = o.y < MID; FF.drawFlippo(x, ox, Math.round(o.y), {skin: o.skin, face: Math.floor(T * 2) % 3 ? 'run' : 'blink', foot: -1, flipY: up, t: T}); const by = up ? o.y + 16 : o.y - 12; x.fillStyle = '#ffffff'; x.fillRect(ox - 2, by, 18, 9); x.fillRect(ox + 5, up ? by - 2 : by + 9, 3, 2); FF.font.draw(x, 'HELP', ox + 7, by + 2, {align: 'center', color: '#ff3355'}); }
    else if (o.t === 'bar'){ const r = o.side === 'f' ? [ox, MID - 6, o.w, F - 11 - (MID - 6)] : [ox, C + 11, o.w, MID + 6 - (C + 11)];
      x.fillStyle = '#ff5ad1'; x.fillRect(r[0], r[1], r[2], r[3]); x.fillStyle = '#ffd0f0'; x.fillRect(r[0] + 2, r[1] + 2, r[2] - 4, 2); }
    else if (o.t === 'crate' && !o.broken){ const y = o.side === 'f' ? F - 14 : C; x.fillStyle = '#7a4a22'; x.fillRect(ox, y, 12, 14); x.fillStyle = '#c98a4a'; x.fillRect(ox + 1, y + 1, 10, 12); x.fillStyle = '#7a4a22'; x.fillRect(ox + 1, y + 6, 10, 2); x.fillRect(ox + 5, y + 1, 2, 12); }
    else if (o.t === 'finish'){ for (let yy = C; yy < F; yy += 8){ x.fillStyle = ((yy / 8) & 1) ? '#ffffff' : NIGHT; x.fillRect(ox, yy, 4, 8); x.fillStyle = ((yy / 8) & 1) ? NIGHT : '#ffffff'; x.fillRect(ox + 4, yy, 4, 8); } }
  }
  if (M.id === 'chase') glitchWall(PX);
  // conga followers
  if (M.id === 'conga') train.forEach((f, j) => { const p = trainPos(j); if (!p) return; const hop = Math.abs(Math.sin(T * 10 + j)) * 2;
    x.save(); x.translate(Math.round(p[0] - sc), Math.round(p[1] + 2 + (p[2] > 0 ? -hop : hop))); x.scale(.75, .75); if (f.lost){ x.fillStyle = '#ff5ad1'; x.fillRect(5, p[2] > 0 ? -5 : 18, 3, 3); } FF.drawFlippo(x, 0, 0, {skin: f.skin, face: 'run', foot: 1 & Math.floor(T * 14 + j), flipY: p[2] < 0, t: T}); x.restore(); });
  // twin tether
  if (M.id === 'twin' && mode !== 'dead'){ const a = S.b[0].y + 6, b2 = S.b[1].y + 6; for (let yy = Math.min(a, b2); yy < Math.max(a, b2); yy += 4){ x.fillStyle = FF.rgba(COL.perfect, .35 + .25 * Math.sin(T * 10 + yy)); x.fillRect(PX + 6, Math.round(yy), 1, 2); } }
  if (mode === 'play' || mode === 'win') S.b.forEach((b, i) => { const d = M.dims(S, i), bx = Math.round(bodyX(M, S, i) - sc) + (12 - d.w) / 2;
    const sk = M.id === 'twin' && i ? (SEL === 'robo' ? 'flippo' : 'robo') : SEL;
    if (d.w === 12) drawFlip(x, bx, b.y, b, {skin: sk});
    else { const s2 = d.w / 12, tmp = FF.makeCanvas(16, 20), tc = tmp.getContext('2d'); FF.drawFlippo(tc, 2, 4, {skin: sk, face: b.gr ? 'run' : 'flip', foot: -1, flipY: b.grav < 0, t: T});
      x.imageSmoothingEnabled = false; x.drawImage(tmp, Math.round(bx - 2 * s2), Math.round(b.y - 4 * s2), Math.round(16 * s2), Math.round(20 * s2)); } });
  // echo: pending flips shown as ticks travelling to the ghost
  if (M.id === 'aval') avalanche(sc, PX);
  if (plan) drawPlan(sc);
  for (const p of fx){ x.globalAlpha = 1 - p.t / p.life; x.fillStyle = p.c; x.fillRect(Math.round(p.x - sc), Math.round(p.y), 2, 2); } x.globalAlpha = 1;
  for (const r of rings){ const p = r.t / r.life, R = Math.max(1, r.R * (1 - Math.pow(1 - p, 3))), n = Math.max(8, Math.round(R * 1.6)); x.globalAlpha = 1 - p; x.fillStyle = r.c;
    for (let k = 0; k < n; k++){ const a = k / n * 6.28; x.fillRect(Math.round(r.x - sc + Math.cos(a) * R), Math.round(r.y + Math.sin(a) * R), 1, 1); } } x.globalAlpha = 1;
  if (M.id === 'dark') darkness(sc, PX);
  for (const p of pops){ const k = p.t / .9; x.globalAlpha = 1 - k * k; FF.font.draw(x, p.text, Math.round(p.x - sc), Math.round(p.y - 14 * k), {align: 'center', color: p.c, outline: NIGHT}); } x.globalAlpha = 1;
  x.restore();
  if (M.id === 'chase' && mode === 'play' && S.gap < 16) tear();
  if (!window.NO_HUD) hud();
}
function drawFly(ox, o, y){
  const lit = M.lit(S), dir = o.side === 'f' ? 1 : -1;
  if (lit){ x.fillStyle = 'rgba(216,255,90,.18)'; x.fillRect(ox - 2, o.side === 'f' ? y - 12 : y, o.w + 4, 12);
    for (let k = 0; k < o.w; k += 8){ for (let r = 0; r < 6; r++){ const half = Math.max(0, 3 - Math.floor(r / 2)); x.fillStyle = r < 2 ? '#fff6a0' : '#c8ff3a'; x.fillRect(ox + k + 4 - half - 1, dir > 0 ? y - 6 + r : y + 5 - r, half * 2 + 1, 1); } }
    for (let k = 0; k < 3; k++){ const fx2 = ox + (k * 9 + Math.sin(T * 3 + k + o.x) * 4) % o.w, fy = y - dir * (9 + Math.sin(T * 5 + k * 2) * 3); x.fillStyle = Math.floor(T * 8 + k) % 3 ? '#fff6a0' : '#ffffff'; x.fillRect(Math.round(fx2), Math.round(fy), 2, 2); } }
  else { x.fillStyle = 'rgba(200,255,58,.28)'; for (let k = 0; k < o.w; k += 8) x.fillRect(ox + k + 3, dir > 0 ? y - 3 : y + 1, 3, 2); }
}
function drawGate(ox, o){
  const done = o.done; x.fillStyle = FF.rgba(done ? COL.perfect : '#ff6a1a', done ? .05 : .08); x.fillRect(ox, C, o.w, F - C);
  for (let yy = C; yy < F; yy += 6){ x.fillStyle = done ? COL.perfect : (Math.floor(yy / 6 + T * 6) % 2 ? '#ff6a1a' : '#ffd23f'); x.fillRect(ox - 3, yy, 3, 3); x.fillRect(ox + o.w, yy, 3, 3); }
  if (!done) FF.font.draw(x, 'PLAN', ox + 2, C + 3, {color: '#ffd23f', outline: NIGHT});
}
function drawPlan(sc){
  const g = plan.g;
  // predicted path, crash mark, markers, cursor
  if (plan.phase !== 'exec'){ x.fillStyle = 'rgba(5,6,13,.25)'; x.fillRect(0, C, W, F - C);
    for (let k = 0; k < plan.path.length; k += 3){ const [px, py] = plan.path[k]; x.fillStyle = plan.crash ? (k % 12 < 6 ? '#ffffff' : '#ff8aa0') : (k % 12 < 6 ? '#ffffff' : COL.perfect); x.fillRect(Math.round(px - sc) - 1, Math.round(py) - 1, 2, 2); }
    if (plan.crash){ const cx = Math.round(plan.crash[0] - sc), cy = Math.round(plan.crash[1]); x.fillStyle = COL.hazard; for (let d = -3; d <= 3; d++){ x.fillRect(cx + d, cy + d, 2, 2); x.fillRect(cx + d, cy - d, 2, 2); } }
    else { const last = plan.path[plan.path.length - 1]; if (last) FF.font.draw(x, 'OK', Math.round(last[0] - sc) - 8, Math.round(last[1]) - 10, {color: COL.perfect, outline: NIGHT}); }
    if (plan.old) plan.old.forEach(m => { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(Math.round(m - sc), C, 1, F - C); });
  }
  plan.marks.forEach((m, i) => { const mx = Math.round(m - sc), used = plan.phase === 'exec' && i < plan.next; x.fillStyle = used ? 'rgba(100,255,160,.35)' : COL.perfect; x.fillRect(mx, C, 1, F - C); x.fillRect(mx - 2, MID - 2, 5, 5); x.fillStyle = NIGHT; x.fillRect(mx - 1, MID - 1, 3, 3); });
  if (plan.phase === 'plan'){ const cx = Math.round(plan.cx - sc); x.fillStyle = '#ffd23f'; x.fillRect(cx, C, 2, F - C); x.fillStyle = 'rgba(255,210,63,.2)'; x.fillRect(cx - 6, C, 6, F - C);
    if (!window.NO_HUD) FF.font.draw(x, 'TAP: FLIP HERE   TRY ' + plan.tries, W / 2, 22, {align: 'center', color: '#ffd23f', outline: NIGHT}); }
  if (plan.phase === 'go') FF.font.draw(x, 'GO!', W / 2, MID - 8, {align: 'center', color: COL.perfect, outline: NIGHT, scale: 3});
}
function drawHome(ox, o){
  const on = !o.taken, glow = .25 + .15 * Math.sin(T * 6);
  x.fillStyle = FF.rgba(on ? COL.perfect : '#9aa3c7', on ? glow : .12); x.fillRect(ox - 8, C, 22, F - C);
  for (let yy = C; yy < F; yy += 4){ x.fillStyle = on ? (Math.floor(yy / 4 + T * 10) % 2 ? COL.perfect : '#ffffff') : '#5a6380'; x.fillRect(ox - 8, yy, 2, 2); x.fillRect(ox + 12, yy, 2, 2); }
  // little house
  const hy = MID - 8; x.fillStyle = on ? '#ffffff' : '#9aa3c7'; for (let r = 0; r < 6; r++) x.fillRect(ox + 3 - r, hy - 6 + r, 2 * r + 2, 1); x.fillRect(ox - 3, hy, 14, 9); x.fillStyle = on ? '#ff5ad1' : '#5a6380'; x.fillRect(ox + 2, hy + 3, 4, 6);
  if (on) FF.font.draw(x, 'HOME', ox + 3, hy - 18, {align: 'center', color: COL.perfect, outline: NIGHT});
}
function avalanche(sc, PX){
  for (const px of S.pil){ const ox = Math.round(px - sc); x.fillStyle = FF.rgba(ICE, .85); x.fillRect(ox - 2, C, 5, F - C); x.fillStyle = '#ffffff'; x.fillRect(ox - 1, C, 1, F - C); for (let y = C + 6; y < F; y += 12){ x.fillStyle = '#cfe9ff'; x.fillRect(ox - 3, y, 7, 2); } }
  const wx = Math.round(PX - S.gap);
  for (let y = C; y < F; y += 2){ const bulge = Math.sin(y * .21 + T * 9) * 4 + Math.sin(y * .07 - T * 5) * 3; x.fillStyle = (y / 2) % 3 ? '#ffffff' : '#cfe9ff'; x.fillRect(0, y, Math.max(0, wx + bulge), 2); }
  for (let k = 0; k < 14; k++){ const y = C + ((k * 41 + Math.floor(T * 50) * 7) % (F - C)), xx = wx + 2 + ((k * 17 + Math.floor(T * 60)) % 16); x.fillStyle = k % 3 ? '#ffffff' : ICE; x.fillRect(xx, y, 2, 2); }
  if (S.hold > 0){ x.fillStyle = FF.rgba(ICE, .5); x.fillRect(wx + 4, C, 2, F - C); }
}
function glitchWall(PX){
  const wx = Math.round(PX - S.gap);
  for (let yy = C; yy < F; yy += 3){ const j = ((yy * 7 + Math.floor(T * 24) * 13) % 11); x.fillStyle = ['#1aff7a', '#ff3cf2', '#27d7ff', NIGHT, '#0b1f14'][(yy + Math.floor(T * 20)) % 5]; x.fillRect(0, yy, Math.max(0, wx + j - 5), 3); }
  for (let k = 0; k < 10; k++){ const yy = C + ((k * 37 + Math.floor(T * 30) * 11) % (F - C)); x.fillStyle = k % 2 ? '#ffffff' : '#1aff7a'; x.fillRect(wx + ((k * 13 + Math.floor(T * 40)) % 14), yy, 2, 2); }
  x.fillStyle = '#ffffff'; x.fillRect(Math.max(0, wx - 1), C, 2, F - C);
}
function tear(){ // screen tearing when the wall is close
  const k = 1 - S.gap / 16;
  for (let i = 0; i < 5; i++){ const y = Math.floor(((i * 53 + Math.floor(T * 30) * 17) % (H - 10))), h = 3 + (i * 7) % 8, off = Math.round((Math.sin(T * 40 + i) * 8) * k);
    x.drawImage(cv, 0, y, W, h, off, y, W, h); }
  x.fillStyle = FF.rgba('#ff3cf2', .08 * k); x.fillRect(0, 0, W, H);
}
function darkness(sc, PX){
  dx.globalCompositeOperation = 'source-over'; dx.clearRect(0, 0, W, H); dx.fillStyle = 'rgba(2,4,12,0.93)'; dx.fillRect(0, 0, W, H);
  dx.globalCompositeOperation = 'destination-out';
  const hole = (cx, cy, r, a) => { const g = dx.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.7, `rgba(0,0,0,${a * .8})`); g.addColorStop(1, 'rgba(0,0,0,0)'); dx.fillStyle = g; dx.fillRect(cx - r, cy - r, r * 2, r * 2); };
  S.b.forEach(b => hole(PX + 6, b.y + 6, 46, 1));
  for (const p of pulses){ const r = 30 + p.t * 240, a = Math.max(0, 1 - p.t / 1.3), cx = p.x - sc + 50 + p.t * 70; hole(cx, MID, r, a);
    for (const o of LV.objs){ if (o.t !== 'spike') continue; const ox = o.x - sc + o.w / 2; if (Math.abs(ox - cx) < r && o.seen < T - .1) o.seen = T; } }
  x.drawImage(DK, 0, 0);
  for (const p of pulses){ const r = 30 + p.t * 240; x.globalAlpha = Math.max(0, .5 - p.t * .45); x.strokeStyle = COL.blueLight; x.lineWidth = 1; x.beginPath(); x.arc(p.x - sc + 50 + p.t * 70, MID, r, 0, 7); x.stroke(); x.globalAlpha = 1; }
  for (const o of LV.objs){ const ox = Math.round(o.x - sc); if (ox < -30 || ox > W + 10) continue;
    if (o.t === 'spike'){ const y = o.side === 'f' ? F : C, age = T - o.seen, near = ox - PX < 90 && ox - PX > -20;
      if (age < 2.5){ x.globalAlpha = 1 - age / 2.5; x.fillStyle = COL.hazardLight; for (let k = 0; k < o.w; k += 8) x.fillRect(ox + k + 3, o.side === 'f' ? y - 7 : y + 6, 2, 1); x.fillRect(ox, o.side === 'f' ? y - 1 : y, o.w, 1); x.globalAlpha = 1; }
      if (near && Math.floor(T * 3 + o.x) % 4){ x.fillStyle = COL.hazard; x.fillRect(ox + 2, o.side === 'f' ? y - 4 : y + 3, 1, 1); x.fillRect(ox + o.w - 4, o.side === 'f' ? y - 4 : y + 3, 1, 1); } }
    else if (o.t === 'coin' && !o.taken){ x.fillStyle = FF.rgba(COL.coin, .35 + .2 * Math.sin(T * 5 + o.x)); x.fillRect(ox - 1, Math.round(o.y) - 1, 2, 2); } }
  x.fillStyle = FF.rgba(COL.blueLight, .35); for (let k = 0; k < W; k += 16){ const gx = (k - (S.x % 16) + W) % W; x.fillRect(gx, F, 2, 1); x.fillRect(gx, C - 1, 2, 1); }
}
function hud(){
  const f = FF.font;
  f.draw(x, M.name, 6, 5, {color: COL.coin, outline: NIGHT});
  f.draw(x, String(score()), W - 6, 5, {align: 'right', color: '#ffffff', outline: NIGHT, scale: 2});
  const prog = clamp(S.x / (M.length + 40), 0, 1); x.fillStyle = '#20233a'; x.fillRect(6, H - 6, W - 12, 3); x.fillStyle = COL.blue; x.fillRect(6, H - 6, Math.round((W - 12) * prog), 3);
  if (M.id === 'gears'){ for (let k = 0; k < 12; k++) drawGear(x, 10 + k * 12, 22, k < S.flips ? T : 0, k < S.flips ? COL.coin : '#3a3f5c'); if (S.flips <= 2 && Math.floor(T * 6) % 2) f.draw(x, S.flips ? 'LOW!' : 'EMPTY!', 160, 18, {color: COL.hazard, outline: NIGHT}); }
  if (M.id === 'aval'){ const gw = 90; x.fillStyle = '#20233a'; x.fillRect(6, 17, gw, 5); x.fillStyle = S.gap < 18 ? COL.hazard : ICE; x.fillRect(6, 17, Math.round(gw * clamp(S.gap / 72, 0, 1)), 5); f.draw(x, 'PILLARS ' + S.pil.length, 102, 16, {color: ICE, outline: NIGHT}); }
  if (M.id === 'fly'){ const lit = M.lit(S), win = M.win(S), left = Math.max(0, win - S.since); x.fillStyle = '#20233a'; x.fillRect(6, 17, 60, 5); x.fillStyle = lit ? '#c8ff3a' : '#3a3f5c'; x.fillRect(6, 17, Math.round(60 * (lit ? 1 : 1 - left / win)), 5); f.draw(x, lit ? 'LIT' : 'DARK', 70, 16, {color: lit ? '#d8ff5a' : '#9aa3c7', outline: NIGHT}); if (S.streak) f.draw(x, 'SYNC x' + (S.streak + 1), 110, 16, {color: '#d8ff5a', outline: NIGHT}); }
  if (M.id === 'plan' && plan && plan.phase === 'exec') f.draw(x, 'AUTO', 6, 16, {color: COL.perfect, outline: NIGHT});
  if (M.id === 'chase'){ const gw = 90; x.fillStyle = '#20233a'; x.fillRect(6, 17, gw, 5); x.fillStyle = S.gap < 16 ? COL.hazard : '#1aff7a'; x.fillRect(6, 17, Math.round(gw * clamp(S.gap / 64, 0, 1)), 5);
    if (S.combo >= 1 && S.t - S.lastCoinT < .45) f.draw(x, 'COMBO x' + (S.combo + 1), 102, 16, {color: COL.near, outline: NIGHT}); }
  if (M.id === 'conga'){ const g = LV.objs.find(o => o.t === 'gate' && !o.taken && o.x > S.x); f.draw(x, 'CREW ' + train.length + (train.some(q => q.lost) ? ' +' + train.filter(q => q.lost).length + ' LOST' : ''), 6, 16, {color: train.length >= 5 ? COL.perfect : '#ffffff', outline: NIGHT});
    if (g){ const d = Math.max(0, Math.round((g.x - S.x) / 10)); f.draw(x, 'HOME IN ' + d + 'M  >', 60, 16, {color: d < 15 && Math.floor(T * 6) % 2 ? '#ffffff' : COL.perfect, outline: NIGHT}); }
    f.draw(x, 'SKINS ' + OWNED.length + '/' + (RESCUE.length + 1), W - 6, 24, {align: 'right', color: COL.coin, outline: NIGHT}); }
  if (banner){ const k = Math.min(1, banner.t * 4) * Math.min(1, (2.6 - banner.t) * 3); x.globalAlpha = k; x.fillStyle = 'rgba(5,6,13,.8)'; x.fillRect(0, 44, W, 34);
    f.draw(x, banner.ids.length > 1 ? banner.ids.length + ' NEW SKINS!' : 'NEW SKIN!', W / 2 - 40, 50, {align: 'center', color: COL.perfect, outline: NIGHT});
    banner.ids.slice(0, 6).forEach((id, i) => FF.drawFlippo(x, W / 2 + 10 + i * 18, 52, {skin: id, face: 'joy', foot: -1, t: T}));
    f.draw(x, FF.skinById(banner.ids[0]).name, W / 2 - 40, 62, {align: 'center', color: '#ffffff', outline: NIGHT}); x.globalAlpha = 1; }
  if (T < 2.6 && mode === 'play'){ x.globalAlpha = Math.min(1, (2.6 - T) * 2); f.draw(x, TIPS[M.id], W / 2, 62, {align: 'center', color: '#ffffff', outline: NIGHT}); x.globalAlpha = 1; }
  if (mode === 'dead' && deadT > .2){ x.fillStyle = 'rgba(5,6,13,.6)'; x.fillRect(0, 60, W, 46); f.draw(x, CAUSE[S.cause] || 'CRASH!', W / 2, 68, {align: 'center', color: S.cause === 'buried' ? ICE : COL.hazard, outline: NIGHT, scale: 2}); f.draw(x, 'TAP TO RETRY', W / 2, 90, {align: 'center', color: '#ffffff', outline: NIGHT}); }
  if (mode === 'win'){ x.fillStyle = 'rgba(5,6,13,.7)'; x.fillRect(0, 54, W, 60); f.draw(x, 'CLEAR!', W / 2, 60, {align: 'center', color: COL.perfect, outline: NIGHT, scale: 2}); f.draw(x, 'SCORE ' + score() + '   BEST ' + (best[M.id] || 0), W / 2, 82, {align: 'center', color: '#ffffff', outline: NIGHT}); f.draw(x, 'TAP TO PLAY AGAIN', W / 2, 98, {align: 'center', color: COL.coin, outline: NIGHT}); }
}
const TIPS = {twin: 'ONE TAP FLIPS BOTH. LAND TOGETHER: SYNC', fly: 'FLIP: FIREFLIES GO DARK. KEEP A RHYTHM', plan: 'AT A GATE: TAP TO PLACE YOUR FLIPS', aval: 'EVERY LANDING PLANTS AN ICE PILLAR', gears: 'FLIPS COST GEARS. GEARS GIVE +3', dark: 'FLIP TO SEND LIGHT', chase: 'COINS PUSH THE GLITCH. CHAIN THEM!', conga: 'GRAB THE LOST FRIEND. TAKE THEM HOME',};
const CAUSE = {spike: 'SPIKED!', bar: 'TOO BIG!', crate: 'TOO SMALL!', burn: 'OVERHEAT!', caught: 'CAUGHT!', buried: 'BURIED!'};
const RULES = {
  twin: '<b>التوأم المرآة</b> — فليبو فوق وروبو تحت، والضغطة الواحدة بتقلب الاتنين. لو الاتنين نزلوا على الأرض في نفس اللحظة تاخد <b>SYNC</b> ونقط زيادة.',
  fly: '<b>اليراعات</b> (جديدة) — الشوك الأصفر المنوّر بيقتل. كل قلبة بتخلّي اليراعات تومض وتطفي نص ثانية، والشوك الطافي آمن. لو قلباتك على إيقاع ثابت، اليراعات بتتزامن معاك والضلمة بتطول (SYNC). الشريط فوق بيوريك فاضل قد إيه على ما ينوروا.',
  plan: '<b>خطّط والعب</b> (جديدة) — عند البوابة البرتقاني الوقت بيقف ومؤشر أصفر بيمشي على المنطقة. كل ضغطة بتحط علامة قلبة مكان المؤشر، والخط المنقّط بيوريك مسار فليبو، وX حمرا مكان ما هيموت. بعدين المنطقة بتتلعب لوحدها بسرعة الضعف. لو فشلت ترجع تخطط تاني، ولو نجحت من أول مرة تاخد بونص.',
  aval: '<b>الانهيار التلجي</b> (جديدة) — انهيار تلج بيطاردك. كل ما تقلب وتنزل على الناحية التانية بتزرع عمود تلج بيوقف الانهيار لحظة. العملات بتبعده كمان. القلب الكتير مش هيكفي لوحده.',
  gears: '<b>الزنبرك</b> (أسهل) — بتبدأ بـ٨ قلبات. كل ترس ذهبي بيرجّع ٣، وأغلب التروس بقت في أماكن سهلة.',
  dark: '<b>العمق المظلم</b> (أسهل) — النور حواليك أكبر. كل قلبة بتطلع موجة نور، والشوك اللي اتكشف بيفضل متعلّم ٢.٥ ثانية، والشوك القريب ليه عيون حمرا بتلمع.',
  chase: '<b>مطاردة الخلل</b> (محسّنة) — العملات ورا بعض = <b>كومبو</b> بيزق الجدار أكتر. علامة <b>!</b> معناها إن الجدار هيقفز لقدام (SURGE)، فخزّن مسافة قبلها. الرقاقة الملونة في الخطر بتزق الجدار جامد.',
  conga: '<b>رحلة الإنقاذ</b> — في كل مسافة شخصية تايهة مكتوب فوقها <b>HELP</b>. خدها والعملات بتنضم للقطر وراك. الشوك الرمّاش بيقطع القطر. فوق مكتوب <b>HOME IN …</b>، ولما توصّل الشخصية التايهة للبيت بتتفتحلك سكن جديد. القطر الأطول = نقط أكتر.',
};

/* ---------------- loop & input ---------------- */
let last = performance.now();
function frame(now){ const dt = Math.min(.05, (now - last) / 1000); last = now; if (window.GAME_UI && GAME_UI.frame(dt)){ requestAnimationFrame(frame); return; } if (M){ update(dt); render(); if (window.GAME_UI) GAME_UI.overlay(dt); } requestAnimationFrame(frame); }
requestAnimationFrame(frame);
const press = e => { e.preventDefault(); tap(e); };
cv.addEventListener('pointerdown', press);
addEventListener('keydown', e => { if (window.NW_EMBED && !window.NW_OPEN) return; if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'Enter'){ if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); tap(); } });
document.querySelectorAll('[data-m]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true'); try { FF.audio.init(); } catch {} start(b.dataset.m); b.blur(); cv.focus(); }));
window.LAB = {get plan(){ return plan; }, predict, _marks(m){ if (plan){ plan.marks = m.slice(); predict(); } }, MECHS, buildLevel, advance, simStep, canFlip, doFlip, start, tap, get S(){ return S; }, get LV(){ return LV; }, get mode(){ return mode; }, update, render, train: () => train.length, _fill(n){ for (let i = 0; i < n; i++) train.push({skin: nextRescue(), born: T}); }, score: () => score(), _fillLost(n){ const locked = RESCUE.filter(id => !OWNED.includes(id)); for (let i = 0; i < n; i++) train.push({skin: locked[i % locked.length] || 'neon', born: T, lost: true}); }, get banner(){ return banner; }, get trainList(){ return train; }, stop(){ M = null; }, get M(){ return M; }, get T(){ return T; }, RESCUE, store, get OWNED(){ return OWNED = getOwned(); }, TIPS, drawFlip, setMode(m){ mode = m; }, ctx: x, banked: () => banked};
if (!window.GAME_UI) start('chase'); document.querySelector('[data-m="chase"]') && document.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', q.dataset.m === 'chase' ? 'true' : 'false'));
})();
