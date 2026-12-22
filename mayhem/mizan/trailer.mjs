// MIZAN trailer: a party-game trailer cut from the REAL game. Every shot is a real round played by bots, captured
// frame by frame (fixed 1/fps steps) with the game's own camera and its own sound effects re-rendered from the audio
// log. No music, no generated imagery: title cards are the game's own title screen, captions are page text in the
// game's font (Lilita One). Hook first, then the logo, a fast mini-game montage, and the end card.
//   node mizan/trailer.mjs [--fps 30] [--w 1280 --h 720] [--seed 7] [--vertical 1]
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const fps = +arg('fps', 30), W = +arg('w', 1280), H = +arg('h', 720);
// --clean 1: raw clips for the motion-graphics ad (mizan/ad.mjs): no title shots, no captions, frames + wav kept
const clean = !!arg('clean', '');
const out = path.resolve(ROOT, clean ? 'out/ad/clips' : 'out/trailer'); fs.mkdirSync(out, { recursive: true });
// [mode, start when (G, R, t = seconds of fight), seconds, caption, sub-caption]
const SHOTS = [
  ['matrush', 'R.phase === "rush" && R.t < 0.55', 2.4, '', ''],                       // hook: the stamp comes down
  ['TITLE', '', 2.6, '', ''],
  ['rollingpin', 'R.pins.length > 0', 3.2, 'ROLLING PIN', 'jump it or get flattened'],
  ['meltdown', 't > 5.5', 3.0, 'MELTDOWN', 'every step cracks the clay'],
  ['matrush', 'R.phase === "rush" && R.t < 3.4', 3.0, 'MAT RUSH', 'one mat too few'],
  ['gemrush', 't > 9', 2.8, 'GEM RUSH', 'grab the gems · punch them loose'],
  ['balloons', 't > 6', 2.8, 'BALLOON BRAWL', 'pop or be popped'],
  ['hotclay', 't > 5', 2.6, 'HOT CLAY', "don't be holding it"],
  ['paint', 't > 9', 2.6, 'PAINT CLAY', 'cover the island in your colour'],
  ['sumo', 't > 4', 2.6, 'CLAY SUMO', 'shove them off the ring'],
  ['elimination', 't > 7', 3.0, 'ELIMINATION', 'bombs · grabs · last one standing'],
  ['TITLE', '', 4.2, '27 GAME MODES · 5 WORLDS', 'up to 4 players · one couch · total clay mayhem'],
];
const PLAYERS = ['titan', 'relampago', 'hueso', 'calabaza'].map((char, i) => ({ bot: true, char, pal: i >> 1, skill: 0.85 }));

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=${arg('seed', 7)}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(() => document.fonts.ready);

// title shots: the real title screen with its menu hidden and the logo centred; captions bottom-right in play
// (the kill feed lives bottom-left), centred under the logo on title shots
const titleLook = (on, end) => page.evaluate(([on, end]) => {
  let st = document.getElementById('trl-css'); if (!st) { st = document.createElement('style'); st.id = 'trl-css'; document.head.append(st); }
  st.textContent = on ? `.menu,.hint{display:none!important}.logo{top:${end ? 38 : 50}%!important;transform:translate(-50%,-50%) scale(1.2)!important}` : '';
}, [on, end]);
const caption = (cap, sub, centre) => page.evaluate(([cap, sub, centre]) => {
  let el = document.getElementById('trl');
  if (!el) { el = document.createElement('div'); el.id = 'trl'; document.body.append(el); }
  el.style.cssText = `position:fixed;bottom:8vh;${centre ? 'left:0;right:0;text-align:center' : 'right:5vw;text-align:right'};z-index:99999;pointer-events:none;font-family:"Lilita One",sans-serif;color:#fff4df;text-shadow:0 5px 0 #3a2418,0 10px 22px rgba(0,0,0,.4)`;
  const big = Math.round(innerHeight * (centre ? 0.075 : 0.11));
  el.innerHTML = cap ? `<div id="trl-in" style="will-change:transform"><div style="font-size:${big}px;line-height:.95;letter-spacing:.02em">${cap}</div>`
    + `<div style="font-size:${Math.round(innerHeight * 0.042)}px;margin-top:10px;background:#3a2418;display:inline-block;padding:4px 20px 8px;border-radius:40px;transform:rotate(-1.5deg);text-shadow:none">${sub}</div></div>` : '';
  el.dataset.centre = centre ? '1' : '';
}, [cap, sub, centre]);
// captions slide in with an overshoot over 8 frames and drop out over the last 5 (driven per frame: deterministic)
const captionAt = (k, n) => page.evaluate(([k, n]) => {
  const el = document.getElementById('trl-in'); if (!el) return;
  const centre = !!document.getElementById('trl').dataset.centre;
  const a = Math.min(1, k / 8), back = 1 + 2.2 * (a - 1) ** 3 + 1.2 * (a - 1) ** 2, out = centre ? 0 : Math.max(0, (k - (n - 5)) / 5);
  el.style.transform = centre ? `translateY(${(1 - back) * 40}vh) scale(${0.6 + 0.4 * back})` : `translateX(${(1 - back) * 70}vw) translateY(${out * 30}vh) rotate(${2 - 2 * a}deg)`;
  el.style.opacity = String(1 - out);
}, [k, n]);

