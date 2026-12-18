// MIZAN motion-graphics ad (v3): kinetic type, clay transitions and a logo build, cut around REAL gameplay filmed
// close on the action (`node mizan/adtakes.mjs` first, and `node mizan/heroes.mjs` for the wrestler renders).
// Every frame is rendered by render(t) in a page and screenshotted, so the animation is exact at any fps.
// Shots are picked from the game's own sound-event log plus the take's measured on-screen motion: each window is the
// one with the most real hits and no still stretch, and the freeze-frames land on a real hit. Sound: the takes' own game audio plus the game's SFX on the motion beats. No music,
// no generated imagery. Rules followed: .claude/skills/scenario-game-ua-ads (game frames from frame 0, readable at
// phone size, no dead frames at cuts, -15 LUFS) and review-game-trailer (frame-by-frame audit at every cut).
//   node mizan/ad.mjs [--fps 30] [--vertical 1] [--stills 0.6,8.2]   (stills: single frames only, to out/ad/stills/)
import path from 'path'; import fs from 'fs'; import { execFileSync, spawnSync } from 'child_process';
import { launch, arg, ROOT } from './lib.mjs';

const fps = +arg('fps', 30), W = 1280, H = 720;
const AD = path.join(ROOT, 'out/ad'), TAK = path.join(AD, 'takes'), FR = path.join(AD, 'frames');
const FONT = (f) => 'file://' + path.join(ROOT, 'node_modules/@fontsource', f);

// ------------------------------------------------------------------ timeline (seconds)
const GAMES = [['matrush', 'MAT RUSH', 'one mat too few', '#ffd34a'], ['meltdown', 'MELTDOWN', 'every step cracks the clay', '#ff6a2a'],
  ['gemrush', 'GEM RUSH', 'punch the gems loose', '#3dd6c8'], ['rollingpin', 'ROLLING PIN', 'jump it or get flattened', '#ffc43a'],
  ['deathmatch', 'DEATHMATCH', 'first to 5 knockouts', '#ff7ab8'], ['hotclay', 'HOT CLAY', "don't be holding it", '#ff4a3a'],
  ['paint', 'PAINT CLAY', 'cover the island in your colour', '#7ad14a'], ['ninjafight', 'NINJA FIGHT', 'beat the ninja chargers', '#6ab0ff']];
const GRID = [['meteor', 'METEOR SHOWER'], ['football', 'FOOTBALL'], ['ctf', 'CAPTURE THE FLAG'], ['koth', 'KING OF THE RING']];   // 4 more of the 27 (modeCatalog labels)
const WORLDS = [['elimination', 'CLAY MEADOW', '#5bbf4a'], ['koth', 'FROST PEAKS', '#9fd8ff'], ['ctf', 'SUN DUNES', '#e6c27a'], ['meteor', 'LAVA FORGE', '#ff6a2a'], ['football', 'CANDY CLAY', '#ff9ccf']];   // worlds.js labels; each take's map is in that world
const T = { cold: 0, logo: 2.6, roster: 4.4, mont: 7.0, per: 1.7 };
T.grid = T.mont + GAMES.length * T.per; T.vs = T.grid + 2.6; T.worlds = T.vs + 2.4; T.end = T.worlds + 2.8; T.total = T.end + 3.0;
const COLD_W = [['4 FRIENDS', 1.0], ['1 COUCH', 1.5], ['ZERO MERCY', 2.0]];

// ------------------------------------------------------------------ takes and shot picking (from the game's own sound log)
const TK = {};
for (const m of new Set(['elimination', ...GAMES.map((g) => g[0]), ...GRID.map((g) => g[0])])) {
  const j = path.join(TAK, m + '.json');
  if (!fs.existsSync(j)) throw new Error(`missing take ${m}: run node mizan/adtakes.mjs first`);
  TK[m] = JSON.parse(fs.readFileSync(j, 'utf8'));
}
// how much a sound event says "something happened on screen"
const WT = { punch_hit_heavy: 3, explosion: 3, knockout: 3, eliminated: 2.5, fall_off: 2, balloon_pop: 2, punch_hit: 2, stamp: 2, splat: 1.5, land_heavy: 1.5,
  crate_break: 1.5, body_impact: 1.5, throw: 0.8, crate_hit: 0.8, pop: 1, gem: 0.6, bell: 0.6, bomb_bounce: 0.5 };
