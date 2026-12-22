// MIZAN mode matches: one real round of each game mode with 4 bots, run until the round ends (or a cap).
//   node mizan/modematch.mjs [--ode 1] [--seed 3] [--modes deathmatch,koth,meteor,elimination] [--cap 150]
import fs from 'fs'; import path from 'path';
import { ensureServer, launch, arg, ROOT } from './lib.mjs';
const ALL = 'elimination,deathmatch,koth,meteor,keepaway,chosenone,ctf,assault,conquest,hockey,football,egghunt,race,targets,onslaught,laststand,ninjafight,runaround';
const modes = arg('modes', ALL).split(',');
const cap = +arg('cap', 150);
const srv = await ensureServer(+arg('port', 5173));
const { browser, page, logs } = await launch({ width: 960, height: 540 });
await page.goto(`${srv.url}?mizan=1&quality=low&seed=${arg('seed', 3)}${arg('ode', '') ? '&ode=1' : ''}`);
await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 180000 });
const out = path.resolve(ROOT, 'out/modes'); fs.mkdirSync(out, { recursive: true });
const all = {};
for (const mode of modes) {
  const r = await page.evaluate(({ mode, cap }) => {
    const G = MIZAN.game; G.settings.mode = mode; G.settings.lives = 2; G.settings.roundTime = 120;
    MIZAN.manual(true);
    MIZAN.start([{ bot: true, char: 'titan', skill: 0.8 }, { bot: true, char: 'relampago', skill: 0.8 }, { bot: true, char: 'hueso', skill: 0.8 }, { bot: true, char: 'calabaza', skill: 0.8 }]);
    MIZAN.skipIntro(); for (let i = 0; i < 30 && G.match.state !== 'fight'; i++) MIZAN.step(1); MIZAN.clearLogs();
    let held = 0, contested = 0, t = 0;
    while (t < cap && G.match.state === 'fight') {
      G.frame(1 / 60, false); t += 1 / 60;
      const ru = G.match.rules; if (ru.key === 'koth') { if (ru.flagState === 'held') held += 1 / 60; else if (ru.flagState === 'contested') contested += 1 / 60; }
    }
    const ev = MIZAN.events(), el = ev.filter((e) => e.type === 'eliminated'), au = MIZAN.audioLog();
    const ru = MIZAN.rules();
    return { mode, seconds: +t.toFixed(1), ended: G.match.state !== 'fight', winner: G.match.winner?.name ?? null, score: ru.score, remaining: ru.remaining,
      eliminations: el.length, selfFalls: el.filter((e) => !e.by).length, byOthers: el.filter((e) => e.by).length, selfKills: el.filter((e) => e.self).length,
      punchHits: au.filter((e) => e.event === 'punch_hit' || e.event === 'punch_hit_heavy').length, meteors: ev.filter((e) => e.type === 'meteor').length,
      kothHeldS: +held.toFixed(1), kothContestedS: +contested.toFixed(1),
      map: G.arena.mapId, teamScore: G.match.rules.teams ? G.match.rules.teamScore : undefined, coop: G.match.result?.coop ? { won: G.match.result.won, score: G.match.result.score } : undefined,
      modeEvents: Object.entries(ev.filter((e) => e.type.startsWith('mode_')).reduce((a, e) => { a[e.type] = (a[e.type] || 0) + 1; return a; }, {})).map(([k, v]) => k.slice(5) + ':' + v).join(' '),
      bots: ev.filter((e) => e.type === 'bot_spawn').length };
  }, { mode, cap });
  await page.evaluate(() => MIZAN.step(1)); await page.screenshot({ path: path.join(out, `${mode}.png`) });
  all[mode] = r; console.log(JSON.stringify(r));
}
const errs = logs.filter((l) => /\[error\]|pageerror/i.test(l));
console.log('console errors: ' + errs.length); if (errs.length) console.log(errs.slice(0, 5).join('\n'));
fs.writeFileSync(path.join(out, `modes${arg('ode', '') ? '_ode' : ''}.json`), JSON.stringify(all, null, 1));
await browser.close(); srv.stop(); process.exit(0);
