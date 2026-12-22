// MIZAN face check: every cast member's face rig in the real game, one close-up per expression (--expr all = the whole library).
//   node mizan/faces.mjs [--ode 1] [--cast titan,calabaza] [--out out/faces]
// Each face is pushed on the fighter's own face director (src/game/expressions.js), the way hits, KOs and taunts do it.
// Writes <expr>@<char>.png and a contact sheet faces.png (ffmpeg).
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/faces')); fs.mkdirSync(out, { recursive: true });
const CAST = arg('cast', 'relampago,titan,hueso,calabaza,gallo').split(',');
// --expr all: the whole library (src/game/expressions.js); else a short list or --expr joy,rage,…
import { FACES } from '../src/game/expressions.js';
const want = arg('expr', 'neutral,angry,furious,happy,laugh,scared,cry,shock,dizzy,bleh,love,sleepy');
const LIB = Object.keys(FACES), NAMES = want === 'all' ? LIB : want.split(',').filter((k) => LIB.includes(k));
const S = 560;
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: S, height: S });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=7${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const files = [];
for (const c of CAST) {
  for (const name of NAMES) {
    const r = await page.evaluate(([c, name]) => {
      MIZAN.manual(true); MIZAN.setPost(false);
      MIZAN.start([{ char: c }, { char: 'titan' }]);
      const g = MIZAN.game, T = MIZAN.THREE;
      let n = 0; while (g.match.state !== 'fight' && n++ < 600) g.frame(1 / 60, false);
      MIZAN.input('v0', {}); MIZAN.input('v1', {});
      MIZAN.place(1, 9, -6, 0); MIZAN.place(0, -3, 3, 0);
      const f = g.fighters[0], a = f.anim;
      const orig = f._animState.bind(f);
      f._animState = (x) => ({ ...orig(x), lookYaw: 0 });
      a.faces.push(name, 99, 99);
      for (let k = 0; k < 50; k++) { a.blinkB = 0; a.blink = 0; a._eyeStep = 1; f.idleT = 0; a.idle = null; g.frame(1 / 60, false); }
      const h = new T.Vector3(); a.bones.head.getWorldPosition(h);
      const top = new T.Vector3(); f.model.updateMatrixWorld(true);
      const box = new T.Box3().setFromObject(f.model); const hy = (h.y + box.max.y) / 2;
      const cam = g.stage.camera, yw = f.yaw, d = 2.2;
      for (const e of document.body.querySelectorAll('*')) if (e !== g.stage.renderer.domElement && !e.contains(g.stage.renderer.domElement)) e.style.visibility = 'hidden';
      cam.position.set(h.x + Math.sin(yw) * d, hy + 0.15, h.z + Math.cos(yw) * d); cam.fov = 17; cam.updateProjectionMatrix();
      cam.lookAt(h.x, hy - 0.02, h.z); g.render(1 / 60);
      f._animState = orig;
      return { face: a.faces.name };
    }, [c, name]);
    const file = path.join(out, `${name}@${c}.png`);
    await page.screenshot({ path: file });
    files.push(file);
    console.log(`${(name + '@' + c).padEnd(20)} ${JSON.stringify(r)}`);
  }
}
// contact sheet: one row per character, one column per expression
const cols = CAST.length === 1 ? 9 : NAMES.length, rows = Math.ceil(files.length / cols), t = 220;
const inputs = files.flatMap((f) => ['-i', f]);
const lay = files.map((_, i) => `${(i % cols) * t}_${Math.floor(i / cols) * t}`).join('|');
const scale = files.map((_, i) => `[${i}:v]scale=${t}:${t}[s${i}]`).join(';');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${scale};${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${lay}`, path.join(out, `faces_${CAST[0]}.png`)]);
console.log('sheet:', path.join(out, `faces_${CAST[0]}.png`), `(${rows} x ${cols}: ${NAMES.join(', ')})`);
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors:', errs.length); errs.slice(0, 5).forEach((e) => console.log('  ', e.slice(0, 300)));
await browser.close(); srv.stop(); process.exit(0);
