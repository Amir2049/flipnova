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
    const pending = [], props = { grabs: 0, throws: 0, impactHits: 0, shattered: 0, sunk: 0, nan: 0, maxSpeed: 0 };
    st.props = props;
    const idmg = g.items._impactDamage.bind(g.items), shat = g.items.shatter.bind(g.items);
    g.items._impactDamage = (it, j) => { const hp = g.fighters.map((f) => f.hp); idmg(it, j); if (g.fighters.some((f, k) => f.hp < hp[k])) props.impactHits++; };
    g.items.shatter = (it) => { props.shattered++; shat(it); };
    for (const f of g.fighters) {
      const th = f.throwHeld.bind(f), tg = f._tryGrab.bind(f), sp = f._startPunch.bind(f);
      f._startPunch = () => { st.punches++; sp(); };
       f._tryGrab = () => { st.grabs++; tg(); if (f.holding?.kind === 'item' && f.holding.ent.kind !== 'bomb') props.grabs++; if (f.holding?.kind === 'fighter') { st.holdsFighter++; const v = f.holding.ent; (st.holds = st.holds || []).push(v.grabAwake ? 'awake' : 'ko'); } };
       f.throwHeld = (b) => { if (f.holding?.kind === 'item' && f.holding.ent.kind !== 'bomb') props.throws++; const v = f.holding?.kind === 'fighter' ? f.holding.ent : null; th(b); if (v) { st.fighterThrows++; const c = f.center(); pending.push({ v, t: g.time, by: f.name }); (st.throws = st.throws || []).push({ t: +g.time.toFixed(1), edge: +g.arena.edgeDistance(c.x, c.z).toFixed(2), carry: +(g.time - f.pickupT).toFixed(2), stick: [f.input.mx, f.input.mz].map((x) => +x.toFixed(2)), out: [c.x, c.z].map((x) => +x.toFixed(1)) }); } };
    }
    let seen = 0;
    for (let i = 0; i < secs * 60; i++) {
      g.frame(1 / 60, false);
      for (const it of g.items.list) {
        if (it.kind !== 'crate' && it.kind !== 'barrel') continue;
        const p = it.body.translation(), v = it.body.linvel();
        if (!Number.isFinite(p.x + p.y + p.z)) props.nan++;
        else if (p.y < 0.2 && p.y > -1 && g.arena.edgeDistance(p.x, p.z) > 0.6) props.sunk++;
        props.maxSpeed = Math.max(props.maxSpeed, +Math.hypot(v.x, v.y, v.z).toFixed(1));
      }
      const ev = g.events || []; 
      for (; seen < ev.length; seen++) {
        const e = ev[seen];
        if (e.type === 'land') (st.lands = st.lands || []).push((e.ko ? 'K' : e.spawn ? 'S' : 'N') + e.speed);
        if (e.type === 'flatten') { st.flattens = (st.flattens || 0) + 1; (st.flatSpeeds = st.flatSpeeds || []).push(e.speed); }
        if (e.type === 'lump') { const c = st.clay = st.clay || { lumps: 0, lumpMass: 0, absorbs: { own: 0, other: 0 }, absorbMass: 0, crumbles: 0, peak: {}, low: {} }; c.lumps++; c.lumpMass += e.m; }
        if (e.type === 'absorb') { const c = st.clay; c.absorbs[e.who === e.from ? 'own' : 'other']++; c.absorbMass += e.m; }
        if (e.type === 'crumble') st.clay.crumbles++;
        if (e.type !== 'eliminated') continue;
        if (e.cause === 'fall') st.falls++;
        const p = pending.find((q) => q.v.name === e.who && e.t - q.t < 4);
        if (p && e.cause === 'fall') { st.thrownOffVoid++; if (st.firstThrowOff === null) st.firstThrowOff = +p.t.toFixed(1); }
      }
      if (st.clay) for (const f of g.fighters) if (f.alive) { st.clay.peak[f.name] = Math.max(st.clay.peak[f.name] || 0, +f.mass.toFixed(2)); st.clay.low[f.name] = Math.min(st.clay.low[f.name] ?? 9, +f.mass.toFixed(2)); }
      if (g.match?.state === 'over') break;
    }
    st.simT = +g.time.toFixed(1);
    if (st.clay) { st.clay.lumpMass = +st.clay.lumpMass.toFixed(2); st.clay.absorbMass = +st.clay.absorbMass.toFixed(2); st.clay.lumpsLeft = g.items.list.filter((i) => i.kind === 'lump' && !i.dead).length; }
    st.dentsAtEnd = g.fighters.map((f) => f.clay.dents.length);
    return st;
  }, [secs, seed]));
  console.log(JSON.stringify(rows.at(-1)));
}
await browser.close(); srv.stop();
