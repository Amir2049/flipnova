// MIZAN training: a scripted pupil goes through the whole course with buttons only (nobody is teleported), then a picture
// of every lesson and of the album, the lobby and a new star. Automation: it proves the course can be done, not that it is fun.
//   node mizan/training.mjs [--phone 1] [--ode 1] [--port 5173]   → out/training/<phone|desk>_*.png
import fs from 'fs'; import path from 'path'; import { ensureServer, launch, arg, OUT } from './lib.mjs';
const phone = arg('phone', '') === '1', D = path.join(OUT, 'training'); fs.mkdirSync(D, { recursive: true }); const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch(phone ? { width: 844, height: 390 } : { width: 1280, height: 720 });
if (phone) await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 }));
await page.goto(`${srv.url}?mizan=1&quality=low&seed=5${arg('ode', '1') === '1' ? '&ode=1' : ''}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
const shot = (n) => page.screenshot({ path: path.join(D, `${phone ? 'phone' : 'desk'}_${n}.png`), timeout: 60000 });
await page.evaluate(() => {
  MIZAN.manual(true); MIZAN.ui.title(); MIZAN.step(90); window.done = [];
  /** the pupil: looks where he and the scarecrow are, and presses */
  window.pupil = (sec) => {
    const g = MIZAN.game, T = g.training; for (let i = 0; i < sec * 60; i++) {
      const id = T.C.lesson?.id, me = T.me, p = me.center(new MIZAN.THREE.Vector3()), q = T.him.center(new MIZAN.THREE.Vector3()), I = { mx: 0, mz: 0 }, t = Math.round(g.time * 60), go = (x, z, far = 0) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > far) { const v = id === 'edge' && d < 2 ? 0.45 : 1; I.mx = v * dx / d; I.mz = v * dz / d; I.walk = v < 1; } return d; };
      if (!T.C.praise && !T.over) {
        if (id === 'move') go(...T.at); else if (id === 'punch') { if (go(q.x, q.z, 0.75) < 0.95) I.punch = t % 24 < 4; }
        else if (id === 'throw') { if (me.holding) I.punch = t % 40 < 4; else if (go(q.x, q.z, 0.7) < 0.9) I.grab = t % 30 < 4; }
        else if (id === 'bomb') { const d = go(q.x, q.z, 3); if (d < 2.3) go(2 * p.x - q.x, 2 * p.z - q.z); else if (d < 3.6) { if (t % 60 < 12) go(q.x, q.z); I.bomb = t % 60 > 7 && t % 60 < 12; } } else if (id === 'slam') I.jump = t % 90 < 4 || (t % 90 > 20 && t % 90 < 26);
        else if (id === 'sig') { if (go(q.x, q.z, 1.2) < 1.6) I.punch = t % 120 < 80; } else if (id === 'head') { const h = g.match.rules.heads.list.find((x) => !x.going); if (!me.hats.length) { if (h) go(h.x, h.z); } else if (go(q.x, q.z, 1.4) < 2) I.punch = t % 120 < 80; } else if (id === 'ledge') { if (me.state === 'ledge') I.jump = t % 40 < 4; else if (p.y > 0.2) go(T.at[0], T.at[1] + 3); else I.mz = -1; }
        else if (id === 'catch') { go(q.x, q.z, 1); I.grab = T.him.punchSteps > 0 && !window.gr; window.gr = T.him.punchSteps > 0; } else if (id === 'climb') { if (me.state === 'ride') I.punch = me.ride.top && t % 30 < 4; else { go(q.x, q.z, 0.5); I.grab = t % 30 < 4; } }
        else if (id === 'edge') { if (me.holding) { I.mz = 1; I.punch = p.z > 7.6 && t % 16 < 4; } else if (p.z > q.z - 0.4) go(q.x, q.z - 1.6); else if (q.y > 0 && go(q.x, q.z, 0.7) < 1) I.grab = t % 30 < 4; }
      }
      MIZAN.input('v0', I); g.frame(1 / 60, false); if (T.over) return true; if (T.C.lesson?.id !== id) return false;
    } return null;
  };
});
await shot('title'); await page.evaluate(() => { MIZAN.ui.more(); [...document.querySelectorAll('.layer.title .btn')].find((b) => /TRAINING/.test(b.textContent)).click(); MIZAN.step(50); });
let ok = true; const t0 = await page.evaluate(() => MIZAN.game.time); for (let k = 0; k < 11; k++) {
  await page.evaluate(() => MIZAN.step(24)); const id = await page.evaluate(() => MIZAN.game.training.C.lesson?.id); await shot(`lesson${k + 1}_${id}`); const at = await page.evaluate(() => MIZAN.game.time), r = await page.evaluate(() => pupil(40)); const now = await page.evaluate(() => MIZAN.game.time); console.log(`${id}: ${r === null ? 'NOT LEARNED in 40 s' : 'learned in ' + (now - at).toFixed(1) + ' s'}`); if (r === null) { ok = false; await shot('stuck_' + id); await page.evaluate(() => MIZAN.game.training.skip()); }
}
const end = await page.evaluate(() => { const t = MIZAN.game.time; MIZAN.step(40); return { t, falls: MIZAN.game.training.me.stats.falls, trained: MIZAN.game.album.d.trained }; }); await shot('ready'); await page.evaluate(() => MIZAN.step(150)); await shot('after'); console.log('whole course', (end.t - t0).toFixed(0), 's, falls', end.falls, 'remembered', end.trained);
// the lobby, the album, gold, a star
await page.evaluate(() => { MIZAN.ui.lobby(); MIZAN.step(2); }); await shot('lobby');
await page.evaluate(() => { const A = MIZAN.game.album; A.round('titan', { kos: 12, throws: 25 }, true); A.win('titan'); A.round('yeti', { kos: 4, sigs: 6 }, true); A.win('croco'); A.news.length = 0; MIZAN.game.match = null; MIZAN.ui.title(); MIZAN.ui.album(); }); await page.waitForFunction(() => [...document.querySelectorAll('.acard img')].every((i) => i.src)); await page.evaluate(() => MIZAN.step(2)); await page.waitForTimeout(400); await shot('album');
await page.evaluate(() => { const c = document.querySelectorAll('.acard')[3]; c.click(); }); await page.waitForTimeout(200); await shot('album_yeti');
await page.evaluate(() => { MIZAN.start([{ char: 'titan', pal: 4, name: 'P1', dev: 'v0' }, { char: 'hongo', pal: 4, bot: true }, { char: 'croco', pal: 4, bot: true }, { char: 'robot', pal: 4, bot: true }]); const g = MIZAN.game; MIZAN.step(200); [[-2, 5.6], [-0.6, 6], [0.8, 5.6], [2.2, 6]].forEach(([x, z], i) => MIZAN.place(i, x, z, 0)); for (const b of g.bots.keys()) g.bots.set(b, { step: () => ({ mx: 0, mz: 0 }) }); MIZAN.step(30); MIZAN.cam({ pos: [0, 2.6, 11.4], look: [0, 0.6, 5.6], fov: 32 }); MIZAN.step(2); }); await shot('gold');
await page.evaluate(() => { const g = MIZAN.game; MIZAN.cam(null); g.settings.replays = false; g.album.round('hongo', { kos: 11, bombs: 30 }, true); g.album.win('hongo'); g._endRound(g.fighters[0]); MIZAN.step(50); }); await page.waitForTimeout(700); await shot('star'); await page.evaluate(() => { MIZAN.step(400); }); await page.waitForTimeout(700); await shot('star_gold');
const bad = logs.filter((l) => /\[(error|pageerror)\]/.test(l) && !/favicon|404/.test(l)); console.log('errors', bad.length, bad.slice(0, 4).join('\n')); console.log(ok && !bad.length && end.trained ? 'PASS' : 'FAIL'); await browser.close(); srv.stop(); process.exit(ok && !bad.length ? 0 : 1);
