// How often an ordinary player (a bot of skill 0.45, not a person) wins his title fights, at the levels the belt really asks for.
//   node mizan/beltbalance.mjs [--n 6] [--at 0,1,7] [--skill 0.45] [--seed 1] [--port 5195]      at: 0 = the first fight, k = the k-th defence. The first fight is always on the cake, the others go round the stages
import { ensureServer, launch, arg } from './lib.mjs';
const n = +arg('n', 6), at = arg('at', '0,1,7').split(',').map(Number), skill = +arg('skill', 0.45), srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 640, height: 360 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=1&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 120000 });
for (const k of at) {
  const R = []; for (let i = 0; i < n; i++) R.push(await page.evaluate(async ([k, i, skill]) => {
    const G = MIZAN.game, B = G.belt; MIZAN.manual(true); Object.assign(B.d, { mine: k > 0, n: Math.max(0, k - 1), got: k ? 1 : 0, best: Math.max(0, k - 1), fights: k ? k + i : 0, lost: 0, next: null, dare: null }); if (!k) B.d.fights = 0; G.forceStage = null; G.settings.replays = false;
    const was = G.startMatch; G.startMatch = (P, o) => { Object.assign(P[0], { isBot: true, skill, easy: 0, device: null }); return was.call(G, P, o); }; G.ui.startTitle(); delete G.startMatch; const f = G.fighters[0]; let s = 0; while (G.match.state !== 'fight' && s++ < 600) G.frame(1 / 60, false); s = 0; let gone = 1; while (G.match.state === 'fight' && s++ < 6600) { G.frame(1 / 60, false); gone = Math.min(gone, G.arena.slabs.F.left); if (s % 600 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const w = G.match.winner; return { st: G.arena.mapId, t: +(s / 60).toFixed(1), won: w === f, who: w?.charKey, lvl: +B.level.toFixed(2), gone: +gone.toFixed(2), falls: f.stats.falls, bot: G.bots.has(f) };
  }, [k, i, skill])); const W = R.filter((r) => r.won).length;
  console.log(`${k ? 'defence ' + k : 'first fight'}: won ${W} of ${n}; ${R.map((r) => `${r.st} ${r.t.toFixed(0)}s ${r.won ? 'won' : 'lost'} floor ${r.gone}`).join(' | ')}${R.every((r) => r.bot) ? '' : '  (NOBODY PLAYED THE PLAYER)'}`);
}
const e = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log('page errors: ' + e.length, e.slice(0, 2).join(' | ')); await browser.close(); srv.stop?.(); process.exit(0);
