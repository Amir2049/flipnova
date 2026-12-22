// MIZAN hero cutouts: the REAL in-game wrestlers, posed by the game's own animator (idle stance, mid-punch),
// re-rendered alone on a transparent background with a three-point "key art" light. Used by mizan/ad.mjs.
//   node mizan/heroes.mjs [--out out/ad/heroes]
// Nothing is painted or generated: each PNG is a render of the game model in the pose the game put it in.
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/ad/heroes')); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=3`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });

// render one fighter's live (posed) model into its own scene and return a PNG data URL
await page.evaluate(async () => {
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /\.vite\/deps\/three\.js/.test(n));
  const THREE = await import(url);
  window.__hero = (f, yaw = -0.45) => {
    const G = MIZAN.game, R = G.stage.renderer, m = f.model, par = m.parent;
    const save = { p: m.position.clone(), q: m.quaternion.clone(), v: m.visible }; m.visible = true;   // spawn-protection blink can hide it
    const scene = new THREE.Scene(); scene.environment = G.stage.envTex; scene.environmentIntensity = 0.5;
    const key = new THREE.DirectionalLight(0xfff0d8, 3.4); key.position.set(-2, 3, 3);
    const rim = new THREE.DirectionalLight(0xffe2a0, 3.0); rim.position.set(2.5, 2, -2.5);
    const rim2 = new THREE.DirectionalLight(0xa8c8ff, 2.2); rim2.position.set(-2.5, 1.5, -2);
    scene.add(key, rim, rim2, new THREE.HemisphereLight(0xdfeaff, 0xb08a60, 1.0));
    scene.add(m); m.position.set(0, 0, 0); m.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
    const Wd = 720, Ht = 960, cam = new THREE.PerspectiveCamera(20, Wd / Ht, 0.1, 50);
    const h = Math.max(s.y, s.x * Ht / Wd) * 1.12, dist = h / 2 / Math.tan(10 * Math.PI / 180);
    cam.position.set(c.x, c.y - s.y * 0.18, c.z + dist); cam.lookAt(c.x, c.y, c.z);   // a little below: heroic angle
    const rt = new THREE.WebGLRenderTarget(Wd, Ht, { samples: 4 });
    const prev = R.getRenderTarget(); R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(scene, cam); R.setRenderTarget(prev);
    const px = new Uint8Array(Wd * Ht * 4); R.readRenderTargetPixels(rt, 0, 0, Wd, Ht, px); rt.dispose();
    par.add(m); m.visible = save.v; m.position.copy(save.p); m.quaternion.copy(save.q);
    const cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht; const ctx = cv.getContext('2d'), img = ctx.createImageData(Wd, Ht);
    for (let y = 0; y < Ht; y++) img.data.set(px.subarray((Ht - 1 - y) * Wd * 4, (Ht - y) * Wd * 4), y * Wd * 4);
    for (let i = 0; i < img.data.length; i += 4) for (let k = 0; k < 3; k++) { const v = img.data[i + k] / 255; img.data[i + k] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); }
    ctx.putImageData(img, 0, 0); return cv.toDataURL('image/png');
  };
});

const save = (name, d) => { fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(d.split(',')[1], 'base64')); console.log('wrote ' + name); };
const groups = [['titan', 'relampago', 'hueso', 'calabaza'], ['gallo', 'titan']];
for (const chars of groups) {
  await page.evaluate((chars) => {
    const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = 'elimination'; G.settings.roundTime = 120;
    MIZAN.start(chars.map((c) => ({ char: c }))); MIZAN.skipIntro();
    for (let i = 0; i < 40 && G.match.state !== 'fight'; i++) MIZAN.step(1);
    chars.forEach((_, i) => MIZAN.place(i, -6 + i * 4, 0, 0));
    for (let i = 0; i < 90; i++) G.frame(1 / 60, false);   // settle into the idle stance
  }, chars);
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === 'titan' && chars.length === 2) continue;
    save(`${chars[i]}_stance`, await page.evaluate((i) => { __hero(MIZAN.game.fighters[i]); return __hero(MIZAN.game.fighters[i]); }, i));   // first render warms the shaders
    // the real punch: press punch for one frame, then grab the pose a few frames in, as the arm extends
    for (const k of [5, 8]) {
      const d = await page.evaluate(([i, k]) => { const G = MIZAN.game; MIZAN.input('v' + i, { punch: true }); G.frame(1 / 60, false); MIZAN.input('v' + i, {});
        for (let j = 1; j < k; j++) G.frame(1 / 60, false); const r = [__hero(G.fighters[i], -0.9), __hero(G.fighters[i], 0.7)]; for (let j = 0; j < 60; j++) G.frame(1 / 60, false); return r; }, [i, k]);
      save(`${chars[i]}_punch${k}`, d[0]); save(`${chars[i]}_punch${k}b`, d[1]);
    }
  }
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
