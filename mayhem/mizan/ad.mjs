// MIZAN motion-graphics ad: kinetic type, clay blobs, colour wipes and a logo build, composed around REAL gameplay
// clips (recorded first with `node mizan/trailer.mjs --clean 1`). Every frame is rendered by render(t) in a page and
// screenshotted, so the animation is exact at any fps. Sound: the clips' own game audio plus the game's SFX on the
// motion beats (public/audio). No music, no generated imagery.
//   node mizan/ad.mjs [--fps 30] [--vertical 1]
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { launch, arg, ROOT } from './lib.mjs';

const fps = +arg('fps', 30), W = 1280, H = 720;
const AD = path.join(ROOT, 'out/ad'), CL = path.join(AD, 'clips'), FR = path.join(AD, 'frames');
fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
const clips = Object.fromEntries(fs.readdirSync(CL).filter((d) => fs.statSync(path.join(CL, d)).isDirectory())
  .map((d) => [d.replace(/^s\d+_/, '') + (d.startsWith('s00') ? '_hook' : ''), { dir: d, n: fs.readdirSync(path.join(CL, d)).length }]));
const FONT = (f) => 'file://' + path.join(ROOT, 'node_modules/@fontsource', f);

// ------------------------------------------------------------------ timeline (seconds)
const GAMES = [['rollingpin', 'ROLLING PIN', 'jump it or get flattened', '#ffc43a'], ['meltdown', 'MELTDOWN', 'every step cracks the clay', '#ff6a2a'],
  ['matrush', 'MAT RUSH', 'one mat too few', '#ffd34a'], ['gemrush', 'GEM RUSH', 'punch the gems loose', '#3dd6c8'],
  ['balloons', 'BALLOON BRAWL', 'pop or be popped', '#ff7ab8'], ['hotclay', 'HOT CLAY', "don't be holding it", '#ff4a3a'],
  ['paint', 'PAINT CLAY', 'cover the island in your colour', '#7ad14a'], ['sumo', 'CLAY SUMO', 'shove them off the ring', '#6ab0ff']];
const T = { intro: 0, hook: 2.4, logo: 4.8, mont: 7.0, per: 1.8 };
T.grid = T.mont + GAMES.length * T.per; T.stats = T.grid + 3.0; T.end = T.stats + 2.8; T.total = T.end + 3.2;
// transitions [boundary, type, colour]: every one covers the frame at the cut. Montage cycles circle wipe / clay goo / ink splat / whip pan
const MT = ['circle', 'goo', 'splat', 'whip'];
const TR = [[T.hook, 'goo', '#e8473a'], [T.logo, 'splat', '#3a2418'], [T.grid, 'whip'], [T.stats, 'goo', '#ffd34a'], [T.end, 'splat', '#e8473a'],
  ...GAMES.map((g, i) => [T.mont + i * T.per, MT[i % 4], '#3a2418']).filter((x, i) => i > 0 && x[1] !== 'circle')];
// camera punch-ins land on every slam
const HITS = [0.3, 0.95, 1.6, T.hook + 0.05, T.logo + 1.15, ...GAMES.flatMap((_, i) => [T.mont + i * T.per + 0.3, T.mont + i * T.per + 0.42]), T.grid + 1.9, T.stats + 0.05, T.stats + 1.1, T.end + 0.05];