const parts = [];
for (const [idx, [mode, cond, secs0, cap0, sub]] of SHOTS.entries()) {
  if (clean && mode === 'TITLE') continue;
  const cap = clean ? '' : cap0, secs = clean ? Math.min(secs0, 2.6) : secs0;
  const tag = `s${String(idx).padStart(2, '0')}_${mode}`, dir = path.join(out, tag); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  await page.evaluate(([mode, cond, players]) => {
    const G = MIZAN.game; MIZAN.manual(true);
    if (mode === 'TITLE') { MIZAN.ui.title(); for (let i = 0; i < 20; i++) G.frame(1 / 60, false); return; }
    G.settings.mode = mode; G.settings.roundTime = 120; MIZAN.start(players); MIZAN.skipIntro();
    for (let i = 0; i < 30 && G.match.state !== 'fight'; i++) MIZAN.step(1);
    const when = new Function('G', 'R', 't', 'return ' + cond); let t = 0;
    while (t < 45 && G.match.state === 'fight' && !when(G, G.match.rules, t)) { G.frame(1 / 60, false); t += 1 / 60; }
    MIZAN.step(1);   // one rendered frame so the camera and post effects settle on the shot
  }, [mode, cond, PLAYERS]);
  await titleLook(mode === 'TITLE', mode === 'TITLE' && !!cap); await caption(cap, sub, mode === 'TITLE');
  const t0 = await page.evaluate(() => MIZAN.clock()), N = Math.round(secs * fps), wall = Date.now();
  for (let i = 0; i < N; i++) {
    await page.evaluate((dt) => MIZAN.step(1, dt), 1 / fps);
    await captionAt(i, N);
    await page.screenshot({ path: path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  const t1 = await page.evaluate(() => MIZAN.clock());
  const { b64 } = await page.evaluate(([a, b]) => MIZAN.renderAudio(a, b), [t0, t1]);
  const wav = path.join(out, `${tag}.wav`); fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
  if (clean) { console.log(`${tag}: ${N} frames in ${((Date.now() - wall) / 1000).toFixed(0)} s`); continue; }
  const mp4 = path.join(out, `${tag}.mp4`), d = (N / fps).toFixed(3);
  // short audio fades at every cut so hard cuts don't click
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'f%05d.jpg'), '-i', wav,
    '-af', `apad,atrim=0:${d},afade=t=in:d=0.04,afade=t=out:st=${(N / fps - 0.06).toFixed(3)}:d=0.06`, '-t', d,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-r', String(fps), '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-ac', '2', mp4]);
  fs.rmSync(dir, { recursive: true, force: true }); parts.push(mp4);
  console.log(`${tag}: ${N} frames in ${((Date.now() - wall) / 1000).toFixed(0)} s`);
}
await page.evaluate(() => { document.getElementById('trl')?.remove(); document.getElementById('trl-css')?.remove(); });
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('console errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.stop();
if (clean) process.exit(0);

const list = path.join(out, 'parts.txt'); fs.writeFileSync(list, parts.map((p) => `file '${p}'`).join('\n'));
const final = path.join(out, 'ProjectMayhem_trailer.mp4');
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '19', '-preset', 'slow',
  '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', final]);
console.log('wrote ' + path.relative(ROOT, final));
if (arg('vertical', '')) {   // 9:16 for Reels/TikTok/Shorts: the full frame centred over a blurred, zoomed copy of itself
  const v = path.join(out, 'ProjectMayhem_trailer_9x16.mp4');
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', final, '-filter_complex',
    '[0:v]split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=24:2,eq=brightness=-0.08[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'copy', '-movflags', '+faststart', v]);
  console.log('wrote ' + path.relative(ROOT, v));
}
process.exit(0);
