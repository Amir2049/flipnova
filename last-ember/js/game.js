'use strict';
// Game shell: states, screen stack UI (game-ui-ux), HUD (event-driven), camera (camera-systems),
// room transitions, fixed-step loop with hit-stop, F3 perf overlay and test hooks.
(function () {
const G = window.G, R = G.R, TS = 16;
const $ = s => document.querySelector(s);
const cv = $('#cv'), ctx = cv.getContext('2d');
G.W = G.buildWorld();
G.en = []; G.pr = []; G.dr = []; G.props = []; G.wallHits = {};
G.tick = 0; G.fade = 0; G.fight = false; G.ending = false; G.state = 'title';
R.buildTiles();

// ---------- camera: look-ahead, vertical settle, room clamp, frame-rate independent smoothing (1 - k^dt)
const cam = R.cam; cam.lx = 0; cam.ty = 0;
function viewW() { return cv.width / R.S; }
function clampCam(c = cam) {
  const r = G.room; if (!r) return;
  const VW = viewW(), VH = G.VH, x0 = r.x * TS, x1 = (r.x + r.w) * TS - VW, y0 = r.y * TS, y1 = (r.y + r.h) * TS - VH;
  c.x = x1 < x0 ? (x0 + x1) / 2 : Math.max(x0, Math.min(x1, c.x));
  c.y = y1 < y0 ? (y0 + y1) / 2 : Math.max(y0, Math.min(y1, c.y));
}
G.snapCam = () => { const P = G.P; cam.lx = P.face * 28; cam.ty = P.y + 7 - G.VH * .56; cam.x = P.x + 5 - viewW() / 2 + cam.lx; cam.y = cam.ty; clampCam(); };
G.camStep = function (dt, c = cam, P = G.P) {
  c.lx += (P.face * 28 + P.vx * .1 - c.lx) * (1 - Math.pow(.02, dt));
  if (P.ground || P.sliding || P.sit) c.ty = P.y + 7 - G.VH * .56;
  const sy = P.y - c.ty; if (sy < G.VH * .18) c.ty = P.y - G.VH * .18; if (sy > G.VH * .7) c.ty = P.y - G.VH * .7;
  c.x += (P.x + 5 - viewW() / 2 + c.lx - c.x) * (1 - Math.pow(.001, dt));
  c.y += (c.ty - c.y) * (1 - Math.pow(.004, dt));
  clampCam(c);
};

// ---------- rooms
G.setRoom = function (r) {
  G.room = r;
  if (!G.st.visited.includes(r.id)) G.st.visited.push(r.id);
  G.props = G.makeProps(r); G.dr = [];
  G.respawnRoomEnemies();
  G.fade = Math.max(G.fade, .7);
  G.music.setZone(r.zone);
  G.snapCam();
  G.emit('room', r);
};
function benchSpot(roomId) {
  const r = G.W.rooms.find(q => q.id === roomId) || G.W.rooms[0];
  const b = r.ents.find(e => e.t === 'bench') || r.ents[0];
  return { r, x: b.x * TS + 3, y: (b.y + 1) * TS - G.C.PH };
}
G.respawnAtBench = function () {
  const s = benchSpot(G.st.bench);
  G.P = G.newPlayer(s.x, s.y); G.P.sit = true;
  G.st.room = s.r.id; G.fight = false; G.music.setBoss(false);
  G.setRoom(s.r); G.fade = 1.2; G.emit('hp');
  G.ring(s.x + 5, s.y + 7, '#ffcf6b', 30, .6);
};
G.persist = function () { G.st.room = G.room ? G.room.id : G.st.room; return G.save.write(G.st); };

// ---------- game start
function startGame(data) {
  G.st = data; if (typeof G.st.ash !== 'number') G.st.ash = 0;
  G.ending = false; G.fight = false; G.wallHits = {}; G.tick = 0;
  G.respawnAtBench(); G.P.sit = false;
  G.state = 'play'; ui.clear(); G.input.buf = {}; hud.hidden = false; G.emit('hp'); G.emit('ash'); G.emit('shards');
  G.audio.unlock();
}
G.newGame = () => { startGame(G.save.fresh()); G.persist(); setTimeout(() => G.toast('استيقظت الجمرة الأخيرة… أشعل الفانوس العظيم'), 400); };
G.continueGame = () => { const l = G.save.load(); if (l.ok) { startGame(l.data); if (l.source === 'backup') G.toast('استُعيدت الرحلة من النسخة الاحتياطية'); } };

// ---------- HUD (listens to events)
const hud = $('#hud');
const hpBox = $('#hp'), ashFill = $('#ashFill'), shardsEl = $('#shards'), toastEl = $('#toast'), bossBar = $('#boss'), bossFill = $('#bossFill'), card = $('#card');
G.on('hp', () => {
  if (!G.st || !G.P) return;
  const want = G.st.maxHp;
  while (hpBox.children.length < want) { const s = document.createElement('i'); hpBox.appendChild(s); }
  while (hpBox.children.length > want) hpBox.lastChild.remove();
  [...hpBox.children].forEach((s, i) => { const on = i < G.P.hp; if (s.classList.contains('on') && !on) { s.classList.add('lost'); setTimeout(() => s.classList.remove('lost'), 400); } s.classList.toggle('on', on); });
});
G.on('ash', () => { if (G.st) { ashFill.style.height = (G.st.ash / G.C.ASH_MAX * 100) + '%'; $('#ash').classList.toggle('ready', G.st.ash >= G.C.ASH_COST); } });
G.on('shards', () => { if (G.st) { shardsEl.textContent = G.st.shards; shardsEl.parentElement.classList.remove('pop'); void shardsEl.offsetWidth; shardsEl.parentElement.classList.add('pop'); } });
let toastT = 0;
G.toast = msg => { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2600); };
G.on('room', r => { $('#roomName').textContent = r.name; $('#roomName').classList.remove('show'); void $('#roomName').offsetWidth; if (!r._seen) { r._seen = 1; $('#roomName').classList.add('show'); } });
G.on('bossintro', name => { card.querySelector('b').textContent = name; card.classList.remove('show'); void card.offsetWidth; card.classList.add('show'); bossBar.hidden = false; });
G.on('bossdown', () => { bossBar.hidden = true; });
G.on('died', () => { bossBar.hidden = true; });
G.on('saved', () => { $('#saveIcon').classList.remove('show'); void $('#saveIcon').offsetWidth; $('#saveIcon').classList.add('show'); });
G.on('ability', a => ui.push('ability', a));
G.on('shop', () => ui.push('shop'));
G.on('ending', () => {
  if (G.ending) return;
  G.ending = true; G.sfx.ability(); G.feedback('large'); G.fx.flashCol = '#fff3c4'; G.music.stop();
  G.st.flags.done = true; G.persist();
  setTimeout(() => ui.push('ending'), 2600);
});

// ---------- UI screen stack (focus on open, keyboard/gamepad navigation, back = pause/escape)
const uiRoot = $('#ui');
const ui = G.ui = {
  stack: [],
  push(id, arg) { this.stack.push({ id, arg }); this.render(); G.sfx.ui(); },
  pop() { this.stack.pop(); this.render(); G.sfx.ui(); if (!this.stack.length && G.state === 'title') this.push('title'); },
  clear() { this.stack = []; this.render(); },
  top() { return this.stack[this.stack.length - 1]; },
  render() {
    const t = this.top();
    if (!t) { uiRoot.hidden = true; uiRoot.innerHTML = ''; return; }
    uiRoot.hidden = false;
    uiRoot.innerHTML = `<div class="panel ${t.id}">${SCREENS[t.id](t.arg)}</div>`;
    uiRoot.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => ACTS[b.dataset.act](b)));
    uiRoot.querySelectorAll('input[type=range]').forEach(s => s.addEventListener('input', () => { G.settings[s.dataset.set] = +s.value / 100; G.saveSettings(); }));
    if (t.id === 'map') requestAnimationFrame(() => { const m = uiRoot.querySelector('canvas'); if (m) { m.width = m.clientWidth * 2; m.height = m.clientHeight * 2; R.drawMap(m); } });
    const f = uiRoot.querySelector('[data-nav]'); if (f) f.focus({ preventScroll: true });
  },
  nav(dir) {
    const items = [...uiRoot.querySelectorAll('[data-nav]')]; if (!items.length) return;
    let i = items.indexOf(document.activeElement); i = (i + dir + items.length) % items.length; items[i].focus({ preventScroll: true }); G.sfx.ui();
  }
};
const btn = (act, label, extra = '') => `<button data-nav data-act="${act}" ${extra}>${label}</button>`;
const ABIL = {
  wall: { name: 'مخالب الرماد', text: 'تستطيع الآن التشبّث بالجدران والقفز منها. اضغط نحو الجدار أثناء السقوط ثم اقفز بـ {jump}.' },
  dash: { name: 'خطوة الشرارة', text: 'اضغط {dash} لتندفع أفقيًا — مرة واحدة في الهواء، وتتجدد عند الهبوط أو الارتداد بضربة سفلية.' }
};
const keys = s => s.replace(/\{(\w+)\}/g, (_, k) => `<kbd>${G.input.label(k)}</kbd>`);
const fmtTime = s => { const m = Math.floor(s / 60); return m + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
const SCREENS = {
  title() {
    const l = G.save.load();
    const note = !l.ok && l.why === 'newer' ? '<p class="warn">ملف الحفظ من إصدار أحدث — لن نلمسه.</p>' : '';
    return `<h1>الجمرة الأخيرة</h1><p class="sub">انطفأت الفوانيس كلها… إلا أنت.</p>
      <div class="menu">${l.ok ? btn('continue', 'متابعة الرحلة') : ''}${btn('new', 'رحلة جديدة')}${btn('settings', 'الإعدادات')}${btn('controls', 'التحكم')}</div>${note}
      <p class="hint">${keys('حركة {left}{right} · قفز {jump} · ضربة {attack} · تفاعل {up}')}</p>`;
  },
  confirmNew() { return `<h2>بدء رحلة جديدة؟</h2><p>ستُستبدل رحلتك المحفوظة.</p><div class="menu">${btn('newYes', 'نعم، ابدأ من جديد')}${btn('back', 'رجوع')}</div>`; },
  pause() { return `<h2>استراحة</h2><div class="menu">${btn('back', 'استمرار')}${btn('map', 'الخريطة')}${btn('settings', 'الإعدادات')}${btn('controls', 'التحكم')}${btn('quit', 'العودة للقائمة')}</div>`; },
  settings() {
    const s = G.settings, sl = (k, n) => `<label>${n}<input data-nav type="range" min="0" max="100" value="${Math.round(s[k] * 100)}" data-set="${k}"></label>`;
    const tg = (k, n) => `<button data-nav data-act="toggle" data-k="${k}" aria-pressed="${s[k]}">${n}: ${s[k] ? 'تشغيل' : 'إيقاف'}</button>`;
    return `<h2>الإعدادات</h2><div class="menu">${sl('master', 'الصوت العام')}${sl('music', 'الموسيقى')}${sl('sfx', 'المؤثرات')}${tg('shake', 'اهتزاز الشاشة')}${tg('flash', 'الوميض')}${btn('back', 'رجوع')}</div>`;
  },
  controls() {
    const rows = G.input.ACTIONS.map(a => `<div class="row"><span>${G.input.ACTION_NAMES[a]}</span>${[0, 1].map(i => `<button data-nav data-act="bind" data-a="${a}" data-i="${i}">${G.input.binds[a][i] ? G.keyName(G.input.binds[a][i]) : '—'}</button>`).join('')}</div>`).join('');
    return `<h2>التحكم</h2><div class="binds">${rows}</div><p class="hint">يدعم يد التحكم ولوحة اللمس أيضًا.</p><div class="menu h">${btn('resetBinds', 'الافتراضي')}${btn('back', 'رجوع')}</div>`;
  },
  map() { return `<h2>الخريطة</h2><canvas class="map"></canvas><div class="menu h">${btn('back', 'إغلاق')}</div>`; },
  shop() {
    const items = [
      { id: 'hp', name: 'وعاء جمر إضافي', note: '+1 صحة', price: 80, done: G.st.flags.buy_hp },
      { id: 'blade', name: 'شحذ النصل', note: 'ضرر ×1.5', price: 120, done: G.st.blade > 1 }
    ];
    return `<h2>التاجر الصامت</h2><p class="sub">شظاياك: <b>${G.st.shards}</b></p><div class="menu">${items.map(it => btn('buy', `<span>${it.name} <small><bdi>${it.note}</bdi></small></span><b><bdi>${it.done ? 'مُشترى' : '◆ ' + it.price}</bdi></b>`, `class="item" data-id="${it.id}" data-price="${it.price}" ${it.done ? 'disabled' : ''}`)).join('')}${btn('back', 'وداعًا')}</div>`;
  },
  ability(a) { const d = ABIL[a]; return `<h2 class="gold">${d.name}</h2><p>${keys(d.text)}</p><div class="menu">${btn('back', 'فهمت')}</div>`; },
  ending() {
    const total = G.W.rooms.reduce((n, r) => n + r.ents.filter(e => e.t === 'vessel' || e.t === 'cache').length, 0);
    const found = Object.keys(G.st.flags).filter(f => /^(vessel|cache)_/.test(f)).length;
    return `<h1>عاد النور</h1><p>اشتعل الفانوس العظيم، وعاد الدفء إلى الأطلال.</p>
      <p class="stats">الزمن ${fmtTime(G.st.playTime)} · السقطات ${G.st.deaths} · الأسرار ${found}/${total} · الغرف ${G.st.visited.length}/${G.W.rooms.length}</p><div class="menu">${btn('quit', 'العودة للقائمة')}</div>`;
  }
};
const ACTS = {
  continue: () => G.continueGame(),
  new: () => G.save.exists() ? ui.push('confirmNew') : G.newGame(),
  newYes: () => G.newGame(),
  settings: () => ui.push('settings'),
  controls: () => ui.push('controls'),
  map: () => ui.push('map'),
  back: () => ui.pop(),
  quit: () => { if (G.st && !G.ending) G.persist(); G.state = 'title'; G.ending = false; hud.hidden = true; bossBar.hidden = true; G.fight = false; G.music.setBoss(false); G.music.setZone(0); ui.stack = []; ui.push('title'); },
  toggle: b => { G.settings[b.dataset.k] = !G.settings[b.dataset.k]; G.saveSettings(); ui.render(); uiRoot.querySelector(`[data-k=${b.dataset.k}]`).focus(); },
  bind: b => {
    b.textContent = 'اضغط مفتاحًا…'; b.classList.add('wait');
    G.input.capture = { action: b.dataset.a, done: code => { if (code) G.input.rebind(b.dataset.a, +b.dataset.i, code); ui.render(); const again = uiRoot.querySelector(`[data-a=${b.dataset.a}][data-i="${b.dataset.i}"]`); if (again) again.focus(); } };
  },
  resetBinds: () => { G.input.reset(); ui.render(); },
  buy: b => {
    const price = +b.dataset.price;
    if (G.st.shards < price) { G.sfx.denied(); b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 300); return; }
    G.st.shards -= price;
    if (b.dataset.id === 'hp') { G.st.flags.buy_hp = true; G.st.maxHp++; G.P.hp = G.st.maxHp; G.emit('hp'); }
    else G.st.blade = 1.5;
    G.sfx.buy(); G.emit('shards'); G.persist(); ui.render();
  }
};
G.on('press', a => {
  const t = ui.top();
  if (G.input.capture) return;
  if (t) {
    if (a === 'up') ui.nav(-1); else if (a === 'down') ui.nav(1);
    else if (a === 'left' || a === 'right') { const el = document.activeElement; if (el && el.type === 'range') { el.value = +el.value + (a === 'right' ? 5 : -5); el.dispatchEvent(new Event('input')); } }
    else if (a === 'jump') { const el = document.activeElement; if (el && el.click) el.click(); }
    else if (a === 'pause' || (a === 'map' && t.id === 'map') || (a === 'attack' && G.input.lastDevice === 'pad')) { if (t.id !== 'title' && t.id !== 'ending') ui.pop(); }
    return;
  }
  if (G.state === 'play' && !G.ending) { if (a === 'pause') ui.push('pause'); else if (a === 'map') ui.push('map'); }
});
G.on('key', e => { if (ui.top() && e.code === 'Enter' && document.activeElement && document.activeElement.tagName === 'BUTTON') { /* native click */ } });

