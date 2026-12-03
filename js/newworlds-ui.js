/* New Worlds screens (b67): title, world map with stars and unlocks, skins wardrobe, pause and results,
   layered on top of the World Lab engine (lab.js). Everything is drawn on the game canvas in the game's pixel font. */
(function(){
'use strict';
const W = FF.W, H = FF.H, COL = FF.COLORS, NIGHT = '#05060d', f = FF.font;
const cv = document.getElementById('lab');
const WORLDS = [
  {id: 'conga', n: 'RESCUE RUN',   s2: 1200, s3: 3000, goal: 'BRING FRIENDS HOME'},
  {id: 'chase', n: 'GLITCH CHASE', s2: 300, s3: 600, goal: 'OUTRUN THE GLITCH'},
  {id: 'fly',   n: 'FIREFLIES',    s2: 60,  s3: 150, goal: 'DARKEN THE SWARM'},
  {id: 'gears', n: 'WIND-UP',      s2: 60,  s3: 120, goal: 'SPEND FLIPS WISELY'},
  {id: 'dark',  n: 'DEEP DARK',    s2: 30,  s3: 90,  goal: 'LIGHT YOUR WAY'},
  {id: 'aval',  n: 'AVALANCHE',    s2: 250, s3: 500, goal: 'HOLD BACK THE SNOW'},
  {id: 'twin',  n: 'MIRROR TWINS', s2: 300, s3: 600, goal: 'TWO RUNNERS, ONE TAP'},
  {id: 'plan',  n: 'BLUEPRINT',    s2: 120, s3: 300, goal: 'PLAN IT, WATCH IT'}
];
const store = LAB.store;
const SAVE = () => window.NW_SAVE;
let prog = SAVE() ? SAVE().prog() : store.get('flipnova_nw_prog', {});
const saveProg = () => SAVE() ? SAVE().setProg(prog) : store.set('flipnova_nw_prog', prog);           // {id: {stars, best}}
let screen = 'title', T = 0, cur = 0, res = null, paused = false, toast = null, pick = 0;
const btns = [];                                          // hit boxes for the current frame
const snd = (n, o) => { try { FF.audio.play(n, o); } catch {} };
const unlocked = i => i === 0 || !!(prog[WORLDS[i - 1].id] && prog[WORLDS[i - 1].id].stars > 0);
const totalStars = () => WORLDS.reduce((a, w) => a + ((prog[w.id] && prog[w.id].stars) || 0), 0);
const thumbs = {};
function thumb(id){ if (thumbs[id]) return thumbs[id]; const c = FF.makeCanvas(W, H), g = c.getContext('2d'); FF.drawWorld(g, FF.worldById(LAB.MECHS[id].world), 300, 2, {edge: COL.blue}); return (thumbs[id] = c); }
function button(label, bx, by, bw, bh, col, act, opts = {}){
  const hot = opts.hot; x().fillStyle = opts.fill || 'rgba(14,17,36,.92)'; x().fillRect(bx, by, bw, bh);
  x().fillStyle = col; x().fillRect(bx, by, bw, 1); x().fillRect(bx, by + bh - 1, bw, 1); x().fillRect(bx, by, 1, bh); x().fillRect(bx + bw - 1, by, 1, bh);
  if (hot && Math.floor(T * 3) % 2) { x().fillStyle = FF.rgba(col, .2); x().fillRect(bx + 1, by + 1, bw - 2, bh - 2); }
  f.draw(x(), label, bx + bw / 2, by + Math.round(bh / 2) - 3, {align: 'center', color: col, outline: NIGHT, scale: opts.scale || 1});
  btns.push({x: bx, y: by, w: bw, h: bh, act});
}
const x = () => LAB.ctx;
function star(cx, cy, on, s = 1){ const pts = [[0, -4], [1, -1], [4, -1], [2, 1], [3, 4], [0, 2], [-3, 4], [-2, 1], [-4, -1], [-1, -1]]; const c = x(); c.fillStyle = on ? COL.coin : '#3a3f5c'; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(cx + a * s, cy + b * s) : c.moveTo(cx + a * s, cy + b * s)); c.closePath(); c.fill(); }
function sign(){ const c = x(), w = f.width('AMIR', 1); f.draw(c, 'AMIR', W - 6, H - 11, {align: 'right', color: '#ffffff', outline: NIGHT}); c.fillStyle = COL.blue; c.fillRect(W - 6 - w, H - 3, w / 2, 1); c.fillStyle = COL.purple; c.fillRect(W - 6 - w / 2, H - 3, w / 2, 1); }

/* ---------------- screens ---------------- */
function drawTitle(){
  const c = x(); FF.drawWorld(c, FF.worldById('neon'), T * 60, T, {edge: COL.purple});
  c.fillStyle = 'rgba(5,6,13,.45)'; c.fillRect(0, 0, W, H);
  const bob = Math.sin(T * 3) * 2;
  f.draw(c, 'FLIP', W / 2, 30 + bob, {align: 'center', color: '#ffffff', outline: NIGHT, scale: 5});
  f.draw(c, 'NOVA', W / 2, 70 + bob, {align: 'center', color: COL.coin, outline: NIGHT, scale: 4});
  c.fillStyle = COL.blue; c.fillRect(W / 2 - 60, 101, 60, 2); c.fillStyle = COL.purple; c.fillRect(W / 2, 101, 60, 2);
  f.draw(c, 'NEW WORLDS', W / 2, 107, {align: 'center', color: COL.perfect, outline: NIGHT, scale: 2});
  const owned = LAB.OWNED; owned.slice(0, 7).forEach((id, i) => { const px = W / 2 - owned.slice(0, 7).length * 9 + i * 18, hop = Math.abs(Math.sin(T * 8 + i)) * 4;
    FF.drawFlippo(c, px, 130 - hop, {skin: id, face: hop > 2 ? 'flip' : 'run', foot: 1 & Math.floor(T * 12 + i), t: T}); });
  if (Math.floor(T * 2) % 2) f.draw(c, 'TAP TO START', W / 2, 160, {align: 'center', color: '#ffffff', outline: NIGHT});
  btns.push({x: 0, y: 0, w: W, h: H, act: () => { screen = 'map'; snd('uiGo'); }});
  sign();
}
function drawMap(){
  const c = x(); c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 40; i++){ c.fillStyle = FF.rgba('#ffffff', .15 + .15 * Math.sin(T * 2 + i)); c.fillRect((i * 83 + T * 6) % W, (i * 47) % H, 1, 1); }
  f.draw(c, 'NEW WORLDS', 8, 6, {color: COL.coin, outline: NIGHT, scale: 2});
  star(W - 52, 10, true, 1.4); f.draw(c, totalStars() + '/' + WORLDS.length * 3, W - 44, 7, {color: '#ffffff', outline: NIGHT});
  WORLDS.forEach((w, i) => {
    const col = i % 4, row = Math.floor(i / 4), cw = 72, ch = 58, cx0 = 12 + col * (cw + 6), cy0 = 26 + row * (ch + 6);
    const open = unlocked(i), p = prog[w.id] || {}, hot = i === pick;
    c.drawImage(thumb(w.id), 40, 20, 240, 140, cx0, cy0, cw, ch - 18);
    if (!open){ c.fillStyle = 'rgba(5,6,13,.75)'; c.fillRect(cx0, cy0, cw, ch - 18); FF.drawLock(c, cx0 + cw / 2 - 5, cy0 + 10, '#9aa3c7'); }
    c.fillStyle = hot ? '#1b2142' : '#0e1124'; c.fillRect(cx0, cy0 + ch - 18, cw, 18);
    c.fillStyle = hot ? COL.blue : '#262b4d'; c.fillRect(cx0, cy0, cw, 1); c.fillRect(cx0, cy0 + ch - 1, cw, 1); c.fillRect(cx0, cy0, 1, ch); c.fillRect(cx0 + cw - 1, cy0, 1, ch);
    f.draw(c, (i + 1) + '', cx0 + 3, cy0 + 2, {color: '#ffffff', outline: NIGHT});
    f.draw(c, w.n, cx0 + cw / 2, cy0 + ch - 16, {align: 'center', color: open ? '#ffffff' : '#5a6380', outline: NIGHT});
    for (let k = 0; k < 3; k++) star(cx0 + cw / 2 - 10 + k * 10, cy0 + ch - 5, (p.stars || 0) > k);
    btns.push({x: cx0, y: cy0, w: cw, h: ch, act: () => { if (open){ pick = i; play(i); } else { toast = {t: 0, s: 'CLEAR WORLD ' + i + ' FIRST'}; snd('lock'); } }});
  });
  button('SKINS ' + ['flippo'].concat(LAB.RESCUE).filter(id => LAB.OWNED.includes(id)).length + '/' + (LAB.RESCUE.length + 1), 12, H - 22, 96, 16, COL.coin, () => { screen = 'skins'; snd('ui'); });
  if (window.NW_EMBED) button('EXIT', W - 70, H - 22, 58, 16, '#9aa3c7', () => { snd('uiBack'); window.NW_CLOSE(); });
  else button('TITLE', W - 70, H - 22, 58, 16, '#9aa3c7', () => { screen = 'title'; snd('uiBack'); });
}
function drawSkins(){
  const c = x(); c.fillStyle = NIGHT; c.fillRect(0, 0, W, H);
  f.draw(c, 'SKINS', 8, 6, {color: COL.coin, outline: NIGHT, scale: 2});
  f.draw(c, 'RESCUE FRIENDS IN RESCUE RUN TO UNLOCK', W / 2, 26, {align: 'center', color: '#9aa3c7', outline: NIGHT});
  const all = ['flippo'].concat(LAB.RESCUE), sel = SAVE() ? SAVE().sel() : store.get('flipnova_nw_sel', 'flippo');
  all.forEach((id, i) => { const col = i % 7, row = Math.floor(i / 7), bx = 14 + col * 42, by = 40 + row * 50, own = LAB.OWNED.includes(id), on = id === sel;
    c.fillStyle = on ? '#1b2142' : '#0e1124'; c.fillRect(bx, by, 38, 44); c.fillStyle = on ? COL.perfect : '#262b4d'; c.fillRect(bx, by, 38, 1); c.fillRect(bx, by + 43, 38, 1); c.fillRect(bx, by, 1, 44); c.fillRect(bx + 37, by, 1, 44);
    if (own){ FF.drawFlippo(c, bx + 13, by + 8, {skin: id, face: on ? 'joy' : 'run', foot: on ? 1 & Math.floor(T * 10) : -1, t: T}); f.draw(c, FF.skinById(id).name.slice(0, 7), bx + 19, by + 33, {align: 'center', color: on ? COL.perfect : '#ffffff', outline: NIGHT}); }
    else { c.globalAlpha = .9; FF.drawFlippo(c, bx + 13, by + 8, {skin: 'shadow', face: 'run', foot: -1, t: 0}); c.globalAlpha = 1; c.fillStyle = 'rgba(5,6,13,.6)'; c.fillRect(bx + 1, by + 1, 36, 42); f.draw(c, '?', bx + 19, by + 14, {align: 'center', color: '#9aa3c7', outline: NIGHT, scale: 2}); }
    btns.push({x: bx, y: by, w: 38, h: 44, act: () => { if (own){ if (SAVE()) SAVE().setSel(id); else store.set('flipnova_nw_sel', id); snd('ui'); } else { toast = {t: 0, s: 'RESCUE IT IN RESCUE RUN'}; snd('lock'); } }}); });
  button('BACK', 12, H - 22, 58, 16, '#9aa3c7', () => { screen = 'map'; snd('uiBack'); });
}
function drawIntro(){
  const w = WORLDS[cur], c = x(); c.drawImage(thumb(w.id), 0, 0); c.fillStyle = 'rgba(5,6,13,.7)'; c.fillRect(0, 0, W, H);
  f.draw(c, 'WORLD ' + (cur + 1), W / 2, 34, {align: 'center', color: COL.coin, outline: NIGHT});
  f.draw(c, w.n, W / 2, 46, {align: 'center', color: '#ffffff', outline: NIGHT, scale: 3});
  f.draw(c, LAB.TIPS[w.id], W / 2, 84, {align: 'center', color: COL.perfect, outline: NIGHT});
  const p = prog[w.id] || {}; for (let k = 0; k < 3; k++) star(W / 2 - 16 + k * 16, 104, (p.stars || 0) > k, 1.6);
  f.draw(c, 'BEST ' + (p.best || 0) + '   2 STARS ' + targetFor(w, 2) + '   3 STARS ' + targetFor(w, 3), W / 2, 116, {align: 'center', color: '#9aa3c7', outline: NIGHT});
  if (Math.floor(T * 2) % 2) f.draw(c, 'TAP TO GO', W / 2, 140, {align: 'center', color: '#ffffff', outline: NIGHT, scale: 2});
  btns.push({x: 0, y: 0, w: W, h: H - 26, act: () => { screen = 'play'; LAB.start(w.id); snd('uiGo'); }});
  button('MAP', 12, H - 22, 50, 16, '#9aa3c7', () => { screen = 'map'; snd('uiBack'); });
}
const targetFor = (w, n) => Math.round(LAB.MECHS[w.id].length / 10) + (n === 2 ? w.s2 : w.s3);
function play(i){ cur = i; screen = 'intro'; res = null; paused = false; snd('uiGo'); }
function drawResults(){
  const c = x(), w = WORLDS[cur], k = Math.min(1, res.t * 3);
  c.fillStyle = `rgba(5,6,13,${.92 * k})`; c.fillRect(0, 0, W, H);
  if (res.kind === 'win'){
    f.draw(c, 'WORLD CLEAR!', W / 2, 26, {align: 'center', color: COL.perfect, outline: NIGHT, scale: 2});
    for (let s = 0; s < 3; s++){ const on = res.stars > s && res.t > .3 + s * .25, pop = on ? 1 + Math.max(0, .6 - (res.t - .3 - s * .25) * 3) : 1; star(W / 2 - 28 + s * 28, 62, on, 3 * pop); }
    if (res.coins && SAVE()) f.draw(c, '+' + res.coins + ' COINS', W / 2, 110, {align: 'center', color: COL.coin, outline: NIGHT});
    f.draw(c, 'SCORE ' + res.score + (res.newBest ? '  NEW BEST!' : ''), W / 2, 84, {align: 'center', color: res.newBest ? COL.coin : '#ffffff', outline: NIGHT});
    if (res.unlockNext) f.draw(c, 'NEW WORLD UNLOCKED: ' + WORLDS[cur + 1].n, W / 2, 98, {align: 'center', color: COL.coin, outline: NIGHT});
    if (cur + 1 < WORLDS.length) button('NEXT', W / 2 + 34, 122, 70, 18, COL.perfect, () => play(cur + 1), {hot: true});
    else f.draw(c, 'ALL WORLDS CLEAR!', W / 2 + 70, 128, {align: 'center', color: COL.coin, outline: NIGHT});
    button('RETRY', W / 2 - 35, 122, 66, 18, '#ffffff', () => { screen = 'play'; res = null; LAB.start(w.id); });
    button('MAP', W / 2 - 104, 122, 66, 18, '#9aa3c7', () => { screen = 'map'; res = null; LAB.stop(); });
  } else {
    f.draw(c, 'OUCH!', W / 2, 40, {align: 'center', color: COL.hazard, outline: NIGHT, scale: 3});
    f.draw(c, 'SCORE ' + res.score + '   BEST ' + ((prog[w.id] || {}).best || 0), W / 2, 76, {align: 'center', color: '#ffffff', outline: NIGHT});
    button('RETRY', W / 2 - 34, 100, 68, 20, COL.perfect, () => { screen = 'play'; res = null; LAB.start(w.id); }, {hot: true});
    button('MAP', W / 2 - 34, 126, 68, 16, '#9aa3c7', () => { screen = 'map'; res = null; LAB.stop(); });
  }
}
function drawPause(){
  const c = x(); c.fillStyle = 'rgba(5,6,13,.75)'; c.fillRect(0, 0, W, H);
  f.draw(c, 'PAUSED', W / 2, 40, {align: 'center', color: '#ffffff', outline: NIGHT, scale: 3});
  button('RESUME', W / 2 - 40, 80, 80, 20, COL.perfect, () => { paused = false; }, {hot: true});
  button('RESTART', W / 2 - 40, 106, 80, 16, '#ffffff', () => { paused = false; LAB.start(WORLDS[cur].id); });
  button('MAP', W / 2 - 40, 128, 80, 16, '#9aa3c7', () => { paused = false; screen = 'map'; LAB.stop(); });
}
function drawToast(dt){ if (!toast) return; toast.t += dt; if (toast.t > 1.8){ toast = null; return; } const c = x(); c.fillStyle = 'rgba(5,6,13,.9)'; c.fillRect(0, H / 2 - 9, W, 18); f.draw(c, toast.s, W / 2, H / 2 - 3, {align: 'center', color: COL.hazard, outline: NIGHT}); }

