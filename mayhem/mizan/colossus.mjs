// COLOSSUS measured: bots play whole rounds of the real game and the numbers that decide whether it is fun come out.
//   node mizan/colossus.mjs [--stage cake] [--rounds 8] [--seed 1] [--ode 1] [--players 4] [--skills 0.6,0.6,0.6,0.6] [--easy 0,0.5,0.5,0] [--shots 1]
import path from 'path'; import fs from 'fs';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const rounds = +arg('rounds', 8), seed = +arg('seed', 1), ode = arg('ode', '1'), n = +arg('players', 4), shots = arg('shots', '0') !== '0', skills = arg('skills', '').split(',').filter(Boolean).map(Number);
const out = path.join(ROOT, 'out/colossus'); fs.mkdirSync(out, { recursive: true });
const srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 1280, height: 720 });
await page.goto(`${srv.url}?mizan=1&quality=${shots ? 'high' : 'low'}&ode=${ode}&seed=${seed}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([n, skills, easy, stage]) => {
  const G = MIZAN.game; MIZAN.manual(true); G.forceStage = stage; Object.assign(G.settings, { mode: 'colossus', party: false, roundsToWin: 99, replays: false });
  MIZAN.start(['titan', 'croco', 'pulpo', 'yeti'].slice(0, n).map((c, i) => ({ char: c, bot: true, skill: skills[i] ?? 0.6, easy: easy[i] || 0 }))); MIZAN.skipIntro();
}, [n, skills, arg('easy', '').split(',').map(Number), arg('stage', '')]);
const rows = [];
for (let r = 0; r < rounds; r++) {
  const res = await page.evaluate(() => {
    const G = MIZAN.game; for (let i = 0; i < 300 && G.match.state !== "fight"; i++) G.frame(1 / 60, false);
    const m = G.match, R = m.rules, S = { map: G.arena.mapId, stands: [], first: null, out: 0, events: {}, fights: 0 }; const outT = new Map(); let maxOut = 0, G0 = null, from = G.events.length;
    window.__cq = { m, R }; const NOL = G.fighters.map(() => []);
    for (let i = 0; i < 60 * 200 && G.match === m && m.state === 'fight'; i++) {
      G.frame(1 / 60, false);
      if (R.giant && R.giant !== G0) { S.stands.push({ who: R.giant.slot, at: +R.clock.toFixed(1), final: R.final, n: R.n(R.giant), ok: null }); G0 = R.giant; S.first ??= +R.clock.toFixed(1); if (window.__shot && !window.__shotDone) { window.__shotDone = true; } }
      if (!R.giant && G0) { S.stands.at(-1).ok = false; S.stands.at(-1).lasted = +(R.clock - S.stands.at(-1).at).toFixed(1); G0 = null; }
      if (i % 60 === 0) G.fighters.forEach((f, k) => NOL[k].push(R.n(f)));
      for (const f of G.fighters) { if (!f.alive) { outT.set(f, (outT.get(f) || 0) + 1 / 60); maxOut = Math.max(maxOut, outT.get(f)); } else outT.set(f, 0); }
    }
    const ev = G.events.slice(from), c = (t) => ev.filter((e) => e.type === t).length;
    if (S.stands.length && S.stands.at(-1).ok === null) { S.stands.at(-1).ok = m.winner?.slot === S.stands.at(-1).who; }
    return { ...S, dropped: ev.filter((e) => e.type === 'mode_toppled' && e.fell).length, left: G.arena.slabs ? +G.arena.slabs.F.left.toFixed(2) : 1, drops: c('slab'), floorFalls: c('floor_gone'), stage: c('stage_hit'), hangs: c('ledge_grab'), dur: +R.clock.toFixed(1), winner: m.winner?.slot, how: m.result?.how, leads: R.leads, lead1: NOL.map((a) => a[Math.min(15, a.length - 1)]), line: NOL, maxOut: +maxOut.toFixed(2), chips: c('mode_chip'), scoops: c('mode_scoop'), splash: c('mode_splash'), bombs: c('mode_spent'), rides: c('ride_on'), tops: c('ride_top'), rideHits: c('ride_hit'), plucks: c('pluck'), hurls: c('hurl'), spoiled: c('ride_spoil'), winds: c('mega_wind'), megas: ev.filter((e) => e.type === 'sig' && e.mega).length, caught: c('catch'), heads: c('mode_headoff'), worn: c('mode_wear'), dropped: c('mode_hatsoff'), back: ev.filter((e) => e.type === 'mode_headon').length, goes: c('mode_headgoes'), used: ev.filter((e) => e.type === 'mode_headgoes' && e.how === 'used').length, bored: ev.filter((e) => e.type === 'mode_headgoes' && e.how === 'bored').length, alone: ev.filter((e) => e.type === 'mode_headgoes' && e.how === 'alone').length, fetched: ev.filter((e) => e.type === 'mode_headon' && e.how === 'fetch').length, selfs: ev.filter((e) => e.type === 'eliminated' && e.self).length, falls: c('eliminated'), stats: G.fighters.map((f) => ({ ...f.stats, sigs: f.stats.sigs })) };
  });
  rows.push(res); console.log(`round ${r + 1} ${res.map.padEnd(9)} ${String(res.dur).padStart(6)} s  won by ${res.winner} (${res.how})  stands ${res.stands.map((s) => `${s.who}@${s.at}${s.final ? 'F' : ''}${s.ok ? '✓' : '✗' + (s.lasted ?? '')}`).join(' ') || '-'}  leads ${res.leads}  giants dropped ${res.dropped}  falls ${res.falls} (self ${res.selfs})  chips ${res.chips} scoops ${res.scoops} bombs ${res.bombs}  longest out ${res.maxOut}  | slabs down ${res.drops}, left ${res.left}, went with one ${res.floorFalls}, stage hits ${res.stage}, hangs ${res.hangs}`);
  if (process.argv.includes('--lines')) res.line.forEach((l, i) => console.log('   ' + i + ': ' + l.map((x) => String(x).padStart(2)).join(' ')));
  await page.evaluate(() => { const G = MIZAN.game, m = G.match; for (let i = 0; i < 600 && G.match === m && m.state !== 'fight'; i++) { G.frame(1 / 60, false); if (m.round !== window.__cq.round && m.state === 'intro') break; } });
}
const avg = (f) => rows.reduce((a, r) => a + f(r), 0) / rows.length, st = rows.flatMap((r) => r.stands), wins = {}; rows.forEach((r) => { wins[r.winner] = (wins[r.winner] || 0) + 1; });
const firstLead = rows.filter((r) => { const m = Math.max(...r.lead1); return r.lead1.indexOf(m) === r.winner; }).length;
console.log(`\nround ${avg((r) => r.dur).toFixed(1)} s (${Math.min(...rows.map((r) => r.dur))}-${Math.max(...rows.map((r) => r.dur))}) | first colossus at ${avg((r) => r.first ?? 90).toFixed(1)} s | stands per round ${(st.length / rows.length).toFixed(2)}, survived ${(100 * st.filter((s) => s.ok).length / (st.length || 1)).toFixed(0)}% | lead changes ${avg((r) => r.leads).toFixed(1)} | leader at 15 s wins ${(100 * firstLead / rows.length).toFixed(0)}% | longest out ${Math.max(...rows.map((r) => r.maxOut))} s | per minute: chips ${(60 * avg((r) => r.chips) / avg((r) => r.dur)).toFixed(0)} scoops ${(60 * avg((r) => r.scoops) / avg((r) => r.dur)).toFixed(0)} falls ${(60 * avg((r) => r.falls) / avg((r) => r.dur)).toFixed(1)} self ${(60 * avg((r) => r.selfs) / avg((r) => r.dur)).toFixed(1)} | wins ${JSON.stringify(wins)}`);
{ const per = (k) => (rows.reduce((a, r) => a + r[k], 0) / (st.length || 1)).toFixed(1); console.log(`per giant: rides ${per('rides')} (to the top ${per('tops')}), blows from his back ${per('rideHits')}, plucked ${per('plucks')}, spoiled ${per('spoiled')}, wound up ${per('winds')}, colossal moves ${per('megas')} | catches per round ${avg((r) => r.caught).toFixed(1)}`); const a = (k) => avg((r) => r[k]).toFixed(1); console.log(`heads per round: off ${a('heads')}, fetched by the owner ${a('fetched')}, worn by another ${a('worn')} (used ${a('used')}, too long ${a('bored')}, knocked off ${a('dropped')}), nobody came ${a('alone')}`); }
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
await browser.close(); srv.close?.(); process.exit(0);