// ---------- touch controls (shown on touch devices)
const touchMap = { tl: 'left', tr: 'right', tu: 'up', td: 'down', tj: 'jump', ta: 'attack', tdash: 'dash', th: 'heal', tm: 'map', tp: 'pause' };
for (const id in touchMap) {
  const el = document.getElementById(id); if (!el) continue;
  const on = v => e => { e.preventDefault(); G.audio.unlock(); G.input.lastDevice = 'touch'; G.input.set('touch', touchMap[id], v); el.classList.toggle('down', v); };
  el.addEventListener('pointerdown', on(true)); el.addEventListener('pointerup', on(false)); el.addEventListener('pointercancel', on(false)); el.addEventListener('pointerleave', on(false));
}
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');

// ---------- simulation tick
G.step = function () {
  G.input.latch();
  if (G.state !== 'play' || ui.top()) return;
  if (G.fx.freeze > 0) { G.fx.freeze--; return; }
  G.tick++; G.st.playTime += G.DT;
  G.playerStep();
  const P = G.P;
  if (!P.dead && !P.hazT) { const r = G.roomAt(P.x + 5, P.y + 7); if (r && r !== G.room) G.setRoom(r); }
  G.enemiesStep(); G.propsStep();
  G.updParts(G.DT);
  if (G.ending && G.tick % 4 === 0) { const g = G.props.find(o => o.t === 'great'); if (g) G.burst(g.x + 12, g.y + 20, 6, ['#ffcf6b', '#fff3c4', '#ff8a3a'], 140, 30, -20, 1.4, 1.6, 1); }
};

