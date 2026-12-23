// Every head on every body (and every pair of arms, or legs), so a gap at a neck, a shoulder or a hip cannot hide. Also
// says what one mix costs to build.   node mizan/mixsheet.mjs [--part h|a|l] [--turn 0.5]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.join(ROOT, 'out/mix'), part = arg('part', 'h'), turn = +arg('turn', 0.5); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=1`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
for (const half of [0, 1]) {
  const r = await page.evaluate(async ([part, turn, half]) => {
    const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => import('three')), G = MIZAN.game, R = G.stage.renderer, K = ['titan', 'relampago', 'cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza'], rows = half ? K.slice(7) : K.slice(0, 7), ms = [];
    const S = new THREE.Scene(); S.environment = G.stage.envTex; S.environmentIntensity = 0.5; const L = new THREE.DirectionalLight(0xfff0d8, 3); L.position.set(-1.5, 2.5, 3); S.add(L, new THREE.HemisphereLight(0xdfeaff, 0xb08a60, 1.1)); S.background = new THREE.Color(0x8fb6d8);
    const w = 1.25, h = 1.5; rows.forEach((b, y) => K.forEach((o, x) => { const M = { h: b, b, a: b, l: b }; M[part] = o; const t = performance.now(), m = G.assets.character(`mix:${M.h}.${M.b}.${M.a}.${M.l}:0000`, {}); ms.push(performance.now() - t); m.position.set(x * w, -y * h, 0); m.rotation.y = turn; S.add(m); m.updateMatrixWorld(true); }));
    const W = K.length * w, H = rows.length * h, cam = new THREE.OrthographicCamera(-w / 2, W - w / 2, h, h - H, -20, 20), pw = 1690, ph = Math.round(pw * H / W), rt = new THREE.WebGLRenderTarget(pw, ph, { samples: 4 }); cam.position.z = 6; cam.updateMatrixWorld();
    R.setRenderTarget(rt); R.clear(); R.render(S, cam); const calls = R.info.render.calls, px = new Uint8Array(pw * ph * 4); R.readRenderTargetPixels(rt, 0, 0, pw, ph, px); R.setRenderTarget(null);
    const c = document.createElement('canvas'); c.width = pw; c.height = ph; const x = c.getContext('2d'), im = x.createImageData(pw, ph); for (let y = 0; y < ph; y++) im.data.set(px.subarray((ph - 1 - y) * pw * 4, (ph - y) * pw * 4), y * pw * 4); for (let i = 0; i < im.data.length; i++) if (i % 4 < 3) { const v = im.data[i] / 255; im.data[i] = 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); } else im.data[i] = 255;
    x.putImageData(im, 0, 0); ms.sort((a, b) => a - b); return { url: c.toDataURL(), calls: calls / (rows.length * K.length), med: ms[ms.length >> 1], max: ms[ms.length - 1] };
  }, [part, turn, half]);
  fs.writeFileSync(path.join(out, `sheet_${part}${half}.png`), Buffer.from(r.url.split(',')[1], 'base64')); console.log(`wrote out/mix/sheet_${part}${half}.png  build ${r.med.toFixed(0)} ms (median), ${r.max.toFixed(0)} ms (worst), ${r.calls.toFixed(1)} draw calls each`);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
