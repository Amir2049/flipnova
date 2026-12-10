// FLIPNOVA "FLIP FRENZY": the home stage (a phone that hosts the show), the HUD, transitions through the phone screen, the end card.
import { P, K, setCtx, part, tube, line, dot, circ, ell, rrect, poly, outlined } from './toon.js';
import { clamp, seg, eo, ei, eio, back, lerp, mulberry, hash } from '/core/lib.js';
import { canvas } from './glpass.js';
import { SEGS, S, DUR, find, bt } from './timeline.js';
import { SCENES, sceneBossFg, pglyph, pw, FLOOR, CEIL } from './media.js';
export { DUR };
const TAU = Math.PI * 2;
// home palette: navy ground, hot red (Flippo), cyan, gold; success green, fail orange-red
const H = { bg: '#0b0a2a', ray: '#15124a', ray2: '#1b1760', red: '#ff3355', redD: '#c0142f', cyan: '#27d7ff', cyanD: '#0d8fb8', gold: '#ffd23f', goldD: '#d89a00', body: '#2c2f7a', bodyD: '#1b1d52', ink: '#120a20', ok: '#3bdc5a', okD: '#1e9e3a', bad: '#ff5a2a', badD: '#c23a10', fl: '#ff5a3c', flD: '#d23a22' };
P.ink = H.ink;
// the phone and its screen
const SCR = { x: 260, y: 520, w: 560, h: 996 }, SCX = SCR.x + SCR.w / 2, SCY = SCR.y + SCR.h / 2, ZF = 1080 / SCR.w;
function cam(g, u) {   // u: 0 = stage, 1 = the screen fills the frame
  const z = Math.pow(ZF, u), cx = lerp(540, SCX, u), cy = lerp(960, SCY, u);
  g.translate(540, 960); g.scale(z, z); g.translate(-cx, -cy);
}

