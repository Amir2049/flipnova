// MIZAN pose check: stage each comedy animation in the real game and save a close crop of the fighter.
//   node mizan/poses.mjs [--only sprint,skid] [--out out/poses]
// Every pose is reached through real inputs/physics (no animator overrides); the crop follows the fighter on screen.
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
import { execFileSync } from 'child_process';

const out = path.resolve(ROOT, arg('out', 'out/poses')); fs.mkdirSync(out, { recursive: true });
const W = 1280, H = 720, CROP = 240;
// each: players, staging (runs at fight start), seconds to wait, which fighter to frame
const POSES = {
  punch_windup: { players: ['titan', 'relampago'], who: 0, wait: 0.05,
    stage: `MIZAN.place(0, 0, 4.0, 0); MIZAN.place(1, 0, 4.85, Math.PI); MIZAN.input('v0', { punch: true }); MIZAN.game.later(0.03, () => MIZAN.input('v0', {}));` },
  punch_extend: { players: ['titan', 'relampago'], who: 0, wait: 0.125,
    stage: `MIZAN.place(0, 0, 4.0, 0); MIZAN.place(1, 3, 4.85, Math.PI); MIZAN.input('v0', { punch: true }); MIZAN.game.later(0.03, () => MIZAN.input('v0', {}));` },
  punch_extend_relampago: { players: ['relampago', 'titan'], who: 0, wait: 0.125,
    stage: `MIZAN.place(0, 0, 4.0, 0); MIZAN.place(1, 3, 4.85, Math.PI); MIZAN.input('v0', { punch: true }); MIZAN.game.later(0.03, () => MIZAN.input('v0', {}));` },
  walk: { players: ['titan', 'relampago'], who: 0, wait: 1.0,
    stage: `MIZAN.place(0, -6, -4.6, Math.PI / 2); MIZAN.place(1, 5, 4); MIZAN.input('v0', { mx: 1, walk: true });` },
  run: { players: ['relampago', 'titan'], who: 0, wait: 1.6,
    stage: `MIZAN.place(0, -7, -4.6, Math.PI / 2); MIZAN.place(1, 5, 4); MIZAN.input('v0', { mx: 1 });` },
  sprint: { players: ['titan', 'relampago'], who: 0, wait: 2.6,
    stage: `MIZAN.place(0, -7.0, -4.4, Math.PI / 2); MIZAN.place(1, 5, 4); MIZAN.input('v0', { mx: 1 });` },
  skid: { players: ['relampago', 'titan'], who: 0, wait: 2.45,
    stage: `MIZAN.place(0, -7.0, -4.4, Math.PI / 2); MIZAN.place(1, 5, 4); MIZAN.input('v0', { mx: 1 });
            MIZAN.game.later(2.3, () => MIZAN.input('v0', { mx: -1 }));` },
  lift: { players: ['titan', 'relampago'], who: 0, wait: 1.2, debugOther: true,
    stage: `MIZAN.place(0, 0, 4.0, 0); MIZAN.place(1, 0, 4.75, Math.PI);
            MIZAN.input('v0', { grab: true }); MIZAN.game.later(0.05, () => MIZAN.input('v0', {}));` },
  star_jump: { players: ['relampago', 'titan'], who: 0, wait: 0.3,
    stage: `MIZAN.place(0, 2, 4.4, 0); MIZAN.place(1, 6, -3); MIZAN.input('v0', { jump: true }); MIZAN.game.later(0.05, () => MIZAN.input('v0', {}));` },
  cannonball: { players: ['titan', 'relampago'], who: 0, wait: 0.28,
    stage: `MIZAN.place(0, 2, 4.4, 0); MIZAN.place(1, 6, -3); MIZAN.input('v0', { jump: true }); MIZAN.game.later(0.05, () => MIZAN.input('v0', {}));` },
  taunt_titan: { players: ['titan', 'relampago'], who: 0, wait: 3.6,
    stage: `MIZAN.place(0, 1.5, 4.4, 0); MIZAN.place(1, 6, -3);` },
  taunt_relampago: { players: ['relampago', 'titan'], who: 0, wait: 3.6,
    stage: `MIZAN.place(0, 1.5, 4.4, 0); MIZAN.place(1, 6, -3);` },
  blink: { players: ['relampago', 'titan'], who: 0, wait: 0.07,
    stage: `MIZAN.place(0, 1.5, 4.4, 0); MIZAN.place(1, 6, -3); MIZAN.step(30); MIZAN.game.fighters[0].anim.blinkT = -1;` },
  grab_miss: { players: ['relampago', 'titan'], who: 0, wait: 0.2,
    stage: `MIZAN.place(0, 1.5, 4.4, 0); MIZAN.place(1, 6, -3); MIZAN.input('v0', { grab: true }); MIZAN.game.later(0.05, () => MIZAN.input('v0', {}));` },
};
// --cast a,b,c : run the chosen poses once per character (the opponent is the next one in the list)
const CLOSE = !!arg('close', ''), POST = arg('post', '1') !== '0';
const CAST = arg('cast', '') ? arg('cast', '').split(',') : null;
if (CAST) for (const k of Object.keys(POSES)) for (const c of CAST) POSES[`${k}@${c}`] = { ...POSES[k], players: [c, CAST[(CAST.indexOf(c) + 1) % CAST.length]], who: 0 };
const only = (arg('only', '') ? arg('only', '').split(',') : Object.keys(POSES).filter((k) => !k.includes('@'))).flatMap((k) => CAST ? CAST.map((c) => `${k}@${c}`) : [k]);

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=7${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
for (const name of only) {
  const P = POSES[name];
  const r = await page.evaluate(async ([P, CLOSE, POST]) => {
    MIZAN.manual(true); MIZAN.setPost(POST);
    MIZAN.start(P.players.map((c) => ({ char: c })));
    const g = MIZAN.game;
    let n = 0; while (g.match.state !== 'fight' && n++ < 600) g.frame(1 / 60, false);
    MIZAN.input('v0', {}); MIZAN.input('v1', {});
    (0, eval)(P.stage);
    MIZAN.step(Math.round(P.wait * 60));
    const f = g.fighters[P.who], c = f.center(new MIZAN.THREE.Vector3());
    if (CLOSE) { const cv = g.stage.renderer.domElement; for (const e of document.body.querySelectorAll('*')) if (e !== cv && !e.contains(cv)) e.style.visibility = 'hidden'; }
    if (CLOSE) {   // close look-dev camera on the real posed fighter (the game camera is only moved for this frame)
      const cam = g.stage.camera, yw = f.yaw;
      cam.position.set(c.x + Math.sin(yw + 0.6) * 3.0, c.y + 1.3, c.z + Math.cos(yw + 0.6) * 3.0); cam.fov = 30; cam.updateProjectionMatrix();
      cam.lookAt(c.x, c.y + 0.1, c.z); g.render(1 / 60);
    }
    g.stage.camera.updateMatrixWorld();
    const s = c.clone().add(new MIZAN.THREE.Vector3(0, 0.25, 0)).project(g.stage.camera);
    const a = f.anim, o = g.fighters[1 - P.who];
    const bodies = o.ragdoll.active ? Object.fromEntries(Object.entries(o.ragdoll.bodies).map(([k, b]) => [k, b.translation()].map((v) => v).map((v, i) => i ? [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)] : v))) : null;
    const meshY = {}; for (const bn of ['hips', 'head', 'shinL']) { const p = new MIZAN.THREE.Vector3(); o.anim.bones[bn].getWorldPosition(p); meshY[bn] = p.toArray().map((v) => +v.toFixed(2)); }
    meshY.state = o.state;
    return { sx: (s.x + 1) / 2, sy: (1 - s.y) / 2, state: f.state, action: f.action, holding: f.holding?.kind || null,
      gear: +(f.gear * f.runGas).toFixed(2), skid: +f.skid.toFixed(2), idleT: +f.idleT.toFixed(2), vy: +f.body.linvel().y.toFixed(2),
      other: P.debugOther ? { pos: o.center(new MIZAN.THREE.Vector3()).toArray().map((v) => +v.toFixed(2)), me: f.body.translation(), bodies, bones: meshY } : undefined,
      layers: a ? { gear: +a.gearAmt.toFixed(2), skid: +a.skidAmt.toFixed(2), strain: +a.strain.toFixed(2), idle: +a.idleAmt.toFixed(2), air: +a.airBlend.toFixed(2) } : null };
  }, [P, CLOSE, POST]);
  const full = path.join(out, `${name}_full.png`);
  await page.screenshot({ path: full, timeout: 180000 });
  const x = Math.round(r.sx * W - CROP / 2), y = Math.round(r.sy * H - CROP / 2);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', full, '-vf', `crop=${CROP}:${CROP}:${Math.max(0, Math.min(W - CROP, x))}:${Math.max(0, Math.min(H - CROP, y))},scale=${CROP * 2}:${CROP * 2}:flags=lanczos`, path.join(out, `${name}.png`)]);
  console.log(name.padEnd(16), JSON.stringify(r));
}
const errs = logs.filter((l) => /error/i.test(l) && !/ReadPixels|GPU stall/.test(l)); console.log('errors:', errs.length); errs.slice(0, 6).forEach((e) => console.log('  ', e.slice(0, 300)));
await browser.close(); srv.stop();
