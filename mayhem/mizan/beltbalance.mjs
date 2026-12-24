// How often an ordinary player (a bot of skill 0.45, not a person) wins the belt: whole matches of mini games to three stars, at the levels the belt really asks for.
//   node mizan/beltbalance.mjs [--n 3] [--at 0,1,7] [--skill 0.45] [--seed 1] [--port 5195]      at: 0 = the first match, k = the k-th defence. A match is five minutes of play and about 40 s of computing
import { ensureServer, launch, arg } from './lib.mjs';
const n = +arg('n', 3), at = arg('at', '0,1,7').split(',').map(Number), skill = +arg('skill', 0.45), srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 320, height: 180 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&lite=1&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 120000 }); await page.evaluate(() => MIZAN.game.assets.all());
for (const k of at) {
  const R = []; for (let i = 0; i < n; i++) R.push(await page.evaluate(async ([k, i, skill]) => {
    const G = MIZAN.game, B = G.belt; MIZAN.manual(true); G.match = null; Object.assign(B.d, { mine: k > 0, n: Math.max(0, k - 1), got: k ? 1 : 0, best: Math.max(0, k - 1), fights: k ? k + i : 0, lost: 0, next: null, dare: null }); G.settings.replays = false; const R0 = G.render; G.render = () => {}; const lvl = B.level, easy = B.easy;
    const was = G.startMatch; G.startMatch = (P, o) => { Object.assign(P[0], { isBot: true, skill, easy: 0, device: null }); return was.call(G, P, o); }; G.ui.startMinis(); G.startMatch = was; let s = 0, rounds = 0, stars = null; const L = [];
    while (G.match.state !== 'results' && G.ui.mode !== 'results' && s++ < 60 * 900) { const m = G.match, st = m.state; G.frame(1 / 60, false); if (st === 'fight' && G.match.state === 'roundEnd') { rounds++; L.push(G.settings.mini + (G.match.winner === G.fighters[0] || (G.match.result?.team !== undefined && G.fighters[0].team === G.match.result.team) ? '*' : '')); } if (G.match.wins) stars = [...G.match.wins].map(([f, w]) => w); if (s % 1200 === 0) await new Promise((r) => setTimeout(r)); }
    G.render = R0; return { t: Math.round(s / 60), rounds, stars, L, lvl: +lvl.toFixed(2), easy: +easy.toFixed(2), won: stars && stars[0] === Math.max(...stars) && stars.filter((x) => x === stars[0]).length === 1 };
  }, [k, i, skill])); console.log(`${k ? 'defence ' + k : 'first match'} (rival ${R[0].lvl}, plays to the crowd ${R[0].easy}): won ${R.filter((r) => r.won).length} of ${n}`); for (const r of R) console.log(`   ${r.t}s ${r.rounds} games, stars ${r.stars}: ${r.L.join(' ')}`);
}
const e = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + e.length, e.slice(0, 2).join(' | ')); await browser.close(); srv.stop?.(); process.exit(0);