const FL = 0.42;   // freeze length
const FZE = new Set(['punch_hit_heavy', 'punch_hit', 'explosion', 'knockout', 'balloon_pop', 'stamp']);   // hits worth a freeze-frame
// on-screen motion per frame: mean luma change between frames at 96x54, from the take's own jpgs (cached next to the take)
for (const [m, tk] of Object.entries(TK)) {
  const mf = path.join(TAK, m + '.motion.json'), fresh = fs.existsSync(mf) && fs.statSync(mf).mtimeMs > fs.statSync(path.join(TAK, m + '.json')).mtimeMs;   // a re-filmed take has the same length
  let mo = fresh ? JSON.parse(fs.readFileSync(mf, 'utf8')) : null;
  if (!mo || mo.length !== tk.n) {
    const raw = execFileSync('ffmpeg', ['-loglevel', 'error', '-framerate', String(tk.fps), '-i', path.join(TAK, m, 'f%05d.jpg'), '-vf', 'scale=96:54,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 28 });
    const N = 96 * 54; mo = [0];
    for (let i = 1; i < tk.n; i++) { let a = 0; for (let k = 0; k < N; k++) a += Math.abs(raw[i * N + k] - raw[(i - 1) * N + k]); mo.push(+(a / N).toFixed(2)); }
    fs.writeFileSync(mf, JSON.stringify(mo));
  }
  tk.motion = mo.map((v) => Math.min(v, 25));   // a camera cut is one huge spike; cap it
}
// motion score: the window's mean motion plus its stillest third of a second, so a shot with a dead stretch loses
const moScore = (tk, a, b) => { const f0 = Math.ceil(a * tk.fps), f1 = Math.min(tk.n - 1, Math.floor(b * tk.fps)), win = Math.round(tk.fps / 3); let sum = 0, lo = 1e9;
  for (let f = f0; f <= f1; f++) sum += tk.motion[f];
  for (let f = f0; f + win <= f1 + 1; f += 2) { let w = 0; for (let k = 0; k < win; k++) w += tk.motion[f + k]; lo = Math.min(lo, w / win); }
  return 0.5 * sum / Math.max(1, f1 - f0 + 1) + 0.7 * (lo === 1e9 ? 0 : lo); };
const evScore = (tk, a, b) => tk.events.reduce((s, [t, ev, vol]) => s + (t >= a && t <= b ? (WT[ev] || 0) * Math.min(1.5, Math.max(0.3, vol)) : 0), 0);
const clear = (tk, s, len, taken, range, cutsOk) => s >= range[0] && s + len <= Math.min(range[1], tk.n / tk.fps - 0.04) && !taken.some(([a, b]) => s < b && s + len > a)
  && (cutsOk || !tk.cuts.some((c) => c / tk.fps > s + 0.01 && c / tk.fps < s + len));   // no camera cut inside the shot
// best window of `len` s; with `at`, a freeze-worthy hit lands exactly `at` s in (whenever the take has one in a clean window)
const pick = (mode, len, { at = null, taken = [], range = [0, 1e9], cutsOk = false } = {}) => {
  const tk = TK[mode]; let best = null;
  const tryS = (s, fz) => { if (!clear(tk, s, len, taken, range, cutsOk)) return; const sc = evScore(tk, s + 0.15, s + len - 0.15) + moScore(tk, s, s + len); if (!best || sc > best.score + 1e-9) best = { start: +s.toFixed(3), score: +sc.toFixed(2), fz }; };
  if (at != null) {   // `at` is a time into the shot, or a [lo, hi] range of them
    const [lo, hi] = Array.isArray(at) ? at : [at, at];
    for (const [t, ev] of tk.events) if (FZE.has(ev)) for (let o = lo; o <= hi + 1e-6; o += 1 / tk.fps) { const s = Math.round((t - o) * tk.fps) / tk.fps; tryS(s, { at: +(t - s).toFixed(3), ev }); }
  }
  if (!best) for (let f = 0; f * 1 / tk.fps + len <= tk.n / tk.fps; f++) tryS(f / tk.fps, null);
  if (!best && !cutsOk && (taken.length || range[1] < 1e9)) return pick(mode, len, { at, taken, range, cutsOk: true });   // a camera cut beats repeating footage
  if (!best && (taken.length || range[1] < 1e9)) { console.warn(`take ${mode}: no ${len} s window apart from the others, reusing footage`); return pick(mode, len, { at }); }
  if (!best) throw new Error(`no clean ${len} s window in take ${mode}`);
  return { mode, len, ...best };
};
const SH = {};
// cold open: the main arena (Elimination) when its take has a real hit to freeze on in a cut-free window; otherwise the
// montage take with the best one (a wide shot of an empty ring is no first second). The grid takes stay out: their
// windows are already split between the grid and the world strips.
const coldOf = (m) => pick(m, T.logo + 0.3, { at: [0.4, 0.8] });
SH.cold = coldOf('elimination');
if (!SH.cold.fz) SH.cold = GAMES.map(([k]) => coldOf(k)).filter((c) => c.fz).sort((a, b) => b.score - a.score)[0] || SH.cold;
const notCold = (k) => (SH.cold.mode === k ? [[SH.cold.start, SH.cold.start + SH.cold.len]] : []);   // its montage shot is other footage
const mont = GAMES.map(([k]) => [k, pick(k, T.per + 0.1, { at: 0.75, taken: notCold(k) }), pick(k, T.per + 0.1, { taken: notCold(k) })]);
// freeze only the 4 strongest montage beats; the others take their busiest window
const fzKeys = mont.filter(([, a]) => a.fz).sort((x, y) => y[1].score - x[1].score).slice(0, 4).map(([k]) => k);
mont.forEach(([k, a, b]) => (SH[k] = fzKeys.includes(k) ? a : { ...b, fz: null }));
// the grid takes also give 4 of the 5 world strips: each grid window ends early enough to leave a full strip's worth of the take after it, so no footage repeats
GRID.forEach(([m]) => (SH['g_' + m] = pick(m, T.vs - T.grid, { range: [0, TK[m].n / TK[m].fps - 0.04 - (T.end - T.worlds)] })));
WORLDS.forEach(([m], i) => { const prev = Object.values(SH).filter((s) => s.mode === m).map((s) => [s.start, s.start + s.len]); SH['w' + i] = pick(m, T.end - T.worlds, { taken: prev }); });
fs.writeFileSync(path.join(AD, 'shots.json'), JSON.stringify(SH, null, 1));
console.log('shots:', Object.entries(SH).map(([k, s]) => `${k}=${s.mode}@${s.start}(${s.score}${s.fz ? ' freeze ' + s.fz.ev : ''})`).join(' '));
const FZ = Object.fromEntries(Object.entries(SH).filter(([, s]) => s.fz).map(([k, s]) => [k, s.fz.at]));

// in-game renders (mizan/heroes.mjs): punchN = yaw -0.9, punchNb = yaw +0.7, N frames into a real punch. Poses picked so every wrestler shows the face, not the back.
const ROSTER = [['titan', 'TITAN', '#e8473a', 'stance'], ['relampago', 'EL RELÁMPAGO', '#3d8bff', 'stance'], ['doble', 'DOBLE', '#8a5cd6', 'punch5b'], ['sonrisa', 'SONRISA', '#ffc22e', 'stance'], ['casco', 'CASCO', '#f07a2a', 'punch5']];
// transitions [boundary, type, colour]: each covers the frame for only a few frames; footage is already under the reveal
const MT = ['circle', 'goo', 'splat', 'whip'];
const TR = [[T.logo, 'splat', '#3a2418'], [T.mont, 'goo', '#3a2418'], [T.grid, 'whip'], [T.vs, 'splat', '#ffd34a'], [T.worlds, 'whip'], [T.end, 'splat', '#e8473a'],
  ...GAMES.map((g, i) => [T.mont + i * T.per, MT[i % 4], '#3a2418']).filter((x, i) => i > 0 && x[1] !== 'circle')];
// full-frame camera punches only on the three biggest slams (video-shotcraft: <= ~3 per film); freezes punch the frame, not the camera
const HITS = [T.cold + COLD_W[2][1], T.vs + 0.7, T.end + 0.05];

const page_html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:L;src:url(${FONT('lilita-one/files/lilita-one-latin-400-normal.woff2')})}
@font-face{font-family:N;font-weight:900;src:url(${FONT('nunito/files/nunito-latin-900-normal.woff2')})}
*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#fff4df;font-family:L}
.abs{position:absolute;left:0;top:0;will-change:transform}
.frame{position:absolute;border:7px solid #3a2418;border-radius:34px 28px 38px 30px;overflow:hidden;box-shadow:12px 14px 0 #3a2418;background:#3a2418}
.frame img{width:100%;height:100%;object-fit:cover;display:block}
.word{position:absolute;left:50%;top:50%;font-size:150px;color:#fff4df;-webkit-text-stroke:0;text-shadow:0 9px 0 #3a2418,0 18px 30px rgba(0,0,0,.25);white-space:nowrap;line-height:1;z-index:5}
.pill{position:absolute;font-family:N;font-weight:900;color:#fff4df;background:#3a2418;padding:8px 26px 12px;border-radius:40px;font-size:30px;white-space:nowrap}
.strip{position:absolute;overflow:hidden;border:7px solid #3a2418;background:#3a2418}
.strip img{position:absolute;height:100%;left:50%;top:0}
.blob{position:absolute;border-radius:50%}
.ch{display:inline-block}
</style></head><body><div id="stage" class="abs" style="width:${W}px;height:${H}px;transform-origin:50% 50%"></div>
<svg id="tr" class="abs" width="${W}" height="${H}" style="pointer-events:none"><defs>
 <filter id="goo"><feGaussianBlur in="SourceGraphic" stdDeviation="16"/><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 34 -14"/></filter>
 <filter id="mb" x="-20%" width="140%"><feGaussianBlur id="mbb" stdDeviation="0 0"/></filter>
 <filter id="grain"><feTurbulence id="gt" type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="1"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .9 0"/></filter>
 <mask id="hole"><rect width="${W}" height="${H}" fill="#fff"/><circle id="holec" cx="${W/2}" cy="${H/2}" r="0" fill="#000"/></mask></defs>
 <g id="gooS" filter="url(#goo)" transform="translate(16 18)" opacity=".35"></g><g id="gooG" filter="url(#goo)"></g>
 <g id="spl" mask="url(#hole)"></g><g id="lines"></g></svg>
<svg class="abs" width="${W}" height="${H}" style="pointer-events:none;mix-blend-mode:overlay;opacity:.22"><rect width="100%" height="100%" filter="url(#grain)"/></svg></body></html>`;
fs.mkdirSync(AD, { recursive: true }); fs.writeFileSync(path.join(AD, 'ad.html'), page_html);

const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto('file://' + path.join(AD, 'ad.html'));
await page.evaluate(() => document.fonts.ready);
await page.evaluate(([SH, TAK, TKfps, GAMES, GRID, WORLDS, T, COLD_W, TR, HITS, MT, FZ, FL, ROSTER, HD]) => {
  const S = document.getElementById('stage'), $ = (h) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; S.append(e); return e; };
  const cl = (x) => Math.max(0, Math.min(1, x)), back = (x, s = 2.2) => { x = cl(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };
  const cub = (x) => 1 - (1 - cl(x)) ** 3;
  // a shot's frame at shot-time t (clamped to its take)
  const img = (id, t) => { const s = SH[id], f = TKfps[s.mode]; const k = Math.min(f.n - 1, Math.max(0, Math.round((s.start + t) * f.fps))); return `file://${TAK}/${s.mode}/f${String(k).padStart(5, '0')}.jpg`; };
  // persistent layers
  const bg = $(`<div class="abs" style="width:1280px;height:720px"></div>`);
  const rays = $(`<svg class="abs" width="1280" height="720" viewBox="-640 -360 1280 720" style="opacity:0">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0 L${Math.cos(i / 8 * Math.PI) * 1500} ${Math.sin(i / 8 * Math.PI) * 1500} L${Math.cos((i + 0.5) / 8 * Math.PI) * 1500} ${Math.sin((i + 0.5) / 8 * Math.PI) * 1500}Z" fill="#ffffff" opacity=".06"/>`).join('')}</svg>`);
  const COL = ['#e8473a', '#3d8bff', '#4ad15a', '#ffc22e'];
  const blobs = COL.map((c) => $(`<div class="blob" style="background:${c};box-shadow:inset -18px -22px 0 rgba(0,0,0,.14),inset 14px 14px 0 rgba(255,255,255,.18)"></div>`));
  const wipe = $(`<div class="blob" style="opacity:0"></div>`);
  const full = $(`<div class="abs" style="width:1280px;height:720px;opacity:0;overflow:hidden"><img style="width:100%;height:100%;object-fit:cover;display:block"></div>`);   // full-frame footage
  const frames = [0, 1, 2, 3].map(() => $(`<div class="frame" style="opacity:0"><img></div>`));
  const glabels = GRID.map(([, nm]) => $(`<div class="pill" style="z-index:4;opacity:0;font-family:L;font-weight:400;font-size:24px;background:#fff4df;color:#3a2418;border:4px solid #3a2418;padding:4px 16px 7px">${nm}</div>`));
  const strips = WORLDS.map(() => $(`<div class="strip" style="z-index:1;opacity:0;width:290px;height:820px"><img></div>`));
  const wlabels = WORLDS.map(([, nm, c]) => $(`<div class="pill" style="z-index:4;opacity:0;font-family:L;font-weight:400;font-size:25px;background:${c};color:#3a2418;border:5px solid #3a2418;padding:4px 14px 7px">${nm}</div>`));
  const words = [0, 1, 2].map(() => $(`<div class="word" style="opacity:0"></div>`));
  const logo = $(`<div class="abs" style="width:1280px;text-align:center;opacity:0"></div>`);
  const L1 = 'PROJECT', L2 = 'MAYHEM', C1 = ['#ffc22e', '#ff7a3d', '#ffc22e'], C2 = ['#e8473a', '#3d8bff', '#4ad15a', '#ffc22e', '#e8473a', '#3d8bff'];
  logo.innerHTML = `<div style="font-size:120px;line-height:.95">${[...L1].map((c, i) => `<span class="ch" style="color:${C1[i % 3]};text-shadow:0 8px 0 #3a2418">${c}</span>`).join('')}</div>`
    + `<div style="font-size:150px;line-height:.95">${[...L2].map((c, i) => `<span class="ch" style="color:${C2[i]};text-shadow:0 9px 0 #3a2418">${c}</span>`).join('')}</div>`;
  const chs = [...logo.querySelectorAll('.ch')];
  const pill = $(`<div class="pill" style="opacity:0;z-index:4"></div>`), pill2 = $(`<div class="pill" style="opacity:0;font-size:22px;padding:6px 18px 9px"></div>`);
  const num = $(`<div class="word" style="opacity:0;font-size:46px"></div>`);
  const hero = (n) => `file://${HD}/${n}.png`;
  const panels = ROSTER.map(([k, nm, col]) => $(`<div class="abs" style="z-index:1;opacity:0;width:300px;height:800px;background:${col};transform-origin:50% 100%;box-shadow:inset 0 0 0 7px #3a2418;background-image:radial-gradient(rgba(58,36,24,.16) 23%, transparent 25%);background-size:20px 20px"></div>`));
  const heroes = Array.from({ length: 5 }, () => $(`<img class="abs" style="z-index:2;opacity:0;width:330px;height:440px;filter:drop-shadow(10px 12px 0 rgba(58,36,24,.55))">`));
  const plates = ROSTER.map(([k, nm]) => $(`<div class="pill" style="z-index:4;opacity:0;font-family:L;font-weight:400;font-size:26px;background:#fff4df;color:#3a2418;border:5px solid #3a2418">${nm}</div>`));
  const bolt = $(`<svg class="abs" width="1280" height="720" style="z-index:3;opacity:0"><polygon points="700,-20 560,330 690,330 540,740 600,740 790,300 650,300 770,-20" fill="#ffd34a" stroke="#3a2418" stroke-width="10" stroke-linejoin="round"/></svg>`);
  const pow = $(`<div class="abs" style="z-index:7;opacity:0;width:300px;height:220px"><svg width="300" height="220" viewBox="-150 -110 300 220" style="position:absolute;left:0;top:0"><polygon fill="#ffd34a" stroke="#3a2418" stroke-width="8" stroke-linejoin="round" points="${Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2, r = i % 2 ? 62 : 108 + (i % 4) * 8; return `${Math.cos(a) * r * 1.3},${Math.sin(a) * r * 0.9}`; }).join(' ')}"/></svg><div class="powt" style="position:absolute;left:0;right:0;top:62px;text-align:center;font-size:84px;color:#e8473a;text-shadow:0 6px 0 #3a2418;line-height:1"></div></div>`);
  const flash = $(`<div class="abs" style="z-index:8;opacity:0;width:1280px;height:720px;background:#fff"></div>`);
  // clay chunks: deterministic bursts (position = f(t) only), drawn in one svg
  const chunkSvg = $(`<svg class="abs" width="1280" height="720" style="z-index:6"></svg>`), CH = Array.from({ length: 90 }, () => { const e = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse'); e.setAttribute('stroke', '#3a2418'); e.setAttribute('stroke-width', 4); chunkSvg.append(e); return e; });
  const rr = (i) => { const x = Math.sin(i * 91.7 + 13.3) * 43758.5453; return x - Math.floor(x); };
  const bursts = (t, list) => { let n = 0; CH.forEach((e) => e.setAttribute('rx', 0));
    for (const [t0, x, y, cols, pow2 = 1] of list) { const d = t - t0; if (d < 0 || d > 1.1) continue;
      for (let i = 0; i < 30 && n < CH.length; i++, n++) { const e = CH[n], a = rr(i + t0 * 7) * Math.PI * 2, v = (380 + rr(i + 3 + t0) * 700) * pow2, r = (10 + rr(i + 9) * 16) * (1 - d * 0.6);
        e.setAttribute('cx', x + Math.cos(a) * v * d); e.setAttribute('cy', y + Math.sin(a) * v * d * 0.8 + 900 * d * d); e.setAttribute('rx', Math.max(0, r)); e.setAttribute('ry', Math.max(0, r * 0.75));
        e.setAttribute('fill', cols[i % cols.length]); e.setAttribute('transform', `rotate(${a * 57 + d * 300} ${x + Math.cos(a) * v * d} ${y + Math.sin(a) * v * d * 0.8 + 900 * d * d})`); } } };
  // freeze-frame: [time into the take to show, freeze progress u or -1]
  const fz = (id, d) => { const df = FZ[id]; if (df == null || d < df) return [d, -1]; if (d < df + FL) return [df, (d - df) / FL]; return [d - FL, -1]; };
  const POWS = ['BAM!', 'POW!', 'WHAM!', 'BONK!', 'SPLAT!', 'THWACK!'];
  const freezeFx = (u, k, x, y, side = 1) => { if (u < 0) return 1; flash.style.opacity = u < 0.08 ? 0.85 * (1 - u / 0.08) : 0;
    pow.querySelector('.powt').textContent = POWS[k % POWS.length]; pow.style.left = x - 150 + 'px'; pow.style.top = y - 110 + 'px'; pow.style.opacity = 1;
    pow.style.transform = `rotate(${side * -8 + Math.sin(u * 40) * 2}deg) scale(${back(u / 0.25, 3) * (1 + 0.04 * Math.sin(u * 50))})`; return 1 + 0.08 * back(u / 0.3, 2); };
  const frozenLook = (im, u) => { im.style.filter = u >= 0 ? `saturate(1.5) contrast(1.15)${u < 0.1 ? ' brightness(1.6)' : ''}` : ''; };
  const hideAll = () => { [...panels, ...heroes, ...plates, ...glabels, ...strips, ...wlabels, bolt, pow, flash, full].forEach((e) => { e.style.opacity = 0; e.style.transform = ''; e.style.filter = e.tagName === 'IMG' ? 'drop-shadow(10px 12px 0 rgba(58,36,24,.55))' : ''; });
    logo.style.filter = ''; bg.style.backgroundImage = ''; [rays, wipe, logo, pill, pill2, num, ...frames, ...words].forEach((e) => { e.style.opacity = 0; e.style.transform = ''; }); blobs.forEach((b) => (b.style.opacity = 0)); full.firstElementChild.style.filter = ''; };
  const setFrame = (f, src, x, y, w, h, rot = 0, sc = 1, op = 1) => { f.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${op};transform:rotate(${rot}deg) scale(${sc})`; const im = f.firstElementChild; if (im.getAttribute('src') !== src) im.setAttribute('src', src); };
  const setSrc = (im, src) => { if (im.getAttribute('src') !== src) im.setAttribute('src', src); };
  const setWord = (e, txt, x, y, sc, rot, op, col = '#fff4df', size) => { if (e.textContent !== txt) e.textContent = txt; e.style.color = col; if (size) e.style.fontSize = size + 'px'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = op; e.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`; };
  const blob = (b, x, y, r, t0, t) => { const k = back((t - t0) / 0.35, 2.6); b.style.cssText += `;opacity:${t >= t0 ? 1 : 0};left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;transform:scale(${k})`; };

  // ---------------- transitions: each one covers the frame at its boundary b for a few frames, so the scene can cut under it
  const NS = 'http://www.w3.org/2000/svg', mk = (tag, par, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); par.append(e); return e; };
  const gG = document.getElementById('gooG'), gS = document.getElementById('gooS'), spl = document.getElementById('spl'), holec = document.getElementById('holec'), lines = document.getElementById('lines');
  const ROWS = 9, gooEls = [gG, gS].map((g) => ({ rect: mk('rect', g, { y: -40, height: 800 }), c: Array.from({ length: ROWS * 2 }, () => mk('circle', g, {})) }));
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const splatD = (() => { let d = ''; const N = 22; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = i % 2 ? 62 + rnd(i) * 30 : 100 + rnd(i + 50) * 22, m = (i - 0.5) / N * Math.PI * 2;
    d += i === 0 ? `M${Math.cos(a) * r} ${Math.sin(a) * r}` : `Q${Math.cos(m) * (r + 26)} ${Math.sin(m) * (r + 26)} ${Math.cos(a) * r} ${Math.sin(a) * r}`; } return d + 'Z'; })();
  const splBody = mk('path', spl, { d: splatD }), drops = Array.from({ length: 7 }, (_, i) => mk('circle', spl, { r: 10 + rnd(i + 9) * 16 }));
  const streaks = Array.from({ length: 14 }, () => mk('rect', lines, { height: 6, rx: 3, fill: '#fff4df' }));
  const trans = (t, TR) => {
    gooEls.forEach((g) => { g.rect.setAttribute('width', 0); g.c.forEach((c) => c.setAttribute('r', 0)); }); spl.style.display = 'none'; streaks.forEach((e) => e.setAttribute('width', 0));
    let whipX = 0, blur = 0;
    for (const [b, type, col] of TR) {
      const d = t - b; if (d < -0.3 || d > 0.3) continue;
      if (type === 'goo') {               // a wall of melting clay rolls across; its tail follows fast, so the new shot shows within ~0.1 s
        const front = -350 + 1980 * cl((d + 0.24) / 0.24) ** 2, tail = d < 0 ? -400 : -350 + 1980 * cub(d / 0.26);   // front accelerates in, so the screen is fully covered for ~1 frame
        gooEls.forEach((g, gi) => { g.rect.setAttribute('x', tail); g.rect.setAttribute('width', Math.max(0, front - tail)); g.rect.setAttribute('fill', gi ? '#3a2418' : col);
          g.c.forEach((c, k) => { const row = k % ROWS, edge = k < ROWS ? front : tail, r = 70 + rnd(row + 3) * 70 + Math.sin(t * 9 + row) * 10;
            c.setAttribute('cx', edge + (k < ROWS ? 1 : -1) * (rnd(row + 17) * 90 - 20)); c.setAttribute('cy', -20 + row * 95); c.setAttribute('r', front - tail > 5 ? r : 0); c.setAttribute('fill', gi ? '#3a2418' : col); }); });
      } else if (type === 'splat') {      // an ink splat slams in, then the next scene punches a hole through it
        spl.style.display = ''; const k = d < 0 ? back((d + 0.12) / 0.12, 1.6) : 1, sc = 11 * k, rot = 20 * (1 - k) + d * 30;
        splBody.setAttribute('fill', col); splBody.setAttribute('transform', `translate(640 360) rotate(${rot}) scale(${sc})`);
        drops.forEach((c, i) => { const a = rnd(i + 30) * 6.28, r = 110 + rnd(i + 40) * 60; c.setAttribute('fill', col); c.setAttribute('cx', 640 + Math.cos(a) * r * sc * 0.5); c.setAttribute('cy', 360 + Math.sin(a) * r * sc * 0.5); c.setAttribute('transform', ''); });
        holec.setAttribute('r', d < 0 ? 0 : 900 * cub(d / 0.2));
        if (d > 0.2 || d < -0.12) spl.style.display = 'none';
      } else if (type === 'whip') {       // whip pan: the old scene flies out left blurred, the new one in from the right
        if (Math.abs(d) < 0.12) { whipX = d < 0 ? -1500 * (cl((d + 0.12) / 0.12) ** 3) : 1500 * (1 - cub(d / 0.12)); blur = 60 * (1 - Math.abs(d) / 0.12);
          streaks.forEach((e, i) => { e.setAttribute('x', ((rnd(i) * 1600 - t * 9000 * (1 + rnd(i + 5))) % 1700 + 1700) % 1700 - 300); e.setAttribute('y', 30 + i * 49); e.setAttribute('width', 200 + rnd(i + 2) * 300); e.setAttribute('opacity', 0.5 * (1 - Math.abs(d) / 0.12)); }); }
      }
    }
    return { whipX, blur };
  };
  const mbb = document.getElementById('mbb'), gt = document.getElementById('gt');
  let FB = [];   // clay-chunk bursts of the live scene
  window.render = async (t) => {
    hideAll(); FB = []; const shake = (amp, t0) => { const d = t - t0; return d > 0 && d < 0.3 ? amp * (1 - d / 0.3) * Math.sin(d * 90) : 0; };
    if (t < T.logo) {                                    // A: cold open, close on a real fight from frame 0; the words slam over it
      const d = t - T.cold, [ct, fu] = fz('cold', d), fs2 = freezeFx(fu, 0, 860, 230, 1);
      setSrc(full.firstElementChild, img('cold', ct)); full.style.opacity = 1;
      full.style.transform = `scale(${fs2}) rotate(${fu >= 0 ? Math.sin(fu * 60) * 0.6 : 0}deg)`;
      frozenLook(full.firstElementChild, fu); if (fu < 0 && d > COLD_W[0][1] - 0.05) full.firstElementChild.style.filter = 'brightness(.82)';   // keep the words readable
      if (FZ.cold != null) FB.push([T.cold + FZ.cold, 860, 230, ['#ffd34a', '#e8473a', '#fff4df']]);
      COLD_W.forEach(([w, at], i) => { const dw = t - at; if (dw < 0) return; const nxt = i < 2 ? t - COLD_W[i + 1][1] : -1;
        const sc = 2.4 - 1.4 * back(dw / 0.22, 2.6), fly = nxt > 0 ? cub(nxt / 0.2) : 0;
        setWord(words[i], w, 640 + shake(10, at), 520 - fly * 380 + shake(8, at), sc * (1 - fly * 0.4), (i % 2 ? 3 : -3) * (1 - fly), 1 - fly, i === 2 ? '#ffd34a' : '#fff4df', i === 2 ? 170 : 140); });
      if (t > COLD_W[2][1]) FB.push([COLD_W[2][1], 640, 520, ['#ffd34a', '#e8473a', '#3d8bff', '#4ad15a']]);
    } else if (t < T.roster) {                            // B: logo build, then a zoom-through into the roster
      const d = t - T.logo; bg.style.background = '#3a2418'; rays.style.opacity = 1; rays.style.transform = `rotate(${d * 12}deg) scale(1.2)`;
      logo.style.opacity = 1; logo.style.top = '150px';
      const zt = cl((d - (T.roster - T.logo - 0.25)) / 0.25), zk = zt ** 3;
      logo.style.transformOrigin = '50% 30%'; logo.style.transform = `scale(${1 + zk * 14})`; logo.style.filter = zk > 0.02 ? `blur(${zk * 18}px)` : '';
      rays.style.opacity = 1 - zt;
      chs.forEach((c, i) => { const k = (d - 0.05 - i * 0.05) / 0.3; c.style.transform = `translateY(${(1 - back(k, 3)) * -500}px) rotate(${(1 - cub(k)) * (i % 2 ? 30 : -30)}deg) scaleY(${1 + 0.25 * Math.sin(cl(k) * Math.PI)})`; c.style.opacity = k > 0 ? 1 : 0; });
      pill.textContent = 'CLAY WORLD · ARENA BRAWL'; pill.style.background = '#fff4df'; pill.style.color = '#3a2418'; pill.style.left = '440px'; pill.style.top = '520px';
      pill.style.opacity = cl((d - 0.85) / 0.1) * (1 - zt); pill.style.transform = `rotate(-2deg) scale(${back((d - 0.85) / 0.3)})`;
    } else if (t < T.mont) {                              // C: the roster, real in-game renders of the five wrestlers
      const d = t - T.roster; bg.style.background = '#3a2418'; rays.style.opacity = 0.7; rays.style.transform = `rotate(${d * 15}deg) scale(1.3)`;
      ROSTER.forEach(([k, nm, col, pose], i) => { const di = d - 0.05 - i * 0.1, u = back(di / 0.3, 1.6), x = i * 250;
        panels[i].style.opacity = di > 0 ? 1 : 0; panels[i].style.left = x + 'px'; panels[i].style.top = '-40px'; panels[i].style.transform = `skewX(-10deg) translateY(${(1 - u) * 800}px)`;
        const hu = back((di - 0.12) / 0.3, 2.6), bob = Math.sin(t * 4 + i) * 4; setSrc(heroes[i], hero(`${k}_${pose}`));
        heroes[i].style.opacity = di > 0.12 ? 1 : 0; heroes[i].style.left = x - 30 + 'px'; heroes[i].style.top = 175 + bob + 'px'; heroes[i].style.transform = `scale(${hu}) translateY(${(1 - cl(hu)) * 120}px)`;
        if (d > 1.7) { const sh = cl((d - 1.7 - i * 0.06) / 0.25); heroes[i].style.filter += ` brightness(${1 + 0.5 * Math.sin(sh * Math.PI)})`; }   // light sweep across the line-up
        plates[i].style.opacity = di > 0.3 ? 1 : 0; plates[i].style.left = x + 150 + 'px'; plates[i].style.top = '600px'; plates[i].style.transform = `translateX(-50%) rotate(${i % 2 ? 3 : -3}deg) scale(${back((di - 0.3) / 0.25)})`; });
      setWord(words[0], 'PICK YOUR WRESTLER', 640, 92 + shake(8, T.roster + 0.75), 2.2 - 1.2 * back((d - 0.75) / 0.25, 2), -2, d > 0.75 ? 1 : 0, '#ffd34a', 84);
      FB.push([T.roster + 0.75, 640, 92, ['#ffd34a', '#e8473a', '#3d8bff', '#fff4df']]);
    } else if (t < T.grid) {                              // D: montage, one mini game per beat, close on the fight
      const i = Math.floor((t - T.mont) / T.per), d = t - T.mont - i * T.per, [key, name, sub, col] = GAMES[i], prev = GAMES[i - 1];
      const circ = MT[i % 4] === 'circle';
      bg.style.background = circ ? (prev ? prev[3] : '#3a2418') : col;
      if (circ) { const r = 1700 * cub(d / 0.25); wipe.style.cssText += `;opacity:1;background:${col};left:${(i % 2 ? 1280 : 0) - r}px;top:${720 - r}px;width:${2 * r}px;height:${2 * r}px`; }
      bg.style.backgroundImage = 'radial-gradient(rgba(58,36,24,.13) 23%, transparent 25%)'; bg.style.backgroundSize = '22px 22px';   // comic halftone
      rays.style.opacity = 0.9; rays.style.transform = `translate(${i % 2 ? -440 : 440}px,0) rotate(${d * 25}deg) scale(1.1)`;
      const side = i % 2 ? -1 : 1, fx = side > 0 ? 50 : 1280 - 50 - 880, px = side > 0 ? fx + 640 : fx + 240;
      const [ct, fu] = fz(key, d), fs2 = freezeFx(fu, i + 1, px, 220, side);
      // on screen from the cut: a short settle instead of a slide from off-screen
      const ein = back(d / 0.25, 1.8);
      setFrame(frames[0], img(key, ct), fx + (1 - ein) * -side * 70 + (fu >= 0 ? Math.sin(fu * 70) * 6 : 0), 90, 880, 495, side * -2, (1.05 - 0.05 * ein) * fs2);
      frozenLook(frames[0].firstElementChild, fu);
      if (FZ[key] != null) FB.push([T.mont + i * T.per + FZ[key], px, 220, [col, '#fff4df', '#3a2418']]);
      const tx = side > 0 ? 1105 : 175;
      [...name.split(' ')].forEach((w, k) => { const dk = d - 0.2 - k * 0.1, mv = (i + k) % 3;     // slam / stretch / drop, varied per word
        const sc = mv === 0 ? 2 - back(dk / 0.22, 2.4) : 1, yo = mv === 2 ? (1 - back(dk / 0.26, 2.6)) * -260 : 0;
        setWord(words[k], w, tx + shake(6, T.mont + i * T.per + 0.2 + k * 0.1), 255 + k * 105 + yo, sc, side * 3, dk > 0 ? 1 : 0, '#fff4df', Math.min(108, Math.floor(290 / (w.length * 0.6))));
        if (mv === 1) words[k].style.transform += ` scaleY(${1 + 0.7 * (1 - back(dk / 0.26, 3))})`; });
      num.textContent = `0${i + 1}`; setWord(num, num.textContent, tx, 125, back((d - 0.12) / 0.25), -6, d > 0.12 ? 1 : 0, '#3a2418', 70);
      pill.textContent = sub; pill.style.left = (side > 0 ? fx + 30 : fx + 40) + 'px'; pill.style.top = '600px'; pill.style.opacity = d > 0.35 ? 1 : 0; pill.style.transform = `rotate(${side * 1.5}deg) scale(${back((d - 0.35) / 0.25)})`;
    } else if (t < T.vs) {                                // E: four more modes, all live, labelled + counter
      const d = t - T.grid; bg.style.background = '#3a2418';
      GRID.forEach(([m], j) => { const k2 = back((d - j * 0.08) / 0.3), x = 40 + (j % 2) * 620, y = 30 + (j >> 1) * 345;
        setFrame(frames[j], img('g_' + m, d), x, y, 580, 315, (j % 2 ? 1.5 : -1.5), k2, d > j * 0.08 ? 1 : 0);
        glabels[j].style.cssText += `;opacity:${d > 0.25 + j * 0.08 ? 1 : 0};left:${x + 22}px;top:${y + 16}px;transform:rotate(${j % 2 ? 2 : -2}deg) scale(${back((d - 0.25 - j * 0.08) / 0.25)})`; });
      const n = Math.min(27, Math.floor(27 * cub((d - 0.45) / 1.2)));
      setWord(words[0], `${n} GAME MODES`, 640, 360, back((d - 0.45) / 0.3) * (1 + (n === 27 ? 0.08 * Math.max(0, 1 - (d - 1.65) * 4) : 0)), -3, d > 0.45 ? 1 : 0, '#ffd34a', 96);
    } else if (t < T.worlds) {                            // F: VS clash, two real renders mid-punch
      const d = t - T.vs, ul = back(d / 0.3, 1.4), ur = back((d - 0.12) / 0.3, 1.4);
      bg.style.background = '#3a2418';
      panels[0].style.cssText += `;opacity:1;left:-120px;top:-40px;width:820px;height:800px;background-color:#e8473a;transform:skewX(-14deg) translateX(${(1 - ul) * -900}px)`;
      panels[1].style.cssText += `;opacity:${d > 0.12 ? 1 : 0};left:620px;top:-40px;width:820px;height:800px;background-color:#3d8bff;transform:skewX(-14deg) translateX(${(1 - ur) * 900}px)`;
      const bob = (k) => Math.sin(t * 5 + k) * 5, push = 1 + 0.07 * Math.max(0, d - 0.6), lean = 45 * Math.max(0, d - 0.6);   // the two keep closing in after the VS slam
      setSrc(heroes[0], hero('titan_punch8')); heroes[0].style.cssText += `;opacity:1;left:40px;top:${130 + bob(0)}px;width:480px;height:640px;transform:translateX(${(1 - ul) * -700 + lean}px) scale(${push})`;
      setSrc(heroes[1], hero('relampago_punch8')); heroes[1].style.cssText += `;opacity:${d > 0.12 ? 1 : 0};left:760px;top:${120 + bob(2)}px;width:480px;height:640px;transform:translateX(${(1 - ur) * 700 - lean}px) scale(${push})`;
      bolt.style.opacity = d > 0.5 ? (Math.floor(t * 30) % 3 ? 1 : 0.6) : 0; bolt.style.transform = `scale(${back((d - 0.5) / 0.2, 2)})`; bolt.style.transformOrigin = '50% 50%';
      setWord(words[0], 'VS', 655 + shake(14, T.vs + 0.7), 360 + shake(10, T.vs + 0.7), 3 - 2 * back((d - 0.7) / 0.22, 2.6), -6, d > 0.7 ? 1 : 0, '#fff4df', 230);
      plates[0].textContent = 'TITAN'; plates[1].textContent = 'EL RELÁMPAGO';
      [[0, 300, 640], [1, 980, 640]].forEach(([k, x, y]) => { plates[k].style.opacity = d > 0.9 ? 1 : 0; plates[k].style.left = x + 'px'; plates[k].style.top = y + 'px'; plates[k].style.fontSize = '38px'; plates[k].style.transform = `translateX(-50%) rotate(${k ? 3 : -3}deg) scale(${back((d - 0.9 - k * 0.1) / 0.25)})`; });
      FB.push([T.vs + 0.7, 655, 360, ['#ffd34a', '#e8473a', '#3d8bff', '#fff4df'], 1.4]);
    } else if (t < T.end) {                               // G: five clay worlds, five live strips of real rounds
      const d = t - T.worlds; bg.style.background = '#3a2418';
      WORLDS.forEach(([, nm], i) => { const di = d + 0.12 - i * 0.06, u = back(di / 0.28, 1.5), x = -30 + i * 262;   // already arriving as the whip lands
        const s = strips[i]; s.style.cssText += `;opacity:${di > 0 ? 1 : 0};left:${x}px;top:-50px;transform:skewX(-8deg) translateY(${(1 - u) * (i % 2 ? 900 : -900)}px)`;
        const im = s.firstElementChild; setSrc(im, img('w' + i, d)); im.style.transform = `translateX(-50%) skewX(8deg) scale(1.02)`;
        wlabels[i].style.cssText += `;opacity:${di > 0.4 ? 1 : 0};left:${x + 145}px;top:${590 + (i % 2) * 30}px;transform:translateX(-50%) rotate(${i % 2 ? 3 : -3}deg) scale(${back((di - 0.4) / 0.25)})`; });
      setWord(words[0], '5 CLAY WORLDS', 640, 95 + shake(8, T.worlds + 0.75), 2.2 - 1.2 * back((d - 0.75) / 0.25, 2), -2, d > 0.75 ? 1 : 0, '#ffd34a', 96);
      FB.push([T.worlds + 0.75, 640, 95, ['#5bbf4a', '#9fd8ff', '#e6c27a', '#ff6a2a', '#ff9ccf']]);
    } else {                                              // H: end card
      const d = t - T.end; bg.style.background = '#3a2418'; rays.style.opacity = 1; rays.style.transform = `rotate(${d * 10}deg) scale(1.2)`;
      logo.style.opacity = 1; logo.style.top = '120px'; const st = back(d / 0.35, 3);
      logo.style.transform = `scale(${(2.2 - 1.2 * st) * (1 + 0.02 * Math.sin(d * 5))}) translateY(${shake(10, T.end)}px)`;
      chs.forEach((c) => { c.style.opacity = 1; c.style.transform = ''; });
      pill.textContent = 'PLAY IT IN YOUR BROWSER'; pill.style.background = '#ffd34a'; pill.style.color = '#3a2418'; pill.style.fontFamily = 'L'; pill.style.fontSize = '44px';
      pill.style.left = '355px'; pill.style.top = '500px'; pill.style.opacity = d > 0.6 ? 1 : 0; pill.style.transform = `rotate(-2deg) scale(${back((d - 0.6) / 0.35) * (1 + 0.03 * Math.sin(d * 7))})`;
      pill2.textContent = 'up to 4 players · couch co-op · keyboards & gamepads'; pill2.style.left = '640px'; pill2.style.top = '600px'; pill2.style.transform = 'translateX(-50%)'; pill2.style.opacity = d > 1.0 ? 1 : 0;
      const pos = [[120, 120], [1160, 140], [130, 620], [1150, 610]]; blobs.forEach((b, j) => blob(b, pos[j][0], pos[j][1], 70, T.end + 0.2 + j * 0.08, t));
      [['sonrisa_punch8b', -60, 1], ['casco_punch5', 1010, -1]].forEach(([n, x, sd], k) => { const u = back((d - 0.9 - k * 0.12) / 0.4, 2);
        setSrc(heroes[k], hero(n)); heroes[k].style.cssText += `;opacity:${d > 0.9 + k * 0.12 ? 1 : 0};left:${x}px;top:${330 + Math.sin(t * 4 + k) * 5}px;width:330px;height:440px;transform:translateY(${(1 - u) * 420}px) scaleX(${sd})`; });
      FB.push([T.end + 0.05, 640, 300, ['#ffc22e', '#e8473a', '#3d8bff', '#4ad15a'], 1.3]);
    }
    if (t < T.mont || t >= T.grid) { pill.style.fontFamily = t >= T.end ? 'L' : 'N'; pill.style.fontSize = t >= T.end ? '44px' : '30px'; }
    bursts(t, FB);
    const { whipX, blur } = trans(t, TR);
    let punch = 1, sx = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.3) { punch = Math.max(punch, 1 + 0.06 * Math.exp(-d * 18)); sx += d < 0.15 ? 7 * (1 - d / 0.15) * Math.sin(d * 120) : 0; } }
    S.style.transform = `translate(${whipX + sx}px,${sx * 0.6}px) scale(${punch})`;
    S.style.filter = blur > 0.5 ? 'url(#mb)' : ''; mbb.setAttribute('stdDeviation', `${blur} 0`);
    gt.setAttribute('seed', 1 + (Math.round(t * 30) % 9));
    await Promise.all([...document.images].filter((i) => i.offsetParent && i.getAttribute('src')).map((i) => i.decode().catch(() => {})));
  };
}, [SH, TAK, Object.fromEntries(Object.entries(TK).map(([k, v]) => [k, { n: v.n, fps: v.fps }])), GAMES, GRID, WORLDS, T, COLD_W, TR, HITS, MT, FZ, FL, ROSTER, path.join(AD, 'heroes')]);

