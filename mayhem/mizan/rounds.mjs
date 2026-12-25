// The older modes on the breaking stages: bots play one round of a mode on every map of its list; one line a round.
//   node mizan/rounds.mjs --mode elimination [--seed 1] [--ode 1] [--port 5195] [--max 150]
import { ensureServer, launch, arg } from './lib.mjs'; const mode = arg('mode', 'elimination'), srv = await ensureServer(+arg('port', 5173)), { browser, page, logs } = await launch({ width: 480, height: 270 });
await page.goto(`${srv.url}?mizan=1&quality=low&ode=${arg('ode', '1')}&seed=${arg('seed', 1)}`); await page.waitForFunction(() => window.MIZAN?.ready, null, { timeout: 110000 });
const n = await page.evaluate(([mode]) => { const G = MIZAN.game; MIZAN.manual(true); Object.assign(G.settings, { mode, party: false, roundsToWin: 99, replays: false, twists: false, cards: false, moments: false, lives: 2, roundTime: 120 }); const T = ['titan', 'croco', 'pulpo', 'yeti', 'gallo', 'robot', 'hueso', 'buzo'], k = +(new URLSearchParams(location.search).get('seed')) % 5; MIZAN.start(T.slice(k, k + 4).map((char) => ({ char, bot: true, skill: 0.6 }))); return G.modeMaps(mode).length; }, [mode]);
for (let i = 0; i < n; i++) {
  if (i) await page.evaluate((i) => { const G = MIZAN.game; G.match.round = i; G._nextParty(); }, i);
  const r = await page.evaluate((max) => { MIZAN.skipIntro(); const G = MIZAN.game, m = G.match, from = G.events.length; let k = 0, w = 0; for (; k < 60 * max && (m.state === 'intro' || m.state === 'fight'); k++) { const t = performance.now(); G.frame(1 / 60, false); w += performance.now() - t; }
    const E = G.events.slice(from), c = (t, q = () => true) => E.filter((e) => e.type === t && q(e)).length, F = G.arena.slabs?.F; return { map: G.arena.layout.stage || G.arena.mapId, s: +(k / 60).toFixed(0), end: m.state, winner: m.winner?.name || '-', out: c('eliminated'), self: c('eliminated', (e) => e.self || !e.by), slabs: F ? c('slab') : '-', left: F ? +F.left.toFixed(2) : '-', sudden: !!m.sudden, ms: +(w / k).toFixed(2), bad: G.fighters.some((f) => { const t = f.body.translation(); return !isFinite(t.x + t.y + t.z); }) }; }, +arg('max', 150));
  console.log(mode, JSON.stringify(r));
}
const bad = logs.filter((l) => /\[error\]|pageerror/i.test(l)); console.log(mode, 'page errors', bad.length, bad[0] || ''); await browser.close(); srv.stop?.(); process.exit(0);