// ---------- frame loop
let last = performance.now(), acc = 0;
const perf = G.perf = { frames: [], show: false };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(320, Math.round(innerWidth * dpr)); cv.height = Math.max(180, Math.round(innerHeight * dpr));
  R.S = cv.height / G.VH;
  if (R.VW = cv.width / R.S, R.VW < 240) { R.S = cv.width / 240; }   // tall phones: keep at least 15 tiles across
  if (G.room) clampCam();
}
addEventListener('resize', resize); resize();
G.on('key', e => { if (e.code === 'F3') { e.preventDefault(); perf.show = !perf.show; $('#perf').hidden = !perf.show; } });
function frame(now) {
  const el = Math.min(.1, (now - last) / 1000); last = now;
  const t0 = performance.now();
  G.input.pollPad();
  G.audio.ctx && G.music.update();
  if (G.state === 'play') {
    acc += el; let n = 0;
    while (acc >= G.DT && n < 5) { G.step(); acc -= G.DT; n++; }
    if (n === 5) acc = 0;
    if (!ui.top()) { G.camStep(el); G.decayFx(el); G.fade = Math.max(0, G.fade - el * 2.2); }
    R.render(ctx, now / 1000);
    const boss = G.fight && G.en.find(e => e.t === 'boss' && !e.dead);
    if (bossBar.hidden === !!boss) bossBar.hidden = !boss;
    if (boss) bossFill.style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
  } else drawTitleBg(now / 1000);
  const ms = performance.now() - t0;
  perf.frames.push(ms); if (perf.frames.length > 240) perf.frames.shift();
  if (perf.show && G.tick % 15 === 0) { const s = [...perf.frames].sort((a, b) => a - b); $('#perf').textContent = `cpu avg ${(s.reduce((a, b) => a + b, 0) / s.length).toFixed(2)}ms · p95 ${s[Math.floor(s.length * .95)].toFixed(2)}ms · parts ${G.liveParts()} · en ${G.en.length}`; }
  requestAnimationFrame(frame);
}
// title backdrop: a slow pan across the first rooms
let titleP = null;
function drawTitleBg(t) {
  if (!G.st) G.st = G.save.fresh();
  if (!titleP) { G.room = G.W.rooms[0]; G.P = G.newPlayer(-999, -999); G.P.dead = 1; G.props = G.makeProps(G.room); titleP = 1; }
  cam.x = 40 + Math.sin(t * .1) * 60; cam.y = (G.room.y) * TS - 10; clampCam();
  G.updParts(1 / 60);
  if (Math.random() < .3) G.spawnPart({ x: cam.x + Math.random() * viewW(), y: cam.y + G.VH + 4, vx: (Math.random() - .5) * 10, vy: -20 - Math.random() * 30, life: 4, col: Math.random() < .5 ? '#ffb35c' : '#ff6a2a', size: 1.2, glow: 1 });
  R.render(ctx, t);
}
requestAnimationFrame(frame);
ui.push('title');

// ---------- test hooks
window.__le = {
  G, ui,
  step(n = 1) { for (let i = 0; i < n; i++) G.step(); },
  hold(a, v = true) { G.input.set('kb', a, v); },
  press(a) { G.input.set('kb', a, false); G.input.set('kb', a, true); },
  release() { for (const a of G.input.ACTIONS) G.input.set('kb', a, false); },
  tp(roomId, lx, ly) { const r = G.W.rooms.find(q => q.id === roomId); G.P.x = (r.x + lx) * TS + 3; G.P.y = (r.y + ly + 1) * TS - G.C.PH; G.P.vx = G.P.vy = 0; G.setRoom(r); },
  give(...a) { a.forEach(k => { G.st.abilities[k] = true; }); }
};
})();