/* ---------------- hooks called by the engine ---------------- */
window.GAME_UI = {
  frame(dt){
    if (window.NW_EMBED && !window.NW_OPEN) return true;
    T += dt; btns.length = 0;
    if (screen === 'play'){
      if (paused){ LAB.render(); drawPause(); drawToast(dt); return true; }
      if (res){ res.t += dt; LAB.update(dt); LAB.render(); drawResults(); return true; }
      return false;                                     // the engine updates and renders, then calls overlay()
    }
    if (screen === 'title') drawTitle(); else if (screen === 'map') drawMap(); else if (screen === 'skins') drawSkins(); else if (screen === 'intro') drawIntro();
    drawToast(dt); return true;
  },
  overlay(){ // pause button during play
    if (screen !== 'play' || res) return; const c = x();
    c.fillStyle = 'rgba(14,17,36,.8)'; c.fillRect(W / 2 - 9, 2, 18, 13); c.fillStyle = '#ffffff'; c.fillRect(W / 2 - 4, 5, 2, 7); c.fillRect(W / 2 + 2, 5, 2, 7);
    btns.length = 0; btns.push({x: W / 2 - 14, y: 0, w: 28, h: 18, act: () => { paused = true; snd('ui'); }});
  },
  tap(e){
    try { FF.audio.init(); FF.audio.ctx && FF.audio.ctx.resume && FF.audio.ctx.resume(); } catch {}
    let px = -1, py = -1; if (e && e.clientX !== undefined){ const r = cv.getBoundingClientRect(); px = (e.clientX - r.left) / r.width * W; py = (e.clientY - r.top) / r.height * H; }
    const hitB = btns.slice().reverse().find(b => px >= b.x && px < b.x + b.w && py >= b.y && py < b.y + b.h);
    if (screen !== 'play' || paused || res){
      if (hitB){ hitB.act(); return true; }
      if (!e){ // keyboard: the obvious action on each screen
        if (screen === 'title'){ screen = 'map'; } else if (screen === 'map'){ play(pick); } else if (screen === 'intro'){ screen = 'play'; LAB.start(WORLDS[cur].id); }
        else if (paused){ paused = false; } else if (res){ if (res.kind === 'win' && cur + 1 < WORLDS.length) play(cur + 1); else { screen = 'play'; res = null; LAB.start(WORLDS[cur].id); } }
      }
      return true;
    }
    if (hitB){ hitB.act(); return true; }               // the pause button
    return false;                                       // a normal flip
  },
  onEnd(kind, score){
    const w = WORLDS[cur], p = prog[w.id] || {stars: 0, best: 0}, wasOpen = unlocked(cur + 1);
    const stars = kind === 'win' ? 1 + (score >= targetFor(w, 2) ? 1 : 0) + (score >= targetFor(w, 3) ? 1 : 0) : 0;
    const newBest = score > (p.best || 0); p.best = Math.max(p.best || 0, score); p.stars = Math.max(p.stars || 0, stars); prog[w.id] = p; saveProg();
    const got = (LAB.S && LAB.S.coins) || 0; if (SAVE() && got) SAVE().addCoins(got);
    res = {coins: got, kind, score, stars, newBest: newBest && kind === 'win', t: 0, unlockNext: kind === 'win' && cur + 1 < WORLDS.length && !wasOpen};
    if (kind === 'win') setTimeout(() => snd(stars === 3 ? 'record' : 'perfect'), 350);
  },
  _state: () => ({screen, cur, res, paused, prog}),
  open(){ prog = SAVE() ? SAVE().prog() : prog; screen = 'map'; res = null; paused = false; LAB.stop(); },
  close(){ LAB.stop(); res = null; paused = false; }
};
addEventListener('keydown', e => { if (window.NW_EMBED && !window.NW_OPEN) return; if (e.code === 'Escape'){ if (window.NW_EMBED && screen === 'map'){ window.NW_CLOSE(); return; } if (screen === 'play' && !res) paused = !paused; else if (screen !== 'title') screen = 'map'; } });
})();

/* home door, open and close */
(function(){
  const sec = document.getElementById('nw'); if (!sec) return;
  function stars(){ const p = NW_SAVE.prog(); let n = 0; Object.keys(p).forEach(k => n += p[k].stars || 0); const el = document.getElementById('nwStars'); if (el) el.textContent = '★ ' + n + '/24'; }
  window.NW_OPEN_FN = function(){ window.NW_OPEN = true; sec.classList.remove('hidden'); GAME_UI.open(); try { FF.audio.play('uiGo'); } catch (e) {} document.getElementById('lab').focus(); };
  window.NW_CLOSE = function(){ window.NW_OPEN = false; GAME_UI.close(); sec.classList.add('hidden'); stars(); };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nw="open"]'); if (b){ e.preventDefault(); e.stopPropagation(); window.NW_OPEN_FN(); } }, true);
  setTimeout(stars, 0);
})();