// ───────── HUD (portrait): fuse, command word, stamp ─────────
function fuse(g, p, beats, t, o = {}) {
  const x0 = 100, x1 = 900, y = 1790, th = o.boss ? 16 : 12, X = u => lerp(x0, x1, u), Y = u => y + Math.sin(u * 22) * 3, sx = X(clamp(p));
  g.save(); g.lineCap = 'round';
  g.strokeStyle = 'rgba(30,20,40,.6)'; g.lineWidth = th * .5; g.setLineDash([6, 9]); g.beginPath(); g.moveTo(x0, y); for (let u = 0; u <= clamp(p); u += .005) g.lineTo(X(u), Y(u)); g.stroke(); g.setLineDash([]);
  const path = () => { g.beginPath(); g.moveTo(sx, Y(p)); for (let u = clamp(p); u <= 1.0001; u += .004) g.lineTo(X(u), Y(u)); };
  path(); g.strokeStyle = H.ink; g.lineWidth = th + 8; g.stroke(); path(); g.strokeStyle = '#e8c17a'; g.lineWidth = th; g.stroke();
  for (let i = 1; i < beats; i++) { const u = i / beats; if (u < p - .002) continue; g.fillStyle = H.ink; g.beginPath(); g.arc(X(u), Y(u), th * .75 + 4, 0, TAU); g.fill(); g.fillStyle = '#c98f3c'; g.beginPath(); g.arc(X(u), Y(u), th * .75, 0, TAU); g.fill(); }
  // the bomb at the end: a little Flippo-red block with a fuse cap
  K.s = 1; g.save(); g.translate(x1 + 60, y); part(rrect(-34, -34, 68, 68, 10), H.red, H.redD, { sh: 6, lw: 6 }); part(rrect(-10, -50, 20, 18, 4), H.gold, H.goldD, { sh: 3, lw: 5 }); g.restore();
  if (p > 0 && p < 1) { const r = mulberry(Math.floor(t * 24) + 7), yy = Y(p); for (let i = 0; i < 9; i++) { const a = r() * TAU, l = 14 + r() * 26; g.strokeStyle = i % 3 ? '#ffe45c' : '#fff'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(sx + Math.cos(a) * 6, yy + Math.sin(a) * 6); g.lineTo(sx + Math.cos(a) * l, yy + Math.sin(a) * l); g.stroke(); } g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(sx, yy, 10, 0, TAU); g.fill(); }
  g.restore();
}
function command(g, txt, lt, hold, o = {}) {
  if (lt < 0) return;
  const lines = txt.split('\n'), longest = Math.max(...lines.map(l => l.length)), big = o.size || (longest > 9 ? 120 : longest > 6 ? 160 : 200);
  const inT = .1, shrink = .2, tagX = 40, tagY = 150, CX = 540, CY = 900;
  let s, x = CX, y = CY;
  if (lt < inT) s = lerp(1.9, .92, eo(lt / inT)); else if (lt < inT + .07) s = lerp(.92, 1, (lt - inT) / .07); else if (lt < hold) s = 1 + (lt - inT) * .03;
  else { const u = eo(clamp((lt - hold) / shrink)); s = lerp(1.02, .32, u); const w = longest * big * .62 * .32; x = lerp(CX, tagX + w / 2, u); y = lerp(CY, tagY, u); }
  const tag = lt >= hold + shrink;
  g.save(); g.translate(x, y); g.rotate(-.06); g.transform(1, 0, -.12, 1, 0, 0); g.scale(s, s);
  if (!tag) { g.save(); g.fillStyle = o.burst || H.gold; g.strokeStyle = H.ink; g.lineWidth = 10; g.beginPath(); const w = big * longest * .62 + 120, h = big * (lines.length * .9 + .5); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = i % 2 ? .78 : 1.04; g.lineTo(Math.cos(a) * w * .5 * r, Math.sin(a) * h * .5 * r - big * .3 + (lines.length - 1) * big * .45); } g.closePath(); g.fill(); g.stroke(); g.restore(); }
  lines.forEach((l, i) => outlined(g, l, 0, i * big * .95, { font: `${big}px Titan`, lw: 22, stroke: H.ink, fill: '#fff', shadow: tag ? H.ink : H.red, sd: [8, 14] }));
  g.restore();
}
function stamp(g, ok, x, y, lt, s = 1) {
  if (lt < 0) return;
  const k = lt < .1 ? lerp(2.2, .95, eo(lt / .1)) : lt < .18 ? lerp(.95, 1, (lt - .1) / .08) : 1;
  g.save(); g.translate(x, y); g.scale(s * k, s * k); g.rotate(ok ? -.12 : .1); K.s = s * k;
  if (ok) { part(circ(0, 0, 120), H.ok, H.okD, { sh: 12, lw: 12 }); outlined(g, 'OK!', 0, 34, { font: '104px Titan', lw: 16, fill: '#fff' }); }
  else { part(circ(0, 0, 120), H.bad, H.badD, { sh: 12, lw: 12 }); line([[-54, -54], [54, 54]], 36, H.ink); line([[54, -54], [-54, 54]], 36, H.ink); line([[-54, -54], [54, 54]], 22, '#fff'); line([[54, -54], [-54, 54]], 22, '#fff'); }
  g.restore(); K.s = 1;
}

