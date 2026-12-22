// MIZAN ad takes: REAL rounds played by bots, filmed with a close "action camera" for the motion-graphics ad
// (mizan/ad.mjs). The game camera frames the whole map, so wrestlers are ~15 px tall in a wide shot; this camera
// stays on the fight instead: the last hit (victim + attacker), else the closest pair. Only the camera moves, after
// the game's own frame, so the round plays exactly as it would. Every frame is kept, with the round's own sound and
// its sound-event log, so ad.mjs can pick the moments with the most real hits.
//   node mizan/adtakes.mjs [--only sumo,paint] [--secs 8] [--fps 30] [--w 960 --h 540] [--seed 7] [--out out/ad/takes]
// -> out/ad/takes/<mode>/f00000.jpg…, <mode>.wav, <mode>.json { fps, n, map, events: [[t, event, vol]], voices: [{t, file, rate, gain, pan…}], cuts: [frame] }
// A target more than 7 m away is a cut, not a pan across empty ground; ad.mjs keeps its windows clear of cuts.
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const fps = +arg('fps', 30), secs = +arg('secs', 8), W = +arg('w', 960), H = +arg('h', 540);
const OUT = path.join(ROOT, arg('out', 'out/ad/takes')); fs.mkdirSync(OUT, { recursive: true });   // --out: film alternatives aside, then keep the best
// [mode, seconds of fight simulated (not filmed) first, so the mode has built up: cracked tiles, paint, a shrunk ring]
const TAKES = [
  ['elimination', 4], ['matrush', 1], ['meltdown', 4], ['gemrush', 6], ['rollingpin', 2], ['deathmatch', 3], ['hotclay', 3],
  ['paint', 7], ['ninjafight', 4], ['meteor', 3], ['football', 3], ['ctf', 3], ['koth', 3],
  // also filmed and dropped for being too still (mean frame-to-frame motion 3-6 against 7-16): sumo, hockey, balloons
];
// in the current cut, elimination and paint were filmed alone with --seed 11: at seed 7 the elimination take had no hit
// in a cut-free cold-open window, and the paint take hardly moved (motion 4.7 against 6.8)
const only = arg('only', '') ? arg('only', '').split(',') : null;
const PLAYERS = ['titan', 'relampago', 'hueso', 'calabaza'].map((char, i) => ({ bot: true, char, pal: i >> 1, skill: 0.85 }));

