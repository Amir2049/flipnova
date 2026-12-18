// MIZAN punch strip: one real punch landing, frame by frame, from a fixed side camera (and the game camera).
//   node mizan/punchstrip.mjs [--a titan] [--b relampago] [--frames 36] [--every 2] [--tag before] [--out out/punch]
// The attacker presses punch once (real input); every sim frame is 1/60 s. For each kept frame it saves a close side
// crop of both wrestlers, then tiles them into <tag>_<a>.png. It also logs, per frame, how far the fist is from the
// shoulder (in body radii), the victim's speed, hit-stop and flash, into <tag>_<a>.json. Nothing is posed by hand.
import path from 'path'; import fs from 'fs';
import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/punch')); fs.mkdirSync(out, { recursive: true });
const A = arg('a', 'titan'), B = arg('b', 'relampago'), N = +arg('frames', 36), EVERY = +arg('every', 2), TAG = arg('tag', 'now');
const GAP = +arg('gap', 0.85), W = 960, H = 540;
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=7`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([A, B, GAP]) => {
  MIZAN.manual(true); MIZAN.setPost(true);
  MIZAN.start([{ char: A }, { char: B }]);
  const g = MIZAN.game; let n = 0; while (g.match.state !== 'fight' && n++ < 600) g.frame(1 / 60, false);
  MIZAN.input('v0', {}); MIZAN.input('v1', {});
  MIZAN.place(0, 0, 4.0, 0); MIZAN.place(1, 0, 4.0 + GAP, Math.PI);
  for (let i = 0; i < 70; i++) g.frame(1 / 60, false);   // settle into the guard
  g.fighters[1].ai = null;
  const cv = g.stage.renderer.domElement; for (const e of document.body.querySelectorAll('*')) if (e !== cv && !e.contains(cv)) e.style.visibility = 'hidden';
}, [A, B, GAP]);
const rows = [], files = [];
for (let i = 0; i < N; i++) {
  const r = await page.evaluate(([i, GAP]) => {
    const g = MIZAN.game, T = MIZAN.THREE, a = g.fighters[0], b = g.fighters[1];
    if (i === 0) MIZAN.input('v0', { punch: true }); if (i === 2) MIZAN.input('v0', {});
    g.frame(1 / 60, false);
    const cam = g.stage.camera, cz = 4.0 + GAP / 2;
    cam.position.set(3.4, 1.35, cz + 0.4); cam.fov = 28; cam.updateProjectionMatrix(); cam.lookAt(0, 0.55, cz); g.render(1 / 60);
    const sh = new T.Vector3(), hd = new T.Vector3(), S = a.punchRight ? 'R' : 'L';
    a.anim.bones['upperarm' + S].getWorldPosition(sh); a.anim.bones['hand' + S].getWorldPosition(hd);
    const v = b.body.linvel();
    return { i, t: +(i / 60).toFixed(3), punchMs: Math.round((a.punchMs ?? 0) * 1000), reach: +(sh.distanceTo(hd)).toFixed(3),
      handFwd: +((hd.z - a.body.translation().z)).toFixed(3), hitStop: +g.hitStopT.toFixed(3), flash: +(b.hitFlash || 0).toFixed(2),
      vSpeed: +Math.hypot(v.x, v.z).toFixed(2), vState: b.state, vHp: Math.round(b.hp), hit: !!a.lastPunch };
  }, [i, GAP]);
  rows.push(r);
  if (i % EVERY === 0) { const f = path.join(out, `_f${String(files.length).padStart(3, '0')}.png`); await page.screenshot({ path: f, clip: { x: 300, y: 60, width: 360, height: 420 } }); files.push(f); }
}
fs.writeFileSync(path.join(out, `${TAG}_${A}.json`), JSON.stringify(rows, null, 1));
const cols = Math.min(files.length, 9), rowsN = Math.ceil(files.length / cols);
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '1', '-i', path.join(out, '_f%03d.png'), '-vf', `scale=180:-1,tile=${cols}x${rowsN}`, '-frames:v', '1', path.join(out, `${TAG}_${A}.png`)], { stdio: 'inherit' });
for (const f of fs.readdirSync(out).filter((f) => f.startsWith('_f'))) fs.unlinkSync(path.join(out, f));
for (const r of rows) console.log(JSON.stringify(r));
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); errs.slice(0, 5).forEach((e) => console.log(e));
await browser.close(); srv.stop?.(); process.exit(0);