// ───────── home: sunburst, the phone host, lives, stage badge ─────────
function sunburst(g, t, o = {}) {
  g.fillStyle = o.dark ? '#05040f' : H.bg; g.fillRect(-400, -400, 1880, 2720);
  if (o.dark) return;
  g.save(); g.translate(540, 980); g.rotate(t * (o.fast ? 1.6 : .25));
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? H.ray : H.ray2; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2000, i / 24 * TAU, (i + 1) / 24 * TAU); g.closePath(); g.fill(); }
  g.restore();
  // stage floor
  K.s = 1; part(ell(540, 1780, 620, 140), '#2a1f6e', '#1a1350', { sh: 10, lw: 8 });
  for (let i = 0; i < 9; i++) { const a = Math.PI + .2 + i / 8 * (Math.PI - .4); dot(540 + Math.cos(a) * 560, 1780 + Math.sin(a) * 118, 10, Math.floor(t * 4 + i) % 2 ? H.gold : '#6a5a1a'); }
}
function flippoIcon(g, x, y, s, o = {}) {   // a home-look Flippo head (the life icon)
  K.s = 1; g.save(); g.translate(x, y); g.scale(s, s);
  if (o.crack > 0) { const u = o.crack; g.translate(u * 90, u < .25 ? -30 * Math.sin(u / .25 * Math.PI) : Math.pow((u - .25) / .75, 2) * 700); g.rotate(u * 2.2); g.globalAlpha = 1 - seg(u, .7, 1); }
  if (o.blink != null) g.globalAlpha *= o.blink;
  part(rrect(-46, -46, 92, 92, 14), H.fl, H.flD, { sh: 8, lw: 7 });
  part(rrect(-32, -26, 24, 22, 4), '#fff', null, { lw: 5 }); part(rrect(8, -26, 24, 22, 4), '#fff', null, { lw: 5 });
  dot(-16, -12, 6, H.ink); dot(24, -12, 6, H.ink);
  if (o.crack > 0) line([[-10, -46], [6, -10], [-6, 10], [12, 46]], 6, H.ink); else line([[-12, 20], [12, 20]], 6, H.ink);
  g.restore();
}
function livesBoard(g, n, o = {}) {
  K.s = 1; const x = 330, y = 1630;
  part(rrect(x, y, 420, 130, 30), H.bodyD, '#11123a', { sh: 8, lw: 7 });
  for (let i = 0; i < 3; i++) {
    const cx = x + 80 + i * 130, cy = y + 65, cr = o.crack && o.crack[0] === i ? o.crack[1] : 0;
    if (i < n || cr > 0) flippoIcon(g, cx, cy, .9, { crack: cr, blink: n === 1 && i === 0 ? o.blink : null });
    else { g.save(); g.globalAlpha = .35; g.strokeStyle = H.cyan; g.lineWidth = 5; g.setLineDash([10, 8]); g.strokeRect(cx - 40, cy - 40, 80, 80); g.restore(); }
  }
}
function badge(g, n, x = 400, y = 210) { K.s = 1; part(rrect(x, y, 280, 100, 24), H.gold, H.goldD, { sh: 8, lw: 7 }); outlined(g, 'STAGE', x + 92, y + 66, { font: '40px Lilita', lw: 0, fill: H.ink }); outlined(g, String(n).padStart(2, '0'), x + 210, y + 74, { font: '64px Titan', lw: 9, fill: '#fff' }); }
// the host: a phone with a face on its top bezel and two gloved arms
function phone(g, t, st) {
  K.s = 1; const bob = st.bob || 0, face = st.face || 'idle';
  g.save(); g.translate(0, -bob * 14);
  // arms (behind the body)
  const pose = st.pose || 'idle', sw = Math.sin(t * 6) * .1;
  const arm = (sx) => {
    const shx = 540 + sx * 318, shy = 900;
    let hx, hy;
    if (pose === 'cheer') { hx = 540 + sx * 430; hy = 470 + Math.sin(t * 14 + sx) * 30; }
    else if (pose === 'facepalm' && sx < 0) { hx = 330; hy = 420; }
    else if (pose === 'shock') { hx = 540 + sx * 470; hy = 640; }
    else { hx = 540 + sx * 420; hy = 1180 + sx * sw * 80; }
    tube([[shx, shy], [lerp(shx, hx, .5) + sx * 40, lerp(shy, hy, .5) + 30], [hx, hy]], 30, H.body);
    part(circ(hx, hy, 46), '#ffffff', '#d8d0f0', { sh: 6, lw: 7 });
  };
  arm(-1); arm(1);
  // body
  part(rrect(220, 360, 640, 1240, 96), H.body, H.bodyD, { sh: 14, lw: 9 });
  part(rrect(244, 384, 592, 1192, 78), '#23265f', null, { lw: 0, stroke: false });
  // face on the top bezel
  const ey = 438, blink = Math.floor(t * 2.7) % 9 === 0, look = st.look || 0;
  for (const sx of [-1, 1]) {
    const ex = 540 + sx * 92;
    if (face === 'happy') line([[ex - 28, ey + 10], [ex, ey - 14], [ex + 28, ey + 10]], 12, '#fff');
    else if (face === 'shock') { part(circ(ex, ey, 34), '#fff', null, { lw: 6 }); dot(ex, ey, 10, H.ink); }
    else if (face === 'worry') { part(ell(ex, ey, 30, blink ? 4 : 26), '#fff', null, { lw: 6 }); dot(ex + look * 10, ey + 4, 11, H.ink); line([[ex - 30, ey - 44 + sx * 10], [ex + 30, ey - 44 - sx * 10]], 8, '#fff'); }
    else { part(ell(ex, ey, 30, blink ? 4 : 26), '#fff', null, { lw: 6 }); if (!blink) dot(ex + look * 10, ey + 4, 11, H.ink); }
  }
  const my = 490;
  if (face === 'happy') { part(g2 => { g2.moveTo(500, my - 8); g2.quadraticCurveTo(540, my + 34, 580, my - 8); g2.closePath(); }, H.red, H.redD, { sh: 4, lw: 6 }); }
  else if (face === 'shock') part(ell(540, my, 18, 14), H.ink, null, { lw: 5 });
  else line([[515, my], [565, my]], 7, '#fff');
  // the screen
  g.save(); g.beginPath(); g.roundRect(SCR.x, SCR.y, SCR.w, SCR.h, 26); g.clip();
  if (st.screen) g.drawImage(st.screen, SCR.x, SCR.y, SCR.w, SCR.h); else { g.fillStyle = '#05040f'; g.fillRect(SCR.x, SCR.y, SCR.w, SCR.h); }
  if (st.screenFx) st.screenFx(g);
  g.restore();
  g.strokeStyle = H.ink; g.lineWidth = 9; g.beginPath(); g.roundRect(SCR.x, SCR.y, SCR.w, SCR.h, 26); g.stroke();
  // home button
  part(circ(540, 1556, 22), '#3a3e8a', null, { lw: 6 });
  g.restore();
}
function drawHome(g, t, st) {
  sunburst(g, t, st);
  if (st.dark) {   // lights cut to one top spot
    const gr = g.createRadialGradient(540, 900, 60, 540, 900, 760); gr.addColorStop(0, 'rgba(255,240,200,.22)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  }
  phone(g, t, st);
  livesBoard(g, st.lives ?? 3, st);
  if (st.stage) badge(g, st.stage);
}

// ───────── game canvases + cached stills ─────────
const [gC, gx] = canvas(), [g2C, g2x] = canvas();
function renderGame(ctx, s, lt, o = {}) {
  setCtx(ctx); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (s.med === 'boss') bossScene(ctx, lt, o); else SCENES[s.med](ctx, lt, o);
  if (!o.bare) {
    const beats = s.beats, p = (lt) / (s.t1 - s.t0);
    fuse(ctx, s.id === 'G3' && lt > 2.25 ? 2.25 / 4 : p, beats, lt, { boss: s.med === 'boss' });
    command(ctx, s.id === 'BOSS' ? 'BEAT THE\nTYRANT!' : s.cmd, lt, s.bpm >= 160 ? .5 : s.bpm >= 140 ? .55 : .7);
  }
  ctx.restore(); setCtx(K.g0);
}
const CACHE = {};
function still(key, fn) { if (CACHE[key]) return CACHE[key]; const [c, x] = canvas(); fn(x); return (CACHE[key] = c); }
const lastFrame = id => still('last_' + id, x => renderGame(x, S[id], S[id].t1 - S[id].t0 - .02));
const firstFrame = id => still('first_' + id, x => renderGame(x, S[id], 0));
const bareFrame = (id, lt) => still('bare_' + id, x => renderGame(x, S[id], lt, { bare: true, noHero: true }));

// the boss: tiles of every earlier medium behind the game's pixel tyrant
const MEDIA_ORDER = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'], BARE_T = { G1: 2.0, G2: 1.0, G3: 1.0, G4: .5, G5: .3, G6: .3 };
function bossScene(ctx, lt, o) {
  const BB = .375, B = lt / BB, k = Math.min(5, Math.floor(B / 2)), kPrev = Math.max(0, k - 1);
  const cur = bareFrame(MEDIA_ORDER[k], BARE_T[MEDIA_ORDER[k]]), prev = bareFrame(MEDIA_ORDER[kPrev], BARE_T[MEDIA_ORDER[kPrev]]);
  // tile flip: 8 horizontal strips flip from the previous medium to the next over 0.2 s
  const ft = (B % 2) * BB, N = 8, sh = 1920 / N;
  for (let i = 0; i < N; i++) {
    const u = k === 0 ? 1 : clamp((ft - i * .02) / .14), img = u < .5 ? prev : cur, sy = Math.abs(Math.cos(u * Math.PI));
    ctx.save(); ctx.translate(0, i * sh + sh / 2); ctx.scale(1, Math.max(.02, sy)); ctx.drawImage(img, 0, i * sh, 1080, sh, 0, -sh / 2, 1080, sh); ctx.restore();
  }
  // volcano heat: a dark red wash so the pixel layer reads on any medium
  ctx.fillStyle = 'rgba(30,4,10,.68)'; ctx.fillRect(0, 0, 1080, 1920);
  const freeze = B >= 10 && B < 12, flash = B >= 12 ? Math.max(0, .6 - (B - 12) * 1.2) : 0;
  if (freeze) { ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, 1080, 1920); }
  sceneBossFg(ctx, lt, o);
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, 1080, 1920); }
  if (B >= 12.6) stamp(ctx, true, 540, 1040, lt - 12.6 * BB, 1.4);
}

