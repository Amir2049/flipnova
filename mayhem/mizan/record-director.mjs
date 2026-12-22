// MIZAN "TV director" recording: the REAL match and its REAL audio (as record.mjs), but the shot cuts to a
// close-up of a fighter's face whenever something shows on it (a laugh, a gloat, a glare after a hit, the
// panic of being carried), and holds on the winner's victory hops at the end.
//   node mizan/record-director.mjs --players relampago,titan,hueso,calabaza --lives 1 --rounds 1 --tag faces
// Only the camera is moved, after the game's own frame; the game camera state is never touched, so the
// simulation is identical to an undirected recording. HUD/DOM is hidden during close-ups.
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const fps = +arg('fps', 30), maxSecs = +arg('max', 120), tail = +arg('tail', 7), tag = arg('tag', 'director');
const out = path.resolve(ROOT, arg('out', 'out/video')); fs.mkdirSync(out, { recursive: true });
const frameDir = path.join(out, `${tag}_frames`); fs.rmSync(frameDir, { recursive: true, force: true }); fs.mkdirSync(frameDir);
const players = arg('players', 'relampago,titan,hueso,calabaza').split(',').map((c, i) => ({ bot: true, char: c, pal: 0, skill: 0.8 }));
const W = +arg('w', 1280), H = +arg('h', 720);

const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'high')}&seed=${arg('seed', 2024)}${arg('ode', '1') !== '0' ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([p, lives, rounds]) => {
  const g = MIZAN.game; g.settings.lives = lives; g.settings.roundsToWin = rounds;
  MIZAN.manual(true); MIZAN.start(p);
  // director state lives in the page
  window.__dir = { shot: 'wide', who: -1, t: 0, wideT: 2.5 };
}, [players, +arg('lives', 1), +arg('rounds', 1)]);
const t0 = await page.evaluate(() => MIZAN.clock());
let i = 0, endAt = -1; const cuts = [];
const wall = Date.now();
while (i < maxSecs * fps) {
  const st = await page.evaluate((dt) => {
    MIZAN.step(1, dt);
    const g = MIZAN.game, T = MIZAN.THREE, D = window.__dir, m = g.match;
    D.t += dt;
    // what is worth a close-up right now: score each fighter by what its face is doing
    const score = (f) => {
      if (f.state !== 'normal' && !f.heldBy) return 0;
      const e = f.emo;
      return Math.max(e.laugh > 0 ? 1.0 : 0, e.gloat > 0 ? 1.1 : 0, f.heldBy ? 0.9 : 0, e.surprise > 0 ? 0.8 : 0, f.anim.flinch > 0.6 ? 0.7 : 0, e.grudge > 3.2 ? 0.6 : 0, f._danger() > 0.5 ? 0.55 : 0);
    };
    const end = m.state === 'roundEnd' || m.state === 'results';
    let label = '';
    if (end) {
      const w = m.champion || m.winner; D.shot = w ? 'win' : 'wide'; D.who = g.fighters.indexOf(w);
    } else if (D.shot === 'close') {
      const fw = g.fighters[D.who];
      if (fw.state !== 'normal' && !fw.heldBy || D.t > 2.2 || (D.t > 1.2 && score(fw) < 0.3)) { D.shot = 'wide'; D.t = 0; }   // never hold on someone who just vanished
    } else if (D.t > D.wideT) {
      let best = -1, bs = 0.5; g.fighters.forEach((f, k) => { const s = score(f); if (s > bs) { bs = s; best = k; } });
      if (best >= 0) { D.shot = 'close'; D.who = best; D.t = 0; D.wideT = 1.6; }
    }
    const cv = g.stage.renderer.domElement;
    const hide = D.shot !== 'wide';
    for (const el of document.body.children) if (el !== cv && !el.contains(cv)) el.style.visibility = hide ? 'hidden' : '';
    if (D.shot !== 'wide' && D.who >= 0) {
      const f = g.fighters[D.who], a = f.anim, h = new T.Vector3();
      a.bones.head.getWorldPosition(h);
      const close = D.shot === 'close', yw = f.yaw + (close ? 0.25 : 0.5), dist = close ? 2.4 : 4.2;
      const cam = g.stage.camera;
      if (!D.sm || D.lastWho !== D.who || D.lastShot !== D.shot) D.sm = h.clone();   // a cut: snap; inside a shot: follow smoothly
      D.sm.lerp(h, close ? 0.25 : 0.12); D.lastWho = D.who; D.lastShot = D.shot;
      const aimY = close ? D.sm.y + 0.05 : D.sm.y - 0.2;
      cam.position.set(D.sm.x + Math.sin(yw) * dist, aimY + (close ? 0.75 : 1.1), D.sm.z + Math.cos(yw) * dist);   // from above the ring ropes
      cam.fov = close ? 24 : 34; cam.updateProjectionMatrix(); cam.lookAt(D.sm.x, aimY, D.sm.z);
      g.render(dt);
      label = `${D.shot}:${f.charKey || f.name}`;
    }
    return { state: m.state, label, shot: D.shot };
  }, 1 / fps);
  await page.screenshot({ path: path.join(frameDir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  if (st.label && (!cuts.length || cuts[cuts.length - 1].label !== st.label)) cuts.push({ t: +(i / fps).toFixed(2), label: st.label });
  if (!st.label && cuts.length && cuts[cuts.length - 1].label !== 'wide') cuts.push({ t: +(i / fps).toFixed(2), label: 'wide' });
  if (endAt < 0 && st.state === 'results') endAt = i + tail * fps;
  if (endAt >= 0 && i >= endAt) break;
  if (i % (fps * 5) === 0) console.log(`frame ${i}  ${st.state}  (${((Date.now() - wall) / 1000).toFixed(0)}s)`);
  i++;
}
const N = i + 1;
const t1 = await page.evaluate(() => MIZAN.clock());
const { b64, voices } = await page.evaluate(([a, b]) => MIZAN.renderAudio(a, b), [t0, t1]);
const wav = path.join(out, `${tag}.wav`); fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
const events = await page.evaluate(() => MIZAN.events());
fs.writeFileSync(path.join(out, `${tag}_events.json`), JSON.stringify({ cuts, events }, null, 1));
await browser.close(); srv.stop();
const mp4 = path.join(out, `${tag}.mp4`);
execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frameDir, 'f%05d.jpg'), '-i', wav,
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-c:a', 'aac', '-b:a', '160k', '-shortest', mp4]);
fs.rmSync(frameDir, { recursive: true, force: true });
console.log(`wrote ${path.relative(ROOT, mp4)}  (${N} frames, ${(N / fps).toFixed(1)} s, audio ${voices} voices)`);
console.log('cuts:', cuts.map((c) => `${c.t}s ${c.label}`).join(' | '));
process.exit(0);