if (arg('stills', '')) {                 // --stills 0.6,8.2: check single frames (out/ad/stills/) without the full render
  const SD = path.join(AD, 'stills'); fs.rmSync(SD, { recursive: true, force: true }); fs.mkdirSync(SD, { recursive: true });
  for (const t of String(arg('stills', '')).split(',').map(Number)) { await page.evaluate((t) => window.render(t), t); await page.screenshot({ path: path.join(SD, `t${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 90 }); }
  const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('stills written; page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
  await browser.close(); process.exit(0);
}
fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
const N = Math.round(T.total * fps), wall = Date.now();
for (let i = 0; i < N; i++) {
  await page.evaluate((t) => window.render(t), i / fps);
  await page.screenshot({ path: path.join(FR, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  if (i % (fps * 5) === 0) console.log(`frame ${i}/${N} (${((Date.now() - wall) / 1000).toFixed(0)} s)`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close();

// ------------------------------------------------------------------ sound: each shot's own game audio + SFX on the motion beats
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/audio/manifest.json'), 'utf8'));
const sfx = (ev, k = 0) => path.join(ROOT, 'public', man[ev].files[k % man[ev].files.length]);
const cues = [];   // [file, at seconds, volume, start offset in the file, duration]
// a shot's own sound from its take, paused through its freeze-frame, with a heavy hit on the freeze
const shotCue = (id, at, vol, dur) => {
  const s = SH[id], w = path.join(TAK, s.mode + '.wav'), df = FZ[id];
  if (df == null) { cues.push([w, at, vol, s.start, dur]); return; }
  const cut = df + 0.06; cues.push([w, at, vol, s.start, cut]);
  cues.push([sfx('punch_hit_heavy', Math.round(df * 10)), at + df - 0.02, 1.0]); cues.push([sfx('land_heavy', 1), at + df + 0.02, 0.6]);
  cues.push([w, at + df + FL + 0.06, vol, s.start + cut, Math.max(0.1, dur - cut - FL)]);
};
cues.push([sfx('punch_swing', 0), 0.0, 0.8]);                    // a sound at 0.0
shotCue('cold', 0, 1.0, T.logo - T.cold + 0.05);
COLD_W.forEach(([, at], i) => { cues.push([sfx('punch_hit_heavy', i + 1), at, i === 2 ? 1.0 : 0.75]); if (i === 2) cues.push([sfx('stamp', 0), at + 0.02, 0.8]); });
for (let i = 0; i < 13; i += 2) cues.push([sfx('pop', i), T.logo + 0.05 + i * 0.05 + 0.15, 0.55]);
cues.push([sfx('stamp'), T.logo + 0.85, 0.9]);
cues.push([sfx('throw', 2), T.roster - 0.28, 0.9]);   // zoom-through
ROSTER.forEach((_, i) => { cues.push([sfx('punch_swing', i), T.roster + 0.05 + i * 0.1, 0.6]); cues.push([sfx('land_heavy', i), T.roster + 0.25 + i * 0.1, 0.8]); cues.push([sfx('pop', i), T.roster + 0.4 + i * 0.1, 0.5]); });
cues.push([sfx('stamp', 0), T.roster + 0.75, 0.9]); for (let i = 0; i < 5; i++) cues.push([sfx('gem', i), T.roster + 1.7 + i * 0.06, 0.35]);
GAMES.forEach(([key], i) => { const at = T.mont + i * T.per; shotCue(key, at, 0.9, T.per + 0.04); cues.push([sfx('punch_hit', i), at + 0.2, 0.45]); });
GRID.forEach(([m], j) => cues.push([path.join(TAK, m + '.wav'), T.grid + j * 0.08, 0.4, SH['g_' + m].start + j * 0.08, T.vs - T.grid - j * 0.08]));
GRID.forEach((_, j) => cues.push([sfx('land_heavy', j), T.grid + 0.1 + j * 0.08, 0.5]));
for (let k = 0; k < 8; k++) cues.push([sfx('countdown_tick'), T.grid + 0.5 + k * 0.15, 0.5]);
cues.push([sfx('punch_hit_heavy', 1), T.grid + 1.65, 1.0]);
cues.push([sfx('throw', 0), T.vs, 0.9]); cues.push([sfx('punch_hit_heavy', 0), T.vs + 0.25, 1.0]); cues.push([sfx('throw', 1), T.vs + 0.12, 0.8]); cues.push([sfx('punch_hit_heavy', 2), T.vs + 0.37, 1.0]);
cues.push([sfx('explosion', 0), T.vs + 0.68, 0.55]); cues.push([sfx('stamp', 1), T.vs + 0.7, 1.0]); cues.push([sfx('crowd_cheer'), T.vs + 0.8, 0.5]); cues.push([sfx('pop', 1), T.vs + 0.9, 0.5]); cues.push([sfx('pop', 2), T.vs + 1.0, 0.5]);
WORLDS.forEach((_, i) => { const at = Math.max(0, i * 0.06 - 0.12); cues.push([sfx('land_heavy', i), T.worlds + at + 0.2, 0.7]); cues.push([path.join(TAK, WORLDS[i][0] + '.wav'), T.worlds + at, 0.3, SH['w' + i].start + at, T.end - T.worlds - at]); });
cues.push([sfx('stamp', 1), T.worlds + 0.75, 0.9]); for (let j = 0; j < 5; j++) cues.push([sfx('pop', j), T.worlds + 0.3 + j * 0.06, 0.45]);
cues.push([sfx('stamp', 1), T.end, 1.0]); cues.push([sfx('land_heavy', 2), T.end + 1.2, 0.8]); cues.push([sfx('land_heavy', 3), T.end + 1.32, 0.8]); cues.push([sfx('crowd_cheer'), T.end + 0.3, 0.45]); cues.push([sfx('powerup_pickup'), T.end + 0.6, 0.6]);
TR.forEach(([b, type], j) => {            // every transition has its own sound: goo = wet clay roll, splat = splat, whip = swish
  if (type === 'goo') { cues.push([sfx('throw', j), b - 0.2, 0.8]); cues.push([sfx('splat', j), b - 0.03, 0.9]); cues.push([sfx('splat', j + 3), b + 0.1, 0.6]); }
  if (type === 'splat') { cues.push([sfx('splat', j + 1), b - 0.07, 1.0]); cues.push([sfx('land_heavy', j), b - 0.05, 0.7]); }
  if (type === 'whip') { cues.push([sfx('punch_swing', j), b - 0.12, 1.0]); cues.push([sfx('throw', j + 1), b - 0.04, 0.6]); }
});
const ins = [], fl = [];
cues.forEach(([f, at, vol, st = 0, dur], i) => { ins.push('-i', f); fl.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=${st}${dur ? `:duration=${dur}` : ''},asetpts=PTS-STARTPTS,volume=${vol},adelay=${Math.round(at * 1000)}:all=1[a${i}]`); });
const raw = path.join(AD, 'ad_raw.wav'), wav = path.join(AD, 'ad.wav');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', fl.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${cues.length}:normalize=0:duration=longest,atrim=duration=${T.total},alimiter=limit=0.8[o]`, '-map', '[o]', raw]);
// loudness: two-pass EBU R128 to -15 LUFS, true peak -2.5 dBTP in the WAV (social feeds play at -14..-16): AAC encoding
// adds up to ~1.6 dB of overshoot on hit transients, so the mp4 stays under -1 dBTP (measured after encoding)
const lj = (() => {   // pass 1: measure (ffmpeg prints the JSON on stderr)
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', raw, '-af', 'loudnorm=I=-15:TP=-2.5:LRA=11:print_format=json', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  return JSON.parse(r.slice(r.lastIndexOf('{'), r.lastIndexOf('}') + 1));
})();
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', raw, '-af',
  `loudnorm=I=-15:TP=-2.5:LRA=11:measured_I=${lj.input_i}:measured_TP=${lj.input_tp}:measured_LRA=${lj.input_lra}:measured_thresh=${lj.input_thresh}:offset=${lj.target_offset}:linear=true,aresample=48000`, wav]);
const mp4 = path.join(AD, 'ProjectMayhem_ad.mp4');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(FR, 'f%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4]);
console.log('wrote ' + path.relative(ROOT, mp4) + `  (${N} frames, ${T.total.toFixed(1)} s, ${cues.length} sound cues, mix measured ${lj.input_i} LUFS -> -15)`);
if (arg('vertical', '')) {
  const v = path.join(AD, 'ProjectMayhem_ad_9x16.mp4');
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', mp4, '-filter_complex', '[0:v]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.08[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', v]);
  console.log('wrote ' + path.relative(ROOT, v));
}
process.exit(0);