// ───────── segments ─────────
const PREV = { S1: 'G1', S2: 'G2', S3: 'G3', S4: 'G4', S5: 'G5', S6: 'G6', RESULT: 'BOSS' };
function beatBob(s, t) { const k = s.beatT.findLastIndex(b => b <= t); if (k < 0) return 0; const u = (t - s.beatT[k]) / .18; return u < 1 ? Math.sin(u * Math.PI) : 0; }
function stageSeg(g, s, lt, t) {
  const prevId = PREV[s.id], pv = S[prevId], ok = pv.ok, out = s.id === 'RESULT' ? .3 : .3;
  const u = 1 - eo(clamp(lt / out));
  const st = { lives: s.lose ? s.lives + 1 : s.lives, stage: lt > .9 * (s.t1 - s.t0) / 2 ? s.stage : s.stage - 1, bob: beatBob(s, t), dark: s.dark, screen: lastFrame(prevId), face: ok ? 'happy' : 'shock', pose: ok ? (s.win ? 'cheer' : 'idle') : 'facepalm' };
  if (s.lose && lt > .35) { st.crack = [s.lives, clamp((lt - .35) / .9)]; if (lt > 1.25) st.lives = s.lives; }
  if (s.dark) { st.face = 'worry'; st.pose = 'idle'; st.blink = .55 + .45 * Math.sign(Math.sin(t * 9)); st.look = Math.sin(t * 2); }
  g.save(); cam(g, u); drawHome(g, t, st); g.restore();
  stamp(g, ok, 540, 980, lt - out + .05, 1.25);
  if (s.win) confetti(g, t, s.t0);
}
function confetti(g, t, t0) { const r = mulberry(5); for (let i = 0; i < 90; i++) { const x = r() * 1080, sp = 300 + r() * 500, y = (t - t0) * sp - 100 - r() * 400, a = t * (2 + r() * 4); if (y < -40 || y > 1960) continue; g.save(); g.translate(x + Math.sin(t * 3 + i) * 30, y); g.rotate(a); g.fillStyle = [H.red, H.gold, H.cyan, H.ok, '#fff'][i % 5]; g.fillRect(-12, -6, 24, 12); g.restore(); } }
function speedSeg(g, s, lt, t) {
  const d = s.t1 - s.t0;
  drawHome(g, t, { lives: 2, stage: 4, fast: true, bob: beatBob(s, t), face: 'shock', pose: 'shock', screen: lastFrame('G3') });
  // speed lines + the banner flying across
  g.save(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; const r = mulberry(Math.floor(t * 24)); for (let i = 0; i < 26; i++) { const y = r() * 1920, x = r() * 1080; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 300, y); g.stroke(); } g.restore();
  const u = lt / d, x = u < .25 ? lerp(1500, 540, eo(u / .25)) : u < .8 ? 540 - (u - .25) * 60 : lerp(507, -600, ei((u - .8) / .2));
  g.save(); g.translate(x, 900); g.rotate(-.08); g.transform(1, 0, -.15, 1, 0, 0);
  K.s = 1; part(rrect(-480, -150, 960, 240, 40), H.red, H.redD, { sh: 14, lw: 12 });
  outlined(g, 'SPEED UP!', 0, 50, { font: '170px Titan', lw: 22, fill: '#fff', shadow: H.ink, sd: [8, 12] });
  g.restore();
}
function bossinSeg(g, s, lt, t) {
  const d = s.t1 - s.t0;
  drawHome(g, t, { lives: 1, stage: 8, dark: true, face: 'shock', pose: 'shock', blink: .55 + .45 * Math.sign(Math.sin(t * 9)), screenFx: x => { x.fillStyle = '#150208'; x.fillRect(SCR.x, SCR.y, SCR.w, SCR.h); const a = clamp(lt / .4); for (const sx of [-1, 1]) { x.fillStyle = `rgba(255,224,138,${a})`; x.fillRect(SCX + sx * 110 - 40, SCY - 60, 80, 80); } x.fillStyle = `rgba(255,106,42,${a})`; for (let i = 0; i < 6; i++) x.fillRect(SCX - 170 + i * 60, SCY + 90, 34, 34); } });
  const k = lt < .12 ? lerp(1.9, .95, eo(lt / .12)) : 1;
  g.save(); g.translate(540, 330); g.scale(k, k); g.rotate(-.05); outlined(g, 'BOSS!', 0, 60, { font: '200px Titan', lw: 24, fill: H.gold, shadow: H.red, sd: [8, 14] }); g.restore();
}
// push into the phone screen at the start of each game (0.25 s), drawing the live game frame inside it
function pushIn(g, s, lt, t, st) {
  const u = eio(clamp(lt / .25));
  renderGame(gx, s, lt);
  g.save(); cam(g, u); drawHome(g, t, { ...st, screen: gC }); g.restore();
}
const HOME_BEFORE = { G2: { lives: 3, stage: 2 }, G3: { lives: 3, stage: 3 }, G4: { lives: 2, stage: 5, fast: true }, G5: { lives: 2, stage: 6 }, G6: { lives: 2, stage: 7 }, BOSS: { lives: 1, stage: 8, dark: true } };

