// MIZAN Game Feel Lab: reproducible movement measurements on the real game (virtual inputs, fixed 60 Hz steps).
//   node mizan/feel-lab.mjs [--ode 1] [--tag baseline] [--char titan]
// Writes out/feel/<tag>.json. Same scenarios every run, so a tag can be compared against another.
// These are diagnostics of responsiveness, not a measure of fun.
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';

const tag = arg('tag', 'run'), out = path.resolve(ROOT, 'out/feel'); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=11${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });

const R = await page.evaluate(async (char) => {
  const G = MIZAN.game, dtf = 1 / 60;
  const run = (n = 1) => { for (let k = 0; k < n; k++) G.frame(dtf, false); };
  const f = () => G.fighters[0];
  const sp = () => { const v = f().body.linvel(); return Math.hypot(v.x, v.z); };
  const vel = () => f().body.linvel();
  const y = () => f().center().y;
  const inp = (s) => MIZAN.input('v0', s);
  const fresh = (x = -7, z = -4.4, yaw = Math.PI / 2) => {   // the open back strip behind the ring (as poses.mjs sprint)
    MIZAN.manual(true); MIZAN.start([{ char, dev: 'v0' }, { char: 'titan', dev: 'v1' }]); MIZAN.skipIntro(); run(2);
    for (const it of [...G.items.list]) G.items.remove(it);
    for (const q of G.fighters) q.invuln = 0;
    inp({}); MIZAN.input('v1', {});
    MIZAN.place(1, 10, -6, 0); MIZAN.place(0, x, z, yaw); run(40);
  };
  const ms = (frames) => Math.round(frames * 1000 / 60);
  const res = {};

  // A/B: start and stop
  fresh(); let top = 0; const s = [];
  inp({ mx: 1 }); for (let i = 0; i < 150; i++) { run(); s.push(sp()); top = Math.max(top, sp()); }
  const first = s.findIndex((v) => v > 0.3), t50 = s.findIndex((v) => v > 0.5 * top), t90 = s.findIndex((v) => v > 0.9 * top);
  inp({}); let stop = 0; while (sp() > 0.3 && stop < 120) { run(); stop++; }
  res.start = { topSpeed: +top.toFixed(2), firstMoveMs: ms(first + 1), t50Ms: ms(t50 + 1), t90Ms: ms(t90 + 1) };
  res.stop = { toStillMs: ms(stop) };

  // C: reverse at full speed
  fresh(); inp({ mx: 1 }); run(100); const v0 = vel().x;
  inp({ mx: -1 }); let flip = -1, back90 = -1;
  for (let i = 0; i < 150; i++) { run(); const vx = vel().x; if (flip < 0 && vx < 0) flip = i + 1; if (back90 < 0 && vx < -0.9 * top) { back90 = i + 1; break; } }
  res.reverse = { fromSpeed: +v0.toFixed(2), velocityFlipsMs: ms(flip), back90Ms: ms(back90) };

  // H: facing follows a 90-degree stick change
  fresh(); inp({ mx: 1 }); run(60); inp({ mz: 1 }); let face = -1;
  for (let i = 0; i < 120; i++) { run(); const d = Math.atan2(Math.sin(f().yaw - 0), Math.cos(f().yaw - 0)); if (Math.abs(d) < 0.17) { face = i + 1; break; } }
  res.turn90 = { facingWithin10degMs: ms(face) };

  // D: standing jump
  fresh(); const y0 = y(); inp({ jump: true }); run(1); inp({}); let peak = y0, lift = -1, air = 0, i = 0, wasAir = false;
  for (; i < 180; i++) { run(); const yy = y(); peak = Math.max(peak, yy); if (lift < 0 && vel().y > 0.5) lift = i + 2; if (!f().grounded) wasAir = true; if (wasAir && f().grounded) { air = i + 2; break; } }
  res.jump = { pressToLiftMs: ms(lift), riseM: +(peak - y0).toFixed(2), airMs: ms(air) };
  const airFrames = air;

  // E: does every jump press while running produce a jump?
  fresh(); inp({ mx: 1 }); run(30); let ok = 0, tries = 0, dir = 1;
  for (let k = 0; k < 12; k++) {
    run(30 + ((k * 7) % 11));                      // land and settle, then press at a different phase each time
    if (!f().grounded) { run(30); }
    const yb = y(); inp({ mx: dir, jump: true }); run(1); inp({ mx: dir }); tries++;
    let up = false; for (let j = 0; j < 30; j++) { run(); if (y() > yb + 0.25) up = true; }
    if (up) ok++;
    const cx = f().center().x; if (cx > 5) dir = -1; if (cx < -6) dir = 1; inp({ mx: dir });
    if (f().state !== 'normal') return { error: 'fell during runningJumps', res };
  }
  res.runningJumps = { pressed: tries, jumped: ok };

  // F: jump pressed X ms before landing (buffer)
  res.buffer = {};
  for (const X of [33, 67, 100, 150]) {
    fresh(); inp({ jump: true }); run(1); inp({});
    const pressAt = Math.max(2, airFrames - Math.round(X * 60 / 1000));
    run(pressAt - 1); inp({ jump: true }); run(1); inp({});
    let wasAir2 = false, landed = false, yl = 0, rise = 0;
    const gNow = f().grounded; let landF = -1;
    for (let j = 0; j < 60; j++) { run(); if (!f().grounded) wasAir2 = true; if ((wasAir2 || !gNow) && f().grounded && !landed) { landed = true; yl = y(); landF = j; } if (landed) rise = Math.max(rise, y() - yl); }
    res.buffer[X + 'ms'] = { jumped: rise > 0.25, riseM: +rise.toFixed(2), pressedAirborne: !gNow, landedFramesAfterPress: landF + 1 };   // a real second jump, not a landing bounce
  }

  // G: speed recovery after a running jump lands
  fresh(); inp({ mx: 1 }); run(90); const topR = sp(); inp({ mx: 1, jump: true }); run(1); inp({ mx: 1 });
  let land = -1, rec = -1, airG = false;
  for (let j = 0; j < 150; j++) { run(); if (!f().grounded) airG = true; if (land < 0 && airG && f().grounded) land = j; if (land >= 0 && sp() >= 0.9 * topR) { rec = j - land; break; } }
  res.landingRecovery = { speedBefore: +topR.toFixed(2), wentAirborne: airG, landedMs: land < 0 ? null : ms(land), backTo90Ms: rec < 0 ? null : ms(rec) };

  res.fallen = f().state !== 'normal';
  // I: simulation cost with four bots
  MIZAN.manual(true); MIZAN.start([0, 1, 2, 3].map((k) => ({ char: ['relampago', 'titan', 'hueso', 'gallo'][k], bot: true }))); MIZAN.skipIntro();
  MIZAN.resetPerf(); for (let k = 0; k < 1200; k++) G.frame(dtf, k % 10 === 0);
  const p = MIZAN.perf(); res.perf4bots = { simMs: p.simMs, frames: 1200 };
  return res;
}, arg('char', 'titan'));

R.when = new Date().toISOString(); R.engine = arg('ode', '') ? 'ode' : 'rapier'; R.char = arg('char', 'titan');
fs.writeFileSync(path.join(out, `${tag}.json`), JSON.stringify(R, null, 1));
console.log(JSON.stringify(R, null, 1));
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('console errors:', errs.length);
await browser.close(); srv.stop(); process.exit(0);
