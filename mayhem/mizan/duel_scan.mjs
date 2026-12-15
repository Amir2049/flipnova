// MIZAN duel scan: 1v1 bot matches in the real game (sim only, no rendering) over several seeds.
// Counts punches, grabs, wrestler throws and throws that end with the victim falling off.
//   node mizan/duel_scan.mjs --seeds 1-8 --seconds 60
import { ensureServer, launch, arg } from './lib.mjs';
const [s0, s1] = arg('seeds', '1-8').split('-').map(Number), secs = +arg('seconds', 60);
const srv = await ensureServer(+arg('port', 5173));
const { browser, page } = await launch({ width: 320, height: 200 });
const rows = [];
for (let seed = s0; seed <= s1; seed++) {
  await page.goto(`${srv.url}?mizan=1&quality=low&seed=${seed}${arg('fists', '') ? '&fists=1' : ''}${arg('ode', '') ? '&ode=1' : ''}`);
  await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
  rows.push(await page.evaluate(([secs, seed]) => {
    MIZAN.manual(true);
    MIZAN.start([{ bot: true, char: 'titan', skill: 0.8 }, { bot: true, char: 'relampago', skill: 0.8, pal: 1 }]);
    const g = MIZAN.game, st = { seed, punches: 0, grabs: 0, holdsFighter: 0, fighterThrows: 0, thrownOffVoid: 0, falls: 0, firstThrowOff: null };
    const pending = [];
    for (const f of g.fighters) {
      const th = f.throwHeld.bind(f), tg = f._tryGrab.bind(f), sp = f._startPunch.bind(f);
      f._startPunch = () => { st.punches++; sp(); };
      f._tryGrab = () => { st.grabs++; tg(); if (f.holding?.kind === 'fighter') { st.holdsFighter++; const v = f.holding.ent; (st.holds = st.holds || []).push(v.grabAwake ? 'awake' : 'ko'); } };
      f.throwHeld = (b) => { const v = f.holding?.kind === 'fighter' ? f.holding.ent : null; th(b); if (v) { st.fighterThrows++; const c = f.center(); pending.push({ v, t: g.time, by: f.name }); (st.throws = st.throws || []).push({ t: +g.time.toFixed(1), edge: +g.arena.edgeDistance(c.x, c.z).toFixed(2), carry: +(g.time - f.pickupT).toFixed(2), stick: [f.input.mx, f.input.mz].map((x) => +x.toFixed(2)), out: [c.x, c.z].map((x) => +x.toFixed(1)) }); } };
    }
    let seen = 0;
    for (let i = 0; i < secs * 60; i++) {
      g.frame(1 / 60, false);
      const ev = g.events || []; 
      for (; seen < ev.length; seen++) {
        const e = ev[seen];
        if (e.type !== 'eliminated') continue;
        if (e.cause === 'fall') st.falls++;
        const p = pending.find((q) => q.v.name === e.who && e.t - q.t < 4);
        if (p && e.cause === 'fall') { st.thrownOffVoid++; if (st.firstThrowOff === null) st.firstThrowOff = +p.t.toFixed(1); }
      }
      if (g.match?.state === 'over') break;
    }
    st.simT = +g.time.toFixed(1);
    return st;
  }, [secs, seed]));
  console.log(JSON.stringify(rows.at(-1)));
}
await browser.close(); srv.stop();
