// BE THE BEAST and its sisters measured: bots play whole rounds of the real game.
//   node mizan/kin.mjs [--mode bebeast] [--rounds 2] [--seed 1] [--players 4] [--skills .6,.6] [--stage ice] [--ode 1] [--port 5195]
import { ensureServer, launch, arg } from './lib.mjs';
const mode = arg('mode', 'bebeast'), rounds = +arg('rounds', 2), n = +arg('players', 4), srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 480, height: 270 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', '1')}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
await page.evaluate(([mode, n, skills, stage, chars]) => { const G = MIZAN.game; MIZAN.manual(true); G.forceStage = stage; Object.assign(G.settings, { mode, party: false, roundsToWin: 99, replays: false }); MIZAN.start(chars.slice(0, n).map((c, i) => ({ char: c, bot: true, skill: skills[i] ?? 0.6, easy: 0 }))); MIZAN.skipIntro(); }, [mode, n, arg('skills', '').split(',').filter(Boolean).map(Number), arg('stage', ''), arg('chars', 'titan,croco,yeti,gallo').split(',')]);
for (let r = 0; r < rounds; r++) {
  const o = await page.evaluate(() => {
    const G = MIZAN.game; for (let i = 0; i < 400 && G.match.state !== 'fight'; i++) G.frame(1 / 60, false); const m = G.match, R = m.rules, E = {}; let seen = G.events.length, sim = [];
    for (let i = 0; i < 60 * 240 && G.match === m && m.state === 'fight'; i++) { const t = performance.now(); G.frame(1 / 60, false); sim.push(performance.now() - t); for (; seen < G.events.length; seen++) { const e = G.events[seen]; if (e.type.startsWith('mode_')) E[e.type.slice(5)] = (E[e.type.slice(5)] || 0) + 1; } } sim.sort((a, b) => a - b);
    return { map: G.arena.mapId, dur: +R.clock.toFixed(1), win: m.winner?.slot ?? '-', how: m.result?.how, score: G.fighters.map((f) => R.score.get(f)), teeth: R.teeth && G.fighters.map((f) => R.teeth.get(f)), got: R.bites && G.fighters.map((f) => R.bites.get(f)), order: R.log, eaten: G.fighters.map((f) => f.stats.eaten || 0), E, ms: [sim[sim.length >> 1].toFixed(2), sim[Math.floor(sim.length * 0.99)].toFixed(1)], left: +(G.arena.slabs?.F.left ?? 1).toFixed(2) };
  });
  console.log(`${o.map.padEnd(8)} ${o.dur} s won by ${o.win} (${o.how}) score ${o.score}` + (o.teeth ? ` bites ${o.got} teeth ${o.teeth}` : '') + (o.order && !o.teeth ? ` at the bell ${o.order}` : '') + ` eaten ${o.eaten} floor ${o.left} frame ${o.ms} | ` + Object.entries(o.E).filter(([k]) => !/scoop|chip|well|dry|splash|spent|headon|headbump/.test(k)).map(([k, v]) => k + ' ' + v).join(', '));
  await page.evaluate(() => { const G = MIZAN.game, m = G.match, r = m.round; for (let i = 0; i < 700 && !(G.match.round !== r && G.match.state !== 'roundEnd'); i++) G.frame(1 / 60, false); });
}
const e = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors ' + e.length, e.slice(0, 3).join('\n')); await browser.close(); srv.stop?.(); process.exit(0);
