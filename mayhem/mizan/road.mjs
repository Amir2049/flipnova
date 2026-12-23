// The Giant Road played by bots, in the real game without drawing: how often do hunters of a given skill bring each giant
// down, how long does it take, what does it cost. Bots stand in for people: read it as "harder or easier than", not as truth.
//   node mizan/road.mjs [--boss 0,1,2|all] [--hunters 1] [--skill 0.6] [--rounds 2] [--seed 5] [--map forts] [--ode 1]
import { ensureServer, launch } from './lib.mjs';
const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((s) => s.trim().split(' ')));
const list = !A.boss || A.boss === 'all' ? Array.from({ length: 13 }, (_, i) => i) : A.boss.split(',').map(Number), hunters = +(A.hunters || 1), rounds = +(A.rounds || 2), skill = +(A.skill || 0.6);
const srv = await ensureServer(+(A.port || 5173)), { browser, page } = await launch({ width: 320, height: 200 }), errs = []; page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${A.ode ?? 1}&seed=${A.seed || 5}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 90000 });
if (A.map) await page.evaluate(async ([list, map]) => { const { BOSSES } = await import('/src/game/road.js'); for (const b of list) BOSSES[b].map = map; }, [list, A.map]);      // try him on another island
for (const boss of list) {
  const r = await page.evaluate(({ boss, hunters, rounds, skill, seed }) => {
    const G = MIZAN.game, K = ['cacto', 'yeti', 'robot', 'hueso', 'croco', 'gallo', 'hongo', 'pulpo', 'buzo', 'faraon', 'calabaza', 'titan', 'relampago'], out = []; MIZAN.manual(true);
    for (let k = 0; k < rounds; k++) {
      Object.assign(G.settings, { mode: 'giantroad', boss, party: false, roundsToWin: 1, replays: false }); G.events.length = 0;
      G.startMatch(Array.from({ length: hunters }, (_, i) => ({ name: 'H' + i, charKey: K[(seed + boss + k * 3 + i * 4) % K.length], color: [0xff4a3d, 0x3d8bff, 0x4ad15a, 0xffc22e][i], isBot: true, skill })));
      const m = G.match, R = m.rules, at = [], c0 = {}; let i = 0, ph = 0, inP = 0, n = 0;
      while (m.state !== 'roundEnd' && i++ < 60 * 125) { G.frame(1 / 60, false); if (R.phase !== ph) { ph = R.phase; at.push(+R.clock.toFixed(0)); } if (m.state === 'fight') { n++; if (R.powers.size) inP++; } }
      const ev = G.events, c = (t) => ev.filter((e) => e.type === t).length, H = R.hunters;
      out.push({ won: !!m.result?.won, medal: m.result?.medal, t: +R.clock.toFixed(0), rest: R.n(R.boss), of: R.max, at, chips: H.reduce((a, f) => a + (f.stats.chips || 0), 0), home: c('mode_home'), stolen: c('mode_stolen'), powers: c('mode_power'), powT: Math.round(100 * inP / Math.max(1, n)), falls: ev.filter((e) => e.type === 'eliminated' && /^H\d/.test(e.who)).length, over: c('mode_over'), heads: c('mode_headoff'), hats: c('mode_wear'), big: ev.filter((e) => e.type === 'mode_headgoes' && e.how === 'used').length, rides: c('ride_on'), hits: c('ride_hit'), megas: ev.filter((e) => e.type === 'sig' && e.mega && !/^H\d/.test(e.who)).length, mobs: c('mode_mobdown'), thorns: c('mode_thorns'), shell: c('mode_cracked'), taken: H.reduce((a, f) => a + (f.stats.taken || 0), 0) | 0 });
    }
    return { name: G.match.rules.B.char, out };
  }, { boss, hunters, rounds, skill, seed: +(A.seed || 5) });
  for (const o of r.out) console.log(`${String(boss + 1).padStart(2)} ${r.name.padEnd(9)} ${o.won ? 'WON ' + '-BSG'[o.medal] : 'lost  '} ${String(o.t).padStart(3)} s  left ${String(o.rest).padStart(2)}/${o.of}  phases at ${o.at.join(',') || '-'} | chips ${o.chips} home ${o.home}${o.stolen ? '+' + o.stolen : ''} | giants ${o.powers} (${o.powT}%) | falls ${o.falls} his ${o.over} | heads off ${o.heads} worn ${o.hats} used ${o.big} | rides ${o.rides} blows ${o.hits} | his moves ${o.megas}${o.mobs ? ' | small ones ' + o.mobs : ''}${o.thorns ? ' | pricked ' + o.thorns : ''}${o.shell ? ' | shells ' + o.shell : ''}`);
}
console.log('page errors: ' + errs.length + (errs[0] ? ' ' + errs[0] : '')); await browser.close(); srv.close?.(); process.exit(0);
