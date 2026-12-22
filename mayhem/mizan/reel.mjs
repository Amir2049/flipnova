// MIZAN reel: every fighter's taunt, a face, and the signature on a real opponent, filmed in the running game (no sound).
//   node mizan/reel.mjs [--cast titan,…] [--quality high] [--out out/reel] → <first>.mp4 (24 fps, the game's own pose rate)
// Moves come from button presses and physics. Staged: who stands where, the wait before the move, and the camera.
import path from 'path'; import fs from 'fs'; import { spawn } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const out = path.resolve(ROOT, arg('out', 'out/reel')); fs.mkdirSync(out, { recursive: true });
const cast = arg('cast', 'titan').split(','), W = 768, H = 432;
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=${arg('quality', 'low')}&seed=7&ode=1`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', path.join(out, `${cast[0]}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
for (const c of cast) {
  await page.evaluate(async (c) => {
    const M = window.MIZAN, foe = { titan: 'gallo', faraon: 'calabaza', yeti: 'relampago', buzo: 'croco', calabaza: 'yeti' }[c] || 'titan', { SIGNATURES } = await import('/src/game/signature.js'), { CHARACTERS } = await import('/src/game/assets.js');
    M.manual(true); M.setPost(false); M.start([{ char: c }, { char: foe }]); M.skipIntro(); const g = M.game; M.input('v0', {}); M.input('v1', {});
    for (const it of [...g.items.list]) g.items.remove(it); for (const x of g.fighters) x.invuln = 0;
    for (const e of document.body.querySelectorAll('*')) if (!e.closest('#reel') && e !== g.stage.renderer.domElement && !e.contains(g.stage.renderer.domElement)) e.style.visibility = 'hidden';
    let t = document.getElementById('reel'); if (!t) { t = document.createElement('div'); t.id = 'reel'; t.style.cssText = "position:fixed;left:44px;bottom:26px;z-index:99;font:42px/1 'Lilita One';color:#fff4df;text-shadow:0 5px 0 #3a2418"; document.body.append(t); }
    t.innerHTML = `${CHARACTERS[c].name}<div style="font-size:23px;color:#ffe25a;margin-top:6px">${SIGNATURES[c].name}</div>`;
    const far = { titan: 1.7, relampago: 2.6, cacto: 1.4, yeti: 2.8, robot: 2.8, hueso: 2.8, croco: 1.2, gallo: 0.95, hongo: 1.3, pulpo: 3, buzo: 2.2, faraon: 2.8, calabaza: 1.6 }[c];
    M.place(0, -2, 5.6, 0.45); M.place(1, -2 + far, 5.6, -Math.PI / 2); M.step(16); g.fighters[0].sig.reset(99);
    window.R = { t: 0, T: g.fighters[0].P.taunt.dur, a: 0, cam: null, far };
  }, c);
  for (let i = 0; i < 24 * 6; i++) {
    const done = await page.evaluate(() => {
      const M = window.MIZAN, g = M.game, [f] = g.fighters, R = window.R, t = R.t, T = R.T, V = M.THREE.Vector3;
      const A = T + 0.15;                                     // taunt, then turn, wind up, fire
      M.input('v0', t < 0.08 ? { taunt: true } : t > A && t < A + 0.12 ? { mx: 0.4 } : t > A + 0.2 && t < A + 1.05 ? { punch: true } : {});
      if (t > A && t < A + 0.2) f.sig.cd = 0;
      for (const s of [1 / 60, 1 / 60, 1 / 120]) g.frame(s, false); R.t += 1 / 24;
      const p = f.center(new V()), k = Math.min(1, Math.max(0, (t - A + 0.1) / 0.35)), e = k * k * (3 - 2 * k), x0 = -2;
      const at = new V(p.x, p.y + 0.38, p.z).lerp(new V(x0 + 1.5, 0.95, 5.6), e), from = new V(p.x + 1.5, p.y + 0.75, p.z + 3.1).lerp(new V(x0 + 2.1, 2.1, 11.2), e);
      const cam = g.stage.camera; cam.position.copy(from); cam.fov = 34; cam.updateProjectionMatrix(); cam.lookAt(at); cam.updateMatrixWorld(); g.render(1 / 24);
      return t > A + 2.45;
    });
    ff.stdin.write(await page.screenshot({ type: 'jpeg', quality: 93, timeout: 120000 })); if (done) break;
  }
  console.log(c);
}
ff.stdin.end(); await new Promise((r) => ff.on('close', r));
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors:', errs.length); errs.slice(0, 3).forEach((e) => console.log(e.slice(0, 300)));
await browser.close(); srv.stop(); process.exit(0);