// ───────── END: the high-score table is the claims, then the logo ─────────
const [eC, ex] = canvas(108, 192);
function endCard(g, lt, t) {
  ex.fillStyle = '#05031a'; ex.fillRect(0, 0, 108, 192);
  for (let i = 0; i < 40; i++) { const x = hash(i) * 108 | 0, y = hash(i + 50) * 192 | 0; if ((Math.floor(t * 4) + i) % 5) { ex.fillStyle = '#3a2f7a'; ex.fillRect(x, y, 1, 1); } }
  const rows = [['12', 'WORLDS', '#27d7ff'], ['2', 'BOSS FIGHTS', '#ff5a2a'], ['40+', 'SKINS', '#ffd23f'], ['0', 'ADS', '#3dff9a']];
  pglyph(ex, 'HIGH SCORES', (108 - pw('HIGH SCORES', 1)) / 2, 22, 1, '#ffffff');
  ex.fillStyle = '#ff3355'; ex.fillRect(14, 31, 80, 1);
  rows.forEach(([n, l, c], i) => {
    const t0 = .25 + i * .375; if (lt < t0) return; const chars = Math.floor((lt - t0) * 40);
    const s = (n + ' ' + l).slice(0, chars); pglyph(ex, String(i + 1) + '.', 6, 40 + i * 12, 1, '#7a70b0'); pglyph(ex, s, 20, 40 + i * 12, 1, c);
  });
  // logo slam
  const L0 = 2.0;
  if (lt > L0) {
    const u = lt - L0, k = u < .1 ? 3 : 2;
    const w = pw('FLIPNOVA', k), x = Math.round((108 - w) / 2), y = 104;
    pglyph(ex, 'FLIPNOVA', x + 1, y + 1, k, '#20060a'); pglyph(ex, 'FLIPNOVA', x, y, k, u < .06 ? '#ffffff' : '#ff3355');
    // Flippo bounces on the logo
    const fy = y - 14 - Math.abs(Math.sin(u * 6)) * 6 | 0; for (const [sx, sy, c] of SKINPX) { ex.fillStyle = c; ex.fillRect(48 + sx - 4, fy + sy - 6, 1, 1); }
  }
  if (lt > L0 + .5) { const bw = pw('PLAY FREE', 1) + 10; ex.fillStyle = '#ffd23f'; ex.fillRect((108 - bw) / 2 - 1, 133, bw + 2, 13); ex.fillStyle = '#ff3355'; ex.fillRect((108 - bw) / 2, 134, bw, 11); pglyph(ex, 'PLAY FREE', (108 - pw('PLAY FREE', 1)) / 2, 136, 1, '#ffffff'); }
  if (lt > L0 + .9) { pglyph(ex, 'WEB + ANDROID', (108 - pw('WEB + ANDROID', 1)) / 2, 152, 1, '#ffffff'); pglyph(ex, 'NO ADS', (108 - pw('NO ADS', 1)) / 2, 161, 1, '#3dff9a'); }
  g.imageSmoothingEnabled = false; g.drawImage(eC, 0, 0, 108, 192, 0, 0, 1080, 1920); g.imageSmoothingEnabled = true;
}
import DATA from './pixels.js';
const SKINPX = DATA.skins.find(s => s.id === 'flippo').px;

