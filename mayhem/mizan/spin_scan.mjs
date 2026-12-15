// MIZAN spin scan: 1v1 bot duel in the real game (sim only). Measures how much each wrestler turns:
// mean |yaw rate|, the share of 1 s windows where it turns more than a full circle (360 deg)
// in total, the same while nearly standing (< 1.5 m/s), and the stick's direction changes.
//   node mizan/spin_scan.mjs --seeds 1-4 --seconds 40 [--fists 1]
import { ensureServer, launch, arg } from './lib.mjs';
const [s0, s1] = arg('seeds', '1-4').split('-').map(Number), secs = +arg('seconds', 40);
const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: 320, height: 200 });
const all = [];
for (let seed = s0; seed <= s1; seed++) {
  await page.goto(`${srv.url}?mizan=1&quality=low&seed=${seed}${arg('fists', '') ? '&fists=1' : ''}`);
  await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
  const r = await page.evaluate(([secs, seed]) => {
    MIZAN.manual(true);
    MIZAN.start([{ bot: true, char: 'titan', skill: 0.8 }, { bot: true, char: 'relampago', skill: 0.8, pal: 1 }]);
    const g = MIZAN.game, dt = 1 / 60, W = 60;
    const ad = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
    const S = g.fighters.map(() => ({ hist: [], yawAbs: 0, n: 0, win: 0, spinWin: 0, spinStillWin: 0, stillWin: 0, stickFlips: 0, prevYaw: null, prevStick: null }));
    for (let i = 0; i < secs * 60; i++) {
      g.frame(dt, false);
      g.fighters.forEach((f, k) => {
        const s = S[k];
        if (f.state !== 'normal' || !f.alive) { s.prevYaw = null; s.hist.length = 0; return; }
        const v = f.body.linvel(), sp = Math.hypot(v.x, v.z);
        if (s.prevYaw !== null) {
          const d = Math.abs(ad(s.prevYaw, f.yaw)); s.yawAbs += d; s.n++;
          s.hist.push({ d, sp });
          if (s.hist.length > W) s.hist.shift();
          if (s.hist.length === W && i % 15 === 0) {
            const tot = s.hist.reduce((a, h) => a + h.d, 0), still = s.hist.every((h) => h.sp < 1.5);
            s.win++; if (tot > 2 * Math.PI) s.spinWin++;
            if (still) { s.stillWin++; if (tot > 2 * Math.PI) s.spinStillWin++; }
          }
        }
        s.prevYaw = f.yaw;
        const m = Math.hypot(f.input.mx, f.input.mz);
        if (m > 0.2) { const a = Math.atan2(f.input.mx, f.input.mz); if (s.prevStick !== null && Math.abs(ad(s.prevStick, a)) > 2) s.stickFlips++; s.prevStick = a; }
      });
      if (g.match?.state === 'over') break;
    }
    return { seed, simT: +g.time.toFixed(1), fighters: g.fighters.map((f, k) => { const s = S[k]; return { name: f.charKey, meanYawRate: +(s.yawAbs / Math.max(1, s.n) * 60).toFixed(2), spinWinPct: +(100 * s.spinWin / Math.max(1, s.win)).toFixed(1), stillSpinPct: +(100 * s.spinStillWin / Math.max(1, s.stillWin)).toFixed(1), stillWins: s.stillWin, stickFlipsPerMin: +(s.stickFlips / (g.time / 60)).toFixed(1) }; }) };
  }, [secs, seed]);
  console.log(JSON.stringify(r)); all.push(r);
}
await browser.close(); srv.stop();
