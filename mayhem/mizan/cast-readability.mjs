// MIZAN cast readability: the current fighters and the prototype cast (public/models/proto/*.glb)
// side by side on the real arena, shot with the REAL game camera, plus a black-silhouette pass.
//   node mizan/cast-readability.mjs [--out out/cast]
// Writes: game_close.png (two-player framing), game_wide.png (camera zoomed out as far as a
// 4-player spread takes it), silhouette_*.png, and rects.json (each model's screen rectangle).
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const out = path.resolve(ROOT, arg('out', 'out/cast')); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=5`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });

await page.evaluate(async () => {
  const G = MIZAN.game, A = await import('/src/game/assets.js'), C = await import('/src/render/clayMaterial.js'), THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null);
  MIZAN.manual(true);
  MIZAN.start([{ char: 'titan', dev: 'v0' }, { char: 'relampago', dev: 'v1' }]); MIZAN.skipIntro(); MIZAN.step(2);
  for (const it of [...G.items.list]) G.items.remove(it);
  const Z = 5.6;
  MIZAN.place(0, -5.0, Z, 0); MIZAN.place(1, -3.1, Z, 0); MIZAN.step(200);   // past the FIGHT! banner
  const protos = [['relampago', -1.0, 0.97], ['titan', 1.25, 1.0], ['hueso', 3.4, 0.97], ['calabaza', 5.5, 0.97], ['gallo', 7.5, 0.97]];
  window.__cast = [];
  for (const [n, x, s] of protos) {
    const g = await A.loadGLB(`models/proto/proto_${n}.glb`);
    const r = g.scene; C.clayify(r); r.scale.setScalar(s); r.position.set(x, 0, Z);
    r.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    G.scene.add(r); window.__cast.push({ name: 'new ' + n, obj: r });
  }
  window.__cast.unshift({ name: 'current titan', obj: G.fighters[0].model }, { name: 'current relampago', obj: G.fighters[1].model });
});

const shoot = async (tag, spread) => {
  const rects = await page.evaluate((spread) => {
    const G = MIZAN.game, cam = G.camera, Z = 5.6;
    const pts = spread ? [{ x: -11, y: 0.6, z: -6 }, { x: 11, y: 0.6, z: 7.5 }, { x: -5, y: 0.6, z: Z }, { x: 9, y: 0.6, z: Z }]
      : [{ x: -5, y: 0.6, z: Z }, { x: 9, y: 0.6, z: Z }];
    const V = G.fighters[0].center().constructor;
    cam.update(0, pts.map((p) => new V(p.x, p.y, p.z)), { snap: true });
    G.stage.render(0, G.time);
    const c = G.stage.camera, W = G.stage.renderer.domElement.clientWidth, H = G.stage.renderer.domElement.clientHeight;
    return window.__cast.map(({ name, obj }) => {
      obj.updateMatrixWorld(true);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      obj.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox;
        for (let i = 0; i < 8; i++) {
          const v = new V(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).project(c);
          const sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
          x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
        }
      });
      return { name, rect: [x0, y0, x1, y1].map((v) => Math.round(v)), fov: +c.fov.toFixed(1) };
    });
  }, spread);
  await page.screenshot({ path: path.join(out, `game_${tag}.png`) });
  // silhouette pass: everything flat black on white, arena hidden, no post
  await page.evaluate(async () => {
    const G = MIZAN.game, black = new (G.fighters[0].shieldMesh.material.constructor.prototype.constructor === undefined ? Object : G.fighters[0].shieldMesh.material.constructor)();
    window.__sil = { bg: G.scene.background, fog: G.scene.fog, post: G.stage.post, hidden: [] };
    G.scene.traverse((o) => { if (o.isMesh && !window.__cast.some((c) => { let p = o; while (p) { if (p === c.obj) return true; p = p.parent; } return false; })) { if (o.visible) { o.visible = false; window.__sil.hidden.push(o); } } });
    for (const c of window.__cast) c.obj.traverse((o) => { if (o.isMesh) { o.userData.m = o.material; o.material = o.material.clone(); o.material.color?.set(0); o.material.emissive?.set(0); o.material.map = null; o.material.onBeforeCompile = () => {}; o.material.metalness = 0; o.material.roughness = 1; o.material.envMapIntensity = 0; o.material.sheen = 0; o.material.clearcoat = 0; o.material.needsUpdate = true; } });
    G.scene.background = G.scene.background?.isColor ? G.scene.background.clone().set(0xffffff) : new G.scene.fog.color.constructor(0xffffff);
    G.scene.fog = null; G.stage.post = false;
    const cv = G.stage.renderer.domElement; window.__sil.dom = [...document.body.querySelectorAll('*')].filter((e) => e !== cv && !e.contains(cv) && e.style.visibility !== 'hidden');
    for (const e of window.__sil.dom) e.style.visibility = 'hidden';
    G.stage.render(0, G.time);
  });
  await page.screenshot({ path: path.join(out, `silhouette_${tag}.png`) });
  await page.evaluate(() => {
    const G = MIZAN.game, s = window.__sil;
    for (const o of s.hidden) o.visible = true;
    for (const e of s.dom) e.style.visibility = '';
    for (const c of window.__cast) c.obj.traverse((o) => { if (o.isMesh && o.userData.m) { o.material = o.userData.m; delete o.userData.m; } });
    G.scene.background = s.bg; G.scene.fog = s.fog; G.stage.post = s.post;
  });
  return rects;
};

const res = { close: await shoot('close', false), wide: await shoot('wide', true) };
fs.writeFileSync(path.join(out, 'rects.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify(res));
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors', errs.length, errs.slice(0, 3));
await browser.close(); srv.stop(); process.exit(0);