export function renderFilm(g, t) {
  K.g0 = g; setCtx(g);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920);
  const s = find(t), lt = t - s.t0;
  if (s.kind === 'game') {
    if (s.id !== 'G1' && lt < .25) pushIn(g, s, lt, t, HOME_BEFORE[s.id]);
    else if (s.id === 'G3' && lt > 2.5 && lt < 3.75) {   // instant replay of the bonk: half speed, letterboxed
      const rl = 1.55 + (lt - 2.5) * .45;
      renderGame(gx, s, rl, { bare: true });
      g.drawImage(gC, -60, -90, 1200, 2133);
      g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 260); g.fillRect(0, 1660, 1080, 260);
      g.fillStyle = '#d63420'; g.fillRect(760, 300, 260, 84); g.fillStyle = '#f3ecdc'; g.font = '54px Arch'; g.textAlign = 'center'; g.fillText('REPLAY', 890, 360);
      g.fillStyle = '#f3ecdc'; g.font = '72px Arch'; g.fillText('too late...', 540, 1790);
    }
    else { renderGame(g, s, lt); if (!s.ok && s.id !== 'BOSS') { const ft = s.id === 'G3' ? 2.25 : 1.5; stamp(g, false, 540, 1040, lt - ft, 1.3); } else if (s.id !== 'BOSS') stamp(g, true, 540, 1040, lt - (s.t1 - s.t0 - .7), 1.3); }
  }
  else if (s.kind === 'stage') stageSeg(g, s, lt, t);
  else if (s.kind === 'speed') speedSeg(g, s, lt, t);
  else if (s.kind === 'bossin') bossinSeg(g, s, lt, t);
  else if (s.kind === 'end') {
    if (lt < .3) { const u = eio(lt / .3); endCard(gx, lt, t); g.save(); cam(g, u); drawHome(g, t, { lives: 1, stage: 8, face: 'happy', pose: 'cheer', screen: gC }); g.restore(); }
    else endCard(g, lt, t);
  }
}
// sound events: what happens when (read by mix.py through window.EV)
export function events() {
  const E = [], add = (t, n, v = 0) => E.push({ t: +t.toFixed(3), n, v });
  for (const s of SEGS) {
    if (s.kind === 'game') { s.beatT.forEach((b, i) => add(b, s.id === 'BOSS' ? 'tickb' : 'tick', i)); add(s.t0, 'slam'); add(s.t0, 'fuse', s.t1 - s.t0); add(s.t0, 'med_' + s.med); }
    if (s.kind === 'stage') { s.beatT.forEach(b => add(b, 'tick_home')); add(s.t0, 'whoosh_out'); add(s.t0 + .25, PREV[s.id] && S[PREV[s.id]].ok ? 'ok' : 'bad'); if (s.lose) add(s.t0 + .35, 'crack'); if (s.dark) add(s.t0, 'lights_off'); if (s.win) add(s.t0, 'cheer'); }
    if (s.kind === 'speed') add(s.t0, 'speedup');
    if (s.kind === 'bossin') add(s.t0, 'boss');
  }
  // flips
  const fl = { G1: [1.25], G2: [1.5], G3: [1.8], G4: [.86], G5: [.64, 1.29], G6: [.86] };
  for (const [id, ts] of Object.entries(fl)) for (const f of ts) add(S[id].t0 + f, 'flip');
  [1, 3, 5, 7, 9].forEach(b => { add(S.BOSS.t0 + b * .375 - .08, 'flip'); add(S.BOSS.t0 + (b - 1) * .375, 'fire'); });
  add(S.G2.t0 + 2.3, 'yay'); add(S.G3.t0 + 1.95, 'bonk'); add(S.G4.t0 + 1.05, 'gem'); add(S.G6.t0 + 1.06, 'crush');
  add(S.BOSS.t0 + 11.5 * .375, 'dash'); add(S.BOSS.t0 + 12 * .375, 'hit'); add(S.BOSS.t0 + 12.6 * .375, 'ok');
  add(S.END.t0 + .25, 'type'); add(S.END.t0 + .625, 'type'); add(S.END.t0 + 1.0, 'type'); add(S.END.t0 + 1.375, 'type');
  add(S.END.t0 + 2.0, 'logo'); add(S.END.t0 + 2.5, 'coin'); add(S.END.t0 + 2.9, 'ui');
  return E.sort((a, b) => a.t - b.t);
}