const page_html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:L;src:url(${FONT('lilita-one/files/lilita-one-latin-400-normal.woff2')})}
@font-face{font-family:N;font-weight:900;src:url(${FONT('nunito/files/nunito-latin-900-normal.woff2')})}
*{box-sizing:border-box}html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#fff4df;font-family:L}
.abs{position:absolute;left:0;top:0;will-change:transform}
.frame{position:absolute;border:7px solid #3a2418;border-radius:34px 28px 38px 30px;overflow:hidden;box-shadow:12px 14px 0 #3a2418;background:#3a2418}
.frame img{width:100%;height:100%;object-fit:cover;display:block}
.word{position:absolute;left:50%;top:50%;font-size:150px;color:#fff4df;-webkit-text-stroke:0;text-shadow:0 9px 0 #3a2418,0 18px 30px rgba(0,0,0,.25);white-space:nowrap;line-height:1}
.pill{position:absolute;font-family:N;font-weight:900;color:#fff4df;background:#3a2418;padding:8px 26px 12px;border-radius:40px;font-size:30px;white-space:nowrap}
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
fs.writeFileSync(path.join(AD, 'ad.html'), page_html);

const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto('file://' + path.join(AD, 'ad.html'));
await page.evaluate(() => document.fonts.ready);
await page.evaluate(([clips, CLdir, GAMES, T, TR, HITS, MT]) => {
  const S = document.getElementById('stage'), $ = (h) => { const d = document.createElement('div'); d.innerHTML = h; const e = d.firstElementChild; S.append(e); return e; };
  const cl = (x) => Math.max(0, Math.min(1, x)), back = (x, s = 2.2) => { x = cl(x); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; };
  const cub = (x) => 1 - (1 - cl(x)) ** 3, el = (x) => { x = cl(x); return x === 0 || x === 1 ? x : 2 ** (-10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.PI) / 3) + 1; };
  const COL = ['#e8473a', '#3d8bff', '#4ad15a', '#ffc22e'];
  const img = (name, t, off = 0) => { const c = clips[name]; const k = Math.min(c.n - 1, Math.max(0, Math.floor(t * 30) + off)); return `file://${CLdir}/${c.dir}/f${String(k).padStart(5, '0')}.jpg`; };
  // persistent layers
  const bg = $(`<div class="abs" style="width:1280px;height:720px"></div>`);
  const rays = $(`<svg class="abs" width="1280" height="720" viewBox="-640 -360 1280 720" style="opacity:0">${Array.from({ length: 16 }, (_, i) => `<path d="M0 0 L${Math.cos(i / 8 * Math.PI) * 1500} ${Math.sin(i / 8 * Math.PI) * 1500} L${Math.cos((i + 0.5) / 8 * Math.PI) * 1500} ${Math.sin((i + 0.5) / 8 * Math.PI) * 1500}Z" fill="#ffffff" opacity=".06"/>`).join('')}</svg>`);
  const blobs = COL.map((c) => $(`<div class="blob" style="background:${c};box-shadow:inset -18px -22px 0 rgba(0,0,0,.14),inset 14px 14px 0 rgba(255,255,255,.18)"></div>`));
  const wipe = $(`<div class="blob" style="opacity:0"></div>`);
  const frames = [0, 1, 2, 3].map(() => $(`<div class="frame" style="opacity:0"><img></div>`));
  const words = [0, 1, 2].map(() => $(`<div class="word" style="opacity:0"></div>`));
  const logo = $(`<div class="abs" style="width:1280px;text-align:center;opacity:0"></div>`);
  const L1 = 'PROJECT', L2 = 'MAYHEM', C1 = ['#ffc22e', '#ff7a3d', '#ffc22e'], C2 = ['#e8473a', '#3d8bff', '#4ad15a', '#ffc22e', '#e8473a', '#3d8bff'];
  logo.innerHTML = `<div style="font-size:120px;line-height:.95">${[...L1].map((c, i) => `<span class="ch" style="color:${C1[i % 3]};text-shadow:0 8px 0 #3a2418">${c}</span>`).join('')}</div>`
    + `<div style="font-size:150px;line-height:.95">${[...L2].map((c, i) => `<span class="ch" style="color:${C2[i]};text-shadow:0 9px 0 #3a2418">${c}</span>`).join('')}</div>`;
  const chs = [...logo.querySelectorAll('.ch')];
  const pill = $(`<div class="pill" style="opacity:0"></div>`), pill2 = $(`<div class="pill" style="opacity:0;font-size:22px;padding:6px 18px 9px"></div>`);
  const num = $(`<div class="word" style="opacity:0;font-size:46px"></div>`);
  const dots = ['#5bbf4a', '#cfe9ff', '#e6c27a', '#ff6a2a', '#ff9ccf'].map((c) => $(`<div class="blob" style="background:${c};width:110px;height:110px;border:6px solid #3a2418;opacity:0"></div>`));
  const tag = $(`<div class="pill" style="opacity:0;font-family:L;font-weight:400;font-size:34px;background:#ffd34a;color:#3a2418"></div>`);
  const hideAll = () => { logo.style.filter = ''; bg.style.backgroundImage = ''; [rays, wipe, logo, pill, pill2, num, tag, ...frames, ...words, ...dots].forEach((e) => { e.style.opacity = 0; e.style.transform = ''; }); blobs.forEach((b) => (b.style.opacity = 0)); };
  const setFrame = (f, src, x, y, w, h, rot = 0, sc = 1, op = 1) => { f.style.cssText += `;left:${x}px;top:${y}px;width:${w}px;height:${h}px;opacity:${op};transform:rotate(${rot}deg) scale(${sc})`; const im = f.firstElementChild; if (im.getAttribute('src') !== src) im.setAttribute('src', src); };
  const setWord = (e, txt, x, y, sc, rot, op, col = '#fff4df', size) => { if (e.textContent !== txt) e.textContent = txt; e.style.color = col; if (size) e.style.fontSize = size + 'px'; e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.opacity = op; e.style.transform = `translate(-50%,-50%) rotate(${rot}deg) scale(${sc})`; };
  const blob = (b, x, y, r, t0, t, sq = 1) => { const k = el((t - t0) * 1.6); const wob = 1 + Math.sin(t * 6 + x) * 0.03; b.style.cssText += `;opacity:${t >= t0 ? 1 : 0};left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;transform:scale(${k * wob * sq},${k / wob})`; };

  // ---------------- transitions: each one fully covers the frame at its boundary b, so the scene can cut under it
  const NS = 'http://www.w3.org/2000/svg', mk = (tag, par, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); par.append(e); return e; };
  const gG = document.getElementById('gooG'), gS = document.getElementById('gooS'), spl = document.getElementById('spl'), holec = document.getElementById('holec'), lines = document.getElementById('lines');
  const ROWS = 9, gooEls = [gG, gS].map((g) => ({ rect: mk('rect', g, { y: -40, height: 800 }), c: Array.from({ length: ROWS * 2 }, () => mk('circle', g, {})) }));
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const splatD = (() => { let d = ''; const N = 22; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = i % 2 ? 62 + rnd(i) * 30 : 100 + rnd(i + 50) * 22, m = (i - 0.5) / N * Math.PI * 2;
    d += i === 0 ? `M${Math.cos(a) * r} ${Math.sin(a) * r}` : `Q${Math.cos(m) * (r + 26)} ${Math.sin(m) * (r + 26)} ${Math.cos(a) * r} ${Math.sin(a) * r}`; } return d + 'Z'; })();
  const splBody = mk('path', spl, { d: splatD }), drops = Array.from({ length: 7 }, (_, i) => mk('circle', spl, { r: 10 + rnd(i + 9) * 16 }));
  const streaks = Array.from({ length: 14 }, () => mk('rect', lines, { height: 6, rx: 3, fill: '#fff4df' }));
  const ein = (x) => cl(x) ** 3;
  const trans = (t, TR) => {
    gooEls.forEach((g) => { g.rect.setAttribute('width', 0); g.c.forEach((c) => c.setAttribute('r', 0)); }); spl.style.display = 'none'; streaks.forEach((e) => e.setAttribute('width', 0));
    let whipX = 0, blur = 0;
    for (const [b, type, col] of TR) {
      const d = t - b; if (d < -0.3 || d > 0.35) continue;
      if (type === 'goo') {               // a wall of melting clay rolls across: front edge then tail edge, goo-filtered blobs on both
        const front = -350 + 1980 * cub((d + 0.26) / 0.26), tail = d < 0 ? -400 : -350 + 1980 * ein(d / 0.32) ** 0.8;
        gooEls.forEach((g, gi) => { g.rect.setAttribute('x', tail); g.rect.setAttribute('width', Math.max(0, front - tail)); g.rect.setAttribute('fill', gi ? '#3a2418' : col);
          g.c.forEach((c, k) => { const row = k % ROWS, edge = k < ROWS ? front : tail, r = 70 + rnd(row + 3) * 70 + Math.sin(t * 9 + row) * 10;
            c.setAttribute('cx', edge + (k < ROWS ? 1 : -1) * (rnd(row + 17) * 90 - 20)); c.setAttribute('cy', -20 + row * 95); c.setAttribute('r', front - tail > 5 ? r : 0); c.setAttribute('fill', gi ? '#3a2418' : col); }); });
      } else if (type === 'splat') {      // an ink splat slams in, then the next scene punches a hole through it
        spl.style.display = ''; const k = d < 0 ? back((d + 0.2) / 0.2, 1.6) : 1, sc = 11 * k, rot = 20 * (1 - k) + d * 30;
        splBody.setAttribute('fill', col); splBody.setAttribute('transform', `translate(640 360) rotate(${rot}) scale(${sc})`);
        drops.forEach((c, i) => { const a = rnd(i + 30) * 6.28, r = 110 + rnd(i + 40) * 60; c.setAttribute('fill', col); c.setAttribute('cx', 640 + Math.cos(a) * r * sc * 0.5); c.setAttribute('cy', 360 + Math.sin(a) * r * sc * 0.5); c.setAttribute('transform', ''); });
        holec.setAttribute('r', d < 0 ? 0 : 900 * cub(d / 0.3));
        if (d > 0.3 || d < -0.2) spl.style.display = 'none';
      } else if (type === 'whip') {       // whip pan: the old scene flies out left blurred, the new one in from the right
        if (Math.abs(d) < 0.13) { whipX = d < 0 ? -1500 * ein((d + 0.13) / 0.13) : 1500 * (1 - cub(d / 0.13)); blur = 60 * (1 - Math.abs(d) / 0.13);
          streaks.forEach((e, i) => { e.setAttribute('x', ((rnd(i) * 1600 - t * 9000 * (1 + rnd(i + 5))) % 1700 + 1700) % 1700 - 300); e.setAttribute('y', 30 + i * 49); e.setAttribute('width', 200 + rnd(i + 2) * 300); e.setAttribute('opacity', 0.5 * (1 - Math.abs(d) / 0.13)); }); }
      }
    }
    return { whipX, blur };
  };
  const mbb = document.getElementById('mbb'), gt = document.getElementById('gt');
  window.render = async (t) => {
    hideAll(); const shake = (amp, t0) => { const d = t - t0; return d > 0 && d < 0.3 ? amp * (1 - d / 0.3) * Math.sin(d * 90) : 0; };
    if (t < T.hook) {                                   // A: kinetic intro
      bg.style.background = t >= 1.6 ? '#e8473a' : '#fff4df';      // hard colour flip on the hero phrase
      const pos = [[160, 140, 190], [1120, 160, 160], [170, 610, 150], [1110, 600, 200]];
      blobs.forEach((b, i) => blob(b, pos[i][0], pos[i][1], pos[i][2], 0.05 + i * 0.13, t));
      const W3 = ['4 FRIENDS', '1 COUCH', 'ZERO MERCY'], at = [0.3, 0.95, 1.6];
      W3.forEach((w, i) => { const d = t - at[i]; if (d < 0) return; const nxt = i < 2 ? t - at[i + 1] : -1;
        const sc = 2.6 - 1.6 * back(d / 0.22, 2.6), fly = nxt > 0 ? cub(nxt / 0.25) : 0;
        setWord(words[i], w, 640 + shake(10, at[i]), 360 - fly * 420 + shake(8, at[i]), sc * (1 - fly * 0.4), (i % 2 ? 3 : -3) * (1 - fly), 1 - fly, i === 2 ? '#ffd34a' : '#fff4df', i === 2 ? 190 : 150); });
    } else if (t < T.logo) {                             // B: hook clip in a clay frame
      const d = t - T.hook; bg.style.background = '#ffd34a';
      const sc = 0.72 + 0.2 * back(d / 0.45), rot = -4 * (1 - cub(d / 0.5)) + shake(1.2, T.hook + 1.15);
      setFrame(frames[0], img('matrush_hook', d), 640 - 560, 360 - 315, 1120, 630, rot, sc);
      tag.textContent = 'ONE MAT TOO FEW…'; tag.style.left = '70px'; tag.style.top = '40px'; tag.style.opacity = cl((d - 0.3) / 0.15); tag.style.transform = `rotate(-4deg) scale(${back((d - 0.3) / 0.3)})`;
    } else if (t < T.mont) {                              // C: logo build
      const d = t - T.logo; bg.style.background = '#3a2418'; rays.style.opacity = 1; rays.style.transform = `rotate(${d * 12}deg) scale(1.2)`;
      logo.style.opacity = 1; logo.style.top = '150px'; const lz = 1 + 0.025 * Math.sin(d * 5);
      const zt = cl((d - (T.mont - T.logo - 0.3)) / 0.3), zk = zt ** 3;       // zoom-through into the next scene
      logo.style.transformOrigin = '50% 30%'; logo.style.transform = `scale(${lz * (1 + zk * 14)})`; logo.style.filter = zk > 0.02 ? `blur(${zk * 18}px)` : '';
      rays.style.opacity = 1 - zt;
      chs.forEach((c, i) => { const k = (d - 0.1 - i * 0.07) / 0.35; c.style.transform = `translateY(${(1 - back(k, 3)) * -500}px) rotate(${(1 - cub(k)) * (i % 2 ? 30 : -30)}deg) scaleY(${1 + 0.25 * Math.sin(cl(k) * Math.PI)})`; c.style.opacity = k > 0 ? 1 : 0; });
      pill.textContent = 'CLAY WORLD · ARENA BRAWL'; pill.style.background = '#fff4df'; pill.style.color = '#3a2418'; pill.style.left = '440px'; pill.style.top = '520px';
      pill.style.opacity = cl((d - 1.2) / 0.1); pill.style.transform = `rotate(-2deg) scale(${back((d - 1.2) / 0.35)})`;
    } else if (t < T.grid) {                              // D: montage, one mini game per beat
      const i = Math.floor((t - T.mont) / T.per), d = t - T.mont - i * T.per, [key, name, sub, col] = GAMES[i], prev = GAMES[i - 1];
      const circ = MT[i % 4] === 'circle';
      bg.style.background = circ ? (prev ? prev[3] : '#3a2418') : col;
      if (circ) { const r = 1700 * cub(d / 0.32); wipe.style.cssText += `;opacity:1;background:${col};left:${(i % 2 ? 1280 : 0) - r}px;top:${720 - r}px;width:${2 * r}px;height:${2 * r}px`; }
      bg.style.backgroundImage = 'radial-gradient(rgba(58,36,24,.13) 23%, transparent 25%)'; bg.style.backgroundSize = '22px 22px';   // comic halftone
      rays.style.opacity = 0.9; rays.style.transform = `translate(${i % 2 ? -425 : 425}px,0) rotate(${d * 25}deg) scale(1.1)`;
      const side = i % 2 ? -1 : 1, fx = side > 0 ? 70 : 1280 - 70 - 800;
      setFrame(frames[0], img(key, d, 6), fx + (1 - back((d - 0.12) / 0.4, 1.1)) * -side * 900, 95, 800, 450, side * -2.5, 1);
      const tx = side > 0 ? 1050 : 230;
      // each word sized to fit its 360 px column (Lilita is ~0.56 em per capital)
      [...name.split(' ')].forEach((w, k) => { const dk = d - 0.3 - k * 0.12, mv = (i + k) % 3;     // slam / stretch / drop, varied per word
        const sc = mv === 0 ? 2 - back(dk / 0.25, 2.4) : 1, yo = mv === 2 ? (1 - back(dk / 0.3, 2.6)) * -260 : 0;
        setWord(words[k], w, tx + shake(6, T.mont + i * T.per + 0.3 + k * 0.12), 250 + k * 105 + yo, sc, side * 3, dk > 0 ? 1 : 0, '#fff4df', Math.min(112, Math.floor(330 / (w.length * 0.56))));
        if (mv === 1) words[k].style.transform += ` scaleY(${1 + 0.7 * (1 - back(dk / 0.3, 3))})`; });
      num.textContent = `0${i + 1}`; setWord(num, num.textContent, tx, 120, back((d - 0.2) / 0.3), -6, d > 0.2 ? 1 : 0, '#3a2418', 70);
      pill.textContent = sub; pill.style.left = (side > 0 ? fx + 30 : fx + 40) + 'px'; pill.style.top = '575px'; pill.style.opacity = d > 0.45 ? 1 : 0; pill.style.transform = `rotate(${side * 1.5}deg) scale(${back((d - 0.45) / 0.3)})`;
    } else if (t < T.stats) {                             // E: 2x2 grid + counter
      const d = t - T.grid; bg.style.background = '#3a2418';
      const g = [['elimination', 0], ['gemrush', 30], ['balloons', 30], ['meltdown', 40]];
      g.forEach(([k, off], j) => { const k2 = back((d - j * 0.12) / 0.4); setFrame(frames[j], img(k, d, off), 40 + (j % 2) * 620, 30 + (j >> 1) * 345, 580, 315, (j % 2 ? 1.5 : -1.5), k2, d > j * 0.12 ? 1 : 0); });
      const n = Math.min(27, Math.floor(27 * cub((d - 0.5) / 1.4)));
      setWord(words[0], `${n} GAME MODES`, 640, 360, back((d - 0.5) / 0.3) * (1 + (n === 27 ? 0.08 * Math.max(0, 1 - (d - 1.9) * 4) : 0)), -3, d > 0.5 ? 1 : 0, '#ffd34a', 96);
    } else if (t < T.end) {                               // F: worlds + players
      const d = t - T.stats; bg.style.background = '#fff4df';
      setWord(words[0], '5 WORLDS', 640, 170, back(d / 0.3), -3, 1, '#3a2418', 110);
      dots.forEach((e, j) => { const k = back((d - 0.3 - j * 0.1) / 0.3, 3); e.style.cssText += `;opacity:${d > 0.3 + j * 0.1 ? 1 : 0};left:${290 + j * 150}px;top:280px;transform:scale(${k}) rotate(${Math.sin(t * 3 + j) * 6}deg)`; });
      setWord(words[1], 'UP TO 4 PLAYERS', 640, 520, back((d - 1.1) / 0.3), 2, d > 1.1 ? 1 : 0, '#e8473a', 92);
      const pos = [[230, 610], [430, 640], [850, 640], [1050, 610]]; blobs.forEach((b, j) => blob(b, pos[j][0], pos[j][1], 46, T.stats + 1.3 + j * 0.1, t));
    } else {                                              // G: end card
      const d = t - T.end; bg.style.background = '#3a2418'; rays.style.opacity = 1; rays.style.transform = `rotate(${d * 10}deg) scale(1.2)`;
      logo.style.opacity = 1; logo.style.top = '120px'; const st = back(d / 0.35, 3);
      logo.style.transform = `scale(${(2.2 - 1.2 * st) * (1 + 0.02 * Math.sin(d * 5))}) translateY(${shake(10, T.end)}px)`;
      chs.forEach((c) => { c.style.opacity = 1; c.style.transform = ''; });
      pill.textContent = 'PLAY IT IN YOUR BROWSER'; pill.style.background = '#ffd34a'; pill.style.color = '#3a2418'; pill.style.fontFamily = 'L'; pill.style.fontSize = '44px';
      pill.style.left = '355px'; pill.style.top = '500px'; pill.style.opacity = d > 0.6 ? 1 : 0; pill.style.transform = `rotate(-2deg) scale(${back((d - 0.6) / 0.35) * (1 + 0.03 * Math.sin(d * 7))})`;
      pill2.textContent = 'party brawler · couch co-op · keyboards & gamepads'; pill2.style.left = '400px'; pill2.style.top = '600px'; pill2.style.opacity = d > 1.0 ? 1 : 0;
      const pos = [[120, 120], [1160, 140], [130, 620], [1150, 610]]; blobs.forEach((b, j) => blob(b, pos[j][0], pos[j][1], 70, T.end + 0.2 + j * 0.08, t));
    }
    if (t < T.mont || t >= T.grid) { pill.style.fontFamily = t >= T.end ? 'L' : 'N'; pill.style.fontSize = t >= T.end ? '44px' : '30px'; }
    const { whipX, blur } = trans(t, TR);
    let punch = 1, sx = 0; for (const h of HITS) { const d = t - h; if (d >= 0 && d < 0.3) { punch = Math.max(punch, 1 + 0.06 * Math.exp(-d * 18)); sx += d < 0.15 ? 7 * (1 - d / 0.15) * Math.sin(d * 120) : 0; } }
    const drift = 1 + 0.03 * ((t * 0.6) % 1);   // slow push-in, resets on cuts
    S.style.transform = `translate(${whipX + sx}px,${sx * 0.6}px) scale(${drift * punch})`;
    S.style.filter = blur > 0.5 ? 'url(#mb)' : ''; mbb.setAttribute('stdDeviation', `${blur} 0`);
    gt.setAttribute('seed', 1 + (Math.round(t * 30) % 9));
    await Promise.all([...document.images].filter((i) => i.offsetParent && i.getAttribute('src')).map((i) => i.decode().catch(() => {})));
  };
}, [clips, CL, GAMES, T, TR, HITS, MT]);