const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: W, height: H });
await page.goto(`${srv.url}?mizan=1&quality=high&seed=${arg('seed', 7)}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });

await page.evaluate(() => {
  const T = MIZAN.THREE;
  // the action camera: aim at the fight, keep it ~7-13 m wide, from the game's side (+Z) but lower, for drama
  window.__act = {
    reset() { this.f = null; this.w = 10; this.t = 0; this.cut = false; },
    aim(G) {
      const al = G.fighters.filter((f) => f.alive && f.center().y > -1.5), now = G.time;
      if (!al.length) return null;
      const hit = al.filter((f) => now - f.lastHitT < 1.1).sort((a, b) => b.lastHitT - a.lastHitT)[0];
      let a, b;
      if (hit) { a = hit; b = hit.lastHitBy && hit.lastHitBy.alive ? hit.lastHitBy : hit; }
      else { let best = 1e9; for (let i = 0; i < al.length; i++) for (let j = i + 1; j < al.length; j++) { const d = al[i].center().distanceTo(al[j].center()); if (d < best) { best = d; a = al[i]; b = al[j]; } } if (!a) a = b = al[0]; }
      const pa = a.center(new T.Vector3()), pb = b.center(new T.Vector3());
      const p = pa.clone().add(pb).multiplyScalar(0.5); p.y = Math.min(p.y, 1.6);   // someone launched skyward leaves the top of the shot; the camera stays on the ground fight
      return { p, span: Math.hypot(pa.x - pb.x, pa.z - pb.z) };
    },
    frame(G, dt) {
      const a = this.aim(G); if (!a) return;
      const k = 1 - Math.exp(-dt * 3.2), want = Math.min(13, Math.max(7, a.span + 5));
      this.cut = !!this.f && this.f.distanceTo(a.p) > 7;
      if (!this.f || this.cut) { this.f = a.p.clone(); this.w = want; } else { this.f.lerp(a.p, k); this.w += (want - this.w) * k * 0.6; }
      this.t += dt;
      const cam = G.stage.camera, el = 0.78, yaw = 0.12 * Math.sin(this.t * 0.35), vfov = 30;
      const dist = this.w / 2 / (Math.tan(vfov * Math.PI / 360) * (W_ / H_));
      const look = this.f.clone().add(new T.Vector3(0, 0.55, 0)).add(G.camera.shakeP || new T.Vector3());
      cam.position.set(look.x + Math.sin(yaw) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(yaw) * Math.cos(el) * dist);
      cam.fov = vfov * (1 - (G.camera.zoomPunch || 0)); cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(look);
    },
  };
  window.W_ = innerWidth; window.H_ = innerHeight;
});

const summary = [];
for (const [mode, warm] of TAKES) {
  if (only && !only.includes(mode)) continue;
  const dir = path.join(OUT, mode); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const info = await page.evaluate(([mode, warm, players]) => {
    const G = MIZAN.game; MIZAN.manual(true); G.settings.mode = mode; G.settings.roundTime = 120;
    MIZAN.start(players); MIZAN.skipIntro();
    for (let i = 0; i < 40 && G.match.state !== 'fight'; i++) MIZAN.step(1);
    for (let t = 0; t < warm && G.match.state === 'fight'; t += 1 / 60) G.frame(1 / 60, false);
    for (const el of document.body.children) if (el !== G.stage.renderer.domElement && !el.contains(G.stage.renderer.domElement)) el.style.visibility = 'hidden';   // no HUD: the ad frames the shot
    __act.reset(); for (let i = 0; i < 20; i++) { G.frame(1 / 30, false); __act.frame(G, 1 / 30); }   // settle the camera
    G.render(1 / 30);
    return { world: G.arena.mapId, state: G.match.state };
  }, [mode, warm, PLAYERS]);
  const t0 = await page.evaluate(() => { MIZAN.clearLogs(); return { clock: MIZAN.clock(), time: MIZAN.game.time }; });
  const N = Math.round(secs * fps), wall = Date.now(), cuts = [];
  for (let i = 0; i < N; i++) {
    if (await page.evaluate((dt) => { const G = MIZAN.game; G.frame(dt, false); __act.frame(G, dt); G.render(dt); return __act.cut; }, 1 / fps)) cuts.push(i);
    await page.screenshot({ path: path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  const t1 = await page.evaluate(() => MIZAN.clock());
  const { b64 } = await page.evaluate(([a, b]) => MIZAN.renderAudio(a, b), [t0.clock, t1]);
  fs.writeFileSync(path.join(OUT, `${mode}.wav`), Buffer.from(b64, 'base64'));
  // sound events on the take's own clock (rt = real clock, which the wav and the frames follow)
  const events = await page.evaluate((c0) => MIZAN.audioLog().map((e) => [+(e.rt - c0).toFixed(3), e.event, e.vol]), t0.clock);
  // and every voice actually heard, as played (variant, rate, gain, pan, cut-off), so the take's sound can be
  // re-rendered or re-balanced later without filming the round again
  const voices = await page.evaluate((c0) => MIZAN.audioLog().filter((e) => e.file).map((e) => ({ t: +(e.rt - c0).toFixed(4), event: e.event, file: e.file, rate: e.rate, gain: e.gain, pan: e.pan, loop: e.loop, ...(e.end !== undefined ? { end: +(e.end - c0).toFixed(4) } : {}) })), t0.clock);
  const st = await page.evaluate(() => MIZAN.game.match.state);
  fs.writeFileSync(path.join(OUT, `${mode}.json`), JSON.stringify({ fps, n: N, w: W, h: H, map: info.world, endState: st, cuts, events, voices }));
  summary.push(`${mode} (${info.world}): ${N} frames, ${events.length} sound events, ${cuts.length} cuts, ${((Date.now() - wall) / 1000).toFixed(0)} s, state ${st}`);
  console.log(summary[summary.length - 1]);
}
await page.evaluate(() => { for (const el of document.body.children) el.style.visibility = ''; });
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.stop(); process.exit(0);
