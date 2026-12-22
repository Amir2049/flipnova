// MIZAN acting check: film strips of what each fighter does, from the real game, on one contact sheet per kind.
//   node mizan/acting.mjs --what taunt,sig,combo,stand,win,lose,idle,run,ko [--cast titan,…] [--ode 1] [--out out/acting] [--n 6]
// One row per fighter, n frames per row. taunt / sig / combo / run come from real button presses and physics; stand and
// idle wait on the spot; lose goes through the real round end, win sets its flag. Only the camera is moved.
import path from 'path'; import fs from 'fs'; import { execFileSync } from 'child_process';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const ALL = 'titan,relampago,cacto,yeti,robot,hueso,croco,gallo,hongo,pulpo,buzo,faraon,calabaza';
const out = path.resolve(ROOT, arg('out', 'out/acting')); fs.mkdirSync(out, { recursive: true });
const cast = arg('cast', ALL).split(','), what = arg('what', 'taunt,sig').split(','), n = +arg('n', 6), W = 300, H = 270;
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=7${arg('ode', '1') === '1' ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
for (const w of what) {
  const files = [];
  for (const c of cast) {
    await page.evaluate(([c, w]) => {
      const M = window.MIZAN; M.manual(true); M.setPost(false); M.start([{ char: c }, { char: c === 'titan' ? 'relampago' : 'titan' }]);
      const g = M.game; M.skipIntro(); M.input('v0', {}); M.input('v1', {});
      for (const it of [...g.items.list]) g.items.remove(it);
      for (const e of document.body.querySelectorAll('*')) if (e !== g.stage.renderer.domElement && !e.contains(g.stage.renderer.domElement)) e.style.visibility = 'hidden';
      const f = g.fighters[0], o = g.fighters[1]; for (const x of g.fighters) x.invuln = 0;
      const solo = ['taunt', 'stand', 'idle', 'win', 'lose', 'run'].includes(w), far = { titan: 1.6, relampago: 2.4, cacto: 1.4, yeti: 2.8, robot: 2.6, hueso: 2.6, croco: 1.2, gallo: 0.95, hongo: 1.3, pulpo: 3, buzo: 2.4, faraon: 2.8, calabaza: 1.6 }[c];
      M.place(0, -1.4, 5.6, solo ? 0.35 : Math.PI / 2); M.place(1, solo ? 7 : w === 'sig' ? -1.4 + far : -0.62, solo ? -3 : 5.6, -Math.PI / 2); M.step(20);
      f.sig.cd = 0; window.__f = f; window.__w = w; window.__c = f.center(new M.THREE.Vector3());
      if (w === 'taunt') { M.input('v0', { taunt: true }); M.step(3); M.input('v0', {}); }
      if (w === 'sig') { M.input('v0', { punch: true }); M.step(38); }
      if (w === 'combo') for (const t of [0, 0.42, 0.84]) { g.later(t + 0.01, () => M.input('v0', { punch: true })); g.later(t + 0.06, () => M.input('v0', {})); }
      if (w === 'win') f.celebrate = true;
      if (w === 'lose') { g._endRound(o, {}); g.match.endT = 99; }
      if (w === 'ko') f.takeHit(300, { x: 3, y: 4, z: 0 }, o, 'punch', { ko: 1.6 });
      if (w === 'run') { M.place(0, -5, 5.2, Math.PI / 2); M.input('v0', { mx: 1 }); M.step(40); }
    }, [c, w]);
    const T = w === 'taunt' ? await page.evaluate(() => __f.P.taunt.dur) : { sig: 1.25, combo: 1.3, stand: 2, win: 3, lose: 3, idle: 9, ko: 2, run: 0.5 }[w];
    for (let i = 0; i < n; i++) {
      const st = await page.evaluate(([w, dt, i]) => {
        const M = window.MIZAN, g = M.game, f = __f;
        if (w === 'sig' && i === 1) M.input('v0', {});
        M.step(Math.max(1, Math.round(dt * 60)));
        const cam = g.stage.camera, p = f.center(new M.THREE.Vector3()), wide = w === 'sig' || w === 'combo', a = wide ? __c : p;
        const q = w === 'sig' ? 1.2 : w === 'combo' ? 0.4 : 0, D = w === 'sig' ? 7.4 : w === 'combo' ? 5.2 : 4.9, yw = w === 'run' ? 0.5 : 0.1;
        cam.position.set(a.x + q + Math.sin(yw) * D, 1.75 + a.y, a.z + Math.cos(yw) * D); cam.fov = 27; cam.updateProjectionMatrix(); cam.lookAt(a.x + q, a.y + 0.2, a.z); cam.updateMatrixWorld();
        g.render(1 / 60); return `${f.state} ${f.anim.faces.name}`;
      }, [w, T / n, i]);
      const file = path.join(out, `${w}@${c}_${i}.png`); await page.screenshot({ path: file, timeout: 120000 }); files.push(file); process.stdout.write(`${i ? ' | ' : (w + '@' + c).padEnd(17)}${st}`);
    }
    console.log();
  }
  const lay = files.map((_, i) => `${(i % n) * W}_${Math.floor(i / n) * H}`).join('|');
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:v]`).join('')}xstack=inputs=${files.length}:layout=${lay}`, path.join(out, `${w}${cast.length < 13 ? '_' + cast[0] : ''}.png`)]);
  for (const f of files) fs.rmSync(f);
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('errors:', errs.length); errs.slice(0, 6).forEach((e) => console.log('  ', e.slice(0, 400)));
await browser.close(); srv.stop(); process.exit(0);