const N = Math.round(T.total * fps), wall = Date.now();
for (let i = 0; i < N; i++) {
  await page.evaluate((t) => window.render(t), i / fps);
  await page.screenshot({ path: path.join(FR, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  if (i % (fps * 5) === 0) console.log(`frame ${i}/${N} (${((Date.now() - wall) / 1000).toFixed(0)} s)`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close();

// ------------------------------------------------------------------ sound: clip audio where each clip shows + SFX on the beats
const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/audio/manifest.json'), 'utf8'));
const sfx = (ev, k = 0) => path.join(ROOT, 'public', man[ev].files[k % man[ev].files.length]);
const cues = [];   // [file, at seconds, volume, start offset in the file, duration]
[0.3, 0.95, 1.6].forEach((a, i) => cues.push([sfx('punch_hit_heavy', i), a, 0.9]));
[0.05, 0.18, 0.31, 0.44].forEach((a, i) => cues.push([sfx('pop', i), a, 0.6]));
cues.push([path.join(CL, clips.matrush_hook.dir + '.wav'), T.hook, 1.0, 0, T.logo - T.hook]);
for (let i = 0; i < 13; i += 2) cues.push([sfx('pop', i), T.logo + 0.1 + i * 0.07 + 0.2, 0.55]);
cues.push([sfx('stamp'), T.logo + 1.15, 0.9]);
GAMES.forEach(([key], i) => { const at = T.mont + i * T.per; cues.push([sfx('punch_swing', i), at, 0.8]); cues.push([path.join(CL, clips[key].dir + '.wav'), at + 0.1, 0.85, 6 / 30 + 0.1, T.per - 0.1]); cues.push([sfx('punch_hit', i), at + 0.3, 0.7]); });
TR.forEach(([b, type], j) => {            // every transition has its own sound: goo = wet clay roll, splat = splat, whip = swish
  if (type === 'goo') { cues.push([sfx('throw', j), b - 0.26, 0.8]); cues.push([sfx('splat', j), b - 0.08, 0.9]); cues.push([sfx('splat', j + 3), b + 0.12, 0.6]); }
  if (type === 'splat') { cues.push([sfx('splat', j + 1), b - 0.12, 1.0]); cues.push([sfx('land_heavy', j), b - 0.1, 0.7]); }
  if (type === 'whip') { cues.push([sfx('punch_swing', j), b - 0.14, 1.0]); cues.push([sfx('throw', j + 1), b - 0.05, 0.6]); }
});
cues.push([sfx('throw', 2), T.mont - 0.32, 0.9]);   // zoom-through
cues.push([path.join(CL, clips.elimination.dir + '.wav'), T.grid, 0.6, 0, 2.6]);
for (let k = 0; k < 9; k++) cues.push([sfx('countdown_tick'), T.grid + 0.5 + k * 0.15, 0.5]);
cues.push([sfx('punch_hit_heavy', 1), T.grid + 1.9, 1.0]);
cues.push([sfx('punch_hit_heavy', 2), T.stats, 0.8]); for (let j = 0; j < 5; j++) cues.push([sfx('pop', j), T.stats + 0.3 + j * 0.1, 0.6]);
cues.push([sfx('punch_hit_heavy', 3), T.stats + 1.1, 0.8]); for (let j = 0; j < 4; j++) cues.push([sfx('pop', j), T.stats + 1.3 + j * 0.1, 0.5]);
cues.push([sfx('stamp', 1), T.end, 1.0]); cues.push([sfx('crowd_cheer'), T.end + 0.3, 0.45]); cues.push([sfx('powerup_pickup'), T.end + 0.6, 0.6]);
const ins = [], fl = [];
cues.forEach(([f, at, vol, st = 0, dur], i) => { ins.push('-i', f); fl.push(`[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=start=${st}${dur ? `:duration=${dur}` : ''},asetpts=PTS-STARTPTS,volume=${vol},adelay=${Math.round(at * 1000)}:all=1[a${i}]`); });
const wav = path.join(AD, 'ad.wav');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...ins, '-filter_complex', fl.join(';') + ';' + cues.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${cues.length}:normalize=0:duration=longest,atrim=duration=${T.total},alimiter=limit=0.8[o]`, '-map', '[o]', wav]);
const mp4 = path.join(AD, 'ProjectMayhem_ad.mp4');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(FR, 'f%05d.jpg'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', mp4]);
console.log('wrote ' + path.relative(ROOT, mp4) + `  (${N} frames, ${cues.length} sound cues)`);
if (arg('vertical', '')) {
  const v = path.join(AD, 'ProjectMayhem_ad_9x16.mp4');
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', mp4, '-filter_complex', '[0:v]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.08[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', v]);
  console.log('wrote ' + path.relative(ROOT, v));
}
process.exit(0);
