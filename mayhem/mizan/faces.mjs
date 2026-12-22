// MIZAN face check: every cast member's face rig in the real game, one close-up per expression.
//   node mizan/faces.mjs [--ode 1] [--cast titan,calabaza] [--out out/faces]
// The fighter's animation state is overridden for the shot (the same fields fighter.js sets from
// real events: grudge after a hit, gloat after a KO, laugh at someone else's KO, a bomb nearby, ...).
// Writes <expr>@<char>.png and a contact sheet faces.png (ffmpeg).
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/faces')); fs.mkdirSync(out, { recursive: true });
const CAST = arg('cast', 'relampago,titan,hueso,calabaza,gallo').split(',');
const EXPR = {
  neutral: {},
  angry: { grudge: 1 },
  joy: { gloat: 1 },
  laugh: { laugh: 1 },
  scared: { danger: 1 },
  pain: { flinch: 1 },
  surprise: { surprise: 1 },
};
const S = 560;
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: S, height: S });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=7${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const files = [];
for (const c of CAST) {
  for (const [name, ov] of Object.entries(EXPR)) {
    const r = await page.evaluate(([c, ov]) => {
      MIZAN.manual(true); MIZAN.setPost(false);
      MIZAN.start([{ char: c }, { char: 'titan' }]);
      const g = MIZAN.game, T = MIZAN.THREE;
      let n = 0; while (g.match.state !== 'fight' && n++ < 600) g.frame(1 / 60, false);
      MIZAN.input('v0', {}); MIZAN.input('v1', {});
      MIZAN.place(1, 9, -6, 0); MIZAN.place(0, -3, 3, 0);
      const f = g.fighters[0], a = f.anim;
      const { flinch, ...rest } = ov;
      const orig = f._animState.bind(f);
      f._animState = (x) => ({ ...orig(x), lookYaw: 0, ...rest });
      for (let k = 0; k < 50; k++) { a.blinkB = 0; a.blink = 0; a._eyeStep = 1; if (flinch) a.flinch = 1; g.frame(1 / 60, false); }
      const h = new T.Vector3(); a.bones.head.getWorldPosition(h);
      const top = new T.Vector3(); f.model.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(f.model); const hy = (h.y + box.max.y) / 2;
      const cam = g.stage.camera, yw = f.yaw, d = 2.2;
      for (const e of document.body.querySelectorAll('*')) if (e !== g.stage.renderer.domElement && !e.contains(g.stage.renderer.domElement)) e.style.visibility = 'hidden';
      cam.position.set(h.x + Math.sin(yw) * d, hy + 0.15, h.z + Math.cos(yw) * d); cam.fov = 17; cam.updateProjectionMatrix();
      cam.lookAt(h.x, hy - 0.02, h.z); g.render(1 / 60);
      f._animState = orig;
      const mood = Object.fromEntries(Object.entries(a.mood).map(([k, v]) => [k, +v.toFixed(2)]));
      const emo = Object.fromEntries(Object.entries(a.emo).map(([k, v]) => [k, +v.toFixed(2)]));
      return { face: !!a.face, mood, emo };
    }, [c, ov]);
    const file = path.join(out, `${name}@${c}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    console.log(`${(name + '@' + c).padEnd(20)} ${JSON.stringify(r)}`);
  }
}
// contact sheet: one row per character, one column per expression
const cols = Object.keys(EXPR).length, rows = CAST.length, t = 220;
const inputs = files.flatMap((f) => ['-i', f]);
const lay = files.map((_, i) => `${(i % cols) * t}_${Math.floor(i / cols) * t}`).join('|');
const scale = files.map((_, i) => `[${i}:v]scale=${t}:${t}[s${i}]`).join(';');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${scale};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}`, path.join(out, 'faces.png')]);
console.log('sheet:', path.join(out, 'faces.png'), `(${rows} x ${cols}: ${Object.keys(EXPR).join(', ')})`);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors:', errs.length); errs.slice(0, 5).forEach((e) => console.log('  ', e.slice(0, 300)));
await browser.close(); srv.stop(); process.exit(0);
